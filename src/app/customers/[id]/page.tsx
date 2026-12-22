'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  History,
  MessageCircle,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  ShoppingBasket,
  Trash2,
  Wallet,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useApp } from '@/components/layout/AppProvider';
import {
  buildSmsBillMessage,
  buildWhatsAppBillMessage,
  getDictionary,
} from '@/lib/i18n';
import {
  buildSmsLink,
  buildWhatsAppLink,
  formatDateShort,
  formatINR,
  generateClientTxId,
} from '@/lib/utils';
import { TransactionRow } from '@/components/ledger/TransactionRow';
import { AddEntryModal } from '@/components/modals/AddEntryModal';
import { QuickListModal } from '@/components/modals/QuickListModal';
import { EditCustomerModal } from '@/components/modals/EditCustomerModal';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { PhotoUploader } from '@/components/ui/PhotoUploader';
import type { CustomerSummary, TransactionRecord, TransactionType } from '@/types';

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const customerId = params?.id;
  const router = useRouter();
  const {
    shop,
    language,
    isOnline,
    pendingQueue,
    showCloudSaved,
    showOfflinePaymentBlocked,
  } = useApp();
  const t = getDictionary(language);

  const [customer, setCustomer] = useState<CustomerSummary | null>(null);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState(false);

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [quickListOpen, setQuickListOpen] = useState(false);
  const [sendingPush, setSendingPush] = useState(false);
  const [entryMode, setEntryMode] = useState<TransactionType>('item');
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);

  const [deleteCustomerOpen, setDeleteCustomerOpen] = useState(false);
  const [deletingCustomer, setDeletingCustomer] = useState(false);

  const [deleteTxTarget, setDeleteTxTarget] = useState<TransactionRecord | null>(null);
  const [deletingTx, setDeletingTx] = useState(false);

  const [markPaidOpen, setMarkPaidOpen] = useState(false);
  const [markingPaid, setMarkingPaid] = useState(false);
  const [markItemTarget, setMarkItemTarget] = useState<TransactionRecord | null>(null);
  const [markingItemId, setMarkingItemId] = useState<string | null>(null);
  const [editCustomerOpen, setEditCustomerOpen] = useState(false);

  const [toast, setToast] = useState('');

  const quickListBtnLabel =
    language === 'te'
      ? 'సరుకుల పట్టిక'
      : language === 'hi'
        ? 'सामान सूची'
        : language === 'ta'
          ? 'பொருட்கள் பட்டியல்'
          : language === 'kn'
            ? 'ಸಾಮಾನು ಪಟ್ಟಿ'
            : language === 'mr'
              ? 'सामान यादी'
              : language === 'bn'
                ? 'জিনিসের তালিকা'
                : language === 'gu'
                  ? 'સામાન યાદી'
                  : 'Quick List';
  const shortListLabel =
    language === 'te'
      ? 'పట్టిక'
      : language === 'hi'
        ? 'सूची'
        : language === 'ta'
          ? 'பட்டியல்'
          : language === 'kn'
            ? 'ಪಟ್ಟಿ'
            : language === 'mr'
              ? 'यादी'
              : language === 'bn'
                ? 'তালিকা'
                : language === 'gu'
                  ? 'યાદી'
                  : 'List';
  const shortItemLabel =
    language === 'te' ? 'సరుకు' : language === 'hi' ? 'सामान' : 'Item';
  const shortPaidLabel =
    language === 'te' ? 'చెల్లించారు' : language === 'hi' ? 'चुकता' : 'Paid';
  const alertBtnLabel =
    language === 'te' ? 'అలర్ట్' : language === 'hi' ? 'अलर्ट' : 'Alert';
  const deleteCustLabel =
    language === 'te'
      ? 'కస్టమర్ తొలగించు'
      : language === 'hi'
        ? 'ग्राहक हटाएँ'
        : 'Delete Customer';
  const settlementProofTitle = (n: number) =>
    language === 'te'
      ? `పూర్తి చెల్లింపు రుజువు (చివరి ${n})`
      : language === 'hi'
        ? `पूरे भुगतान का सबूत (पिछले ${n})`
        : `Full Settlement Proof (Last ${n})`;

  const detailCacheKey = customerId ? `kk_customer_detail_${customerId}` : '';

  // Hydrate cached customer detail immediately so offline tapping a customer still works!
  useEffect(() => {
    if (!detailCacheKey) return;
    try {
      const raw = window.localStorage.getItem(detailCacheKey);
      if (raw) {
        const cached = JSON.parse(raw) as {
          customer?: CustomerSummary;
          transactions?: TransactionRecord[];
        };
        if (cached?.customer) {
          setCustomer(cached.customer);
          setTransactions(Array.isArray(cached.transactions) ? cached.transactions : []);
          setLoading(false);
        }
      }
    } catch {
      // ignore invalid cache
    }
  }, [detailCacheKey]);

  const loadDetail = useCallback(async () => {
    if (!customerId) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`/api/customers/${customerId}`, { cache: 'no-store' });
      if (res.status === 404 || res.status === 400) {
        setNotFoundErr(true);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      const txList = Array.isArray(data.transactions) ? data.transactions : [];
      setCustomer(data.customer);
      setTransactions(txList);
      try {
        window.localStorage.setItem(
          detailCacheKey,
          JSON.stringify({ customer: data.customer, transactions: txList })
        );
      } catch {
        // ignore storage quota
      }
    } catch {
      // Offline fallback keeps cached snapshot
    } finally {
      setLoading(false);
    }
  }, [customerId, detailCacheKey]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const handler = () => loadDetail();
    window.addEventListener('kk-ledger-refresh', handler);
    return () => window.removeEventListener('kk-ledger-refresh', handler);
  }, [loadDetail]);

  const queuedForThisCustomer = useMemo(
    () =>
      pendingQueue
        .filter((q) => q.kind === 'add_item' && q.customerId === customerId)
        .map(
          (q): TransactionRecord => ({
            id: q.clientTxId,
            shopId: 'offline',
            customerId: customerId || '',
            clientTxId: q.clientTxId,
            type: 'item',
            itemName: q.itemName || 'Item',
            quantity: q.quantity ?? 1,
            unitPrice: q.unitPrice,
            amount: q.amount || 0,
            date: q.date,
            createdAt: q.createdAt,
          })
        ),
    [pendingQueue, customerId]
  );

  const displayPending = useMemo(() => {
    const base = customer?.totalPending || 0;
    const extra = queuedForThisCustomer.reduce((acc, q) => acc + q.amount, 0);
    return Math.round((base + extra) * 100) / 100;
  }, [customer?.totalPending, queuedForThisCustomer]);

  const handleOpenWhatsApp = () => {
    if (!customer) return;
    const msg = buildWhatsAppBillMessage({
      lang: language,
      shopName: shop?.shopName || 'KiranaKhata',
      customerName: customer.name,
      totalPending: displayPending,
      transactions: [...queuedForThisCustomer, ...transactions],
      lastSettledAt: customer.lastSettledAt,
      lastSettlement: customer.settlementHistory?.[0] || null,
    });
    window.open(buildWhatsAppLink(customer.phone, msg), '_blank', 'noopener,noreferrer');
  };

  const handleOpenSms = () => {
    if (!customer) return;
    const msg = buildSmsBillMessage({
      lang: language,
      shopName: shop?.shopName || 'KiranaKhata',
      customerName: customer.name,
      totalPending: displayPending,
      transactions: [...queuedForThisCustomer, ...transactions],
      lastSettledAt: customer.lastSettledAt,
      lastSettlement: customer.settlementHistory?.[0] || null,
    });
    window.location.href = buildSmsLink(customer.phone, msg);
  };

  const handleSendGentlePush = async () => {
    if (!customer) return;
    if (!isOnline || !navigator.onLine) {
      showOfflinePaymentBlocked();
      return;
    }
    setSendingPush(true);
    try {
      const res = await fetch(`/api/customers/${customer.id}/remind-push`, {
        method: 'POST',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(data?.error || 'Could not send alert.');
        window.setTimeout(() => setToast(''), 3500);
        return;
      }
      showCloudSaved('Reminder alert sent');
    } finally {
      setSendingPush(false);
    }
  };

  const handleStartPayment = () => {
    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      showOfflinePaymentBlocked();
      return;
    }
    setEditingTx(null);
    setEntryMode('payment');
    setEntryModalOpen(true);
  };

  const handleStartMarkPaid = () => {
    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      showOfflinePaymentBlocked();
      return;
    }
    setMarkPaidOpen(true);
  };

  const handleConfirmMarkPaid = async () => {
    if (!customer || customer.totalPending <= 0) return;
    if (!navigator.onLine) {
      setMarkPaidOpen(false);
      showOfflinePaymentBlocked();
      return;
    }
    setMarkingPaid(true);
    try {
      const res = await fetch(`/api/customers/${customer.id}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientTxId: generateClientTxId(),
          type: 'payment',
          itemName: 'Full Payment',
          amount: customer.totalPending,
          date: new Date().toISOString().slice(0, 10),
        }),
      });
      if (!res.ok) {
        showOfflinePaymentBlocked();
        return;
      }
      setMarkPaidOpen(false);
      showCloudSaved(t.savedToCloud);
      await loadDetail();
    } catch {
      setMarkPaidOpen(false);
      showOfflinePaymentBlocked();
    } finally {
      setMarkingPaid(false);
    }
  };

  const handleConfirmDeleteTx = async () => {
    if (!deleteTxTarget) return;
    if (!navigator.onLine) {
      setDeleteTxTarget(null);
      showOfflinePaymentBlocked();
      return;
    }
    setDeletingTx(true);
    try {
      const res = await fetch(`/api/transactions/${deleteTxTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setDeleteTxTarget(null);
        showCloudSaved(t.savedToCloud);
        await loadDetail();
      }
    } finally {
      setDeletingTx(false);
    }
  };

  const handleRequestMarkItemPaid = (tx: TransactionRecord) => {
    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      showOfflinePaymentBlocked();
      return;
    }
    setMarkItemTarget(tx);
  };

  const handleConfirmMarkItemPaid = async () => {
    if (!markItemTarget) return;
    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      setMarkItemTarget(null);
      showOfflinePaymentBlocked();
      return;
    }
    setMarkingItemId(markItemTarget.id);
    try {
      const res = await fetch(`/api/transactions/${markItemTarget.id}/mark-paid`, {
        method: 'POST',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setToast(data?.error || 'Could not mark item as paid.');
        window.setTimeout(() => setToast(''), 3000);
        return;
      }
      setMarkItemTarget(null);
      showCloudSaved(t.savedToCloud);
      await loadDetail();
    } catch {
      setMarkItemTarget(null);
      showOfflinePaymentBlocked();
    } finally {
      setMarkingItemId(null);
    }
  };

  const handleConfirmDeleteCustomer = async () => {
    if (!customer) return;
    if (!navigator.onLine) {
      setDeleteCustomerOpen(false);
      showOfflinePaymentBlocked();
      return;
    }
    setDeletingCustomer(true);
    try {
      const res = await fetch(`/api/customers/${customer.id}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/dashboard');
        router.refresh();
      }
    } finally {
      setDeletingCustomer(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5 pb-24 sm:pb-8">
        <Link
          href="/dashboard"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.dashboard}
        </Link>

        {loading && (
          <div className="space-y-4">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        )}

        {!loading && (notFoundErr || !customer) && (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-lg font-bold text-slate-900">Customer not found</p>
            <Link href="/dashboard" className="text-sm font-bold text-emerald-700 underline">
              Back to Ledger
            </Link>
          </div>
        )}

        {!loading && customer && (
          <>
            {/* Customer summary hero */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h1 className="text-2xl font-extrabold text-slate-900">{customer.name}</h1>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isOnline || !navigator.onLine) {
                            showOfflinePaymentBlocked();
                            return;
                          }
                          setEditCustomerOpen(true);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-emerald-800 cursor-pointer"
                        aria-label={t.editCustomer}
                        title={t.editCustomer}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                    <a
                      href={`tel:+91${customer.phone}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-700 tabular-nums"
                    >
                      <Phone className="h-4 w-4" />
                      +91 {customer.phone}
                    </a>
                  </div>

                  <PhotoUploader
                    currentUrl={customer.photoUrl}
                    alt={customer.name}
                    endpoint={`/api/customers/${customer.id}/photo`}
                    kind="customer"
                    isOnline={isOnline}
                    onUpdated={(newUrl) => {
                      setCustomer((prev) => (prev ? { ...prev, photoUrl: newUrl } : prev));
                      showCloudSaved(t.savedToCloud);
                    }}
                    onOfflineBlocked={showOfflinePaymentBlocked}
                    onError={(msg) => {
                      setToast(msg);
                      window.setTimeout(() => setToast(''), 3500);
                    }}
                  />
                </div>

                <div className="text-left sm:text-right">
                  <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">
                    {t.totalPendingLabel}
                  </span>
                  {displayPending <= 0 ? (
                    <div className="mt-1 flex flex-col sm:items-end gap-1">
                      <Badge variant="emerald" className="text-sm px-3 py-1">
                        {t.paidBadge}
                      </Badge>
                      {customer.deleteAt && (
                        <span className="text-[11px] font-medium text-emerald-700">
                          {t.autoDeleteNote(formatDateShort(customer.deleteAt, language))}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-3xl font-extrabold tabular-nums text-red-600">
                      {formatINR(displayPending)}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
                <Button
                  variant="whatsapp"
                  onClick={handleOpenWhatsApp}
                  disabled={displayPending <= 0}
                >
                  <MessageCircle className="h-4 w-4" />
                  {t.sendOnWhatsApp}
                </Button>

                <Button
                  variant="outline"
                  onClick={handleOpenSms}
                  disabled={displayPending <= 0}
                >
                  <MessageSquare className="h-4 w-4" />
                  {t.sendSms}
                </Button>

                <Button
                  variant="outline"
                  onClick={handleStartPayment}
                  disabled={customer.totalPending <= 0}
                >
                  <Wallet className="h-4 w-4" />
                  {t.recordPayment}
                </Button>

                <Button
                  variant="primary"
                  onClick={handleStartMarkPaid}
                  disabled={customer.totalPending <= 0}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {t.markPaidFull}
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingTx(null);
                      setEntryMode('item');
                      setEntryModalOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    {t.addItem}
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setQuickListOpen(true)}
                  >
                    <ShoppingBasket className="h-4 w-4 text-emerald-700" />
                    {quickListBtnLabel}
                  </Button>

                  {customer.totalPending > 0 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={sendingPush}
                      onClick={handleSendGentlePush}
                      title="Send gentle push reminder (3-day cooldown)"
                    >
                      <Bell className="h-4 w-4 text-slate-600" />
                      {alertBtnLabel}
                    </Button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setDeleteCustomerOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  {deleteCustLabel}
                </button>
              </div>
            </section>

            {/* Permanent Last 5 Settlement Proof */}
            {customer.settlementHistory && customer.settlementHistory.length > 0 && (
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-900">
                  <History className="h-3.5 w-3.5" />
                  <span>{settlementProofTitle(customer.settlementHistory.length)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {customer.settlementHistory.map((s, idx) => (
                    <span
                      key={`${s.settledAt}_${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-bold text-emerald-900"
                    >
                      <span className="tabular-nums">{formatINR(s.amount)}</span>
                      <span className="text-[10px] font-medium text-slate-500">
                        {formatDateShort(s.settledAt, language)}
                      </span>
                    </span>
                  ))}
                </div>
              </section>
            )}

            {toast && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900">
                {toast}
              </div>
            )}

            {/* Transactions list */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
                Items & Payments ({transactions.length + queuedForThisCustomer.length})
              </h2>

              {queuedForThisCustomer.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  language={language}
                  isOfflineQueued
                  onEdit={() => {}}
                  onDelete={() => {}}
                />
              ))}

              {transactions.length === 0 && queuedForThisCustomer.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-medium text-slate-500">
                  No items or payments yet. Tap &ldquo;{t.addItem}&rdquo; to start recording.
                </div>
              ) : (
                transactions.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    tx={tx}
                    language={language}
                    markingPaid={markingItemId === tx.id}
                    onMarkPaid={handleRequestMarkItemPaid}
                    onEdit={(target) => {
                      if (!isOnline || !navigator.onLine) {
                        showOfflinePaymentBlocked();
                        return;
                      }
                      setEditingTx(target);
                      setEntryMode(target.type);
                      setEntryModalOpen(true);
                    }}
                    onDelete={(target) => {
                      if (!isOnline || !navigator.onLine) {
                        showOfflinePaymentBlocked();
                        return;
                      }
                      setDeleteTxTarget(target);
                    }}
                  />
                ))
              )}
            </section>

            {/* Mobile sticky bottom action */}
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 pt-2.5 pb-safe sm:hidden">
              <div className="grid grid-cols-3 gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setEditingTx(null);
                    setEntryMode('item');
                    setEntryModalOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  {shortItemLabel}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setQuickListOpen(true)}
                >
                  <ShoppingBasket className="h-4 w-4 text-emerald-700" />
                  {shortListLabel}
                </Button>
                <Button
                  size="sm"
                  onClick={handleStartMarkPaid}
                  disabled={customer.totalPending <= 0}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {shortPaidLabel}
                </Button>
              </div>
            </div>

            <AddEntryModal
              open={entryModalOpen}
              mode={entryMode}
              shopId={shop?.id}
              customerId={customer.id}
              customerName={customer.name}
              editingTx={editingTx}
              language={language}
              isOnline={isOnline}
              onClose={() => {
                setEntryModalOpen(false);
                setEditingTx(null);
              }}
              onSaved={(wasOffline) => {
                if (wasOffline) {
                  setToast(t.savedLocallyOffline);
                  window.setTimeout(() => setToast(''), 3000);
                } else {
                  loadDetail();
                }
              }}
              onCloudSaved={(msg) => showCloudSaved(msg)}
              onOfflinePaymentBlocked={showOfflinePaymentBlocked}
            />

            <QuickListModal
              open={quickListOpen}
              shopId={shop?.id}
              shopName={shop?.shopName || 'KiranaKhata'}
              customerId={customer.id}
              customerName={customer.name}
              customerPhone={customer.phone}
              previousPending={displayPending}
              language={language}
              isOnline={isOnline}
              onClose={() => setQuickListOpen(false)}
              onSaved={(wasOffline) => {
                if (wasOffline) {
                  setToast(t.savedLocallyOffline);
                  window.setTimeout(() => setToast(''), 3000);
                } else {
                  loadDetail();
                }
              }}
              onCloudSaved={(msg) => showCloudSaved(msg)}
            />

            <ConfirmModal
              open={Boolean(markItemTarget)}
              title={
                language === 'te'
                  ? 'ఈ సరుకు చెల్లించినట్లు నమోదు చేయాలా?'
                  : language === 'hi'
                    ? 'क्या यह सामान चुकता करें?'
                    : 'Mark This Item Paid?'
              }
              body={
                markItemTarget
                  ? language === 'te'
                    ? `"${markItemTarget.itemName}" (${formatINR(markItemTarget.amount)}) ను చెల్లించినట్లు నమోదు చేయాలా?`
                    : language === 'hi'
                      ? `क्या "${markItemTarget.itemName}" (${formatINR(markItemTarget.amount)}) का भुगतान दर्ज करना चाहते हैं?`
                      : `Record payment of ${formatINR(markItemTarget.amount)} for "${markItemTarget.itemName}"?`
                  : ''
              }
              confirmLabel={t.markItemPaid}
              cancelLabel={t.cancel}
              loading={Boolean(markItemTarget && markingItemId === markItemTarget.id)}
              onConfirm={handleConfirmMarkItemPaid}
              onCancel={() => setMarkItemTarget(null)}
            />

            <ConfirmModal
              open={markPaidOpen}
              title={t.confirmMarkPaidTitle}
              body={t.confirmMarkPaidBody(formatINR(customer.totalPending), customer.name)}
              confirmLabel={t.markPaidFull}
              cancelLabel={t.cancel}
              loading={markingPaid}
              onConfirm={handleConfirmMarkPaid}
              onCancel={() => setMarkPaidOpen(false)}
            />

            <ConfirmModal
              open={Boolean(deleteTxTarget)}
              title={t.deleteItemTitle}
              body={t.deleteItemBody}
              confirmLabel={t.delete}
              cancelLabel={t.cancel}
              danger
              loading={deletingTx}
              onConfirm={handleConfirmDeleteTx}
              onCancel={() => setDeleteTxTarget(null)}
            />

            <ConfirmModal
              open={deleteCustomerOpen}
              title={t.deleteCustomerTitle}
              body={t.deleteCustomerBody(customer.name)}
              confirmLabel={t.delete}
              cancelLabel={t.cancel}
              danger
              loading={deletingCustomer}
              onConfirm={handleConfirmDeleteCustomer}
              onCancel={() => setDeleteCustomerOpen(false)}
            />

            <EditCustomerModal
              open={editCustomerOpen}
              customer={customer}
              language={language}
              isOnline={isOnline}
              onClose={() => setEditCustomerOpen(false)}
              onUpdated={(updated) => setCustomer(updated)}
              onCloudSaved={(msg) => showCloudSaved(msg)}
              onOfflineBlocked={showOfflinePaymentBlocked}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
