import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Shop } from '@/models/Shop';
import { adminShopActionSchema } from '@/lib/validators';
import { getAdminConfigServer } from '@/lib/admin-config';
import { computeDaysRemaining } from '@/lib/utils';
import { isShopExpired } from '@/lib/auth';
import { sendShopPush } from '@/lib/web-push';

const DAY_MS = 24 * 60 * 60 * 1000;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireShopGuard(req, { requireAdmin: true });
    if (!guard.ok) return guard.response;

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid shop ID' }, { status: 400 });
    }

    const raw = await req.json().catch(() => null);
    const parsed = adminShopActionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid action' },
        { status: 400 }
      );
    }

    const shop = await Shop.findById(id);
    if (!shop) {
      return NextResponse.json({ error: 'Shop not found' }, { status: 404 });
    }

    const config = await getAdminConfigServer();
    if (
      String(shop._id) === String(guard.ctx.shop._id) ||
      (shop.phone && shop.phone === config.adminPhone)
    ) {
      return NextResponse.json(
        { error: 'Admin account cannot be expired or modified here.' },
        { status: 400 }
      );
    }

    const now = new Date();
    const action = parsed.data;

    if (action.action === 'mark_paid' || action.action === 'extend_days') {
      const daysToAdd = action.days || 30;
      const currentExpiry = shop.subscriptionExpiresAt ? new Date(shop.subscriptionExpiresAt).getTime() : 0;
      // Early renewals stack onto existing expiry if still active; otherwise start from now.
      const baseTime =
        shop.subscriptionStatus !== 'expired' && currentExpiry > now.getTime()
          ? currentExpiry
          : now.getTime();
      const newExpiry = new Date(baseTime + daysToAdd * DAY_MS);
      const amountPaid =
        typeof action.amount === 'number'
          ? action.amount
          : action.action === 'mark_paid'
            ? config.monthlyFee
            : 0;

      shop.subscriptionStatus = 'active';
      shop.subscriptionExpiresAt = newExpiry;

      if (amountPaid > 0 || action.action === 'mark_paid') {
        shop.lastPaidAt = now;
        shop.lastPaidAmount = amountPaid;
      }

      const history = [...(shop.paymentHistory || [])];
      history.push({
        paidAt: now,
        amount: amountPaid,
        daysAdded: daysToAdd,
        notedBy: guard.ctx.shop.phone || guard.ctx.shop.email,
      });
      // Keep capped at last 12 entries
      shop.paymentHistory = history.slice(-12);
    } else if (action.action === 'expire') {
      shop.subscriptionStatus = 'expired';
      shop.subscriptionExpiresAt = new Date(now.getTime() - 1000);
    }

    await shop.save();

    if (action.action === 'mark_paid' || action.action === 'extend_days') {
      const daysAdded = action.days || 30;
      void sendShopPush(String(shop._id), {
        title: 'KiranaKhata Plan Updated',
        body: `Your shop plan has been extended by +${daysAdded} days. Thank you!`,
        url: '/subscription',
        tag: `kk-plan-${String(shop._id)}`,
        renotify: true,
      });
    }

    const expired = isShopExpired(shop);
    const expiresAtIso = new Date(shop.subscriptionExpiresAt).toISOString();

    return NextResponse.json({
      success: true,
      shop: {
        id: String(shop._id),
        shopName: shop.shopName,
        email: shop.email,
        phone: shop.phone || null,
        preferredLanguage: shop.preferredLanguage || 'en',
        emailVerified: Boolean(shop.emailVerified),
        phoneVerified: Boolean(shop.phoneVerified),
        subscriptionStatus: shop.subscriptionStatus,
        effectiveStatus: expired ? 'expired' : shop.subscriptionStatus,
        subscriptionExpiresAt: expiresAtIso,
        daysRemaining: computeDaysRemaining(expiresAtIso),
        isExpired: expired,
        lastPaidAt: shop.lastPaidAt ? new Date(shop.lastPaidAt).toISOString() : null,
        lastPaidAmount: typeof shop.lastPaidAmount === 'number' ? shop.lastPaidAmount : null,
        paymentHistoryCount: (shop.paymentHistory || []).length,
        createdAt: new Date(shop.createdAt).toISOString(),
      },
    });
  } catch (err) {
    console.error('[admin/shops PATCH]', err);
    return NextResponse.json({ error: 'Failed to update shop subscription' }, { status: 500 });
  }
}
