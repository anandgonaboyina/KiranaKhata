import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Transaction } from '@/models/Transaction';
import { updateTransactionSchema } from '@/lib/validators';
import { recalculateCustomerBalance } from '@/lib/ledger-service';
import { getWeekdayName } from '@/lib/utils';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ txId: string }> }
) {
  try {
    const guard = await requireShopGuard(req, { requireActiveSubscription: true });
    if (!guard.ok) return guard.response;

    const { txId } = await context.params;
    if (!Types.ObjectId.isValid(txId)) {
      return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 });
    }

    const raw = await req.json().catch(() => null);
    const parsed = updateTransactionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update data' },
        { status: 400 }
      );
    }

    const shopId = guard.ctx.shop._id;
    const tx = await Transaction.findOne({ _id: txId, shopId });
    if (!tx) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }

    if (parsed.data.itemName !== undefined) tx.itemName = parsed.data.itemName;
    if (parsed.data.quantity !== undefined) tx.quantity = parsed.data.quantity;
    if (parsed.data.unitPrice !== undefined) tx.unitPrice = parsed.data.unitPrice;
    if (parsed.data.amount !== undefined) tx.amount = Math.round(parsed.data.amount * 100) / 100;
    if (parsed.data.date !== undefined) {
      const d = new Date(parsed.data.date);
      if (!Number.isNaN(d.getTime())) {
        tx.date = d;
        tx.weekday = getWeekdayName(d);
      }
    }

    await tx.save();

    if (tx.type === 'item' && tx.isPaid && tx.settledByTxId && parsed.data.amount !== undefined) {
      await Transaction.findOneAndUpdate(
        { _id: tx.settledByTxId, shopId },
        {
          $set: {
            amount: tx.amount,
            itemName: `Paid: ${tx.itemName}`.slice(0, 120),
          },
        }
      );
    }

    const updatedCustomer = await recalculateCustomerBalance(tx.customerId, shopId);

    return NextResponse.json({
      success: true,
      transaction: {
        id: String(tx._id),
        shopId: String(tx.shopId),
        customerId: String(tx.customerId),
        clientTxId: tx.clientTxId,
        type: tx.type,
        itemName: tx.itemName,
        amount: tx.amount,
        date: new Date(tx.date).toISOString(),
        createdAt: new Date(tx.createdAt).toISOString(),
      },
      customer: updatedCustomer
        ? {
            id: String(updatedCustomer._id),
            totalPending: updatedCustomer.totalPending,
            status: updatedCustomer.status,
            lastSettledAt: updatedCustomer.lastSettledAt
              ? new Date(updatedCustomer.lastSettledAt).toISOString()
              : null,
            settlementHistory: (updatedCustomer.settlementHistory || [])
              .slice(-5)
              .reverse()
              .map((s) => ({
                amount: s.amount,
                settledAt: new Date(s.settledAt).toISOString(),
              })),
            lastUpdatedAt: new Date(updatedCustomer.lastUpdatedAt).toISOString(),
          }
        : null,
    });
  } catch (err) {
    console.error('[transactions/[txId] PATCH]', err);
    return NextResponse.json({ error: 'Failed to update entry' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ txId: string }> }
) {
  try {
    const guard = await requireShopGuard(req, { requireActiveSubscription: true });
    if (!guard.ok) return guard.response;

    const { txId } = await context.params;
    if (!Types.ObjectId.isValid(txId)) {
      return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 });
    }

    const shopId = guard.ctx.shop._id;
    const tx = await Transaction.findOneAndDelete({ _id: txId, shopId });
    if (!tx) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }

    // Keep linked item/payment pair consistent on delete
    if (tx.type === 'payment' && tx.settledItemId) {
      await Transaction.findOneAndUpdate(
        { _id: tx.settledItemId, shopId },
        { $set: { isPaid: false, paidAt: null, settledByTxId: null } }
      );
    } else if (tx.type === 'item' && tx.settledByTxId) {
      await Transaction.findOneAndDelete({ _id: tx.settledByTxId, shopId });
    }

    const updatedCustomer = await recalculateCustomerBalance(tx.customerId, shopId);

    return NextResponse.json({
      success: true,
      customer: updatedCustomer
        ? {
            id: String(updatedCustomer._id),
            totalPending: updatedCustomer.totalPending,
            status: updatedCustomer.status,
            lastSettledAt: updatedCustomer.lastSettledAt
              ? new Date(updatedCustomer.lastSettledAt).toISOString()
              : null,
            settlementHistory: (updatedCustomer.settlementHistory || [])
              .slice(-5)
              .reverse()
              .map((s) => ({
                amount: s.amount,
                settledAt: new Date(s.settledAt).toISOString(),
              })),
            lastUpdatedAt: new Date(updatedCustomer.lastUpdatedAt).toISOString(),
          }
        : null,
    });
  } catch (err) {
    console.error('[transactions/[txId] DELETE]', err);
    return NextResponse.json({ error: 'Failed to delete entry' }, { status: 500 });
  }
}
