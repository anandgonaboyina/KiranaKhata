import { NextResponse } from 'next/server';
import { getAuthenticatedShop, serializeShopProfile } from '@/lib/auth';
import { getAdminConfigServer } from '@/lib/admin-config';
import { sendShopPush } from '@/lib/web-push';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export async function GET() {
  try {
    const ctx = await getAuthenticatedShop();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = await getAdminConfigServer();
    const profile = serializeShopProfile(ctx.shop, ctx.role);

    // Gentle pre-expiry push (at most once per 24h when <= 3 days remaining)
    if (
      ctx.role !== 'admin' &&
      !profile.isExpired &&
      profile.daysRemaining <= 3 &&
      profile.daysRemaining >= 0 &&
      ctx.shop.pushSubscriptions?.length
    ) {
      const last = ctx.shop.lastExpiryPushAt
        ? new Date(ctx.shop.lastExpiryPushAt).getTime()
        : 0;
      if (Date.now() - last > ONE_DAY_MS) {
        ctx.shop.lastExpiryPushAt = new Date();
        void ctx.shop.save();
        void sendShopPush(String(ctx.shop._id), {
          title: 'KiranaKhata Renewal Reminder',
          body: `Your plan expires in ${Math.max(1, profile.daysRemaining)} day(s). Renew (₹${config.monthlyFee}/mo) to avoid interruption.`,
          url: '/subscription',
          tag: `kk-expiry-${String(ctx.shop._id)}`,
          renotify: false,
        });
      }
    }

    return NextResponse.json({
      shop: profile,
      billing: {
        adminPhone: config.adminPhone,
        upiId: config.upiId,
        upiName: config.upiName,
        monthlyFee: config.monthlyFee,
      },
    });
  } catch (err) {
    console.error('[auth/me]', err);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}
