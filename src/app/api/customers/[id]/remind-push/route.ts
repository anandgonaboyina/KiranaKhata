import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { sendCustomerGentleReminderPush } from '@/lib/web-push';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireShopGuard(req, { requireActiveSubscription: true });
    if (!guard.ok) return guard.response;

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
    }

    const result = await sendCustomerGentleReminderPush({
      customerId: id,
      shopId: String(guard.ctx.shop._id),
      shopName: guard.ctx.shop.shopName,
      language: guard.ctx.shop.preferredLanguage || 'en',
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'Could not send reminder alert' },
        { status: result.cooldownHoursLeft ? 429 : 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[customers/[id]/remind-push POST]', err);
    return NextResponse.json({ error: 'Failed to send alert' }, { status: 500 });
  }
}
