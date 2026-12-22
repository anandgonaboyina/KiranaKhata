import { Types } from 'mongoose';
import { Customer, type ICustomer } from '@/models/Customer';
import { Transaction } from '@/models/Transaction';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export interface RecalculateResult {
  customer: ICustomer | null;
  justSettledAmount: number | null;
}

/**
 * Always recalculates totalPending server-side from append-only Transaction records.
 * - Counts only transactions in the current active cycle (after Customer.lastSettledAt).
 * - When balance hits 0 (and items existed in this cycle):
 *     1) Appends { amount, settledAt } to Customer.settlementHistory (strictly capped at last 5 via $slice: -5).
 *     2) Updates Customer.lastSettledAt = now and NEVER deletes the Customer document.
 *     3) Marks those settled Transaction line items with deleteAt = now + 30 days (MongoDB TTL cleans items only).
 */
export async function recalculateCustomerBalanceWithMeta(
  customerId: string | Types.ObjectId,
  shopId: string | Types.ObjectId
): Promise<RecalculateResult> {
  const cId = typeof customerId === 'string' ? new Types.ObjectId(customerId) : customerId;
  const sId = typeof shopId === 'string' ? new Types.ObjectId(shopId) : shopId;

  const existing = await Customer.findOne({ _id: cId, shopId: sId });
  if (!existing) return { customer: null, justSettledAmount: null };

  const match: Record<string, unknown> = {
    customerId: cId,
    shopId: sId,
    deleteAt: { $exists: false },
  };
  if (existing.lastSettledAt) {
    match.createdAt = { $gt: existing.lastSettledAt };
  }

  const totals = await Transaction.aggregate<{ _id: string; total: number }>([
    { $match: match },
    { $group: { _id: '$type', total: { $sum: '$amount' } } },
  ]);

  let itemSum = 0;
  let paymentSum = 0;
  for (const row of totals) {
    if (row._id === 'item') itemSum = Math.round(row.total * 100) / 100;
    if (row._id === 'payment') paymentSum = Math.round(row.total * 100) / 100;
  }

  const rawBalance = Math.round((itemSum - paymentSum) * 100) / 100;
  const totalPending = rawBalance > 0 ? rawBalance : 0;
  const now = new Date();

  if (totalPending <= 0) {
    const settledAmount = itemSum > 0 ? itemSum : 0;
    const isFreshFullSettlement = settledAmount > 0;

    if (isFreshFullSettlement) {
      const expiresAt = new Date(now.getTime() + THIRTY_DAYS_MS);
      await Transaction.updateMany(
        {
          customerId: cId,
          shopId: sId,
          deleteAt: { $exists: false },
          createdAt: { $lte: now },
        },
        { $set: { deleteAt: expiresAt } }
      );

      const updated = await Customer.findOneAndUpdate(
        { _id: cId, shopId: sId },
        {
          $set: {
            totalPending: 0,
            status: 'paid',
            lastUpdatedAt: now,
            lastSettledAt: now,
            pendingNotifyCount: 0,
          },
          $unset: { deleteAt: 1 },
          $push: {
            settlementHistory: {
              $each: [{ amount: settledAmount, settledAt: now }],
              $slice: -5,
            },
          },
        },
        { new: true }
      );
      return { customer: updated, justSettledAmount: settledAmount };
    }

    const updated = await Customer.findOneAndUpdate(
      { _id: cId, shopId: sId },
      {
        $set: {
          totalPending: 0,
          status: 'paid',
          lastUpdatedAt: now,
        },
        $unset: { deleteAt: 1 },
      },
      { new: true }
    );
    return { customer: updated, justSettledAmount: null };
  }

  const updated = await Customer.findOneAndUpdate(
    { _id: cId, shopId: sId },
    {
      $set: {
        totalPending,
        status: 'active',
        lastUpdatedAt: now,
      },
      $unset: { deleteAt: 1 },
    },
    { new: true }
  );
  return { customer: updated, justSettledAmount: null };
}

export async function recalculateCustomerBalance(
  customerId: string | Types.ObjectId,
  shopId: string | Types.ObjectId
): Promise<ICustomer | null> {
  const { customer } = await recalculateCustomerBalanceWithMeta(customerId, shopId);
  return customer;
}
