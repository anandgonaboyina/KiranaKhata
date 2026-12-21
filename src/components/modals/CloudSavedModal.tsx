'use client';

import React, { useEffect } from 'react';
import type { Language } from '@/types';
import { getDictionary } from '@/lib/i18n';

interface CloudSavedModalProps {
  open: boolean;
  message?: string;
  language: Language;
  onClose: () => void;
}

export function CloudSavedModal({
  open,
  message,
  language,
  onClose,
}: CloudSavedModalProps) {
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(onClose, 1250);
    return () => window.clearTimeout(timer);
  }, [open, onClose]);

  if (!open) return null;

  const t = getDictionary(language);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/35 backdrop-blur-[2px] p-4"
      role="status"
      aria-live="polite"
      onClick={onClose}
    >
      <div
        className="kk-animate-pop flex flex-col items-center gap-3 rounded-2xl bg-white px-8 py-6 shadow-2xl border border-emerald-100 max-w-[260px] w-full text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
          <svg
            className="h-14 w-14 text-emerald-600"
            viewBox="0 0 52 52"
            fill="none"
            aria-hidden="true"
          >
            <circle
              className="kk-check-circle"
              cx="26"
              cy="26"
              r="24"
              stroke="currentColor"
              strokeWidth="3.5"
              fill="#ECFDF5"
            />
            <path
              className="kk-check-path"
              d="M15 27.5l7.2 7.2L37.5 19"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <p className="text-base font-bold text-slate-900 leading-snug">
          {message || t.savedToCloud}
        </p>
      </div>
    </div>
  );
}
