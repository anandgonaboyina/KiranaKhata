import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { getAdminConfigServer } from '@/lib/admin-config';

export async function GET(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requirePhone: false });
    if (!guard.ok) return guard.response;

    const config = await getAdminConfigServer();
    return NextResponse.json({
      adminPhone: config.adminPhone,
      upiId: config.upiId,
      upiName: config.upiName,
      monthlyFee: config.monthlyFee,
      updatedAt: config.updatedAt,
    });
  } catch (err) {
    console.error('[billing/info]', err);
    return NextResponse.json({ error: 'Failed to load payment details' }, { status: 500 });
  }
}
