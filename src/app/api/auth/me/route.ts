import { NextResponse } from 'next/server';
import { getAuthenticatedShop, serializeShopProfile } from '@/lib/auth';
import { getAdminConfigServer } from '@/lib/admin-config';

export async function GET() {
  try {
    const ctx = await getAuthenticatedShop();
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = await getAdminConfigServer();

    return NextResponse.json({
      shop: serializeShopProfile(ctx.shop, ctx.role),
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
