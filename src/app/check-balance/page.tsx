'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Phone,
  Search,
  Store,
} from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatDateShort, formatINR, cn } from '@/lib/utils';
import type { PublicCustomerShopBalance } from '@/types';

export default function CheckBalancePage() {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [records, setRecords] = useState<PublicCustomerShopBalance[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(
        `/api/public/customer-balance?phone=${encodeURIComponent(phone.trim())}`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Enter a valid 10-digit Indian mobile number.');
        setRecords([]);
        setSelectedShopId(null);
        setSearched(false);
        return;
      }
      const list: PublicCustomerShopBalance[] = Array.isArray(data?.records)
        ? data.records
        : [];
      setRecords(list);
      setSelectedShopId(list[0]?.shopId || null);
      setSearched(true);
    } catch {
      setError('Network error. Please check your internet and try again.');
    } finally {
      setLoading(false);
    }
  };

  const activeRecord =
    records.find((r) => r.shopId === selectedShopId) || records[0] || null;
  const totalAcrossShops = Math.round(
    records.reduce((acc, r) => acc + r.totalPending, 0) * 100
  ) / 100;

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f8f6]">
      <header className="w-full border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="text-base font-extrabold text-slate-900">
              Kirana<span className="text-emerald-700">Khata</span>
            </span>
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Shop Login
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 space-y-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Check Your Balance
            </h1>
            <p className="text-sm text-slate-600">
              Enter your mobile number to view your pending balance and itemized bills across
              KiranaKhata shops.
            </p>
          </div>

          <form onSubmit={handleCheck} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="Enter 10-digit mobile number"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <Button type="submit" size="lg" loading={loading} className="sm:w-44">
              <Search className="h-4 w-4" />
              Check Balance
            </Button>
          </form>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}
        </section>

        {searched && records.length === 0 && (
          <section className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-2">
            <Phone className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="text-base font-bold text-slate-900">No records found</h2>
            <p className="text-sm text-slate-500">
              No shop has added this mobile number yet, or your account has already been cleared.
            </p>
          </section>
        )}

        {searched && records.length > 0 && (
          <div className="space-y-4">
            {/* Multi-shop selector */}
            <section className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {records.length === 1
                    ? 'Your Shop Account'
                    : `Select Shop (${records.length} shops found)`}
                </p>
                {records.length > 1 && (
                  <p className="text-xs font-bold text-slate-700">
                    All shops total:{' '}
                    <span className="text-red-600 tabular-nums">
                      {formatINR(totalAcrossShops)}
                    </span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {records.map((r) => {
                  const selected = activeRecord?.shopId === r.shopId;
                  return (
                    <button
                      key={r.shopId}
                      type="button"
                      onClick={() => setSelectedShopId(r.shopId)}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer',
                        selected
                          ? 'border-emerald-600 bg-emerald-50/70 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-emerald-300'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                            selected
                              ? 'bg-emerald-700 text-white'
                              : 'bg-slate-100 text-slate-600'
                          )}
                        >
                          <Store className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-slate-900">
                            {r.shopName}
                          </p>
                          <p className="truncate text-xs text-slate-500">{r.customerName}</p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {r.totalPending <= 0 ? (
                          <Badge variant="emerald">Paid</Badge>
                        ) : (
                          <span className="text-base font-extrabold tabular-nums text-red-600">
                            {formatINR(r.totalPending)}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Selected shop itemized bill */}
            {activeRecord && (
              <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {activeRecord.shopName}
                    </h2>
                    <p className="text-xs font-medium text-slate-500">
                      {activeRecord.customerName} · Updated{' '}
                      {formatDateShort(activeRecord.lastUpdatedAt, activeRecord.shopLanguage)}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">
                      Pending Amount
                    </span>
                    {activeRecord.totalPending <= 0 ? (
                      <Badge variant="emerald" className="mt-1 text-sm px-3 py-1">
                        Cleared / Paid
                      </Badge>
                    ) : (
                      <p className="text-3xl font-extrabold tabular-nums text-red-600">
                        {formatINR(activeRecord.totalPending)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Recent Items & Payments ({activeRecord.transactions.length})
                  </p>

                  {activeRecord.transactions.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4 text-center">
                      No transactions recorded yet.
                    </p>
                  ) : (
                    activeRecord.transactions.map((tx) => {
                      const isPayment = tx.type === 'payment';
                      const isItemPaid = !isPayment && tx.isPaid;
                      return (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={
                                isPayment || isItemPaid
                                  ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700'
                                  : 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-600'
                              }
                            >
                              {isPayment ? (
                                <ArrowDownLeft className="h-4 w-4" />
                              ) : isItemPaid ? (
                                <CheckCircle2 className="h-4 w-4" />
                              ) : (
                                <ArrowUpRight className="h-4 w-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p
                                className={
                                  isItemPaid
                                    ? 'truncate text-sm font-medium text-slate-500 line-through'
                                    : 'truncate text-sm font-bold text-slate-900'
                                }
                              >
                                {tx.itemName}
                              </p>
                              <p className="text-xs text-slate-500">
                                {formatDateShort(tx.date, activeRecord.shopLanguage)}
                                {isItemPaid ? ' · Paid' : ''}
                              </p>
                            </div>
                          </div>

                          <span
                            className={
                              isPayment
                                ? 'text-sm font-extrabold tabular-nums text-emerald-700 shrink-0'
                                : isItemPaid
                                  ? 'text-sm font-semibold tabular-nums text-slate-400 line-through shrink-0'
                                  : 'text-sm font-extrabold tabular-nums text-red-600 shrink-0'
                            }
                          >
                            {isPayment ? '−' : '+'}
                            {formatINR(tx.amount)}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70 px-4 py-4 text-center text-xs text-slate-500">
        Powered by <strong className="text-slate-700">KiranaKhata</strong> · Read-only balance lookup
      </footer>
    </div>
  );
}
