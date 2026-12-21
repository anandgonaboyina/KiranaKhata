import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import { AdminConfig, type IAdminConfig } from '@/models/AdminConfig';
import { Shop } from '@/models/Shop';
import { normalizeIndianPhone } from '@/lib/validators';

// Server-only fallback admin credentials (never imported by client components).
function getFallbackAdminPhone(): string {
  const fromEnv = process.env.DEFAULT_ADMIN_PHONE || '';
  const clean = normalizeIndianPhone(fromEnv);
  return clean || '8328500478';
}

function getFallbackAdminPassword(): string {
  return process.env.DEFAULT_ADMIN_PASSWORD || '';
}

export async function getAdminConfigServer(): Promise<{
  id: string;
  adminPhone: string;
  upiId: string;
  upiName: string;
  monthlyFee: number;
  updatedAt: string;
}> {
  await connectDB();
  let config: IAdminConfig | null = await AdminConfig.findOne().sort({ createdAt: 1 });

  if (!config) {
    config = await AdminConfig.create({
      adminPhone: getFallbackAdminPhone(),
      upiId: '',
      upiName: 'KiranaKhata',
      monthlyFee: 35,
    });
  }

  return {
    id: String(config._id),
    adminPhone: config.adminPhone || getFallbackAdminPhone(),
    upiId: config.upiId || '',
    upiName: config.upiName || 'KiranaKhata',
    monthlyFee: typeof config.monthlyFee === 'number' && config.monthlyFee >= 1 ? config.monthlyFee : 35,
    updatedAt: config.updatedAt ? new Date(config.updatedAt).toISOString() : new Date().toISOString(),
  };
}

/**
 * Ensures the default admin shop account exists in MongoDB when DEFAULT_ADMIN_PASSWORD
 * is configured on the server, so admin can log in directly with phone + password
 * without going through public registration/OTP first.
 */
export async function ensureDefaultAdminExists(targetPhone?: string) {
  await connectDB();
  const config = await getAdminConfigServer();
  const adminPhone = config.adminPhone;
  const adminPassword = getFallbackAdminPassword();

  if (!adminPassword) return null;
  if (targetPhone && targetPhone !== adminPhone) return null;

  const existing = await Shop.findOne({ phone: adminPhone }).select('+passwordHash');
  if (existing) return existing;

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  const internalEmail = `admin.${adminPhone}@kiranakhata.local`;
  const existingByEmail = await Shop.findOne({ email: internalEmail }).select('+passwordHash');

  if (existingByEmail) {
    existingByEmail.phone = adminPhone;
    existingByEmail.phoneVerified = true;
    existingByEmail.emailVerified = true;
    await existingByEmail.save();
    return existingByEmail;
  }

  const created = await Shop.create({
    email: internalEmail,
    phone: adminPhone,
    passwordHash,
    shopName: 'KiranaKhata Admin',
    preferredLanguage: 'en',
    emailVerified: true,
    phoneVerified: true,
    sessionVersion: 1,
    subscriptionStatus: 'active',
    subscriptionExpiresAt: new Date('2099-12-31T23:59:59.000Z'),
  });

  return Shop.findById(created._id).select('+passwordHash');
}
