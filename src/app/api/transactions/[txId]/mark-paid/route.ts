import crypto from 'crypto';
import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Transaction } from '@/models/Transaction';
import {
  recalculateCustomerBalance,
  recalculateCustomerBalanceWithMeta,
} from '@/lib/ledger-service';
import { getWeekdayName } from '@/lib/utils';
import { sendCustomerSettlementPush } from '@/lib/web-push';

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

    const { customer: updatedCustomer, justSettledAmount } =
      await recalculateCustomerBalanceWithMeta(itemTx.customerId, shopId);

    if (updatedCustomer && justSettledAmount && justSettledAmount > 0) {
      void sendCustomerSettlementPush({
        customerId: String(updatedCustomer._id),
        shopName: guard.ctx.shop.shopName,
        customerPhone: updatedCustomer.phone,
        settledAmount: justSettledAmount,
        language: guard.ctx.shop.preferredLanguage || 'en',
      });
    }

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
          }
        : null,
    });
  } catch (err) {
    console.error('[transactions/[txId]/mark-paid POST]', err);
    return NextResponse.json({ error: 'Failed to mark item as paid' }, { status: 500 });
  }
}
