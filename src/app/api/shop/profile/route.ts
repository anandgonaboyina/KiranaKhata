import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { updateShopProfileSchema } from '@/lib/validators';
import { Shop } from '@/models/Shop';
import { issueFreshSessionResponse } from '@/lib/auth';
import { extractMongoDuplicateField } from '@/lib/utils';

export async function PATCH(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requirePhone: false });
    if (!guard.ok) return guard.response;

    const raw = await req.json().catch(() => null);
    const parsed = updateShopProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid profile details' },
        { status: 400 }
      );
    }

    const { shop } = guard.ctx;
    const { shopName, phone, preferredLanguage } = parsed.data;

    if (phone !== shop.phone) {
      const conflict = await Shop.findOne({ phone, _id: { $ne: shop._id } });
      if (conflict) {
        return NextResponse.json(
          { error: 'This mobile number is already linked to another shop.' },
          { status: 409 }
        );
      }
      shop.phone = phone;
      shop.phoneVerified = true;
    }

    shop.shopName = shopName;
    if (preferredLanguage) {
      shop.preferredLanguage = preferredLanguage;
    }

    await shop.save();

    return issueFreshSessionResponse(shop, {
      success: true,
      message: 'Shop profile updated.',
    });
  } catch (err) {
    if (extractMongoDuplicateField(err) === 'phone') {
      return NextResponse.json(
        { error: 'This mobile number is already linked to another shop.' },
        { status: 409 }
      );
    }
    console.error('[shop/profile PATCH]', err);
    return NextResponse.json({ error: 'Could not update shop profile.' }, { status: 500 });
  }
}
