import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { pushSubscriptionSchema } from '@/lib/validators';
import { Shop } from '@/models/Shop';

const MAX_SHOP_DEVICES = 3;

export async function POST(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requirePhone: false });
    if (!guard.ok) return guard.response;

    const raw = await req.json().catch(() => null);
    const parsed = pushSubscriptionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid push subscription' }, { status: 400 });
    }

    const { endpoint, keys } = parsed.data;
    const shop = await Shop.findById(guard.ctx.shop._id);
    if (!shop) {
      return NextResponse.json({ error: 'Shop not found' }, { status: 404 });
    }

    const filtered = (shop.pushSubscriptions || []).filter((s) => s.endpoint !== endpoint);
    filtered.push({ endpoint, keys, createdAt: new Date() });
    // Cap strictly at 3 devices per shop
    shop.pushSubscriptions = filtered.slice(-MAX_SHOP_DEVICES);
    await shop.save();

    return NextResponse.json({ success: true, deviceCount: shop.pushSubscriptions.length });
  } catch (err) {
    console.error('[push/shop POST]', err);
    return NextResponse.json({ error: 'Could not save alert settings' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requirePhone: false });
    if (!guard.ok) return guard.response;

    const raw = await req.json().catch(() => null);
    const endpoint = typeof raw?.endpoint === 'string' ? raw.endpoint : '';
    if (!endpoint) {
      return NextResponse.json({ error: 'Missing endpoint' }, { status: 400 });
    }

    await Shop.updateOne(
      { _id: guard.ctx.shop._id },
      { $pull: { pushSubscriptions: { endpoint } } }
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[push/shop DELETE]', err);
    return NextResponse.json({ error: 'Could not remove alert settings' }, { status: 500 });
  }
}
