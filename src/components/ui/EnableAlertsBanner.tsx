'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Loader2, X } from 'lucide-react';
import { isPushSupported, subscribeBrowserToPush } from '@/lib/push-client';
import type { Language } from '@/types';

interface EnableAlertsBannerProps {
  mode: 'shop' | 'customer';
  language: Language;
  customerId?: string;
  customerPhone?: string;
}

export function EnableAlertsBanner({
  mode,
  language,
  customerId,
  customerPhone,
}: EnableAlertsBannerProps) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  const dismissKey =
    mode === 'shop' ? 'kk_alerts_banner_dismissed_shop' : 'kk_alerts_banner_dismissed_cust';

  useEffect(() => {
    if (!isPushSupported()) return;
    if (!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '').trim()) return;
    if (Notification.permission !== 'default') return;
    try {
      if (window.sessionStorage.getItem(dismissKey) === '1') return;
    } catch {
      // ignore storage errors
    }
    if (mode === 'customer' && (!customerId || !customerPhone)) return;
    setVisible(true);
  }, [mode, customerId, customerPhone, dismissKey]);

  if (!visible) return null;

  const copy =
    language === 'te'
      ? {
          title: mode === 'shop' ? 'అలర్ట్‌లను ఆన్ చేయండి' : 'బిల్ అలర్ట్‌లను ఆన్ చేయండి',
          sub:
            mode === 'shop'
              ? 'ప్లాన్ రీన్యూవల్ & గడువు రిమైండర్‌ల కోసం ఒకసారి అనుమతించండి.'
              : 'కొత్త సరుకులు మరియు పూర్తి చెల్లింపు రసీదుల కోసం వెంటనే అలర్ట్ పొందండి.',
          cta: 'అనుమతించు',
        }
      : language === 'hi'
        ? {
            title: mode === 'shop' ? 'अलर्ट चालू करें' : 'बिल अलर्ट चालू करें',
            sub:
              mode === 'shop'
                ? 'प्लान रिन्यूअल और समाप्ति रिमाइंडर सीधे फ़ोन पर पाएँ।'
                : 'नए सामान और पूरे भुगतान की पुष्टि सीधे फ़ोन पर पाएँ।',
            cta: 'चालू करें',
          }
        : {
            title: mode === 'shop' ? 'Enable Plan Alerts' : 'Enable Bill Alerts',
            sub:
              mode === 'shop'
                ? 'Get instant alerts when your plan is renewed or expiring soon.'
                : 'Get grouped item updates and full payment receipts right on your phone.',
            cta: 'Allow',
          };

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.sessionStorage.setItem(dismissKey, '1');
    } catch {
      // ignore
    }
  };

  const handleAllow = async () => {
    setFeedback('');
    setBusy(true);
    try {
      const subRes = await subscribeBrowserToPush();

      // Hide immediately once user answers Allow or Block (never nag!)
      if (!subRes.ok) {
        if (
          subRes.denied ||
          (typeof Notification !== 'undefined' && Notification.permission !== 'default')
        ) {
          setVisible(false);
        } else {
          setFeedback(subRes.reason);
        }
        return;
      }

      const endpoint = mode === 'shop' ? '/api/push/shop' : '/api/push/customer';
      const body =
        mode === 'shop'
          ? subRes.subscription
          : {
              customerId,
              phone: customerPhone,
              subscription: subRes.subscription,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const key =
          mode === 'shop' ? 'kk_push_shop_enabled' : `kk_push_cust_${customerId || '0'}`;
        try {
          window.localStorage.setItem(key, '1');
        } catch {
          // ignore
        }
        setVisible(false);
      } else {
        setFeedback('Could not save alert settings. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full border-b border-emerald-200 bg-emerald-50/90">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white mt-0.5">
            <Bell className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold text-emerald-950 leading-tight">
              {copy.title}
            </p>
            <p className="text-[11px] sm:text-xs font-medium text-emerald-900/80 leading-snug">
              {feedback || copy.sub}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={handleAllow}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {copy.cta}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-200/60 cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
