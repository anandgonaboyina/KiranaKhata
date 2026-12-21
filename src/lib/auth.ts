import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Shop, type IShop } from '@/models/Shop';
import { getAdminConfigServer } from '@/lib/admin-config';
import { computeDaysRemaining } from '@/lib/utils';
import type { ShopProfile, SubscriptionStatus, UserRole } from '@/types';

export const SESSION_COOKIE_NAME = 'kk_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface SessionPayload {
  sub: string;
  email: string;
  phone: string | null;
  role: UserRole;
  phoneVerified: boolean;
  sessionVersion: number;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('Missing or weak JWT_SECRET environment variable.');
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    phone: payload.phone,
    role: payload.role,
    phoneVerified: payload.phoneVerified,
    sessionVersion: payload.sessionVersion,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || typeof payload.email !== 'string') return null;
    return {
      sub: payload.sub,
      email: payload.email,
      phone: typeof payload.phone === 'string' ? payload.phone : null,
      role: payload.role === 'admin' ? 'admin' : 'shop',
      phoneVerified: Boolean(payload.phoneVerified),
      sessionVersion: typeof payload.sessionVersion === 'number' ? payload.sessionVersion : 1,
    };
  } catch {
    return null;
  }
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function isShopExpired(shop: Pick<IShop, 'subscriptionStatus' | 'subscriptionExpiresAt'>): boolean {
  if (shop.subscriptionStatus === 'expired') return true;
  if (!shop.subscriptionExpiresAt) return true;
  return Date.now() > new Date(shop.subscriptionExpiresAt).getTime();
}

export function getEffectiveSubscriptionStatus(
  shop: Pick<IShop, 'subscriptionStatus' | 'subscriptionExpiresAt'>
): SubscriptionStatus {
  if (isShopExpired(shop)) return 'expired';
  return shop.subscriptionStatus;
}

export function serializeShopProfile(shop: IShop, role: UserRole): ShopProfile {
  const expiresAtIso = shop.subscriptionExpiresAt
    ? new Date(shop.subscriptionExpiresAt).toISOString()
    : new Date(0).toISOString();
  const expired = role === 'admin' ? false : isShopExpired(shop);
  const daysRemaining = shop.subscriptionExpiresAt
    ? computeDaysRemaining(shop.subscriptionExpiresAt)
    : 0;

  return {
    id: String(shop._id),
    email: shop.email,
    phone: shop.phone || null,
    shopName: shop.shopName,
    photoUrl: shop.photoUrl || null,
    qrCodeUrl: shop.qrCodeUrl || null,
    preferredLanguage: shop.preferredLanguage || 'en',
    emailVerified: Boolean(shop.emailVerified),
    phoneVerified: Boolean(shop.phoneVerified && shop.phone),
    role,
    subscriptionStatus: shop.subscriptionStatus,
    effectiveStatus: expired ? 'expired' : shop.subscriptionStatus,
    subscriptionExpiresAt: expiresAtIso,
    daysRemaining,
    isExpired: expired,
    lastPaidAt: shop.lastPaidAt ? new Date(shop.lastPaidAt).toISOString() : null,
    lastPaidAmount: typeof shop.lastPaidAmount === 'number' ? shop.lastPaidAmount : null,
    paymentHistory: (shop.paymentHistory || []).slice(-12).reverse().map((p) => ({
      paidAt: new Date(p.paidAt).toISOString(),
      amount: p.amount,
      daysAdded: p.daysAdded,
      notedBy: p.notedBy,
    })),
    createdAt: shop.createdAt ? new Date(shop.createdAt).toISOString() : undefined,
  };
}

export interface AuthenticatedContext {
  shop: IShop;
  role: UserRole;
  session: SessionPayload;
}

export async function getAuthenticatedShop(): Promise<AuthenticatedContext | null> {
  const session = await getSession();
  if (!session) return null;

  await connectDB();
  const shop = await Shop.findById(session.sub);
  if (!shop) return null;

  // Immediate session invalidation when password is reset (sessionVersion incremented)
  if ((shop.sessionVersion || 1) !== session.sessionVersion) {
    return null;
  }

  const config = await getAdminConfigServer();
  const role: UserRole =
    shop.phone && shop.phoneVerified && shop.phone === config.adminPhone ? 'admin' : 'shop';

  return { shop, role, session };
}

export async function issueFreshSessionResponse(
  shop: IShop,
  body: Record<string, unknown>,
  status = 200
): Promise<NextResponse> {
  const config = await getAdminConfigServer();
  const phoneVerified = Boolean(shop.phoneVerified && shop.phone);
  const role: UserRole =
    phoneVerified && shop.phone && shop.phone === config.adminPhone ? 'admin' : 'shop';

  const token = await signSessionToken({
    sub: String(shop._id),
    email: shop.email,
    phone: shop.phone || null,
    role,
    phoneVerified,
    sessionVersion: shop.sessionVersion || 1,
  });

  const response = NextResponse.json(
    {
      ...body,
      role,
      phoneVerified,
      shop: serializeShopProfile(shop, role),
    },
    { status }
  );
  setSessionCookie(response, token);
  return response;
}
