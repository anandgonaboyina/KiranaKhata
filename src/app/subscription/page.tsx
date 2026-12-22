'use client';

import React, { useState } from 'react';
import {
  Calendar,
  ExternalLink,
  MessageCircle,
  Phone,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useApp } from '@/components/layout/AppProvider';
import { getDictionary } from '@/lib/i18n';
import { buildUpiLink, buildWhatsAppLink, formatDateShort, formatINR } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { DynamicUpiQr } from '@/components/ui/DynamicUpiQr';
import { PushAlertToggle } from '@/components/ui/PushAlertToggle';

export default function SubscriptionPage() {
  const { shop, billing, loadingAuth, language, refreshProfile } = useApp();
  const [checking, setChecking] = useState(false);
  const t = getDictionary(language);

  const fee = billing?.monthlyFee || 35;
  const hasUpi = Boolean(billing?.upiId && billing.upiId.trim().length > 0);

  const upiHref = hasUpi && billing
    ? buildUpiLink({
        upiId: billing.upiId,
        upiName: billing.upiName || 'KiranaKhata',
        amount: fee,
        shopPhone: shop?.phone,
      })
    : '#';

  const proofHref = billing
    ? buildWhatsAppLink(
        billing.adminPhone,
        t.waPaymentProof(shop?.shopName || 'Shop', shop?.phone || shop?.email || '', fee)
      )
    : '#';

  const helpHref = billing
    ? buildWhatsAppLink(
        billing.adminPhone,
        t.waHelpMsg(shop?.shopName || 'Shop', shop?.phone || shop?.email || '')
      )
    : '#';

  const handleRecheck = async () => {
    setChecking(true);
    try {
      await refreshProfile();
    } finally {
      setChecking(false);
    }
  };

  return (
    <AppShell allowWhenExpired>
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-extrabold text-slate-900">{t.subTitle}</h1>
          <div className="flex items-center gap-2">
            <PushAlertToggle mode="shop" label="Enable Alerts" />
            <Button variant="outline" size="sm" loading={checking} onClick={handleRecheck}>
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {loadingAuth || !shop || !billing ? (
          <div className="space-y-3">
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : (
          <>
            {/* Status card */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {t.planStatus}
                  </span>
                  <div className="flex items-center gap-2">
                    {shop.effectiveStatus === 'active' && (
                      <Badge variant="emerald" className="text-sm px-3 py-1">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {t.statusActive}
                      </Badge>
                    )}
                    {shop.effectiveStatus === 'trial' && (
                      <Badge variant="blue" className="text-sm px-3 py-1">
                        {t.statusTrial}
                      </Badge>
                    )}
                    {shop.effectiveStatus === 'expired' && (
                      <Badge variant="red" className="text-sm px-3 py-1">
                        {t.statusExpired}
                      </Badge>
                    )}
                  </div>
                </div>

                <Badge
                  variant={
                    shop.isExpired ? 'red' : shop.daysRemaining <= 3 ? 'amber' : 'emerald'
                  }
                  className="text-sm px-3 py-1.5"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  {shop.isExpired
                    ? t.overdueDays(Math.max(1, Math.abs(shop.daysRemaining)))
                    : t.daysLeft(shop.daysRemaining)}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="block text-xs font-semibold text-slate-500">
                    {t.lastPayment}
                  </span>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {shop.lastPaidAt
                      ? `${formatDateShort(shop.lastPaidAt, language)} · ${formatINR(shop.lastPaidAmount ?? 0)}`
                      : t.freeTrialNoPayment}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="block text-xs font-semibold text-slate-500">
                    {shop.isExpired ? t.expiredOn : t.validTill}
                  </span>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {formatDateShort(shop.subscriptionExpiresAt, language)}
                  </p>
                </div>
              </div>
            </section>

            {/* Server & Maintenance Fee prompt */}
            <section className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5 sm:p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
                  <Server className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-extrabold text-emerald-950">
                    {t.maintenanceFeeTitle} ({formatINR(fee)}/mo)
                  </h2>
                  <p className="text-sm text-emerald-900/90 leading-relaxed">
                    {t.maintenanceFeeExplain(fee)}
                  </p>
                </div>
              </div>

              <p className="text-xs font-semibold text-emerald-900/80 bg-white/70 rounded-xl p-3 border border-emerald-200/70">
                {t.earlyRenewalNote}
              </p>

              <p className="text-xs text-slate-700 leading-relaxed">{t.upiInstructions}</p>

              <div className="space-y-3">
                {hasUpi ? (
                  <>
                    <DynamicUpiQr
                      upiId={billing.upiId}
                      upiName={billing.upiName || 'KiranaKhata'}
                      amount={fee}
                      shopPhone={shop.phone}
                    />
                    <a
                      href={upiHref}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" />
                      {t.renewEarlyUpi} · {formatINR(fee)}
                    </a>
                  </>
                ) : (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900 text-center">
                    {t.upiNotConfigured}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <a
                    href={proofHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 text-xs sm:text-sm font-bold text-white hover:bg-[#15803D] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {t.sendScreenshotWa}
                  </a>
                  <a
                    href={helpHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-50 transition-colors"
                  >
                    <Phone className="h-4 w-4" />
                    {t.callHelpWa}
                  </a>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 text-center">{t.helpText}</p>
            </section>

            {/* Recent payments */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-600">
                {t.recentPayments}
              </h2>

              {shop.paymentHistory.length === 0 ? (
                <p className="text-sm text-slate-500">{t.noPaymentsHistory}</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {shop.paymentHistory.map((p, idx) => (
                    <div
                      key={`${p.paidAt}_${idx}`}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          {formatDateShort(p.paidAt, language)}
                        </p>
                        <p className="text-xs text-slate-500">+{p.daysAdded} days</p>
                      </div>
                      <span className="font-extrabold tabular-nums text-emerald-700">
                        {formatINR(p.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
