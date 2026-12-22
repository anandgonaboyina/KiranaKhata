'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, Plus, Search, Users, Wallet } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useApp } from '@/components/layout/AppProvider';
import { getDictionary } from '@/lib/i18n';
import { formatINR } from '@/lib/utils';
import { CustomerCard } from '@/components/ledger/CustomerCard';
import { AddCustomerModal } from '@/components/modals/AddCustomerModal';
import { RemindQueueModal } from '@/components/modals/RemindQueueModal';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import type { CustomerSummary } from '@/types';
import { cn } from '@/lib/utils';

export default function DashboardPage() {
  const { shop, language, isOnline, pendingQueue, showCloudSaved } = useApp();
  const t = getDictionary(language);

  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [summary, setSummary] = useState({ totalPending: 0, pendingCount: 0, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid'>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [remindOpen, setRemindOpen] = useState(false);
  const [toast, setToast] = useState('');

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  const cacheKey = shop?.id ? `kk_customers_cache_${shop.id}` : 'kk_customers_cache_default';

  // Immediately hydrate cached customer list so offline ALWAYS shows customers
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          customers?: CustomerSummary[];
          summary?: { totalPending: number; pendingCount: number; totalCount: number };
        };
        if (Array.isArray(parsed?.customers) && parsed.customers.length > 0) {
          setCustomers(parsed.customers);
          if (parsed.summary) setSummary(parsed.summary);
          setLoading(false);
        }
      }
    } catch {
      // ignore invalid cache
    }
  }, [cacheKey]);

  const loadCustomers = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setLoading(false);
      return;
    }
    try {
      const qs = new URLSearchParams();
      if (debouncedQuery) qs.set('q', debouncedQuery);
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      const res = await fetch(`/api/customers?${qs.toString()}`, { cache: 'no-store' });
      if (!res.ok) {
        if (res.status === 402) return; // Blocking modal shown by AppShell
        return;
      }
      const data = await res.json();
      const list = Array.isArray(data?.customers) ? data.customers : [];
      setCustomers(list);
      if (data?.summary) setSummary(data.summary);
      // Save full unfiltered list locally for instant offline access
      if (!debouncedQuery && statusFilter === 'all') {
        try {
          window.localStorage.setItem(
            cacheKey,
            JSON.stringify({ customers: list, summary: data?.summary })
          );
        } catch {
          // ignore storage quota
        }
      }
    } catch {
      // Keep cached loaded view when offline
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, statusFilter, cacheKey]);

  useEffect(() => {
    if (shop?.isExpired && shop.role !== 'admin') {
      setLoading(false);
      return;
    }
    loadCustomers();
  }, [loadCustomers, shop?.isExpired, shop?.role]);

  // Reload whenever offline queue finishes syncing
  useEffect(() => {
    const handler = () => loadCustomers();
    window.addEventListener('kk-ledger-refresh', handler);
    return () => window.removeEventListener('kk-ledger-refresh', handler);
  }, [loadCustomers]);

  // Map queued offline items onto existing or temp customers
  const { offlineByCustomer, offlineNewCustomers, offlineTotal } = useMemo(() => {
    const byId = new Map<string, { amount: number; count: number }>();
    const newList: CustomerSummary[] = [];
    let extraTotal = 0;

    for (const q of pendingQueue) {
      const amt = q.amount && q.amount > 0 ? q.amount : 0;
      extraTotal += amt;
      if (q.kind === 'add_item' && q.customerId) {
        const cur = byId.get(q.customerId) || { amount: 0, count: 0 };
        byId.set(q.customerId, { amount: cur.amount + amt, count: cur.count + 1 });
      } else if (q.kind === 'new_customer_with_optional_item') {
        const existingLocal = newList.find((c) => c.phone === q.customerPhone);
        if (!existingLocal) {
          newList.push({
            id: q.tempCustomerId || `temp_${q.clientTxId}`,
            shopId: 'offline',
            name: q.customerName || 'Offline Customer',
            phone: q.customerPhone || '',
            photoUrl: null,
            totalPending: amt,
            lastUpdatedAt: q.createdAt,
            status: amt > 0 ? 'active' : 'paid',
            deleteAt: null,
            createdAt: q.createdAt,
          });
        }
      }
    }
    return {
      offlineByCustomer: byId,
      offlineNewCustomers: newList,
      offlineTotal: extraTotal,
    };
  }, [pendingQueue]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2800);
  };

  const visibleCustomers = useMemo(() => {
    const q = debouncedQuery.toLowerCase();
    const digits = debouncedQuery.replace(/\D/g, '').replace(/^91/, '');
    return customers.filter((c) => {
      if (statusFilter === 'pending' && c.totalPending <= 0) return false;
      if (statusFilter === 'paid' && c.totalPending > 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (digits.length > 0 && c.phone.includes(digits))
      );
    });
  }, [customers, debouncedQuery, statusFilter]);

  const combinedTotalPending = Math.round((summary.totalPending + offlineTotal) * 100) / 100;

  return (
    <AppShell>
      <div className="space-y-5 pb-20 sm:pb-6">
        {!isOnline && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
            Showing saved customers offline. Any items you add will sync automatically when internet returns.
          </div>
        )}

        {/* Top summary cards */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800">
              <Wallet className="h-4 w-4 text-emerald-700" />
              <span>{t.totalPendingLabel}</span>
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-extrabold tabular-nums text-slate-950">
              {formatINR(combinedTotalPending)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <Users className="h-4 w-4 text-slate-600" />
              <span>{t.customersLabel}</span>
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-extrabold tabular-nums text-slate-950">
              {summary.pendingCount}
              <span className="ml-1.5 text-sm font-semibold text-slate-500">
                / {summary.totalCount + offlineNewCustomers.length}
              </span>
            </p>
          </div>
        </section>

        {/* Actions row (desktop + tablet) */}
        <section className="hidden sm:flex items-center justify-between gap-3">
          <Button
            variant="whatsapp"
            onClick={() => setRemindOpen(true)}
            disabled={summary.pendingCount === 0}
          >
            <BellRing className="h-4 w-4" />
            {t.remindAllPending}
          </Button>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.addCustomer}
          </Button>
        </section>

        {/* Sticky search & filters */}
        <section className="sticky top-16 z-20 -mx-4 px-4 py-2.5 bg-[#f6f8f6]/95 backdrop-blur-md space-y-2.5 border-b border-slate-200/60 sm:border-0 sm:bg-transparent sm:backdrop-blur-none sm:static sm:p-0 sm:mx-0">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-base text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>

          <div className="flex items-center gap-2">
            {(
              [
                { id: 'all', label: t.allCustomers },
                { id: 'pending', label: t.pendingCustomers },
                { id: 'paid', label: t.paidCustomers },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  'min-h-[38px] rounded-xl px-3.5 text-xs font-bold border transition-colors cursor-pointer',
                  statusFilter === tab.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {toast && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900">
            {toast}
          </div>
        )}

        {/* Offline newly-added customers waiting to sync */}
        {offlineNewCustomers.length > 0 && (
          <section className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
              Pending Offline Sync
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {offlineNewCustomers.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/70 p-4"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-slate-900">{c.name}</h3>
                    <p className="text-xs font-medium text-amber-900 tabular-nums">{c.phone} · Saved locally</p>
                  </div>
                  <span className="text-lg font-extrabold tabular-nums text-amber-900">
                    {formatINR(c.totalPending)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Customer grid */}
        <section>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : visibleCustomers.length === 0 && offlineNewCustomers.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
              <p className="text-base font-bold text-slate-800">
                {debouncedQuery ? t.noMatches : t.noCustomersYet}
              </p>
              {!debouncedQuery && (
                <p className="text-sm text-slate-500">{t.noCustomersHint}</p>
              )}
              {!debouncedQuery && (
                <div className="pt-3">
                  <Button onClick={() => setAddOpen(true)}>
                    <Plus className="h-4 w-4" />
                    {t.addCustomer}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {visibleCustomers.map((customer) => {
                const offlineMeta = offlineByCustomer.get(customer.id);
                return (
                  <CustomerCard
                    key={customer.id}
                    customer={customer}
                    language={language}
                    offlinePendingAmount={offlineMeta?.amount || 0}
                    offlineCount={offlineMeta?.count || 0}
                  />
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Mobile bottom action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 pt-2.5 pb-safe sm:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            variant="whatsapp"
            onClick={() => setRemindOpen(true)}
            disabled={summary.pendingCount === 0}
          >
            <BellRing className="h-4 w-4" />
            Remind All
          </Button>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.addCustomer}
          </Button>
        </div>
      </div>

      <AddCustomerModal
        open={addOpen}
        language={language}
        isOnline={isOnline}
        onClose={() => setAddOpen(false)}
        onCreated={(_c, wasOffline) => {
          if (wasOffline) {
            showToast(t.savedLocallyOffline);
          } else {
            loadCustomers();
          }
        }}
        onCloudSaved={(msg) => showCloudSaved(msg)}
      />

      <RemindQueueModal
        open={remindOpen}
        shopName={shop?.shopName || 'KiranaKhata'}
        language={language}
        onClose={() => setRemindOpen(false)}
      />
    </AppShell>
  );
}
