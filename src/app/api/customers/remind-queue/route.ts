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
      deleteAt: { $exists: false },
    })
      .sort({ date: -1, createdAt: -1 })
      .limit(2000);

    const txByCustomer = new Map<string, typeof transactions>();
    for (const tx of transactions) {
      const key = String(tx.customerId);
      const list = txByCustomer.get(key) || [];
      if (list.length < 25) {
        list.push(tx);
        txByCustomer.set(key, list);
      }
    }

    return NextResponse.json({
      queue: pendingCustomers.map((c) => {
        const cutoffMs = c.lastSettledAt ? new Date(c.lastSettledAt).getTime() : 0;
        const activeTxs = (txByCustomer.get(String(c._id)) || []).filter((tx) => {
          if (!cutoffMs) return true;
          return new Date(tx.createdAt).getTime() > cutoffMs;
        });
        return {
          customer: {
            id: String(c._id),
            shopId: String(c.shopId),
            name: c.name,
            phone: c.phone,
            photoUrl: c.photoUrl || null,
            totalPending: c.totalPending,
            lastUpdatedAt: new Date(c.lastUpdatedAt).toISOString(),
            status: c.status,
            lastSettledAt: c.lastSettledAt ? new Date(c.lastSettledAt).toISOString() : null,
            settlementHistory: (c.settlementHistory || []).slice(-5).reverse().map((s) => ({
              amount: s.amount,
              settledAt: new Date(s.settledAt).toISOString(),
            })),
            createdAt: new Date(c.createdAt).toISOString(),
          },
          transactions: activeTxs.map((tx) => ({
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
            createdAt: new Date(tx.createdAt).toISOString(),
          })),
        };
      }),
    });
  } catch (err) {
    console.error('[customers/remind-queue GET]', err);
    return NextResponse.json({ error: 'Failed to prepare remind queue' }, { status: 500 });
  }
}
