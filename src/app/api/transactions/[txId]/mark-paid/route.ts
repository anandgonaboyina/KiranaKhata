import crypto from 'crypto';
import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Transaction } from '@/models/Transaction';
import { recalculateCustomerBalance } from '@/lib/ledger-service';
import { getWeekdayName } from '@/lib/utils';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ txId: string }> }
) {
  try {
    // STRICT online active-subscription check for paying an individual item
    const guard = await requireShopGuard(req, { requireActiveSubscription: true });
    if (!guard.ok) return guard.response;

    const { txId } = await context.params;
    if (!Types.ObjectId.isValid(txId)) {
      return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 });
    }

    const shopId = guard.ctx.shop._id;
    const itemTx = await Transaction.findOne({ _id: txId, shopId, type: 'item' });
    if (!itemTx) {
      return NextResponse.json({ error: 'Item entry not found' }, { status: 404 });
    }

    if (itemTx.isPaid) {
      const freshCustomer = await recalculateCustomerBalance(itemTx.customerId, shopId);
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        customer: freshCustomer
          ? {
              id: String(freshCustomer._id),
              totalPending: freshCustomer.totalPending,
              status: freshCustomer.status,
              deleteAt: freshCustomer.deleteAt ? new Date(freshCustomer.deleteAt).toISOString() : null,
            }
          : null,
      });
    }

    const now = new Date();
    const paymentClientTxId = `pay_item_${String(itemTx._id)}_${crypto.randomBytes(4).toString('hex')}`;

    const paymentTx = await Transaction.create({
      shopId,
      customerId: itemTx.customerId,
      clientTxId: paymentClientTxId,
      type: 'payment',
      itemName: `Paid: ${itemTx.itemName}`.slice(0, 120),
      amount: itemTx.amount,
      date: now,
      weekday: getWeekdayName(now),
      settledItemId: itemTx._id,
    });

    itemTx.isPaid = true;
    itemTx.paidAt = now;
    itemTx.settledByTxId = paymentTx._id;
    await itemTx.save();

    const updatedCustomer = await recalculateCustomerBalance(itemTx.customerId, shopId);

    return NextResponse.json({
      success: true,
      customer: updatedCustomer
        ? {
            id: String(updatedCustomer._id),
            totalPending: updatedCustomer.totalPending,
            status: updatedCustomer.status,
            deleteAt: updatedCustomer.deleteAt ? new Date(updatedCustomer.deleteAt).toISOString() : null,
          }
        : null,
    });
  } catch (err) {
    console.error('[transactions/[txId]/mark-paid POST]', err);
    return NextResponse.json({ error: 'Failed to mark item as paid' }, { status: 500 });
  }
}
