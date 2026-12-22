import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { Customer } from '@/models/Customer';
import { phoneSchema, pushSubscriptionSchema } from '@/lib/validators';

const MAX_CUSTOMER_DEVICES = 2;

const customerPushBodySchema = z.object({
  customerId: z.string().refine((v) => Types.ObjectId.isValid(v), 'Invalid customer ID'),
  phone: phoneSchema,
  subscription: pushSubscriptionSchema,
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = customerPushBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid alert subscription' }, { status: 400 });
    }

    await connectDB();
    const customer = await Customer.findOne({
      _id: parsed.data.customerId,
      phone: parsed.data.phone,
    });
    if (!customer) {
      return NextResponse.json({ error: 'Customer account not found' }, { status: 404 });
    }

    const { endpoint, keys } = parsed.data.subscription;
    const filtered = (customer.pushSubscriptions || []).filter((s) => s.endpoint !== endpoint);
    filtered.push({ endpoint, keys, createdAt: new Date() });
    // Cap strictly at 2 devices per customer
    customer.pushSubscriptions = filtered.slice(-MAX_CUSTOMER_DEVICES);
    await customer.save();

    return NextResponse.json({
      success: true,
      deviceCount: customer.pushSubscriptions.length,
    });
  } catch (err) {
    console.error('[push/customer POST]', err);
    return NextResponse.json({ error: 'Could not enable bill alerts' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const customerId = typeof raw?.customerId === 'string' ? raw.customerId : '';
    const endpoint = typeof raw?.endpoint === 'string' ? raw.endpoint : '';
    if (!Types.ObjectId.isValid(customerId) || !endpoint) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    await connectDB();
    await Customer.updateOne(
      { _id: customerId },
      { $pull: { pushSubscriptions: { endpoint } } }
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[push/customer DELETE]', err);
    return NextResponse.json({ error: 'Could not disable bill alerts' }, { status: 500 });
  }
}
