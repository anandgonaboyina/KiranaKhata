import type { Language } from '@/types';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

interface SendOtpEmailParams {
  toEmail: string;
  toName: string;
  otp: string;
  purpose: 'verify_email' | 'reset_password';
  language?: Language;
}

export async function sendOtpEmail({
  toEmail,
  toName,
  otp,
  purpose,
  language = 'en',
}: SendOtpEmailParams): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || 'KiranaKhata';

  if (!apiKey || !senderEmail) {
    console.error('[mailer] Missing BREVO_API_KEY or BREVO_SENDER_EMAIL');
    return { ok: false, error: 'Email service is not configured.' };
  }

  const isReset = purpose === 'reset_password';

  const subjects: Partial<Record<Language, string>> & { en: string } = {
    en: isReset ? 'KiranaKhata Password Reset Code' : 'KiranaKhata Verification Code',
    te: isReset ? 'KiranaKhata పాస్‌వర్డ్ రీసెట్ కోడ్' : 'KiranaKhata ఇమెయిల్ ధృవీకరణ కోడ్',
    hi: isReset ? 'KiranaKhata पासवर्ड रीसेट कोड' : 'KiranaKhata ईमेल सत्यापन कोड',
    ta: isReset ? 'KiranaKhata கடவுச்சொல் மீட்டமைப்பு குறியீடு' : 'KiranaKhata மின்னஞ்சல் சரிபார்ப்பு குறியீடு',
    kn: isReset ? 'KiranaKhata ಪಾಸ್‌ವರ್ಡ್ ರೀಸೆಟ್ ಕೋಡ್' : 'KiranaKhata ಇಮೇಲ್ ಪರಿಶೀಲನಾ ಕೋಡ್',
    mr: isReset ? 'KiranaKhata पासवर्ड रीसेट कोड' : 'KiranaKhata ईमेल पडताळणी कोड',
    bn: isReset ? 'KiranaKhata পাসওয়ার্ড রিসেট কোড' : 'KiranaKhata ইমেল যাচাইকরণ কোড',
    gu: isReset ? 'KiranaKhata પાસવર્ડ રીસેટ કોડ' : 'KiranaKhata ઇમેઇલ ચકાસણી કોડ',
  };

  const heading = isReset ? 'Reset your password' : 'Verify your email';
  const subtitle = isReset
    ? `Use this 6-digit code to reset your password for <b>${escapeHtml(toName)}</b>.`
    : `Welcome to KiranaKhata, <b>${escapeHtml(toName)}</b>! Enter this code to verify your shop email.`;

  const htmlContent = `
    <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background-color: #ffffff; color: #111827; border-radius: 16px; border: 1px solid #e5e7eb;">
      <div style="text-align: center; margin-bottom: 24px;">
        <div style="display: inline-block; padding: 8px 14px; border-radius: 999px; background-color: #ecfdf5; color: #047857; font-size: 13px; font-weight: 700; letter-spacing: 0.3px;">
          KiranaKhata
        </div>
        <h2 style="margin: 16px 0 8px; font-size: 22px; font-weight: 800; color: #111827;">${heading}</h2>
        <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #4b5563;">${subtitle}</p>
      </div>

      <div style="background-color: #f9fafb; border: 1.5px solid #d1d5db; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; color: #6b7280;">Your 6-digit OTP</p>
        <p style="margin: 0; font-size: 36px; font-weight: 800; letter-spacing: 10px; color: #047857; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">${otp}</p>
      </div>

      <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #6b7280; text-align: center;">
        This code expires in <b>10 minutes</b>. Do not share it with anyone.<br />
        If you did not request this, you can safely ignore this email.
      </p>
    </div>
  `;

  try {
    const res = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: senderName },
        to: [{ email: toEmail, name: toName }],
        subject: subjects[language] || subjects.en,
        htmlContent,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.error('[mailer] Brevo API failed:', res.status, text.slice(0, 300));
      return { ok: false, error: 'Failed to send verification email. Please try again.' };
    }

    return { ok: true };
  } catch (err) {
    console.error('[mailer] Brevo fetch error:', err);
    return { ok: false, error: 'Network error while sending email.' };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
