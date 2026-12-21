import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Shop } from '@/models/Shop';
import { resendOtpSchema } from '@/lib/validators';
import { sendOtpEmail } from '@/lib/mailer';

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = resendOtpSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid request' },
        { status: 400 }
      );
    }

    const { email, purpose } = parsed.data;
    await connectDB();

    const shop = await Shop.findOne({ email }).select('+otpHash');
    if (!shop) {
      // Avoid leaking account existence for password resets
      if (purpose === 'reset_password') {
        return NextResponse.json({
          success: true,
          message: 'If this email is registered, a new code has been sent.',
        });
      }
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }

    if (purpose === 'verify_email' && shop.emailVerified) {
      return NextResponse.json(
        { error: 'Email is already verified. Please log in.' },
        { status: 400 }
      );
    }

    if (
      shop.otpLastSentAt &&
      Date.now() - new Date(shop.otpLastSentAt).getTime() < OTP_COOLDOWN_MS
    ) {
      const waitSecs = Math.ceil(
        (OTP_COOLDOWN_MS - (Date.now() - new Date(shop.otpLastSentAt).getTime())) / 1000
      );
      return NextResponse.json(
        { error: `Please wait ${waitSecs}s before requesting another code.` },
        { status: 429 }
      );
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const now = new Date();

    shop.otpHash = otpHash;
    shop.otpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
    shop.otpAttempts = 0;
    shop.otpLastSentAt = now;
    shop.otpPurpose = purpose;
    await shop.save();

    const mail = await sendOtpEmail({
      toEmail: shop.email,
      toName: shop.shopName,
      otp,
      purpose,
      language: shop.preferredLanguage,
    });

    if (!mail.ok) {
      return NextResponse.json(
        { error: mail.error || 'Could not send email.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'A new 6-digit code has been sent to your email.',
    });
  } catch (err) {
    console.error('[resend-otp]', err);
    return NextResponse.json({ error: 'Could not resend code.' }, { status: 500 });
  }
}
