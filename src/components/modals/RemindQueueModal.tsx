'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, MessageCircle, MessageSquare, SkipForward, X } from 'lucide-react';
import type { CustomerSummary, Language, TransactionRecord } from '@/types';
import { buildSmsBillMessage, buildWhatsAppBillMessage, getDictionary } from '@/lib/i18n';
import { buildSmsLink, buildWhatsAppLink, formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

interface QueueItem {
  customer: CustomerSummary;
  transactions: TransactionRecord[];
}

interface RemindQueueModalProps {
  open: boolean;
  shopName: string;
  language: Language;
  onClose: () => void;
}

export function RemindQueueModal({
  open,
  shopName,
  language,
  onClose,
}: RemindQueueModalProps) {
  const t = getDictionary(language);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [index, setIndex] = useState(0);
  const [sentCount, setSentCount] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setIndex(0);
    setSentCount(0);
    setError('');
    fetch('/api/customers/remind-queue', { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || 'Could not load queue');
        setQueue(Array.isArray(data?.queue) ? data.queue : []);
      })
      .catch((err) => setError(err?.message || 'Failed to load pending customers'))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  const current = queue[index];
  const finished = !loading && (queue.length === 0 || index >= queue.length);
  const progress = queue.length > 0 ? Math.round((Math.min(index, queue.length) / queue.length) * 100) : 0;

  const handleSendAndNext = () => {
    if (!current) return;
    const msg = buildWhatsAppBillMessage({
      lang: language,
      shopName,
      customerName: current.customer.name,
      totalPending: current.customer.totalPending,
      transactions: current.transactions,
      lastSettledAt: current.customer.lastSettledAt,
      lastSettlement: current.customer.settlementHistory?.[0] || null,
    });
    const url = buildWhatsAppLink(current.customer.phone, msg);
    window.open(url, '_blank', 'noopener,noreferrer');
    setSentCount((c) => c + 1);
    setIndex((i) => i + 1);
  };

  const handleSmsAndNext = () => {
    if (!current) return;
    const msg = buildSmsBillMessage({
      lang: language,
      shopName,
      customerName: current.customer.name,
      totalPending: current.customer.totalPending,
      transactions: current.transactions,
      lastSettledAt: current.customer.lastSettledAt,
      lastSettlement: current.customer.settlementHistory?.[0] || null,
    });
    window.location.href = buildSmsLink(current.customer.phone, msg);
    setSentCount((c) => c + 1);
    setIndex((i) => i + 1);
  };

  return (
    <div
      className="fixed inset-0 z-[88] flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="kk-animate-pop w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">{t.remindAllPending}</h2>
            {queue.length > 0 && !finished && (
              <p className="text-xs font-semibold text-slate-500">
                {index + 1} / {queue.length} · Sent {sentCount}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center py-8 gap-2 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
            <span className="text-sm font-medium">{t.loading}</span>
          </div>
        )}

        {!loading && error && (
          <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
            {error}
          </p>
        )}

        {!loading && !error && finished && (
          <div className="flex flex-col items-center text-center py-6 space-y-3">
            <CheckCircle2 className="h-12 w-12 text-emerald-600" />
            <p className="text-base font-bold text-slate-900">
              {queue.length === 0 ? 'No pending balances right now!' : `All done! Reminded ${sentCount} of ${queue.length}.`}
            </p>
            <Button onClick={onClose} fullWidth>
              {t.done}
            </Button>
          </div>
        )}

        {!loading && !error && current && (
          <div className="space-y-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {current.customer.name}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 tabular-nums">
                    +91 {current.customer.phone}
                  </p>
                </div>
                <span className="text-xl font-extrabold tabular-nums text-red-600">
                  {formatINR(current.customer.totalPending)}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {current.transactions.length} recent {current.transactions.length === 1 ? 'entry' : 'entries'} included in bill
              </p>
            </div>

            <Button variant="whatsapp" size="lg" fullWidth onClick={handleSendAndNext}>
              <MessageCircle className="h-5 w-5" />
              {t.sendAndNext}
            </Button>

            <Button variant="outline" fullWidth onClick={handleSmsAndNext}>
              <MessageSquare className="h-4 w-4" />
              {t.sendSms} & Next →
            </Button>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="outline"
                onClick={() => setIndex((i) => i + 1)}
              >
                <SkipForward className="h-4 w-4" />
                {t.skip}
              </Button>
              <Button variant="ghost" onClick={onClose}>
                {t.close}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
