import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Shop } from '@/models/Shop';
import { verifyOtpSchema } from '@/lib/validators';
import { issueFreshSessionResponse } from '@/lib/auth';

const MAX_OTP_ATTEMPTS = 5;

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = verifyOtpSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid verification code' },
        { status: 400 }
      );
    }

    const { email, otp } = parsed.data;
    await connectDB();

    const shop = await Shop.findOne({ email }).select('+otpHash');
    if (!shop) {
      return NextResponse.json(
        { error: 'No account found for this email.' },
        { status: 404 }
      );
    }

    if (shop.emailVerified) {
      return issueFreshSessionResponse(shop, {
        success: true,
        alreadyVerified: true,
        nextStep: shop.phoneVerified && shop.phone ? '/dashboard' : '/setup-phone',
      });
    }

    if (!shop.otpHash || !shop.otpExpiresAt || shop.otpPurpose !== 'verify_email') {
      return NextResponse.json(
        { error: 'No active OTP found. Please request a new code.' },
        { status: 400 }
      );
    }

    if (shop.otpAttempts >= MAX_OTP_ATTEMPTS) {
      shop.otpHash = undefined;
      shop.otpExpiresAt = null;
      shop.otpPurpose = null;
      await shop.save();
      return NextResponse.json(
        { error: 'Too many wrong attempts. Please request a new OTP.' },
        { status: 429 }
      );
    }

    if (Date.now() > new Date(shop.otpExpiresAt).getTime()) {
      return NextResponse.json(
        { error: 'Code expired. Please request a new OTP.' },
        { status: 400 }
      );
    }

    const valid = await bcrypt.compare(otp, shop.otpHash);
    if (!valid) {
      shop.otpAttempts = (shop.otpAttempts || 0) + 1;
      const remaining = MAX_OTP_ATTEMPTS - shop.otpAttempts;
      if (remaining <= 0) {
        shop.otpHash = undefined;
        shop.otpExpiresAt = null;
        shop.otpPurpose = null;
      }
      await shop.save();
      return NextResponse.json(
        {
          error:
            remaining > 0
              ? `Incorrect code. ${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} left.`
              : 'Too many wrong attempts. Please request a new OTP.',
        },
        { status: 400 }
      );
    }

    shop.emailVerified = true;
    shop.otpHash = undefined;
    shop.otpExpiresAt = null;
    shop.otpAttempts = 0;
    shop.otpPurpose = null;
    await shop.save();

    return issueFreshSessionResponse(shop, {
      success: true,
      nextStep: shop.phoneVerified && shop.phone ? '/dashboard' : '/setup-phone',
    });
  } catch (err) {
    console.error('[verify-otp]', err);
    return NextResponse.json({ error: 'Verification failed. Please try again.' }, { status: 500 });
  }
}
