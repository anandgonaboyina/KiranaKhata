import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Shop } from '@/models/Shop';
import { resetPasswordSchema } from '@/lib/validators';
import { clearSessionCookie } from '@/lib/auth';

const MAX_OTP_ATTEMPTS = 5;

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid reset details' },
        { status: 400 }
      );
    }

    const { email, otp, newPassword } = parsed.data;
    await connectDB();

    const shop = await Shop.findOne({ email }).select('+otpHash +passwordHash');
    if (!shop || !shop.otpHash || !shop.otpExpiresAt || shop.otpPurpose !== 'reset_password') {
      return NextResponse.json(
        { error: 'Invalid or expired reset code. Please request a new one.' },
        { status: 400 }
      );
    }

    if (shop.otpAttempts >= MAX_OTP_ATTEMPTS) {
      shop.otpHash = undefined;
      shop.otpExpiresAt = null;
      shop.otpPurpose = null;
      await shop.save();
      return NextResponse.json(
        { error: 'Too many wrong attempts. Please request a new reset code.' },
        { status: 429 }
      );
    }

    if (Date.now() > new Date(shop.otpExpiresAt).getTime()) {
      return NextResponse.json(
        { error: 'Reset code expired. Please request a new one.' },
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
              : 'Too many wrong attempts. Please request a new reset code.',
        },
        { status: 400 }
      );
    }

    shop.passwordHash = await bcrypt.hash(newPassword, 10);
    shop.emailVerified = true;
    // Immediately invalidate every existing JWT session across all devices
    shop.sessionVersion = (shop.sessionVersion || 1) + 1;
    shop.otpHash = undefined;
    shop.otpExpiresAt = null;
    shop.otpAttempts = 0;
    shop.otpPurpose = null;
    await shop.save();

    const response = NextResponse.json({
      success: true,
      message: 'Password updated! Please log in with your new password.',
    });
    clearSessionCookie(response);
    return response;
  } catch (err) {
    console.error('[reset-password]', err);
    return NextResponse.json({ error: 'Could not reset password.' }, { status: 500 });
  }
}
