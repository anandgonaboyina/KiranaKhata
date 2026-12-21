import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Shop } from '@/models/Shop';
import { forgotPasswordSchema } from '@/lib/validators';
import { sendOtpEmail } from '@/lib/mailer';

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = forgotPasswordSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Enter a valid email address' },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    await connectDB();

    const shop = await Shop.findOne({ email }).select('+otpHash');
    // Return uniform success response if email not found to prevent user enumeration
    if (!shop) {
      return NextResponse.json({
        success: true,
        message: 'If this email is registered, a 6-digit reset code has been sent.',
      });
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
    shop.otpPurpose = 'reset_password';
    await shop.save();

    const mail = await sendOtpEmail({
      toEmail: shop.email,
      toName: shop.shopName,
      otp,
      purpose: 'reset_password',
      language: shop.preferredLanguage,
    });

    if (!mail.ok) {
      return NextResponse.json(
        { error: mail.error || 'Could not send reset code.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'A 6-digit reset code has been sent to your email.',
    });
  } catch (err) {
    console.error('[forgot-password]', err);
    return NextResponse.json({ error: 'Could not process request.' }, { status: 500 });
  }
}
