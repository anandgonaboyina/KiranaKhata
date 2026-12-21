import { Types } from 'mongoose';
import { Customer, type ICustomer } from '@/models/Customer';
import { Transaction } from '@/models/Transaction';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Always recalculates totalPending server-side from append-only Transaction records.
 * Zero balance never deletes instantly: sets status='paid' and deleteAt = now + 30 days.
 * Adding credit again resets status='active' and unsets deleteAt.
 */
export async function recalculateCustomerBalance(
  customerId: string | Types.ObjectId,
  shopId: string | Types.ObjectId
): Promise<ICustomer | null> {
  const cId = typeof customerId === 'string' ? new Types.ObjectId(customerId) : customerId;
  const sId = typeof shopId === 'string' ? new Types.ObjectId(shopId) : shopId;

  const totals = await Transaction.aggregate<{ _id: string; total: number }>([
    { $match: { customerId: cId, shopId: sId } },
    { $group: { _id: '$type', total: { $sum: '$amount' } } },
  ]);

  let itemSum = 0;
  let paymentSum = 0;
  for (const row of totals) {
    if (row._id === 'item') itemSum = row.total;
    if (row._id === 'payment') paymentSum = row.total;
  }

  const rawBalance = Math.round((itemSum - paymentSum) * 100) / 100;
  const totalPending = rawBalance > 0 ? rawBalance : 0;
  const now = new Date();

  if (totalPending <= 0) {
    return Customer.findOneAndUpdate(
      { _id: cId, shopId: sId },
      {
        $set: {
          totalPending: 0,
          status: 'paid',
          lastUpdatedAt: now,
          deleteAt: new Date(now.getTime() + THIRTY_DAYS_MS),
        },
      },
      { new: true }
    );
  }

  return Customer.findOneAndUpdate(
    { _id: cId, shopId: sId },
    {
      $set: {
        totalPending,
        status: 'active',
        lastUpdatedAt: now,
      },
      $unset: {
        deleteAt: 1,
      },
    },
    { new: true }
  );
}
