import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import {
  CLOUDINARY_FOLDERS,
  destroyCloudinaryImage,
  uploadCloudinaryImage,
} from '@/lib/cloudinary';
import { serializeShopProfile } from '@/lib/auth';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requirePhone: false });
    if (!guard.ok) return guard.response;

    const formData = await req.formData().catch(() => null);
    const file = formData?.get('file');
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'Please select a QR code image.' }, { status: 400 });
    }
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Only image files are allowed.' }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: 'Image must be smaller than 5 MB.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { shop, role } = guard.ctx;

    const uploaded = await uploadCloudinaryImage({
      buffer,
      folder: CLOUDINARY_FOLDERS.shopQrCodes,
      oldPublicId: shop.qrCodePublicId,
      oldUrl: shop.qrCodeUrl,
    });

    shop.qrCodeUrl = uploaded.url;
    shop.qrCodePublicId = uploaded.publicId;
    await shop.save();

    return NextResponse.json({
      success: true,
      qrCodeUrl: uploaded.url,
      shop: serializeShopProfile(shop, role),
    });
  } catch (err) {
    console.error('[shop/qr-code POST]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not upload QR code.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requirePhone: false });
    if (!guard.ok) return guard.response;

    const { shop, role } = guard.ctx;
    if (shop.qrCodePublicId || shop.qrCodeUrl) {
      await destroyCloudinaryImage(shop.qrCodePublicId, shop.qrCodeUrl);
    }

    shop.qrCodeUrl = null;
    shop.qrCodePublicId = null;
    await shop.save();

    return NextResponse.json({
      success: true,
      shop: serializeShopProfile(shop, role),
    });
  } catch (err) {
    console.error('[shop/qr-code DELETE]', err);
    return NextResponse.json({ error: 'Could not remove QR code.' }, { status: 500 });
  }
}
