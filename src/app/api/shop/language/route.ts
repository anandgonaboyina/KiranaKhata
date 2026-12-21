import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { updateLanguageSchema } from '@/lib/validators';
import { serializeShopProfile } from '@/lib/auth';

export async function PATCH(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requirePhone: false });
    if (!guard.ok) return guard.response;

    const raw = await req.json().catch(() => null);
    const parsed = updateLanguageSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid language selection' }, { status: 400 });
    }

    const { shop, role } = guard.ctx;
    shop.preferredLanguage = parsed.data.preferredLanguage;
    await shop.save();

    return NextResponse.json({
      success: true,
      shop: serializeShopProfile(shop, role),
    });
  } catch (err) {
    console.error('[shop/language]', err);
    return NextResponse.json({ error: 'Could not update language' }, { status: 500 });
  }
}
