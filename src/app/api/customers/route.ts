import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Customer, type ICustomer } from '@/models/Customer';
import { Transaction } from '@/models/Transaction';
import { createCustomerSchema, escapeRegex, normalizeIndianPhone } from '@/lib/validators';
import { recalculateCustomerBalance } from '@/lib/ledger-service';
import { extractMongoDuplicateField, getWeekdayName } from '@/lib/utils';

function serializeCustomer(c: ICustomer) {
  return {
    id: String(c._id),
    shopId: String(c.shopId),
    name: c.name,
    phone: c.phone,
    photoUrl: c.photoUrl || null,
    totalPending: c.totalPending || 0,
    lastUpdatedAt: c.lastUpdatedAt ? new Date(c.lastUpdatedAt).toISOString() : new Date().toISOString(),
    status: c.status,
    lastSettledAt: c.lastSettledAt ? new Date(c.lastSettledAt).toISOString() : null,
    settlementHistory: (c.settlementHistory || []).slice(-5).reverse().map((s) => ({
      amount: s.amount,
      settledAt: new Date(s.settledAt).toISOString(),
    })),
    createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
  };
}

export async function GET(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requireActiveSubscription: true });
    if (!guard.ok) return guard.response;

    const q = (req.nextUrl.searchParams.get('q') || '').trim();
    const statusFilter = req.nextUrl.searchParams.get('status') || 'all';
    const filter: Record<string, unknown> = { shopId: guard.ctx.shop._id };

    if (statusFilter === 'pending') {
      filter.totalPending = { $gt: 0 };
    } else if (statusFilter === 'paid') {
      filter.totalPending = 0;
    }

    if (q) {
      const safe = escapeRegex(q);
      const strippedPhone = normalizeIndianPhone(q);
      const orClauses: Record<string, unknown>[] = [
        { name: { $regex: safe, $options: 'i' } },
      ];
      if (strippedPhone.length >= 1) {
        orClauses.push({ phone: { $regex: escapeRegex(strippedPhone) } });
      }
      filter.$or = orClauses;
    }

    const [customers, summaryAgg] = await Promise.all([
      Customer.find(filter).sort({ totalPending: -1, lastUpdatedAt: -1 }).limit(300),
      Customer.aggregate<{ _id: null; totalPending: number; pendingCount: number; totalCount: number }>([
        { $match: { shopId: guard.ctx.shop._id } },
        {
          $group: {
            _id: null,
            totalPending: { $sum: '$totalPending' },
            pendingCount: { $sum: { $cond: [{ $gt: ['$totalPending', 0] }, 1, 0] } },
            totalCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] || { totalPending: 0, pendingCount: 0, totalCount: 0 };

    return NextResponse.json({
      customers: customers.map(serializeCustomer),
      summary: {
        totalPending: Math.round((summary.totalPending || 0) * 100) / 100,
        pendingCount: summary.pendingCount || 0,
        totalCount: summary.totalCount || 0,
      },
    });
  } catch (err) {
    console.error('[customers GET]', err);
    return NextResponse.json({ error: 'Failed to load customers' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, {
      requireActiveSubscription: true,
      allowOfflineSync: true,
    });
    if (!guard.ok) return guard.response;

    const raw = await req.json().catch(() => null);
    const parsed = createCustomerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid customer details' },
        { status: 400 }
      );
    }

    const { name, phone, initialItem } = parsed.data;
    const shopId = guard.ctx.shop._id;

    // Idempotency check if initialItem has a clientTxId
    if (initialItem?.clientTxId) {
      const existingTx = await Transaction.findOne({
        shopId,
        clientTxId: initialItem.clientTxId,
      });
      if (existingTx) {
        const existingCustomer = await Customer.findOne({
          _id: existingTx.customerId,
          shopId,
        });
        if (existingCustomer) {
          return NextResponse.json({
            success: true,
            deduplicated: true,
            customer: serializeCustomer(existingCustomer),
          });
        }
      }
    }

    let customer = await Customer.findOne({ shopId, phone });
    let isNew = false;

    if (customer) {
      // During offline sync, still attach the queued item to the existing customer safely
      if (guard.isOfflineSync && initialItem) {
        const txDate = initialItem.date ? new Date(initialItem.date) : new Date();
        const safeDate = Number.isNaN(txDate.getTime()) ? new Date() : txDate;
        await Transaction.create({
          shopId,
          customerId: customer._id,
          clientTxId: initialItem.clientTxId,
          type: 'item',
          itemName: initialItem.itemName,
          quantity: initialItem.quantity ?? 1,
          unitPrice: initialItem.unitPrice ?? initialItem.amount,
          amount: initialItem.amount,
          date: safeDate,
          weekday: getWeekdayName(safeDate),
        });
        const updated = await recalculateCustomerBalance(customer._id, shopId);
        return NextResponse.json({
          success: true,
          attachedToExisting: true,
          customer: serializeCustomer(updated || customer),
        });
      }

      return NextResponse.json(
        {
          error: `Customer with phone ${phone} already exists (${customer.name}).`,
          customer: serializeCustomer(customer),
        },
        { status: 409 }
      );
    }

    customer = await Customer.create({
      shopId,
      name,
      phone,
      totalPending: 0,
      status: initialItem ? 'active' : 'paid',
      lastUpdatedAt: new Date(),
    });
    let finalCustomer: ICustomer = customer;
    isNew = true;

    if (initialItem) {
      const txDate = initialItem.date ? new Date(initialItem.date) : new Date();
      const safeDate = Number.isNaN(txDate.getTime()) ? new Date() : txDate;
      await Transaction.create({
        shopId,
        customerId: customer._id,
        clientTxId: initialItem.clientTxId,
        type: 'item',
        itemName: initialItem.itemName,
        quantity: initialItem.quantity ?? 1,
        unitPrice: initialItem.unitPrice ?? initialItem.amount,
        amount: initialItem.amount,
        date: safeDate,
        weekday: getWeekdayName(safeDate),
      });
      const updated = await recalculateCustomerBalance(customer._id, shopId);
      if (updated) finalCustomer = updated;
    }

    return NextResponse.json(
      {
        success: true,
        isNew,
        customer: serializeCustomer(finalCustomer),
      },
      { status: 201 }
    );
  } catch (err) {
    const dupField = extractMongoDuplicateField(err);
    if (dupField === 'phone') {
      return NextResponse.json(
        { error: 'A customer with this phone number already exists.' },
        { status: 409 }
      );
    }
    if (dupField === 'clientTxId') {
      return NextResponse.json({ success: true, deduplicated: true });
    }
    console.error('[customers POST]', err);
    return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 });
  }
}
