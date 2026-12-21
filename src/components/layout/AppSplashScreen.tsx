'use client';

import React from 'react';
import { BookOpen } from 'lucide-react';

interface AppSplashScreenProps {
  visible: boolean;
  isOffline?: boolean;
}

export function AppSplashScreen({ visible, isOffline = false }: AppSplashScreenProps) {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[150] flex flex-col items-center justify-between bg-gradient-to-b from-emerald-800 via-emerald-700 to-emerald-900 px-6 py-12 text-white select-none"
      role="status"
      aria-label="Loading KiranaKhata"
    >
      <div />

      <div className="flex flex-col items-center text-center gap-4">
        <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-white text-emerald-800 shadow-2xl kk-splash-icon">
          <BookOpen className="h-12 w-12" strokeWidth={2.2} />
          <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 ring-4 ring-emerald-800">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </span>
        </div>

        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            KiranaKhata
          </h1>
          <p className="text-sm font-medium text-emerald-100/90">
            Simple Credit Ledger for Your Shop
          </p>
        </div>

        <div className="mt-2 flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-200 animate-bounce [animation-delay:-0.25s]" />
          <span className="h-2 w-2 rounded-full bg-emerald-200 animate-bounce [animation-delay:-0.12s]" />
          <span className="h-2 w-2 rounded-full bg-emerald-200 animate-bounce" />
        </div>

        {isOffline && (
          <p className="mt-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-50 backdrop-blur-sm">
            Offline mode — opening local ledger
          </p>
        )}
      </div>

      <div className="text-center space-y-0.5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-200/80 font-semibold">
          Crafted by
        </p>
        <p className="text-sm font-extrabold tracking-wide text-white">
          Anand Kumar
        </p>
      </div>
    </div>
  );
}
