'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CalendarPlus,
  CheckCircle2,
  Eye,
  Search,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useApp } from '@/components/layout/AppProvider';
import { AdminShopPeekModal } from '@/components/modals/AdminShopPeekModal';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn, formatDateShort, formatINR } from '@/lib/utils';
import type { AdminShopRow } from '@/types';

type ShopFilter = 'all' | 'expired' | 'expiring_soon' | 'active' | 'trial';
type ShopSort = 'due_soonest' | 'newest' | 'most_customers' | 'highest_pending';

export default function AdminPage() {
  const { showCloudSaved, refreshProfile } = useApp();
  const [shops, setShops] = useState<AdminShopRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ShopFilter>('all');
  const [sortBy, setSortBy] = useState<ShopSort>('due_soonest');
  const [busyShopId, setBusyShopId] = useState<string | null>(null);
  const [customDaysMap, setCustomDaysMap] = useState<Record<string, string>>({});
  const [peekShop, setPeekShop] = useState<{ id: string; name: string } | null>(null);
  const [expireTarget, setExpireTarget] = useState<AdminShopRow | null>(null);

  // Config form
  const [adminPhone, setAdminPhone] = useState('');
  const [upiId, setUpiId] = useState('');
  const [upiName, setUpiName] = useState('KiranaKhata');
  const [monthlyFee, setMonthlyFee] = useState('35');
  const [savingConfig, setSavingConfig] = useState(false);
  const [configError, setConfigError] = useState('');
  const [actionError, setActionError] = useState('');

  const loadAdminData = useCallback(async (searchText = '') => {
    try {
      const qs = searchText ? `?q=${encodeURIComponent(searchText)}` : '';
      const [shopsRes, cfgRes] = await Promise.all([
        fetch(`/api/admin/shops${qs}`, { cache: 'no-store' }),
        fetch('/api/admin/config', { cache: 'no-store' }),
      ]);
      if (shopsRes.ok) {
        const d = await shopsRes.json();
        setShops(Array.isArray(d?.shops) ? d.shops : []);
      }
      if (cfgRes.ok) {
        const c = await cfgRes.json();
        if (c?.config) {
          setAdminPhone(c.config.adminPhone || '');
          setUpiId(c.config.upiId || '');
          setUpiName(c.config.upiName || 'KiranaKhata');
          setMonthlyFee(String(c.config.monthlyFee ?? 35));
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadAdminData(query.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, loadAdminData]);

  const counts = useMemo(() => {
    let expired = 0;
    let expiringSoon = 0;
    let active = 0;
    let trial = 0;
    for (const s of shops) {
      if (s.isExpired) expired += 1;
      else if (s.daysRemaining <= 3) expiringSoon += 1;
      if (s.effectiveStatus === 'active') active += 1;
      if (s.effectiveStatus === 'trial') trial += 1;
    }
    return { total: shops.length, expired, expiringSoon, active, trial };
  }, [shops]);

  const filteredAndSortedShops = useMemo(() => {
    const filtered = shops.filter((s) => {
      if (filter === 'expired') return s.isExpired;
      if (filter === 'expiring_soon') return !s.isExpired && s.daysRemaining <= 3;
      if (filter === 'active') return s.effectiveStatus === 'active';
      if (filter === 'trial') return s.effectiveStatus === 'trial';
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'due_soonest') {
        if (a.isExpired !== b.isExpired) return a.isExpired ? -1 : 1;
        return a.daysRemaining - b.daysRemaining;
      }
      if (sortBy === 'most_customers') {
        return (b.customerCount || 0) - (a.customerCount || 0);
      }
      if (sortBy === 'highest_pending') {
        return (b.totalPendingAmount || 0) - (a.totalPendingAmount || 0);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [shops, filter, sortBy]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigError('');
    setSavingConfig(true);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminPhone,
          upiId: upiId.trim(),
          upiName: upiName.trim(),
          monthlyFee: Number(monthlyFee),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setConfigError(data?.error || 'Could not update settings.');
        return;
      }
      await refreshProfile();
      showCloudSaved('Settings saved to cloud');
    } catch {
      setConfigError('Network error while saving settings.');
    } finally {
      setSavingConfig(false);
    }
  };

  const runShopAction = async (
    shopId: string,
    payload: { action: 'mark_paid' | 'extend_days' | 'expire'; days?: number; amount?: number }
  ) => {
    setActionError('');
    setBusyShopId(shopId);
    try {
      const res = await fetch(`/api/admin/shops/${shopId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(data?.error || 'Action failed.');
        return;
      }
      setShops((prev) =>
        prev.map((s) =>
          s.id === shopId
            ? {
                ...s,
                ...data.shop,
                customerCount: s.customerCount,
                pendingCustomerCount: s.pendingCustomerCount,
                totalPendingAmount: s.totalPendingAmount,
              }
            : s
        )
      );
      showCloudSaved('Shop updated in cloud');
    } catch {
      setActionError('Network error.');
    } finally {
      setBusyShopId(null);
    }
  };

  return (
    <AppShell allowWhenExpired>
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Admin Console</h1>
            <p className="text-xs font-medium text-slate-500">
              Manage shop subscriptions, UPI billing, and active usage.
            </p>
          </div>
        </div>

        {/* AdminConfig Settings Card */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <Settings className="h-4 w-4 text-emerald-700" />
            <h2>Billing & Admin Settings</h2>
          </div>

          <form onSubmit={handleSaveConfig} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Admin Phone (Login + WhatsApp Help)"
              inputMode="tel"
              value={adminPhone}
              onChange={(e) => setAdminPhone(e.target.value)}
              required
            />
            <Input
              label="Monthly Fee (₹ INR)"
              type="number"
              min="1"
              step="1"
              value={monthlyFee}
              onChange={(e) => setMonthlyFee(e.target.value)}
              required
            />
            <Input
              label="UPI ID"
              placeholder="yourname@upi"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
            />
            <Input
              label="UPI Payee Name"
              placeholder="KiranaKhata"
              value={upiName}
              onChange={(e) => setUpiName(e.target.value)}
              required
            />
            {configError && (
              <p className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                {configError}
              </p>
            )}
            <div className="sm:col-span-2">
              <Button type="submit" loading={savingConfig}>
                Save Billing Settings
              </Button>
            </div>
          </form>
        </section>

        {/* Registered Shops */}
        <section className="space-y-4">
          {/* Quick stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
              <span className="text-[11px] font-bold uppercase text-slate-500">Shops</span>
              <p className="text-2xl font-extrabold tabular-nums text-slate-900 mt-0.5">
                {counts.total}
              </p>
            </div>
            <div className="rounded-2xl border border-red-200 bg-red-50/70 p-3.5">
              <span className="text-[11px] font-bold uppercase text-red-700">Expired</span>
              <p className="text-2xl font-extrabold tabular-nums text-red-700 mt-0.5">
                {counts.expired}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
              <span className="text-[11px] font-bold uppercase text-amber-800">Due ≤ 3d</span>
              <p className="text-2xl font-extrabold tabular-nums text-amber-800 mt-0.5">
                {counts.expiringSoon}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
              <span className="text-[11px] font-bold uppercase text-emerald-800">Active / Trial</span>
              <p className="text-2xl font-extrabold tabular-nums text-emerald-800 mt-0.5">
                {counts.active + counts.trial}
              </p>
            </div>
          </div>

          {/* Search + Sort */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search shop, phone, or email..."
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="admin-sort" className="text-xs font-bold text-slate-500 whitespace-nowrap">
                Sort:
              </label>
              <select
                id="admin-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ShopSort)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              >
                <option value="due_soonest">Expired / Due Soonest</option>
                <option value="newest">Newest Joined</option>
                <option value="most_customers">Most Customers</option>
                <option value="highest_pending">Highest Pending</option>
              </select>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All (${counts.total})` },
                { id: 'expired', label: `Expired (${counts.expired})` },
                { id: 'expiring_soon', label: `Due ≤3d (${counts.expiringSoon})` },
                { id: 'active', label: `Active (${counts.active})` },
                { id: 'trial', label: `Trial (${counts.trial})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'min-h-[38px] rounded-xl px-3.5 text-xs font-bold border transition-colors cursor-pointer',
                  filter === tab.id
                    ? tab.id === 'expired'
                      ? 'bg-red-600 text-white border-red-600'
                      : tab.id === 'expiring_soon'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {actionError && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              {actionError}
            </p>
          )}

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
          ) : filteredAndSortedShops.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No shops match this filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredAndSortedShops.map((s) => {
                const customDays = Number(customDaysMap[s.id] || '7');
                const busy = busyShopId === s.id;
                return (
                  <div
                    key={s.id}
                    className={cn(
                      'rounded-2xl border bg-white p-4 sm:p-5 shadow-sm space-y-3 transition-colors',
                      s.isExpired
                        ? 'border-red-200'
                        : s.daysRemaining <= 3
                          ? 'border-amber-200'
                          : 'border-slate-200'
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPeekShop({ id: s.id, name: s.shopName })}
                            className="text-base font-extrabold text-slate-900 hover:text-emerald-700 hover:underline text-left cursor-pointer"
                          >
                            {s.shopName}
                          </button>
                          {s.effectiveStatus === 'active' && (
                            <Badge variant="emerald">Active</Badge>
                          )}
                          {s.effectiveStatus === 'trial' && (
                            <Badge variant="blue">Trial</Badge>
                          )}
                          {s.effectiveStatus === 'expired' && (
                            <Badge variant="red">Expired</Badge>
                          )}
                        </div>
                        <p className="text-xs font-medium text-slate-600 tabular-nums">
                          {s.phone ? `+91 ${s.phone}` : 'No phone yet'} · {s.email}
                        </p>
                        <button
                          type="button"
                          onClick={() => setPeekShop({ id: s.id, name: s.shopName })}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                        >
                          <Users className="h-3.5 w-3.5" />
                          <span>
                            {s.customerCount} customers · {formatINR(s.totalPendingAmount)} pending
                          </span>
                          <Eye className="h-3 w-3 ml-0.5" />
                        </button>
                      </div>

                      <div className="text-left sm:text-right text-xs space-y-0.5">
                        <p
                          className={cn(
                            'font-extrabold',
                            s.isExpired
                              ? 'text-red-700'
                              : s.daysRemaining <= 3
                                ? 'text-amber-700'
                                : 'text-slate-900'
                          )}
                        >
                          {s.isExpired
                            ? `${Math.max(1, Math.abs(s.daysRemaining))}d overdue`
                            : `${s.daysRemaining}d remaining`}
                        </p>
                        <p className="text-slate-500">
                          Valid till: {formatDateShort(s.subscriptionExpiresAt, 'en')}
                        </p>
                        <p className="text-slate-500">
                          Last paid:{' '}
                          {s.lastPaidAt
                            ? `${formatDateShort(s.lastPaidAt, 'en')} (${formatINR(s.lastPaidAmount ?? 0)})`
                            : 'Free trial'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <Button
                        size="sm"
                        loading={busy}
                        onClick={() =>
                          runShopAction(s.id, {
                            action: 'mark_paid',
                            days: 30,
                            amount: Number(monthlyFee) || 35,
                          })
                        }
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Mark Paid (+30d)
                      </Button>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="1"
                          max="365"
                          value={customDaysMap[s.id] ?? '7'}
                          onChange={(e) =>
                            setCustomDaysMap((prev) => ({ ...prev, [s.id]: e.target.value }))
                          }
                          className="h-10 w-16 rounded-lg border border-slate-300 px-2 text-center text-sm font-bold"
                          aria-label="Custom days"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy || !Number.isFinite(customDays) || customDays < 1}
                          onClick={() =>
                            runShopAction(s.id, {
                              action: 'extend_days',
                              days: Math.round(customDays),
                              amount: 0,
                            })
                          }
                        >
                          <CalendarPlus className="h-4 w-4" />
                          Extend
                        </Button>
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPeekShop({ id: s.id, name: s.shopName })}
                      >
                        <Eye className="h-4 w-4" />
                        View Customers
                      </Button>

                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onClick={() => setExpireTarget(s)}
                      >
                        <Ban className="h-4 w-4" />
                        Expire
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <AdminShopPeekModal
        shopId={peekShop?.id || null}
        shopName={peekShop?.name || ''}
        onClose={() => setPeekShop(null)}
      />

      <ConfirmModal
        open={Boolean(expireTarget)}
        title="Expire Shop Plan?"
        body={
          expireTarget
            ? `Block ledger access for "${expireTarget.shopName}" immediately until they renew? Their offline items will still sync safely.`
            : ''
        }
        confirmLabel="Expire Now"
        cancelLabel="Cancel"
        danger
        loading={Boolean(expireTarget && busyShopId === expireTarget.id)}
        onConfirm={async () => {
          if (!expireTarget) return;
          await runShopAction(expireTarget.id, { action: 'expire' });
          setExpireTarget(null);
        }}
        onCancel={() => setExpireTarget(null)}
      />
    </AppShell>
  );
}
