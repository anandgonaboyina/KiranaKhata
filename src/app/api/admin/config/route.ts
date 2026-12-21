import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { getAdminConfigServer } from '@/lib/admin-config';
import { adminConfigSchema } from '@/lib/validators';
import { AdminConfig } from '@/models/AdminConfig';
import { issueFreshSessionResponse } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requireAdmin: true });
    if (!guard.ok) return guard.response;

    const config = await getAdminConfigServer();
    return NextResponse.json({ config });
  } catch (err) {
    console.error('[admin/config GET]', err);
    return NextResponse.json({ error: 'Failed to load config' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requireAdmin: true });
    if (!guard.ok) return guard.response;

    const raw = await req.json().catch(() => null);
    const parsed = adminConfigSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid config values' },
        { status: 400 }
      );
    }

    const current = await getAdminConfigServer();
    const updated = await AdminConfig.findByIdAndUpdate(
      current.id,
      {
        $set: {
          adminPhone: parsed.data.adminPhone,
          upiId: parsed.data.upiId,
          upiName: parsed.data.upiName,
          monthlyFee: parsed.data.monthlyFee,
        },
      },
      { new: true }
    );

    const payload = {
      id: String(updated?._id || current.id),
      adminPhone: updated?.adminPhone || parsed.data.adminPhone,
      upiId: updated?.upiId ?? parsed.data.upiId,
      upiName: updated?.upiName || parsed.data.upiName,
      monthlyFee: updated?.monthlyFee || parsed.data.monthlyFee,
      updatedAt: updated?.updatedAt
        ? new Date(updated.updatedAt).toISOString()
        : new Date().toISOString(),
    };

    return issueFreshSessionResponse(guard.ctx.shop, {
      success: true,
      config: payload,
    });
  } catch (err) {
    console.error('[admin/config PATCH]', err);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
