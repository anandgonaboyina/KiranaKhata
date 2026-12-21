import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Shop } from '@/models/Shop';
import { registerSchema } from '@/lib/validators';
import { sendOtpEmail } from '@/lib/mailer';
import { extractMongoDuplicateField } from '@/lib/utils';

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const TRIAL_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration details' },
        { status: 400 }
      );
    }

    const { email, password, shopName, preferredLanguage } = parsed.data;
    await connectDB();

    const existing = await Shop.findOne({ email }).select('+otpHash +passwordHash');
    if (existing && existing.emailVerified) {
      return NextResponse.json(
        { error: 'This email is already registered. Please log in.' },
        { status: 409 }
      );
    }

    if (
      existing?.otpLastSentAt &&
      Date.now() - new Date(existing.otpLastSentAt).getTime() < OTP_COOLDOWN_MS
    ) {
      const waitSecs = Math.ceil(
        (OTP_COOLDOWN_MS - (Date.now() - new Date(existing.otpLastSentAt).getTime())) / 1000
      );
      return NextResponse.json(
        { error: `Please wait ${waitSecs}s before requesting another code.` },
        { status: 429 }
      );
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const [passwordHash, otpHash] = await Promise.all([
      bcrypt.hash(password, 10),
      bcrypt.hash(otp, 10),
    ]);
    const now = new Date();
    const otpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    if (existing) {
      existing.passwordHash = passwordHash;
      existing.shopName = shopName;
      existing.preferredLanguage = preferredLanguage;
      existing.otpHash = otpHash;
      existing.otpExpiresAt = otpExpiresAt;
      existing.otpAttempts = 0;
      existing.otpLastSentAt = now;
      existing.otpPurpose = 'verify_email';
      await existing.save();
    } else {
      await Shop.create({
        email,
        passwordHash,
        shopName,
        preferredLanguage,
        emailVerified: false,
        phoneVerified: false,
        sessionVersion: 1,
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: new Date(now.getTime() + TRIAL_DAYS_MS),
        otpHash,
        otpExpiresAt,
        otpAttempts: 0,
        otpLastSentAt: now,
        otpPurpose: 'verify_email',
      });
    }

    const mail = await sendOtpEmail({
      toEmail: email,
      toName: shopName,
      otp,
      purpose: 'verify_email',
      language: preferredLanguage,
    });

    if (!mail.ok) {
      return NextResponse.json(
        { error: mail.error || 'Could not send verification email.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      email,
      message: 'A 6-digit verification code has been sent to your email.',
    });
  } catch (err) {
    const dupField = extractMongoDuplicateField(err);
    if (dupField) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please log in.' },
        { status: 409 }
      );
    }
    console.error('[register]', err);
    return NextResponse.json({ error: 'Registration failed. Please try again.' }, { status: 500 });
  }
}
