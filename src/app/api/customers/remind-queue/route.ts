import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Customer } from '@/models/Customer';
import { Transaction } from '@/models/Transaction';

export async function GET(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requireActiveSubscription: true });
    if (!guard.ok) return guard.response;

    const shopId = guard.ctx.shop._id;
    const pendingCustomers = await Customer.find({
      shopId,
      totalPending: { $gt: 0 },
    })
      .sort({ totalPending: -1, lastUpdatedAt: -1 })
      .limit(200);

    const customerIds = pendingCustomers.map((c) => c._id);
    const transactions = await Transaction.find({
      shopId,
      customerId: { $in: customerIds },
    })
      .sort({ date: -1, createdAt: -1 })
      .limit(2000);

    const txByCustomer = new Map<string, typeof transactions>();
    for (const tx of transactions) {
      const key = String(tx.customerId);
      const list = txByCustomer.get(key) || [];
      if (list.length < 20) {
        list.push(tx);
        txByCustomer.set(key, list);
      }
    }

    return NextResponse.json({
      queue: pendingCustomers.map((c) => ({
        customer: {
          id: String(c._id),
          shopId: String(c.shopId),
          name: c.name,
          phone: c.phone,
          photoUrl: c.photoUrl || null,
          totalPending: c.totalPending,
          lastUpdatedAt: new Date(c.lastUpdatedAt).toISOString(),
          status: c.status,
          deleteAt: c.deleteAt ? new Date(c.deleteAt).toISOString() : null,
          createdAt: new Date(c.createdAt).toISOString(),
        },
        transactions: (txByCustomer.get(String(c._id)) || []).map((tx) => ({
          id: String(tx._id),
          shopId: String(tx.shopId),
          customerId: String(tx.customerId),
          clientTxId: tx.clientTxId,
          type: tx.type,
          itemName: tx.itemName,
          amount: tx.amount,
          date: new Date(tx.date).toISOString(),
          createdAt: new Date(tx.createdAt).toISOString(),
        })),
      })),
    });
  } catch (err) {
    console.error('[customers/remind-queue GET]', err);
    return NextResponse.json({ error: 'Failed to prepare remind queue' }, { status: 500 });
  }
}
