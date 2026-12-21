import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import { Customer } from '@/models/Customer';
import {
  CLOUDINARY_FOLDERS,
  destroyCloudinaryImage,
  uploadCloudinaryImage,
} from '@/lib/cloudinary';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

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

    const customer = await Customer.findOne({ _id: id, shopId: guard.ctx.shop._id });
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const formData = await req.formData().catch(() => null);
    const file = formData?.get('file');
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'Please select an image file.' }, { status: 400 });
    }
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Only image files are allowed.' }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: 'Image must be smaller than 5 MB.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadCloudinaryImage({
      buffer,
      folder: CLOUDINARY_FOLDERS.customerProfiles,
      oldPublicId: customer.photoPublicId,
      oldUrl: customer.photoUrl,
    });

    customer.photoUrl = uploaded.url;
    customer.photoPublicId = uploaded.publicId;
    customer.lastUpdatedAt = new Date();
    await customer.save();

    return NextResponse.json({
      success: true,
      photoUrl: uploaded.url,
    });
  } catch (err) {
    console.error('[customers/[id]/photo POST]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not upload customer photo.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    const customer = await Customer.findOne({ _id: id, shopId: guard.ctx.shop._id });
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    if (customer.photoPublicId || customer.photoUrl) {
      await destroyCloudinaryImage(customer.photoPublicId, customer.photoUrl);
    }

    customer.photoUrl = null;
    customer.photoPublicId = null;
    customer.lastUpdatedAt = new Date();
    await customer.save();

    return NextResponse.json({ success: true, photoUrl: null });
  } catch (err) {
    console.error('[customers/[id]/photo DELETE]', err);
    return NextResponse.json({ error: 'Could not remove customer photo.' }, { status: 500 });
  }
}
