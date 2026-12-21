'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, X } from 'lucide-react';
import { useApp } from '@/components/layout/AppProvider';
import { getDictionary } from '@/lib/i18n';

export function PreExpiryBanner() {
  const { shop, billing, language } = useApp();
  const [dismissed, setDismissed] = useState(false);

  if (!shop || shop.role === 'admin' || shop.isExpired || dismissed) return null;
  if (shop.daysRemaining > 3 || shop.daysRemaining < 0) return null;

  const t = getDictionary(language);
  const fee = billing?.monthlyFee || 35;

  return (
    <div className="w-full border-b border-amber-300 bg-amber-50">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2 text-xs sm:text-sm text-amber-950">
        <div className="flex items-center gap-2 min-w-0">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
          <span className="font-medium leading-snug">
            {t.preExpiryBanner(Math.max(1, shop.daysRemaining), fee)}{' '}
            <Link
              href="/subscription"
              className="font-bold text-amber-900 underline underline-offset-2 hover:text-emerald-800 whitespace-nowrap"
            >
              {t.renewNow} →
            </Link>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-amber-800 hover:bg-amber-200/60 cursor-pointer"
          aria-label="Dismiss banner"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
