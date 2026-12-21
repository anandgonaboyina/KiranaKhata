'use client';

import React from 'react';
import { CloudUpload, Loader2, WifiOff } from 'lucide-react';
import { useApp } from '@/components/layout/AppProvider';
import { getDictionary } from '@/lib/i18n';

export function OfflineSyncBar() {
  const { isOnline, pendingQueue, isSyncing, triggerSync, language } = useApp();
  const t = getDictionary(language);

  if (isOnline && pendingQueue.length === 0 && !isSyncing) return null;

  return (
    <div
      className={
        isOnline
          ? 'w-full border-b border-sky-200 bg-sky-50'
          : 'w-full border-b border-amber-300 bg-amber-50'
      }
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          {isSyncing ? (
            <Loader2 className="h-4 w-4 animate-spin text-sky-700 shrink-0" />
          ) : !isOnline ? (
            <WifiOff className="h-4 w-4 text-amber-700 shrink-0" />
          ) : (
            <CloudUpload className="h-4 w-4 text-sky-700 shrink-0" />
          )}
          <span>
            {isSyncing
              ? t.syncingNow
              : !isOnline
                ? pendingQueue.length > 0
                  ? `${t.savedLocallyOffline} (${pendingQueue.length})`
                  : t.savedLocallyOffline
                : t.syncPendingCount(pendingQueue.length)}
          </span>
        </div>

        {isOnline && pendingQueue.length > 0 && !isSyncing && (
          <button
            type="button"
            onClick={() => triggerSync(true)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1 text-xs font-bold text-white hover:bg-sky-800 cursor-pointer"
          >
            <CloudUpload className="h-3.5 w-3.5" />
            {t.syncNowBtn}
          </button>
        )}
      </div>
    </div>
  );
}
