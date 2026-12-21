'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/components/layout/AppProvider';
import { getDictionary } from '@/lib/i18n';

export function AppFooter() {
  const { language } = useApp();
  const t = getDictionary(language);

  return (
    <footer className="mt-auto w-full border-t border-slate-200/80 bg-white/60 py-4 px-4">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          <strong className="text-slate-700">KiranaKhata</strong> · {t.tagline}
        </span>
        <div className="flex items-center gap-4">
          <Link href="/check-balance" className="hover:text-emerald-700 transition-colors font-medium">
            {t.checkBalanceLink}
          </Link>
          <Link href="/subscription" className="hover:text-emerald-700 transition-colors font-medium">
            {t.subscription}
          </Link>
          <Link href="/about" className="hover:text-emerald-700 transition-colors font-medium">
            {t.aboutDev}
          </Link>
        </div>
      </div>
    </footer>
  );
}
