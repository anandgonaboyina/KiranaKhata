'use client';

import React from 'react';
import { WifiOff } from 'lucide-react';
import type { Language } from '@/types';
import { getDictionary } from '@/lib/i18n';
import { Button } from '@/components/ui/Button';

interface OfflinePaymentModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
}

export function OfflinePaymentModal({
  open,
  language,
  onClose,
}: OfflinePaymentModalProps) {
  if (!open) return null;
  const t = getDictionary(language);

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="alertdialog"
      aria-modal="true"
    >
      <div className="kk-animate-pop w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-amber-200 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <WifiOff className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900">
              {t.noInternetPaymentTitle}
            </h3>
            <p className="text-sm font-medium text-slate-700 leading-relaxed">
              {t.noInternetPaymentBlocked}
            </p>
          </div>
        </div>
        <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3 border border-slate-200">
          {t.turnOnInternetRetry}
        </p>
        <Button fullWidth onClick={onClose}>
          {t.close}
        </Button>
      </div>
    </div>
  );
}
