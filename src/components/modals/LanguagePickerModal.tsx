'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Globe, X } from 'lucide-react';
import type { Language } from '@/types';
import { EXTRA_LANGUAGES, getDictionary, PRIMARY_LANGUAGES } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface LanguagePickerModalProps {
  open: boolean;
  value: Language;
  onSelect: (lang: Language) => void;
  onClose: () => void;
}

export function LanguagePickerModal({
  open,
  value,
  onSelect,
  onClose,
}: LanguagePickerModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!open || !mounted) return null;
  const t = getDictionary(value);

  const handlePick = (code: Language) => {
    onSelect(code);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[160] flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-picker-title"
      onClick={onClose}
    >
      <div
        className="kk-animate-pop w-full max-w-sm rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Globe className="h-5 w-5" />
            </div>
            <h2 id="lang-picker-title" className="text-lg font-extrabold text-slate-900">
              {t.chooseLanguage}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {PRIMARY_LANGUAGES.map((l) => {
              const active = value === l.code;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => handlePick(l.code)}
                  className={cn(
                    'flex min-h-[52px] flex-col items-center justify-center rounded-2xl border px-2 py-2 text-center transition-all cursor-pointer',
                    active
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
                  )}
                >
                  <span className="text-sm font-extrabold leading-tight">{l.nativeLabel}</span>
                  <span
                    className={cn(
                      'text-[10px] font-semibold mt-0.5',
                      active ? 'text-emerald-100' : 'text-slate-500'
                    )}
                  >
                    {l.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-1 border-t border-slate-100">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              More Popular Languages
            </p>
            <div className="grid grid-cols-2 gap-2">
              {EXTRA_LANGUAGES.map((l) => {
                const active = value === l.code;
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => handlePick(l.code)}
                    className={cn(
                      'flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer',
                      active
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-600'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300 hover:bg-slate-50'
                    )}
                  >
                    <div className="min-w-0">
                      <span className="block text-sm font-bold leading-tight">{l.nativeLabel}</span>
                      <span className="block text-[10px] text-slate-500">{l.label}</span>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 text-emerald-700" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
