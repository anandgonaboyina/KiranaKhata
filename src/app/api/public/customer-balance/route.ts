import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Customer } from '@/models/Customer';
import { Shop } from '@/models/Shop';
import { Transaction } from '@/models/Transaction';
import { isValidIndianPhone, normalizeIndianPhone } from '@/lib/validators';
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
      .select('shopId name phone totalPending status lastUpdatedAt deleteAt');

    if (customerDocs.length === 0) {
      return NextResponse.json({
        phone,
        records: [] as PublicCustomerShopBalance[],
      });
    }

    const shopIds = customerDocs.map((c) => c.shopId);
    const customerIds = customerDocs.map((c) => c._id);

    const [shops, transactions] = await Promise.all([
      Shop.find({ _id: { $in: shopIds } }).select('shopName preferredLanguage'),
      Transaction.find({ customerId: { $in: customerIds } })
        .sort({ date: -1, createdAt: -1 })
        .limit(500)
        .select('customerId type itemName amount date isPaid'),
    ]);

    const shopMap = new Map<string, { shopName: string; preferredLanguage: PublicCustomerShopBalance['shopLanguage'] }>();
    for (const s of shops) {
      shopMap.set(String(s._id), {
        shopName: s.shopName,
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
          amount: tx.amount,
          date: new Date(tx.date).toISOString(),
          isPaid: Boolean(tx.isPaid),
        });
        txByCustomer.set(key, list);
      }
    }

    const records: PublicCustomerShopBalance[] = customerDocs.map((c) => {
      const sInfo = shopMap.get(String(c.shopId)) || {
        shopName: 'Kirana Shop',
        preferredLanguage: 'en' as const,
      };
      return {
        shopId: String(c.shopId),
        shopName: sInfo.shopName,
        shopLanguage: sInfo.preferredLanguage,
        customerName: c.name,
        totalPending: Math.round((c.totalPending || 0) * 100) / 100,
        status: c.status,
        lastUpdatedAt: c.lastUpdatedAt
          ? new Date(c.lastUpdatedAt).toISOString()
          : new Date().toISOString(),
        deleteAt: c.deleteAt ? new Date(c.deleteAt).toISOString() : null,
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
