import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { getAdminConfigServer } from '@/lib/admin-config';
import { Shop } from '@/models/Shop';
import { Customer } from '@/models/Customer';
import { escapeRegex } from '@/lib/validators';
import { computeDaysRemaining } from '@/lib/utils';
import { isShopExpired } from '@/lib/auth';
import type { AdminShopRow } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requireAdmin: true });
    if (!guard.ok) return guard.response;

    const config = await getAdminConfigServer();
    const q = (req.nextUrl.searchParams.get('q') || '').trim();

    // Always exclude the admin account itself from the customer shop list
    const excludeAdminClause = {
      phone: { $ne: config.adminPhone },
      email: { $not: /^admin\.\d+@kiranakhata\.local$/i },
      _id: { $ne: guard.ctx.shop._id },
    };

    const filter: Record<string, unknown> = { ...excludeAdminClause };

    if (q) {
      const safe = escapeRegex(q);
      const digits = q.replace(/\D/g, '');
      const orClauses: Record<string, unknown>[] = [
        { shopName: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
      ];
      if (digits.length >= 3) {
        orClauses.push({ phone: { $regex: escapeRegex(digits.replace(/^91/, '')) } });
      }
      filter.$or = orClauses;
    }

    const docs = await Shop.find(filter).sort({ createdAt: -1 }).limit(300);
    const shopIds = docs.map((d) => d._id);

    const customerAgg = shopIds.length
      ? await Customer.aggregate<{
          _id: unknown;
          customerCount: number;
          pendingCustomerCount: number;
          totalPendingAmount: number;
        }>([
          { $match: { shopId: { $in: shopIds } } },
          {
            $group: {
              _id: '$shopId',
              customerCount: { $sum: 1 },
              pendingCustomerCount: {
                $sum: { $cond: [{ $gt: ['$totalPending', 0] }, 1, 0] },
              },
              totalPendingAmount: { $sum: '$totalPending' },
            },
          },
        ])
      : [];

    const statsByShopId = new Map<
      string,
      { customerCount: number; pendingCustomerCount: number; totalPendingAmount: number }
    >();
    for (const row of customerAgg) {
      statsByShopId.set(String(row._id), {
        customerCount: row.customerCount || 0,
        pendingCustomerCount: row.pendingCustomerCount || 0,
        totalPendingAmount: Math.round((row.totalPendingAmount || 0) * 100) / 100,
      });
    }

    const shops: AdminShopRow[] = docs.map((s) => {
      const expired = isShopExpired(s);
      const expiresAtIso = s.subscriptionExpiresAt
        ? new Date(s.subscriptionExpiresAt).toISOString()
        : new Date(0).toISOString();
      const stats = statsByShopId.get(String(s._id)) || {
        customerCount: 0,
        pendingCustomerCount: 0,
        totalPendingAmount: 0,
      };

      return {
        id: String(s._id),
        shopName: s.shopName,
        email: s.email,
        phone: s.phone || null,
        preferredLanguage: s.preferredLanguage || 'en',
        emailVerified: Boolean(s.emailVerified),
        phoneVerified: Boolean(s.phoneVerified),
        subscriptionStatus: s.subscriptionStatus,
        effectiveStatus: expired ? 'expired' : s.subscriptionStatus,
        subscriptionExpiresAt: expiresAtIso,
        daysRemaining: computeDaysRemaining(expiresAtIso),
        isExpired: expired,
        lastPaidAt: s.lastPaidAt ? new Date(s.lastPaidAt).toISOString() : null,
        lastPaidAmount: typeof s.lastPaidAmount === 'number' ? s.lastPaidAmount : null,
        paymentHistoryCount: (s.paymentHistory || []).length,
        customerCount: stats.customerCount,
        pendingCustomerCount: stats.pendingCustomerCount,
        totalPendingAmount: stats.totalPendingAmount,
        createdAt: s.createdAt ? new Date(s.createdAt).toISOString() : new Date().toISOString(),
      };
    });

    return NextResponse.json({ shops });
  } catch (err) {
    console.error('[admin/shops GET]', err);
    return NextResponse.json({ error: 'Failed to load shops' }, { status: 500 });
  }
}
