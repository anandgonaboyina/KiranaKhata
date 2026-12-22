import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Customer } from '@/models/Customer';
import { Transaction } from '@/models/Transaction';
import { updateCustomerSchema } from '@/lib/validators';
import { extractMongoDuplicateField, getWeekdayName } from '@/lib/utils';
import { destroyCloudinaryImage } from '@/lib/cloudinary';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireShopGuard(req, { requireActiveSubscription: true });
    if (!guard.ok) return guard.response;

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
    }

    const shopId = guard.ctx.shop._id;
    const customer = await Customer.findOne({ _id: id, shopId });
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const txFilter: Record<string, unknown> = {
      customerId: customer._id,
      shopId,
      deleteAt: { $exists: false },
    };
    const transactions = await Transaction.find(txFilter)
      .sort({ date: -1, createdAt: -1 })
      .limit(500);

    return NextResponse.json({
      customer: {
        id: String(customer._id),
        shopId: String(customer.shopId),
        name: customer.name,
        phone: customer.phone,
        photoUrl: customer.photoUrl || null,
        totalPending: customer.totalPending || 0,
        lastUpdatedAt: new Date(customer.lastUpdatedAt).toISOString(),
        status: customer.status,
        lastSettledAt: customer.lastSettledAt ? new Date(customer.lastSettledAt).toISOString() : null,
        settlementHistory: (customer.settlementHistory || []).slice(-5).reverse().map((s) => ({
          amount: s.amount,
          settledAt: new Date(s.settledAt).toISOString(),
        })),
        lastReminderSentAt: customer.lastReminderSentAt
          ? new Date(customer.lastReminderSentAt).toISOString()
          : null,
        createdAt: new Date(customer.createdAt).toISOString(),
      },
      transactions: transactions.map((tx) => ({
        id: String(tx._id),
        shopId: String(tx.shopId),
        customerId: String(tx.customerId),
        clientTxId: tx.clientTxId,
        type: tx.type,
        itemName: tx.itemName,
        quantity: tx.quantity ?? 1,
        unitPrice: tx.unitPrice ?? undefined,
        amount: tx.amount,
        date: new Date(tx.date).toISOString(),
        weekday: tx.weekday || getWeekdayName(tx.date),
        isPaid: Boolean(tx.isPaid),
        paidAt: tx.paidAt ? new Date(tx.paidAt).toISOString() : null,
        settledByTxId: tx.settledByTxId ? String(tx.settledByTxId) : null,
        settledItemId: tx.settledItemId ? String(tx.settledItemId) : null,
        createdAt: new Date(tx.createdAt).toISOString(),
      })),
    });
  } catch (err) {
    console.error('[customers/[id] GET]', err);
    return NextResponse.json({ error: 'Failed to load customer' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireShopGuard(req, { requireActiveSubscription: true });
    if (!guard.ok) return guard.response;

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
    }

    const raw = await req.json().catch(() => null);
    const parsed = updateCustomerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid customer details' },
        { status: 400 }
      );
    }

    const shopId = guard.ctx.shop._id;
    const { name, phone } = parsed.data;

    const conflict = await Customer.findOne({ shopId, phone, _id: { $ne: id } });
    if (conflict) {
      return NextResponse.json(
        { error: `Another customer (${conflict.name}) already uses ${phone}.` },
        { status: 409 }
      );
    }

    const updated = await Customer.findOneAndUpdate(
      { _id: id, shopId },
      { $set: { name, phone, lastUpdatedAt: new Date() } },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      customer: {
        id: String(updated._id),
        shopId: String(updated.shopId),
        name: updated.name,
        phone: updated.phone,
        photoUrl: updated.photoUrl || null,
        totalPending: updated.totalPending || 0,
        lastUpdatedAt: new Date(updated.lastUpdatedAt).toISOString(),
        status: updated.status,
        lastSettledAt: updated.lastSettledAt ? new Date(updated.lastSettledAt).toISOString() : null,
        settlementHistory: (updated.settlementHistory || []).slice(-5).reverse().map((s) => ({
          amount: s.amount,
          settledAt: new Date(s.settledAt).toISOString(),
        })),
        createdAt: new Date(updated.createdAt).toISOString(),
      },
    });
  } catch (err) {
    if (extractMongoDuplicateField(err) === 'phone') {
      return NextResponse.json(
        { error: 'Another customer already uses this phone number.' },
        { status: 409 }
      );
    }
    console.error('[customers/[id] PATCH]', err);
    return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireShopGuard(req, { requireActiveSubscription: true });
    if (!guard.ok) return guard.response;

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
    }

    const shopId = guard.ctx.shop._id;
    const customer = await Customer.findOneAndDelete({ _id: id, shopId });
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    await Promise.all([
      Transaction.deleteMany({ customerId: customer._id, shopId }),
      customer.photoPublicId || customer.photoUrl
        ? destroyCloudinaryImage(customer.photoPublicId, customer.photoUrl)
        : Promise.resolve(),
    ]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[customers/[id] DELETE]', err);
    return NextResponse.json({ error: 'Failed to delete customer' }, { status: 500 });
  }
}
