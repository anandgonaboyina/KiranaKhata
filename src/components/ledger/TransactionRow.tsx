'use client';

import React from 'react';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Loader2, Pencil, Trash2 } from 'lucide-react';
import type { Language, TransactionRecord } from '@/types';
import { getDictionary } from '@/lib/i18n';
import { formatDateShort, formatDateWithWeekday, formatINR } from '@/lib/utils';

interface TransactionRowProps {
  tx: TransactionRecord;
  language: Language;
  onEdit: (tx: TransactionRecord) => void;
  onDelete: (tx: TransactionRecord) => void;
  onMarkPaid?: (tx: TransactionRecord) => void;
  markingPaid?: boolean;
  isOfflineQueued?: boolean;
}

export function TransactionRow({
  tx,
  language,
  onEdit,
  onDelete,
  onMarkPaid,
  markingPaid = false,
  isOfflineQueued = false,
}: TransactionRowProps) {
  const t = getDictionary(language);
  const isPayment = tx.type === 'payment';
  const isItemPaid = !isPayment && Boolean(tx.isPaid);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div
          className={
            isPayment || isItemPaid
              ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700'
              : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600'
          }
        >
          {isPayment ? (
            <ArrowDownLeft className="h-5 w-5" />
          ) : isItemPaid ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : (
            <ArrowUpRight className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <p
              className={
                isItemPaid
                  ? 'truncate text-sm font-semibold text-slate-500 line-through'
                  : 'truncate text-sm font-bold text-slate-900'
              }
            >
              {tx.itemName}
              {!isPayment && tx.quantity && tx.quantity !== 1 ? (
                <span className="ml-1.5 text-xs font-semibold text-slate-500">
                  ({tx.quantity} × {formatINR(tx.unitPrice ?? tx.amount / tx.quantity)})
                </span>
              ) : null}
            </p>
            {isItemPaid && (
              <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                {t.itemPaidBadge}
              </span>
            )}
          </div>
          <p className="text-xs font-medium text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{formatDateWithWeekday(tx.date, language)}</span>
            {isItemPaid && tx.paidAt && (
              <span className="text-emerald-700">· Paid {formatDateShort(tx.paidAt, language)}</span>
            )}
            {isOfflineQueued && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                Offline
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-[52px] sm:pl-0">
        <span
          className={
            isPayment
              ? 'text-base font-extrabold tabular-nums text-emerald-700'
              : isItemPaid
                ? 'text-base font-bold tabular-nums text-slate-400 line-through'
                : 'text-base font-extrabold tabular-nums text-red-600'
          }
        >
          {isPayment ? '−' : '+'}
          {formatINR(tx.amount)}
        </span>

        <div className="flex items-center gap-1">
          {!isOfflineQueued && !isPayment && !isItemPaid && onMarkPaid && (
            <button
              type="button"
              disabled={markingPaid}
              onClick={() => onMarkPaid(tx)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 active:scale-[0.97] disabled:opacity-50 cursor-pointer"
            >
              {markingPaid ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>{t.markItemPaid}</span>
            </button>
          )}

          {!isOfflineQueued && (
            <>
              <button
                type="button"
                onClick={() => onEdit(tx)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                aria-label="Edit entry"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(tx)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                aria-label="Delete entry"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
