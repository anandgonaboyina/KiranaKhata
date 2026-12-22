import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Customer } from '@/models/Customer';
import { Shop } from '@/models/Shop';
import { Transaction } from '@/models/Transaction';
import { isValidIndianPhone, normalizeIndianPhone } from '@/lib/validators';
import { getWeekdayName } from '@/lib/utils';
import type { PublicCustomerShopBalance } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const rawPhone = req.nextUrl.searchParams.get('phone') || '';
    const phone = normalizeIndianPhone(rawPhone);

    if (!isValidIndianPhone(phone)) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian mobile number.' },
        { status: 400 }
      );
    }

    await connectDB();

    const customerDocs = await Customer.find({ phone })
      .sort({ totalPending: -1, lastUpdatedAt: -1 })
      .limit(25)
      .select('shopId name phone photoUrl totalPending status lastUpdatedAt lastSettledAt settlementHistory');

    if (customerDocs.length === 0) {
      return NextResponse.json({
        phone,
        records: [] as PublicCustomerShopBalance[],
      });
    }

    const shopIds = customerDocs.map((c) => c.shopId);
    const customerIds = customerDocs.map((c) => c._id);

    const [shops, transactions] = await Promise.all([
      Shop.find({ _id: { $in: shopIds } }).select('shopName phone photoUrl qrCodeUrl preferredLanguage'),
      Transaction.find({ customerId: { $in: customerIds }, deleteAt: { $exists: false } })
        .sort({ date: -1, createdAt: -1 })
        .limit(500)
        .select('customerId type itemName quantity unitPrice amount date weekday isPaid createdAt'),
    ]);

    const shopMap = new Map<
      string,
      {
        shopName: string;
        shopPhone: string | null;
        shopPhotoUrl: string | null;
        shopQrCodeUrl: string | null;
        preferredLanguage: PublicCustomerShopBalance['shopLanguage'];
      }
    >();
    for (const s of shops) {
      shopMap.set(String(s._id), {
        shopName: s.shopName,
        shopPhone: s.phone || null,
        shopPhotoUrl: s.photoUrl || null,
        shopQrCodeUrl: s.qrCodeUrl || null,
        preferredLanguage: s.preferredLanguage || 'en',
      });
    }

    const txByCustomer = new Map<string, PublicCustomerShopBalance['transactions']>();
    for (const tx of transactions) {
      const key = String(tx.customerId);
      const list = txByCustomer.get(key) || [];
      if (list.length < 40) {
        list.push({
          id: String(tx._id),
          type: tx.type,
          itemName: tx.itemName,
          quantity: tx.quantity ?? 1,
          unitPrice: tx.unitPrice ?? undefined,
          amount: tx.amount,
          date: new Date(tx.date).toISOString(),
          weekday: tx.weekday || getWeekdayName(tx.date),
          isPaid: Boolean(tx.isPaid),
        });
        txByCustomer.set(key, list);
      }
    }

    const records: PublicCustomerShopBalance[] = customerDocs.map((c) => {
      const sInfo = shopMap.get(String(c.shopId)) || {
        shopName: 'Kirana Shop',
        shopPhone: null,
        shopPhotoUrl: null,
        shopQrCodeUrl: null,
        preferredLanguage: 'en' as const,
      };
      return {
        shopId: String(c.shopId),
        shopName: sInfo.shopName,
        shopPhone: sInfo.shopPhone,
        shopPhotoUrl: sInfo.shopPhotoUrl,
        shopQrCodeUrl: sInfo.shopQrCodeUrl,
        shopLanguage: sInfo.preferredLanguage,
        customerId: String(c._id),
        customerName: c.name,
        customerPhotoUrl: c.photoUrl || null,
        totalPending: Math.round((c.totalPending || 0) * 100) / 100,
        status: c.status,
        lastUpdatedAt: c.lastUpdatedAt
          ? new Date(c.lastUpdatedAt).toISOString()
          : new Date().toISOString(),
        lastSettledAt: c.lastSettledAt ? new Date(c.lastSettledAt).toISOString() : null,
        settlementHistory: (c.settlementHistory || []).slice(-5).reverse().map((s) => ({
          amount: s.amount,
          settledAt: new Date(s.settledAt).toISOString(),
        })),
        transactions: txByCustomer.get(String(c._id)) || [],
      };
    });

    return NextResponse.json({
      phone,
      records,
    });
  } catch (err) {
    console.error('[public/customer-balance GET]', err);
    return NextResponse.json(
      { error: 'Could not check balance right now. Please try again.' },
      { status: 500 }
    );
  }
}
