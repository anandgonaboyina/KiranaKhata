import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Customer } from '@/models/Customer';
import { Transaction } from '@/models/Transaction';
import { batchItemsSchema } from '@/lib/validators';
import { recalculateCustomerBalanceWithMeta } from '@/lib/ledger-service';
import { getWeekdayName } from '@/lib/utils';
import { sendCustomerGroupedItemPush } from '@/lib/web-push';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireShopGuard(req, {
      requireActiveSubscription: true,
      allowOfflineSync: true,
    });
    if (!guard.ok) return guard.response;

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
    }

    const raw = await req.json().catch(() => null);
    const parsed = batchItemsSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid item list' },
        { status: 400 }
      );
    }

    const shopId = guard.ctx.shop._id;
    const customer = await Customer.findOne({ _id: id, shopId });
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const previousPending = customer.totalPending || 0;
    const clientTxIds = parsed.data.items.map((i) => i.clientTxId);
    const existingDocs = await Transaction.find({ clientTxId: { $in: clientTxIds } }).select(
      'clientTxId'
    );
    const existingSet = new Set(existingDocs.map((d) => d.clientTxId));

    const toInsert = parsed.data.items
      .filter((i) => !existingSet.has(i.clientTxId))
      .map((i) => {
        const d = i.date ? new Date(i.date) : new Date();
        const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;
        const qty = i.quantity && i.quantity > 0 ? i.quantity : 1;
        const unit = Math.round(i.unitPrice * 100) / 100;
        const total = Math.round(qty * unit * 100) / 100;
        return {
          shopId,
          customerId: customer._id,
          clientTxId: i.clientTxId,
          type: 'item' as const,
          itemName: i.itemName,
          quantity: qty,
          unitPrice: unit,
          amount: total,
          date: safeDate,
          weekday: getWeekdayName(safeDate),
          isPaid: false,
        };
      });

    if (toInsert.length > 0) {
      await Transaction.insertMany(toInsert, { ordered: false }).catch((err) => {
        // Ignore duplicate key errors on retried batch items
        if (err?.code !== 11000 && !err?.writeErrors) throw err;
      });
    }

    const { customer: updatedCustomer } = await recalculateCustomerBalanceWithMeta(
      customer._id,
      shopId
    );

    const newTotalPending = updatedCustomer?.totalPending ?? previousPending;

    // Fire ONE grouped notification (never per-item spam!)
    if (toInsert.length > 0) {
      void sendCustomerGroupedItemPush({
        customerId: String(customer._id),
        shopName: guard.ctx.shop.shopName,
        customerPhone: customer.phone,
        addedCount: toInsert.length,
        totalPending: newTotalPending,
        language: guard.ctx.shop.preferredLanguage || 'en',
      });
    }

    return NextResponse.json(
      {
        success: true,
        insertedCount: toInsert.length,
        previousPending,
        newGrandTotal: newTotalPending,
        customer: updatedCustomer
          ? {
              id: String(updatedCustomer._id),
              shopId: String(updatedCustomer.shopId),
              name: updatedCustomer.name,
              phone: updatedCustomer.phone,
              photoUrl: updatedCustomer.photoUrl || null,
              totalPending: updatedCustomer.totalPending,
              lastUpdatedAt: new Date(updatedCustomer.lastUpdatedAt).toISOString(),
              status: updatedCustomer.status,
              lastSettledAt: updatedCustomer.lastSettledAt
                ? new Date(updatedCustomer.lastSettledAt).toISOString()
                : null,
              settlementHistory: (updatedCustomer.settlementHistory || []).map((s) => ({
                amount: s.amount,
                settledAt: new Date(s.settledAt).toISOString(),
              })),
              createdAt: new Date(updatedCustomer.createdAt).toISOString(),
            }
          : null,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[transactions/batch POST]', err);
    return NextResponse.json({ error: 'Failed to save item list' }, { status: 500 });
  }
}
