import { v2 as cloudinary } from 'cloudinary';

let configured = false;

function ensureConfigured(): boolean {
  const rawUrl = (process.env.CLOUDINARY_URL || '').trim().replace(/^["']|["']$/g, '');
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim().replace(/^["']|["']$/g, '');
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim().replace(/^["']|["']$/g, '');
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim().replace(/^["']|["']$/g, '');

  if (cloudName && apiKey && apiSecret) {
    if (!configured) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
      configured = true;
    }
    return true;
  }

  if (!rawUrl) return false;

  if (!configured) {
    try {
      const parsed = new URL(rawUrl);
      cloudinary.config({
        cloud_name: parsed.hostname,
        api_key: decodeURIComponent(parsed.username),
        api_secret: decodeURIComponent(parsed.password),
        secure: true,
      });
      configured = true;
    } catch {
      cloudinary.config({ url: rawUrl, secure: true });
      configured = true;
    }
  }
  return true;
}

export const CLOUDINARY_FOLDERS = {
  customerProfiles: 'kirana_khata/customer_profiles',
  shopPhotos: 'kirana_khata/shop_photos',
  shopQrCodes: 'kirana_khata/shop_qr_codes',
} as const;

export function extractCloudinaryPublicId(url?: string | null): string | null {
  if (!url || !url.includes('res.cloudinary.com')) return null;
  try {
    const cleanUrl = url.split('?')[0];
    const parts = cleanUrl.split('/');
    const uploadIdx = parts.indexOf('upload');
    if (uploadIdx === -1) return null;
    const pathParts = parts.slice(uploadIdx + 1);
    if (pathParts[0] && /^v\d+$/.test(pathParts[0])) {
      pathParts.shift();
    }
    const joined = pathParts.join('/');
    const lastDot = joined.lastIndexOf('.');
    return lastDot > 0 ? joined.slice(0, lastDot) : joined;
  } catch {
    return null;
  }
}

export async function destroyCloudinaryImage(
  publicId?: string | null,
  fallbackUrl?: string | null
): Promise<void> {
  if (!ensureConfigured()) return;
  const resolvedId = publicId || extractCloudinaryPublicId(fallbackUrl);
  if (!resolvedId) return;

  try {
    await cloudinary.uploader.destroy(resolvedId, { resource_type: 'image' });
  } catch (err) {
    console.warn(`[cloudinary] Failed to delete ${resolvedId}:`, err);
  }
}

export async function uploadCloudinaryImage(params: {
  buffer: Buffer;
  folder: string;
  oldPublicId?: string | null;
  oldUrl?: string | null;
}): Promise<{ url: string; publicId: string }> {
  if (!ensureConfigured()) {
    throw new Error(
      'Image storage is not configured on the server. Add CLOUDINARY_URL in .env / Vercel Environment Variables and restart the server.'
    );
  }

  // Always clean up old photo before replacing so no stray assets remain
  if (params.oldPublicId || params.oldUrl) {
    await destroyCloudinaryImage(params.oldPublicId, params.oldUrl);
  }

  const result = await new Promise<{ secure_url: string; public_id: string }>(
    (resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: params.folder,
          resource_type: 'image',
          transformation: [
            { width: 960, height: 960, crop: 'limit' },
            { quality: 'auto:good', fetch_format: 'auto' },
          ],
        },
        (err, res) => {
          if (err || !res) {
            reject(err || new Error('Cloudinary upload failed'));
          } else {
            resolve({
              secure_url: res.secure_url,
              public_id: res.public_id,
            });
          }
        }
      );
      stream.end(params.buffer);
    }
  );

  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}
