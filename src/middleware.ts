import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const SESSION_COOKIE_NAME = 'kk_session';

async function parseToken(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return {
      sub: payload.sub,
      role: payload.role === 'admin' ? 'admin' : 'shop',
      phoneVerified: Boolean(payload.phoneVerified),
    };
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAuthPage =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/verify-otp' ||
    pathname === '/forgot-password';
  const isSetupPhone = pathname === '/setup-phone';
  const isDashboardArea =
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/') ||
    pathname.startsWith('/customers/');
  const isAdminArea = pathname === '/admin' || pathname.startsWith('/admin/');
  const isSubscription = pathname === '/subscription';
  const isSettings = pathname === '/settings';

  const session = await parseToken(req);

  // Unauthenticated access to protected routes
  if ((isDashboardArea || isAdminArea || isSetupPhone || isSubscription || isSettings) && !session) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // Mandatory phone guard: if verified email user has not added phone, force /setup-phone
  if (session && !session.phoneVerified && (isDashboardArea || isAdminArea || isSubscription || isSettings)) {
    const url = req.nextUrl.clone();
    url.pathname = '/setup-phone';
    return NextResponse.redirect(url);
  }

  // Already has phone -> skip /setup-phone
  if (session && session.phoneVerified && isSetupPhone) {
    const url = req.nextUrl.clone();
    url.pathname = session.role === 'admin' ? '/admin' : '/dashboard';
    return NextResponse.redirect(url);
  }

  // Role guard for /admin
  if (isAdminArea && session && session.role !== 'admin') {
    const url = req.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  // Redirect logged-in users away from auth pages
  if (isAuthPage && session) {
    const url = req.nextUrl.clone();
    if (!session.phoneVerified) {
      url.pathname = '/setup-phone';
    } else {
      url.pathname = session.role === 'admin' ? '/admin' : '/dashboard';
    }
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/login',
    '/register',
    '/verify-otp',
    '/forgot-password',
    '/setup-phone',
    '/dashboard/:path*',
    '/customers/:path*',
    '/subscription',
    '/settings',
    '/admin/:path*',
  ],
};
