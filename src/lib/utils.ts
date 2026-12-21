import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Language } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
    minimumFractionDigits: 0,
  }).format(safe);
}

const LOCALE_MAP: Record<Language, string> = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  kn: 'kn-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
  gu: 'gu-IN',
};

export function formatDateShort(value: string | Date, lang: Language = 'en'): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  const locale = LOCALE_MAP[lang] || 'en-IN';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getWeekdayName(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', { weekday: 'long' }).format(date);
}

export function formatDateWithWeekday(value: string | Date, lang: Language = 'en'): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  const locale = LOCALE_MAP[lang] || 'en-IN';
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function toInputDateValue(value?: string | Date): string {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function computeDaysRemaining(expiresAt: string | Date): number {
  const exp = new Date(expiresAt).getTime();
  const diff = exp - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function generateClientTxId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function extractMongoDuplicateField(err: unknown): string | null {
  if (!err || typeof err !== 'object') return null;
  const e = err as { code?: number; keyPattern?: Record<string, unknown> };
  if (e.code !== 11000) return null;
  const keys = Object.keys(e.keyPattern || {});
  return keys[0] || 'field';
}

export function buildUpiLink(params: {
  upiId: string;
  upiName: string;
  amount: number;
  shopPhone?: string | null;
}): string {
  const qs = new URLSearchParams({
    pa: params.upiId,
    pn: params.upiName || 'KiranaKhata',
    am: String(params.amount),
    cu: 'INR',
    tn: `KiranaKhata_${params.shopPhone || 'shop'}`,
  });
  return `upi://pay?${qs.toString()}`;
}

export function buildWhatsAppLink(phone10: string, message: string): string {
  const clean = phone10.replace(/\D/g, '').slice(-10);
  return `https://wa.me/91${clean}?text=${encodeURIComponent(message)}`;
}

export function buildSmsLink(phone10: string, message: string): string {
  const clean = phone10.replace(/\D/g, '').slice(-10);
  return `sms:+91${clean}?body=${encodeURIComponent(message)}`;
}
