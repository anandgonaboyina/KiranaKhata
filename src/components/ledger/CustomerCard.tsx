'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Phone, Clock } from 'lucide-react';
import type { CustomerSummary, Language } from '@/types';
import { formatDateShort, formatINR } from '@/lib/utils';
import { getDictionary } from '@/lib/i18n';
import { Badge } from '@/components/ui/Badge';

interface CustomerCardProps {
  customer: CustomerSummary;
  language: Language;
  offlinePendingAmount?: number;
  offlineCount?: number;
}

export function CustomerCard({
  customer,
  language,
  offlinePendingAmount = 0,
  offlineCount = 0,
}: CustomerCardProps) {
  const t = getDictionary(language);
  const displayPending = Math.round((customer.totalPending + offlinePendingAmount) * 100) / 100;
  const isPaid = displayPending <= 0;

  return (
    <Link
      href={`/customers/${customer.id}`}
      className="group flex min-h-[76px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:border-emerald-300 hover:shadow-md active:scale-[0.99]"
    >
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-emerald-800">
            {customer.name}
          </h3>
          {offlineCount > 0 && (
            <Badge variant="amber">
              <Clock className="h-3 w-3" />
              {offlineCount}
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Phone className="h-3 w-3" />
            {customer.phone}
          </span>
          <span>{formatDateShort(customer.lastUpdatedAt, language)}</span>
        </div>
        {isPaid && customer.deleteAt && (
          <p className="text-[11px] font-medium text-emerald-700">
            {t.autoDeleteNote(formatDateShort(customer.deleteAt, language))}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0 text-right">
        <div>
          {isPaid ? (
            <Badge variant="emerald">{t.paidBadge}</Badge>
          ) : (
            <span className="block text-lg font-extrabold tabular-nums text-red-600 leading-none">
              {formatINR(displayPending)}
            </span>
          )}
        </div>
        <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-emerald-700 transition-transform group-hover:translate-x-0.5" />
      </div>
    </Link>
  );
}
