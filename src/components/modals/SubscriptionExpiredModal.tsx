'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CloudUpload,
  ExternalLink,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type { PublicBillingInfo, ShopProfile } from '@/types';
import { getDictionary } from '@/lib/i18n';
import { buildUpiLink, buildWhatsAppLink, formatDateShort, formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { DynamicUpiQr } from '@/components/ui/DynamicUpiQr';

interface SubscriptionExpiredModalProps {
  shop: ShopProfile;
  billing: PublicBillingInfo;
  pendingOfflineCount: number;
  isSyncing: boolean;
  onSyncNow: () => Promise<void>;
  onRecheck: () => Promise<void>;
  onLogout: () => Promise<void>;
}

export function SubscriptionExpiredModal({
  shop,
  billing,
  pendingOfflineCount,
  isSyncing,
  onSyncNow,
  onRecheck,
  onLogout,
}: SubscriptionExpiredModalProps) {
  const [checking, setChecking] = useState(false);
  const t = getDictionary(shop.preferredLanguage);

  const fee = billing.monthlyFee || 35;
  const hasUpi = Boolean(billing.upiId && billing.upiId.trim().length > 0);
  const upiHref = hasUpi
    ? buildUpiLink({
        upiId: billing.upiId,
        upiName: billing.upiName || 'KiranaKhata',
        amount: fee,
        shopPhone: shop.phone,
      })
    : '#';

  const proofHref = buildWhatsAppLink(
    billing.adminPhone,
    t.waPaymentProof(shop.shopName, shop.phone || shop.email, fee)
  );
  const helpHref = buildWhatsAppLink(
    billing.adminPhone,
    t.waHelpMsg(shop.shopName, shop.phone || shop.email)
  );

  const handleRecheck = async () => {
    setChecking(true);
    try {
      await onRecheck();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expired-modal-title"
    >
      <div className="my-auto w-full max-w-md rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-red-200 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2
              id="expired-modal-title"
              className="text-lg font-extrabold text-slate-900 leading-tight"
            >
              {t.expiredModalTitle}
            </h2>
            <p className="text-xs font-semibold text-red-700 uppercase tracking-wide">
              {shop.shopName}
            </p>
          </div>
        </div>

        <p className="text-sm font-medium text-slate-800 leading-relaxed bg-amber-50 border border-amber-200 rounded-xl p-3.5">
          {t.expiredModalBody(fee)}
        </p>

        {/* Last Payment & Expired On summary */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 font-medium">{t.lastPayment}:</span>
            <span className="font-bold text-slate-900">
              {shop.lastPaidAt
                ? `${formatDateShort(shop.lastPaidAt, shop.preferredLanguage)} · ${formatINR(shop.lastPaidAmount ?? 0)}`
                : t.freeTrialNoPayment}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 font-medium">{t.expiredOn}:</span>
            <span className="font-bold text-red-700">
              {formatDateShort(shop.subscriptionExpiresAt, shop.preferredLanguage)}
            </span>
          </div>
        </div>

        {/* Offline queue grace notice when expired */}
        {pendingOfflineCount > 0 && (
          <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 space-y-2">
            <div className="flex items-start gap-2 text-xs text-sky-900 font-medium">
              <AlertTriangle className="h-4 w-4 shrink-0 text-sky-700 mt-0.5" />
              <span>{t.offlineQueueGraceNote(pendingOfflineCount)}</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              fullWidth
              loading={isSyncing}
              onClick={onSyncNow}
              className="border-sky-300 text-sky-900 hover:bg-sky-100"
            >
              <CloudUpload className="h-4 w-4" />
              {t.syncNowBtn}
            </Button>
          </div>
        )}

        <p className="text-xs text-slate-600 leading-relaxed">{t.upiInstructions}</p>

        <div className="space-y-2.5">
          {hasUpi ? (
            <>
              <DynamicUpiQr
                upiId={billing.upiId}
                upiName={billing.upiName || 'KiranaKhata'}
                amount={fee}
                shopPhone={shop.phone}
                compact
              />
              <a
                href={upiHref}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 active:scale-[0.98] transition-all"
              >
                <ExternalLink className="h-4 w-4" />
                {t.payViaUpi} ({formatINR(fee)})
              </a>
            </>
          ) : (
            <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-center">
              {t.upiNotConfigured}
            </p>
          )}

          <a
            href={proofHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#15803D] active:scale-[0.98] transition-all"
          >
            <MessageCircle className="h-4 w-4" />
            {t.sendScreenshotWa}
          </a>

          <Button
            variant="outline"
            fullWidth
            loading={checking}
            onClick={handleRecheck}
          >
            <RefreshCw className="h-4 w-4" />
            {t.recheckStatus}
          </Button>

          <a
            href={helpHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <Phone className="h-3.5 w-3.5" />
            {t.callHelpWa} (+91 {billing.adminPhone})
          </a>
        </div>

        <div className="pt-1 text-center">
          <button
            type="button"
            onClick={onLogout}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer"
          >
            {t.logout}
          </button>
        </div>
      </div>
    </div>
  );
}
