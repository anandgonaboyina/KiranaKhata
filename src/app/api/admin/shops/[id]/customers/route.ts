import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Shop } from '@/models/Shop';
import { Customer } from '@/models/Customer';
import type { AdminShopCustomerPeek } from '@/types';

export async function GET(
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

    const shop = await Shop.findById(id).select('shopName phone email');
    if (!shop) {
      return NextResponse.json({ error: 'Shop not found' }, { status: 404 });
    }

    const docs = await Customer.find({ shopId: shop._id })
      .sort({ totalPending: -1, lastUpdatedAt: -1 })
      .limit(200)
      .select('name phone totalPending status lastUpdatedAt');

    const customers: AdminShopCustomerPeek[] = docs.map((c) => ({
      id: String(c._id),
      name: c.name,
      phone: c.phone,
      totalPending: Math.round((c.totalPending || 0) * 100) / 100,
      status: c.status,
      lastUpdatedAt: c.lastUpdatedAt
        ? new Date(c.lastUpdatedAt).toISOString()
        : new Date().toISOString(),
    }));

    const totalPending = Math.round(
      customers.reduce((acc, c) => acc + c.totalPending, 0) * 100
    ) / 100;

    return NextResponse.json({
      shop: {
        id: String(shop._id),
        shopName: shop.shopName,
        phone: shop.phone || null,
      },
      summary: {
        customerCount: customers.length,
        pendingCount: customers.filter((c) => c.totalPending > 0).length,
        totalPending,
      },
      customers,
    });
  } catch (err) {
    console.error('[admin/shops/[id]/customers GET]', err);
    return NextResponse.json({ error: 'Failed to load customers' }, { status: 500 });
  }
}
