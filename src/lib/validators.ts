import { z } from 'zod';

export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;

export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianPhone(input: string): boolean {
  return INDIAN_PHONE_REGEX.test(normalizeIndianPhone(input));
}

export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const languageSchema = z.enum(['en', 'te', 'hi', 'ta', 'kn', 'mr', 'bn', 'gu']);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address');

export const phoneSchema = z
  .string()
  .transform((v) => normalizeIndianPhone(v))
  .refine((v) => INDIAN_PHONE_REGEX.test(v), {
    message: 'Enter a valid 10-digit Indian mobile number',
  });

export const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  shopName: z.string().trim().min(2, 'Shop name is required').max(80),
  preferredLanguage: languageSchema.default('en'),
});

export const verifyOtpSchema = z.object({
  email: emailSchema,
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});

export const resendOtpSchema = z.object({
  email: emailSchema,
  purpose: z.enum(['verify_email', 'reset_password']).default('verify_email'),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or mobile number'),
  password: z.string().min(1, 'Password is required'),
});

export const setupPhoneSchema = z.object({
  phone: phoneSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  email: emailSchema,
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const createCustomerSchema = z.object({
  name: z.string().trim().min(1, 'Customer name is required').max(80),
  phone: phoneSchema,
  initialItem: z
    .object({
      itemName: z.string().trim().min(1).max(120),
      quantity: z.number().finite().positive().optional(),
      unitPrice: z.number().finite().positive().optional(),
      amount: z.number().finite().positive('Amount must be greater than 0'),
      date: z.string().optional(),
      clientTxId: z.string().trim().min(6).max(100),
    })
    .optional(),
});

export const createTransactionSchema = z.object({
  clientTxId: z.string().trim().min(6).max(100),
  type: z.enum(['item', 'payment']),
  itemName: z.string().trim().min(1, 'Description is required').max(120),
  quantity: z.number().finite().positive().optional(),
  unitPrice: z.number().finite().positive().optional(),
  amount: z.number().finite().positive('Amount must be greater than 0'),
  date: z.string().optional(),
});

export const batchItemsSchema = z.object({
  items: z
    .array(
      z.object({
        clientTxId: z.string().trim().min(6).max(100),
        itemName: z.string().trim().min(1).max(120),
        quantity: z.number().finite().positive().default(1),
        unitPrice: z.number().finite().positive(),
        amount: z.number().finite().positive(),
        date: z.string().optional(),
      })
    )
    .min(1, 'Add at least one item')
    .max(50, 'Maximum 50 items per batch'),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(10),
    auth: z.string().min(6),
  }),
});

export const updateTransactionSchema = z.object({
  itemName: z.string().trim().min(1).max(120).optional(),
  quantity: z.number().finite().positive().optional(),
  unitPrice: z.number().finite().positive().optional(),
  amount: z.number().finite().positive().optional(),
  date: z.string().optional(),
});

export const updateLanguageSchema = z.object({
  preferredLanguage: languageSchema,
});

export const updateCustomerSchema = z.object({
  name: z.string().trim().min(1, 'Customer name is required').max(80),
  phone: phoneSchema,
});

export const updateShopProfileSchema = z.object({
  shopName: z.string().trim().min(2, 'Shop name must be at least 2 characters').max(80),
  phone: phoneSchema,
  preferredLanguage: languageSchema.optional(),
});

export const adminConfigSchema = z.object({
  adminPhone: phoneSchema,
  upiId: z.string().trim().max(100),
  upiName: z.string().trim().min(1).max(80),
  monthlyFee: z.number().finite().min(1, 'Fee must be at least ₹1').max(100000),
});

export const adminShopActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('mark_paid'),
    amount: z.number().finite().positive().optional(),
    days: z.number().int().min(1).max(365).default(30),
  }),
  z.object({
    action: z.literal('extend_days'),
    days: z.number().int().min(1).max(365),
    amount: z.number().finite().min(0).optional(),
  }),
  z.object({
    action: z.literal('expire'),
  }),
]);
