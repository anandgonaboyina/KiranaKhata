import { NextRequest, NextResponse } from 'next/server';
import { requireShopGuard } from '@/lib/api-guards';
import {
  CLOUDINARY_FOLDERS,
  destroyCloudinaryImage,
  uploadCloudinaryImage,
} from '@/lib/cloudinary';
import { serializeShopProfile } from '@/lib/auth';

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB server safety cap

export async function POST(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requirePhone: false });
    if (!guard.ok) return guard.response;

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
    const { shop, role } = guard.ctx;

    const uploaded = await uploadCloudinaryImage({
      buffer,
      folder: CLOUDINARY_FOLDERS.shopPhotos,
      oldPublicId: shop.photoPublicId,
      oldUrl: shop.photoUrl,
    });

    shop.photoUrl = uploaded.url;
    shop.photoPublicId = uploaded.publicId;
    await shop.save();

    return NextResponse.json({
      success: true,
      photoUrl: uploaded.url,
      shop: serializeShopProfile(shop, role),
    });
  } catch (err) {
    console.error('[shop/photo POST]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not upload shop photo.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const guard = await requireShopGuard(req, { requirePhone: false });
    if (!guard.ok) return guard.response;

    const { shop, role } = guard.ctx;
    if (shop.photoPublicId || shop.photoUrl) {
      await destroyCloudinaryImage(shop.photoPublicId, shop.photoUrl);
    }

    shop.photoUrl = null;
    shop.photoPublicId = null;
    await shop.save();

    return NextResponse.json({
      success: true,
      shop: serializeShopProfile(shop, role),
    });
  } catch (err) {
    console.error('[shop/photo DELETE]', err);
    return NextResponse.json({ error: 'Could not remove shop photo.' }, { status: 500 });
  }
}
