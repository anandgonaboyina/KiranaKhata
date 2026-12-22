import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Customer } from '@/models/Customer';
import { Transaction } from '@/models/Transaction';
import { createTransactionSchema } from '@/lib/validators';
import {
  recalculateCustomerBalance,
  recalculateCustomerBalanceWithMeta,
} from '@/lib/ledger-service';
import { extractMongoDuplicateField, getWeekdayName } from '@/lib/utils';
import {
  sendCustomerGroupedItemPush,
  sendCustomerSettlementPush,
} from '@/lib/web-push';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = createTransactionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid transaction details' },
        { status: 400 }
      );
    }

    const { clientTxId, type, itemName, quantity, unitPrice, amount, date } = parsed.data;

    // Only queued credit ITEMS may sync on expired plan; PAYMENTS always require active online plan.
    const guard = await requireShopGuard(req, {
      requireActiveSubscription: true,
      allowOfflineSync: type === 'item',
    });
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

    // Strict idempotency on clientTxId
    const existing = await Transaction.findOne({ clientTxId });
    if (existing) {
      const freshCustomer = await recalculateCustomerBalance(customer._id, shopId);
      return NextResponse.json({
        success: true,
        deduplicated: true,
        transaction: {
          id: String(existing._id),
          shopId: String(existing.shopId),
          customerId: String(existing.customerId),
          clientTxId: existing.clientTxId,
          type: existing.type,
          itemName: existing.itemName,
          amount: existing.amount,
          date: new Date(existing.date).toISOString(),
          createdAt: new Date(existing.createdAt).toISOString(),
        },
        customer: freshCustomer
          ? {
              id: String(freshCustomer._id),
              shopId: String(freshCustomer.shopId),
              name: freshCustomer.name,
              phone: freshCustomer.phone,
              totalPending: freshCustomer.totalPending,
              lastUpdatedAt: new Date(freshCustomer.lastUpdatedAt).toISOString(),
              status: freshCustomer.status,
              lastSettledAt: freshCustomer.lastSettledAt
                ? new Date(freshCustomer.lastSettledAt).toISOString()
                : null,
              settlementHistory: (freshCustomer.settlementHistory || []).slice(-5).reverse().map((s) => ({
                amount: s.amount,
                settledAt: new Date(s.settledAt).toISOString(),
              })),
              createdAt: new Date(freshCustomer.createdAt).toISOString(),
            }
          : null,
      });
    }

    const txDate = date ? new Date(date) : new Date();
    const safeDate = Number.isNaN(txDate.getTime()) ? new Date() : txDate;
    const tx = await Transaction.create({
      shopId,
      customerId: customer._id,
      clientTxId,
      type,
      itemName,
      quantity: type === 'item' ? quantity ?? 1 : undefined,
      unitPrice: type === 'item' ? unitPrice ?? Math.round(amount * 100) / 100 : undefined,
      amount: Math.round(amount * 100) / 100,
      date: safeDate,
      weekday: getWeekdayName(safeDate),
    });

    const { customer: updatedCustomer, justSettledAmount } =
      await recalculateCustomerBalanceWithMeta(customer._id, shopId);

    // Fire grouped item push OR full-payment settlement push (never spam!)
    if (type === 'item' && updatedCustomer) {
      void sendCustomerGroupedItemPush({
        customerId: String(customer._id),
        shopName: guard.ctx.shop.shopName,
        customerPhone: customer.phone,
        addedCount: 1,
        totalPending: updatedCustomer.totalPending,
        language: guard.ctx.shop.preferredLanguage || 'en',
      });
    } else if (type === 'payment' && justSettledAmount && justSettledAmount > 0) {
      void sendCustomerSettlementPush({
        customerId: String(customer._id),
        shopName: guard.ctx.shop.shopName,
        customerPhone: customer.phone,
        settledAmount: justSettledAmount,
        language: guard.ctx.shop.preferredLanguage || 'en',
      });
    }

    return NextResponse.json(
      {
        success: true,
        transaction: {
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
          createdAt: new Date(tx.createdAt).toISOString(),
        },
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
              settlementHistory: (updatedCustomer.settlementHistory || [])
                .slice(-5)
                .reverse()
                .map((s) => ({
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
    if (extractMongoDuplicateField(err) === 'clientTxId') {
      return NextResponse.json({ success: true, deduplicated: true });
    }
    console.error('[transactions POST]', err);
    return NextResponse.json({ error: 'Failed to save entry' }, { status: 500 });
  }
}
