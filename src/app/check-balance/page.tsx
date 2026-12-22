'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Globe,
  LogOut,
  MessageCircle,
  Phone,
  QrCode,
  RefreshCw,
  Search,
  Store,
  User,
} from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PhotoLightboxModal } from '@/components/modals/PhotoLightboxModal';
import { ShopQrModal } from '@/components/modals/ShopQrModal';
import { LanguagePickerModal } from '@/components/modals/LanguagePickerModal';
import { PushAlertToggle } from '@/components/ui/PushAlertToggle';
import { EnableAlertsBanner } from '@/components/ui/EnableAlertsBanner';
import {
  CUSTOMER_CACHE_KEY,
  CUSTOMER_PHONE_KEY,
} from '@/components/layout/CustomerReturnRedirect';
import { useApp } from '@/components/layout/AppProvider';
import { getAuthDict } from '@/lib/auth-i18n';
import { getDictionary, LANGUAGES, PRIMARY_LANGUAGES } from '@/lib/i18n';
import {
  buildWhatsAppLink,
  formatDateShort,
  formatDateWithWeekday,
  formatINR,
  cn,
} from '@/lib/utils';
import type { PublicCustomerShopBalance } from '@/types';

function CheckBalanceContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { language, setLanguage } = useApp();
  const t = getDictionary(language);
  const a = getAuthDict(language);

  const paramPhone = params.get('phone') || '';
  const [phone, setPhone] = useState(paramPhone);
  const [activePhone, setActivePhone] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [records, setRecords] = useState<PublicCustomerShopBalance[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [langModalOpen, setLangModalOpen] = useState(false);

  const isExtraLang = !PRIMARY_LANGUAGES.some((l) => l.code === language);
  const activeMeta = LANGUAGES.find((l) => l.code === language);

  const saveCustomerCache = (phone10: string, list: PublicCustomerShopBalance[]) => {
    try {
      window.localStorage.setItem(CUSTOMER_PHONE_KEY, phone10);
      window.localStorage.setItem(
        CUSTOMER_CACHE_KEY,
        JSON.stringify({ phone: phone10, records: list, cachedAt: Date.now() })
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const runLookup = useCallback(async (targetPhone: string, isRefresh = false) => {
    setError('');
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(
        `/api/public/customer-balance?phone=${encodeURIComponent(targetPhone.trim())}`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Enter a valid 10-digit Indian mobile number.');
        if (!isRefresh) {
          setRecords([]);
          setSelectedShopId(null);
          setSearched(false);
        }
        return;
      }
      const list: PublicCustomerShopBalance[] = Array.isArray(data?.records)
        ? data.records
        : [];
      const resolvedPhone = String(data?.phone || targetPhone.replace(/\D/g, '').slice(-10));
      setRecords(list);
      setSearched(true);
      setSelectedShopId((prev) =>
        prev && list.some((r) => r.shopId === prev) ? prev : list[0]?.shopId || null
      );

      if (list.length > 0) {
        setActivePhone(resolvedPhone);
        saveCustomerCache(resolvedPhone, list);
      } else {
        setActivePhone(null);
      }
    } catch {
      setError('Offline — showing last cached balance if available.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Hydrate instantly from cache on open, then auto-fetch fresh balances from cloud
  useEffect(() => {
    let target = paramPhone.trim();
    try {
      const cachedRaw = window.localStorage.getItem(CUSTOMER_CACHE_KEY);
      if (!target) {
        target = window.localStorage.getItem(CUSTOMER_PHONE_KEY) || '';
      }
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as {
          phone?: string;
          records?: PublicCustomerShopBalance[];
        };
        const cleanTarget = target.replace(/\D/g, '').slice(-10);
        if (
          cached?.phone &&
          (!cleanTarget || cached.phone === cleanTarget) &&
          Array.isArray(cached.records) &&
          cached.records.length > 0
        ) {
          setPhone(cached.phone);
          setActivePhone(cached.phone);
          setRecords(cached.records);
          setSelectedShopId(cached.records[0]?.shopId || null);
          setSearched(true);
        }
      }
    } catch {
      // Ignore invalid cache
    }

    if (target) {
      setPhone(target);
      runLookup(target, true);
    }
  }, [paramPhone, runLookup]);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    await runLookup(phone, false);
  };

  const handleCustomerLogout = () => {
    try {
      window.localStorage.removeItem(CUSTOMER_PHONE_KEY);
      window.localStorage.removeItem(CUSTOMER_CACHE_KEY);
    } catch {
      // Ignore storage errors
    }
    setActivePhone(null);
    setRecords([]);
    setSearched(false);
    setPhone('');
    router.push('/login');
  };

  const activeRecord =
    records.find((r) => r.shopId === selectedShopId) || records[0] || null;
  const totalAcrossShops = Math.round(
    records.reduce((acc, r) => acc + r.totalPending, 0) * 100
  ) / 100;

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f8f6]">
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-2 px-4">
          <Link href="/" className="flex items-center gap-2 min-w-0 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm shrink-0">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="text-base font-extrabold text-slate-900">
              Kirana<span className="text-emerald-700">Khata</span>
            </span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden sm:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              {PRIMARY_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLanguage(l.code)}
                  className={cn(
                    'min-h-[30px] rounded-lg px-2 text-xs font-bold transition-colors cursor-pointer',
                    language === l.code
                      ? 'bg-white text-emerald-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  )}
                >
                  {l.shortLabel}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setLangModalOpen(true)}
                className={cn(
                  'inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2 text-xs font-bold cursor-pointer',
                  isExtraLang ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-500'
                )}
              >
                <Globe className="h-3 w-3" />
                <span>{isExtraLang ? activeMeta?.shortLabel : t.moreLanguages}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setLangModalOpen(true)}
              className="inline-flex sm:hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
              aria-label={t.chooseLanguage}
            >
              <Globe className="h-4 w-4" />
            </button>

            {activePhone ? (
              <button
                type="button"
                onClick={handleCustomerLogout}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t.logout}</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[36px] items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                {a.loginLink}
              </Link>
            )}
          </div>
        </div>
      </header>

      {activeRecord && activePhone && (
        <EnableAlertsBanner
          mode="customer"
          language={language}
          customerId={activeRecord.customerId}
          customerPhone={activePhone}
        />
      )}

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:py-8 space-y-5">
        {/* Search card (hidden if already viewing active cached phone, with compact bar instead) */}
        {activePhone && searched && records.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-700">
              <Phone className="h-4 w-4 text-emerald-700" />
              <span className="tabular-nums font-extrabold text-slate-900">+91 {activePhone}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                loading={refreshing}
                onClick={() => runLookup(activePhone, true)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
              <button
                type="button"
                onClick={handleCustomerLogout}
                className="text-xs font-bold text-slate-500 hover:text-red-600 underline underline-offset-2 cursor-pointer px-1"
              >
                Switch
              </button>
            </div>
          </div>
        ) : (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {a.customerLoginTitle}
              </h1>
              <p className="text-sm text-slate-600">{a.customerLoginSubtitle}</p>
            </div>

            <form onSubmit={handleCheck} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Input
                  placeholder={a.mobileOnlyPlaceholder}
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" size="lg" loading={loading} className="sm:w-44">
                <Search className="h-4 w-4" />
                {a.checkBalanceButton}
              </Button>
            </form>
          </section>
        )}

        {error && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
            {error}
          </p>
        )}

        {searched && records.length === 0 && (
          <section className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-2">
            <Phone className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="text-base font-bold text-slate-900">
              {a.notRegisteredCustomer}
            </h2>
            <p className="text-xs text-slate-500">
              Ask your local shopkeeper to add this mobile number in KiranaKhata.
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
                    All shops:{' '}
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
                        'flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                        selected
                          ? 'border-emerald-600 bg-emerald-50/70 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-emerald-300'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {r.shopPhotoUrl ? (
                          <img
                            src={r.shopPhotoUrl}
                            alt={r.shopName}
                            className="h-12 w-12 shrink-0 rounded-xl object-cover border border-emerald-200"
                          />
                        ) : (
                          <div
                            className={cn(
                              'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl',
                              selected
                                ? 'bg-emerald-700 text-white'
                                : 'bg-slate-100 text-slate-600'
                            )}
                          >
                            <Store className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-slate-900">
                            {r.shopName}
                          </p>
                          <p className="truncate text-xs text-slate-500">{r.customerName}</p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {r.totalPending <= 0 ? (
                          <Badge variant="emerald">{t.paidBadge}</Badge>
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
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3.5">
                    {activeRecord.shopPhotoUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setLightbox({
                            src: activeRecord.shopPhotoUrl as string,
                            alt: activeRecord.shopName,
                          })
                        }
                        className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-emerald-200 shadow-sm cursor-pointer"
                        title="Tap to view shop photo"
                      >
                        <img
                          src={activeRecord.shopPhotoUrl}
                          alt={activeRecord.shopName}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                        <Store className="h-7 w-7" />
                      </div>
                    )}

                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900">
                        {activeRecord.shopName}
                      </h2>
                      <div className="flex items-center gap-2 mt-1">
                        {activeRecord.customerPhotoUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setLightbox({
                                src: activeRecord.customerPhotoUrl as string,
                                alt: activeRecord.customerName,
                              })
                            }
                            className="h-6 w-6 overflow-hidden rounded-full border border-slate-300 cursor-pointer"
                            title="Tap to view photo"
                          >
                            <img
                              src={activeRecord.customerPhotoUrl}
                              alt={activeRecord.customerName}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ) : (
                          <User className="h-3.5 w-3.5 text-slate-400" />
                        )}
                        <p className="text-xs font-medium text-slate-500">
                          {activeRecord.customerName} · Updated{' '}
                          {formatDateShort(activeRecord.lastUpdatedAt, language)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">
                      {t.totalPendingLabel}
                    </span>
                    {activeRecord.totalPending <= 0 ? (
                      <Badge variant="emerald" className="mt-1 text-sm px-3 py-1">
                        {t.paidBadge}
                      </Badge>
                    ) : (
                      <p className="text-3xl font-extrabold tabular-nums text-red-600">
                        {formatINR(activeRecord.totalPending)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Shop Contact: Phone number + Call / WhatsApp buttons */}
                {activeRecord.shopPhone && (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800 tabular-nums">
                      <Phone className="h-4 w-4 text-emerald-700 shrink-0" />
                      <span>+91 {activeRecord.shopPhone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:+91${activeRecord.shopPhone}`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5 text-emerald-700" />
                        Call
                      </a>
                      <a
                        href={buildWhatsAppLink(
                          activeRecord.shopPhone,
                          t.waCustomerCheckMsg(
                            activeRecord.shopName,
                            activeRecord.customerName,
                            activePhone || '',
                            formatINR(activeRecord.totalPending)
                          )
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#16A34A] px-3 text-xs font-bold text-white hover:bg-[#15803D] transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                )}

                {/* Customer Push Bill Alerts toggle + Last Full Paid proof */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <PushAlertToggle
                    mode="customer"
                    customerId={activeRecord.customerId}
                    customerPhone={activePhone || phone}
                    label="Enable Bill Alerts"
                  />
                  {activeRecord.settlementHistory?.[0] && (
                    <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-900">
                      Last Full Paid: {formatINR(activeRecord.settlementHistory[0].amount)} ·{' '}
                      {formatDateShort(activeRecord.settlementHistory[0].settledAt, language)}
                    </span>
                  )}
                </div>

                {/* Shop Payment QR button (when shop uploaded a QR code) */}
                {activeRecord.shopQrCodeUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={activeRecord.shopQrCodeUrl}
                        alt={`${activeRecord.shopName} QR`}
                        className="h-12 w-12 shrink-0 rounded-xl border border-emerald-200 bg-white object-cover"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-emerald-950">
                          Pay via Shop QR
                        </p>
                        <p className="text-xs text-emerald-900/80">
                          Tap to view full QR or save to gallery
                        </p>
                      </div>
                    </div>
                    <Button size="sm" onClick={() => setQrModalOpen(true)}>
                      <QrCode className="h-4 w-4" />
                      Show QR & Save
                    </Button>
                  </div>
                )}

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
                                {tx.type === 'item' &&
                                tx.quantity &&
                                tx.quantity !== 1 ? (
                                  <span className="ml-1.5 text-xs font-semibold text-slate-500">
                                    ({tx.quantity} × {formatINR(tx.unitPrice ?? tx.amount / tx.quantity)})
                                  </span>
                                ) : null}
                              </p>
                              <p className="text-xs text-slate-500">
                                {formatDateWithWeekday(tx.date, language)}
                                {isItemPaid ? ` · ${t.itemPaidBadge}` : ''}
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
        Powered by <strong className="text-slate-700">KiranaKhata</strong> · Crafted by Anand Kumar
      </footer>

      <PhotoLightboxModal
        src={lightbox?.src || null}
        alt={lightbox?.alt || ''}
        onClose={() => setLightbox(null)}
      />

      <ShopQrModal
        open={qrModalOpen}
        qrUrl={activeRecord?.shopQrCodeUrl || null}
        shopName={activeRecord?.shopName || 'Shop'}
        amountToPay={activeRecord?.totalPending}
        onClose={() => setQrModalOpen(false)}
      />

      <LanguagePickerModal
        open={langModalOpen}
        value={language}
        onSelect={setLanguage}
        onClose={() => setLangModalOpen(false)}
      />
    </div>
  );
}

export default function CheckBalancePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#f6f8f6]" />}>
      <CheckBalanceContent />
    </Suspense>
  );
}
