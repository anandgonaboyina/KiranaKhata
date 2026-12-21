import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Shop } from '@/models/Shop';
import { loginSchema, normalizeEmail, normalizeIndianPhone, isValidIndianPhone } from '@/lib/validators';
import { issueFreshSessionResponse } from '@/lib/auth';
import { getAdminConfigServer, ensureDefaultAdminExists } from '@/lib/admin-config';

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Enter your email/phone and password' },
        { status: 400 }
      );
    }

    const { identifier, password } = parsed.data;
    await connectDB();

    const isEmail = identifier.includes('@');
    let shop = null;

    if (isEmail) {
      shop = await Shop.findOne({ email: normalizeEmail(identifier) }).select('+passwordHash');
    } else if (isValidIndianPhone(identifier)) {
      const phone = normalizeIndianPhone(identifier);
      shop = await Shop.findOne({ phone }).select('+passwordHash');
      if (!shop) {
        shop = await ensureDefaultAdminExists(phone);
      }
    } else {
      return NextResponse.json(
        { error: 'Enter a valid email address or 10-digit Indian mobile number.' },
        { status: 400 }
      );
    }

    if (!shop) {
      return NextResponse.json({ error: 'Invalid credentials. Please check and try again.' }, { status: 401 });
    }

    const match = await bcrypt.compare(password, shop.passwordHash);
    if (!match) {
      return NextResponse.json({ error: 'Invalid credentials. Please check and try again.' }, { status: 401 });
    }

    if (!shop.emailVerified) {
      return NextResponse.json(
        {
          error: 'Please verify your email first.',
          code: 'EMAIL_NOT_VERIFIED',
          email: shop.email,
        },
        { status: 403 }
      );
    }

    const phoneVerified = Boolean(shop.phoneVerified && shop.phone);
    const config = await getAdminConfigServer();
    const isAdmin = phoneVerified && shop.phone === config.adminPhone;

    const redirectTo = !phoneVerified ? '/setup-phone' : isAdmin ? '/admin' : '/dashboard';

    return issueFreshSessionResponse(shop, {
      success: true,
      redirectTo,
    });
  } catch (err) {
    console.error('[login]', err);
    return NextResponse.json({ error: 'Login failed. Please try again.' }, { status: 500 });
  }
}
