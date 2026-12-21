import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedShop, isShopExpired, type AuthenticatedContext } from '@/lib/auth';

export interface GuardResult {
  ok: true;
  ctx: AuthenticatedContext;
  isOfflineSync: boolean;
}

export interface GuardFailure {
  ok: false;
  response: NextResponse;
}

/**
 * Enforces authentication + sessionVersion + mandatory phone setup.
 * Optionally enforces active subscription (returns 402 Payment Required when expired).
 * When allowOfflineSync is true and header X-Offline-Sync === '1', queued offline items
 * are allowed to sync even if the shop's plan has expired so no credit entry is ever lost.
 */
export async function requireShopGuard(
  req: NextRequest,
  options: {
    requirePhone?: boolean;
    requireActiveSubscription?: boolean;
    allowOfflineSync?: boolean;
    requireAdmin?: boolean;
  } = {}
): Promise<GuardResult | GuardFailure> {
  const {
    requirePhone = true,
    requireActiveSubscription = false,
    allowOfflineSync = false,
    requireAdmin = false,
  } = options;

  const ctx = await getAuthenticatedShop();
  if (!ctx) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Please log in to continue.', code: 'UNAUTHORIZED' },
        { status: 401 }
      ),
    };
  }

  if (requirePhone && (!ctx.shop.phoneVerified || !ctx.shop.phone)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Please add your mobile number first.', code: 'PHONE_REQUIRED' },
        { status: 403 }
      ),
    };
  }

  if (requireAdmin && ctx.role !== 'admin') {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Admin access required.', code: 'FORBIDDEN' },
        { status: 403 }
      ),
    };
  }

  const isOfflineSync = allowOfflineSync && req.headers.get('x-offline-sync') === '1';

  if (requireActiveSubscription && ctx.role !== 'admin' && !isOfflineSync) {
    if (isShopExpired(ctx.shop)) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            error: 'Your monthly plan has expired. Please renew to continue.',
            code: 'SUBSCRIPTION_EXPIRED',
          },
          { status: 402 }
        ),
      };
    }
  }

  return { ok: true, ctx, isOfflineSync };
}
