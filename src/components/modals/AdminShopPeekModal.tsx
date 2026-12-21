'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Phone, Users, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { formatDateShort, formatINR } from '@/lib/utils';
import type { AdminShopCustomerPeek } from '@/types';

interface AdminShopPeekModalProps {
  shopId: string | null;
  shopName: string;
  onClose: () => void;
}

export function AdminShopPeekModal({
  shopId,
  shopName,
  onClose,
}: AdminShopPeekModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customers, setCustomers] = useState<AdminShopCustomerPeek[]>([]);
  const [summary, setSummary] = useState({
    customerCount: 0,
    pendingCount: 0,
    totalPending: 0,
  });

  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    setError('');
    setCustomers([]);
    fetch(`/api/admin/shops/${shopId}/customers`, { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || 'Could not load customers');
        setCustomers(Array.isArray(data?.customers) ? data.customers : []);
        if (data?.summary) setSummary(data.summary);
      })
      .catch((err) => setError(err?.message || 'Failed to load customer list'))
      .finally(() => setLoading(false));
  }, [shopId]);

  if (!shopId) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="kk-animate-pop flex max-h-[85vh] w-full max-w-lg flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-5">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Active Usage Peek (Read-Only)
            </p>
            <h2 className="truncate text-lg font-extrabold text-slate-900 mt-0.5">
              {shopName}
            </h2>
            {!loading && !error && (
              <p className="text-xs font-medium text-slate-600 mt-1">
                {summary.customerCount} customers · {summary.pendingCount} pending ·{' '}
                <strong className="text-red-600 tabular-nums">
                  {formatINR(summary.totalPending)}
                </strong>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
              <span className="text-sm font-medium">Loading customers...</span>
            </div>
          )}

          {!loading && error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}

          {!loading && !error && customers.length === 0 && (
            <div className="py-10 text-center space-y-1.5 text-slate-500">
              <Users className="mx-auto h-8 w-8 text-slate-300" />
              <p className="text-sm font-bold text-slate-700">No customers yet</p>
              <p className="text-xs">This shop hasn&apos;t added any customers yet.</p>
            </div>
          )}

          {!loading && !error && customers.length > 0 && (
            <div className="space-y-2">
              {customers.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{c.name}</p>
                    <p className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {c.phone}
                      </span>
                      <span>· {formatDateShort(c.lastUpdatedAt, 'en')}</span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {c.totalPending <= 0 ? (
                      <Badge variant="emerald">Paid</Badge>
                    ) : (
                      <span className="text-sm font-extrabold tabular-nums text-red-600">
                        {formatINR(c.totalPending)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
