import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { setupPhoneSchema } from '@/lib/validators';
import { Shop } from '@/models/Shop';
import { issueFreshSessionResponse } from '@/lib/auth';
import { getAdminConfigServer } from '@/lib/admin-config';
import { extractMongoDuplicateField } from '@/lib/utils';

export async function POST(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requirePhone: false });
    if (!guard.ok) return guard.response;

    const raw = await req.json().catch(() => null);
    const parsed = setupPhoneSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Enter a valid 10-digit Indian mobile number' },
        { status: 400 }
      );
    }

    const { phone } = parsed.data;
    const { shop } = guard.ctx;

    const conflict = await Shop.findOne({ phone, _id: { $ne: shop._id } });
    if (conflict) {
      return NextResponse.json(
        { error: 'This mobile number is already registered with another shop.' },
        { status: 409 }
      );
    }

    shop.phone = phone;
    shop.phoneVerified = true;
    await shop.save();

    const config = await getAdminConfigServer();
    const redirectTo = phone === config.adminPhone ? '/admin' : '/dashboard';

    return issueFreshSessionResponse(shop, {
      success: true,
      redirectTo,
    });
  } catch (err) {
    const dup = extractMongoDuplicateField(err);
    if (dup === 'phone') {
      return NextResponse.json(
        { error: 'This mobile number is already registered with another shop.' },
        { status: 409 }
      );
    }
    console.error('[setup-phone]', err);
    return NextResponse.json({ error: 'Could not save mobile number.' }, { status: 500 });
  }
}
