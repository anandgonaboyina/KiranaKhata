'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  MessageCircle,
  MessageSquare,
  Minus,
  Plus,
  Search,
  ShoppingBasket,
  X,
} from 'lucide-react';
import {
  CATALOG_CATEGORIES,
  getCatalogLabel,
  getCategoryLabel,
  KIRANA_CATALOG,
  type CatalogCategoryId,
} from '@/lib/items-catalog';
import { getShopLastPrices, rememberSavedItem } from '@/lib/item-memory';
import { buildQuickListMessage, getDictionary } from '@/lib/i18n';
import { buildSmsLink, buildWhatsAppLink, cn, formatINR, generateClientTxId } from '@/lib/utils';
import { enqueueOfflineItem } from '@/lib/offline-queue';
import { Button } from '@/components/ui/Button';
import type { Language } from '@/types';

interface DraftItem {
  id: string;
  itemName: string;
  icon: string;
  qty: string;
  price: string;
  isCustom?: boolean;
}

interface QuickListModalProps {
  open: boolean;
  shopId?: string;
  shopName: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  previousPending: number;
  language: Language;
  isOnline: boolean;
  onClose: () => void;
  onSaved: (wasOffline: boolean) => void;
  onCloudSaved: (msg?: string) => void;
}

interface SavedSummary {
  items: { itemName: string; quantity: number; unitPrice: number; amount: number }[];
  previousPending: number;
  newGrandTotal: number;
  wasOffline: boolean;
}

function getQuickListText(lang: Language) {
  if (lang === 'te') {
    return {
      title: 'సరుకుల పట్టిక',
      searchPlaceholder: 'సరుకు వెతకండి లేదా కొత్త పేరు రాయండి...',
      addCustomBtn: (q: string) => `"${q}" ను లిస్ట్‌లో జోడించండి`,
      addCustomHint: 'స్పెల్లింగ్ తప్పు ఉన్నా లేదా లిస్ట్‌లో లేకపోయినా నేరుగా జోడించవచ్చు.',
      selectedItems: (n: number) => `ఎంచుకున్న సరుకులు (${n})`,
      emptyTray: 'సరుకులను ఎంచుకోవడానికి పైన ఉన్న వాటిపై నొక్కండి.',
      noMatches: 'సరిపోయే సరుకులు కనిపించలేదు.',
      pricePlaceholder: '₹ ధర',
      listTotal: 'మొత్తం',
      saveAll: 'అన్నీ సేవ్ చేయండి',
      errEmpty: 'కనీసం ఒక్క సరుకునైనా ఎంచుకోండి.',
      errPrice: 'ప్రతి సరుకుకు సరైన ధర (> 0) నమోదు చేయండి.',
      savedLocalTitle: (n: number) => `${n} సరుకులు ఫోన్‌లో సేవ్ అయ్యాయి`,
      savedCloudTitle: (n: number) => `${n} సరుకులు క్లౌడ్‌లో సేవ్ అయ్యాయి`,
      newGrandTotal: 'కొత్త మొత్తం బాకీ',
      sendWa: 'ఈ లిస్ట్‌ని WhatsApp‌లో పంపండి',
      sendSms: 'SMS ద్వారా పంపండి',
      done: 'పూర్తయింది',
    };
  }
  if (lang === 'hi') {
    return {
      title: 'सामान सूची',
      searchPlaceholder: 'सामान खोजें या नया नाम लिखें...',
      addCustomBtn: (q: string) => `"${q}" को लिस्ट में जोड़ें`,
      addCustomHint: 'स्पेलिंग अलग हो या लिस्ट में न हो, तब भी सीधे जोड़ सकते हैं।',
      selectedItems: (n: number) => `चुने गए सामान (${n})`,
      emptyTray: 'सामान चुनने के लिए ऊपर दिए गए विकल्प दबाएँ।',
      noMatches: 'कोई मिलता सामान नहीं मिला।',
      pricePlaceholder: '₹ दाम',
      listTotal: 'कुल',
      saveAll: 'सभी सेव करें',
      errEmpty: 'कम से कम एक सामान चुनें।',
      errPrice: 'हर सामान का सही दाम (> 0) दर्ज करें।',
      savedLocalTitle: (n: number) => `${n} सामान फ़ोन में सेव हुए`,
      savedCloudTitle: (n: number) => `${n} सामान क्लाउड में सेव हुए`,
      newGrandTotal: 'नया कुल बकाया',
      sendWa: 'यह लिस्ट WhatsApp पर भेजें',
      sendSms: 'SMS से भेजें',
      done: 'पूर्ण',
    };
  }
  return {
    title: 'Quick List',
    searchPlaceholder: 'Search item or type any custom name...',
    addCustomBtn: (q: string) => `Add "${q}" to list`,
    addCustomHint: 'Not in catalog or typo? Tap above to add it directly.',
    selectedItems: (n: number) => `Selected Items (${n})`,
    emptyTray: 'Tap items to build your quick list.',
    noMatches: 'No catalog matches found.',
    pricePlaceholder: '₹ Price',
    listTotal: 'List Total',
    saveAll: 'Save All Items',
    errEmpty: 'Tap any item to add it to your list.',
    errPrice: 'Enter a valid price (> 0) for every selected item.',
    savedLocalTitle: (n: number) => `${n} items saved locally`,
    savedCloudTitle: (n: number) => `${n} items saved to cloud`,
    newGrandTotal: 'New Grand Total',
    sendWa: 'Send This List on WhatsApp',
    sendSms: 'Send via SMS',
    done: 'Done',
  };
}

export function QuickListModal({
  open,
  shopId,
  shopName,
  customerId,
  customerName,
  customerPhone,
  previousPending,
  language,
  isOnline,
  onClose,
  onSaved,
  onCloudSaved,
}: QuickListModalProps) {
  const ui = getQuickListText(language);
  const t = getDictionary(language);
  const [mounted, setMounted] = useState(false);
  const [category, setCategory] = useState<CatalogCategoryId>('all');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Record<string, DraftItem>>({});
  const [lastPrices, setLastPrices] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedSummary, setSavedSummary] = useState<SavedSummary | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setLastPrices(getShopLastPrices(shopId));
    setCategory('all');
    setSearch('');
    setDraft({});
    setError('');
    setSavedSummary(null);
  }, [open, shopId]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return KIRANA_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.en.toLowerCase().includes(q) ||
        item.te.toLowerCase().includes(q) ||
        item.hi.toLowerCase().includes(q) ||
        item.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [category, search]);

  const trimmedQuery = search.trim();
  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return true;
    const low = trimmedQuery.toLowerCase();
    return KIRANA_CATALOG.some(
      (i) =>
        i.en.toLowerCase() === low ||
        i.te.toLowerCase() === low ||
        i.hi.toLowerCase() === low
    );
  }, [trimmedQuery]);

  const draftEntries = useMemo(() => Object.values(draft), [draft]);

  const { validItems, listTotal } = useMemo(() => {
    const valid: {
      id: string;
      itemName: string;
      quantity: number;
      unitPrice: number;
      amount: number;
      isCustom?: boolean;
    }[] = [];
    let total = 0;
    for (const d of draftEntries) {
      const qty = d.qty.trim() === '' ? 1 : Number(d.qty);
      const price = Number(d.price);
      if (Number.isFinite(qty) && qty > 0 && Number.isFinite(price) && price > 0) {
        const amt = Math.round(qty * price * 100) / 100;
        total += amt;
        valid.push({
          id: d.id,
          itemName: d.itemName,
          quantity: qty,
          unitPrice: price,
          amount: amt,
          isCustom: d.isCustom,
        });
      }
    }
    return { validItems: valid, listTotal: Math.round(total * 100) / 100 };
  }, [draftEntries]);

  if (!open || !mounted) return null;

  const toggleOrIncrement = (
    itemId: string,
    label: string,
    icon: string,
    defaultPrice?: number,
    isCustom = false
  ) => {
    setDraft((prev) => {
      const existing = prev[itemId];
      if (existing) {
        const nextQty = (existing.qty.trim() === '' ? 1 : Number(existing.qty) || 0) + 1;
        return {
          ...prev,
          [itemId]: { ...existing, qty: String(Math.round(nextQty * 100) / 100) },
        };
      }
      return {
        ...prev,
        [itemId]: {
          id: itemId,
          itemName: label,
          icon,
          qty: '1',
          price: defaultPrice ? String(defaultPrice) : '',
          isCustom,
        },
      };
    });
  };

  const handleAddCustomQuery = () => {
    if (!trimmedQuery) return;
    const customId = `custom_${trimmedQuery.toLowerCase().replace(/\s+/g, '_')}`;
    const cachedPrice = lastPrices[trimmedQuery.toLowerCase()];
    toggleOrIncrement(customId, trimmedQuery, '📝', cachedPrice, true);
    setSearch('');
  };

  const adjustQty = (itemId: string, delta: number) => {
    setDraft((prev) => {
      const existing = prev[itemId];
      if (!existing) return prev;
      const cur = existing.qty.trim() === '' ? 1 : Number(existing.qty) || 0;
      const next = Math.round((cur + delta) * 100) / 100;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: { ...existing, qty: String(next) } };
    });
  };

  const removeDraft = (itemId: string) => {
    setDraft((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });
  };

  const handleSaveAll = async () => {
    setError('');
    if (draftEntries.length === 0) {
      setError(ui.errEmpty);
      return;
    }
    if (validItems.length !== draftEntries.length) {
      setError(ui.errPrice);
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const payloadItems = validItems.map((v) => ({
      clientTxId: generateClientTxId(),
      itemName: v.itemName,
      quantity: v.quantity,
      unitPrice: v.unitPrice,
      amount: v.amount,
      date: today,
    }));

    // Remember custom items & last-used prices locally
    for (const v of validItems) {
      rememberSavedItem({
        shopId,
        itemName: v.itemName,
        unitPrice: v.unitPrice,
        catalogId: v.isCustom ? undefined : v.id,
      });
    }

    const saveOfflineBatch = () => {
      for (const row of payloadItems) {
        enqueueOfflineItem({
          clientTxId: row.clientTxId,
          kind: 'add_item',
          customerId,
          customerName,
          itemName: row.itemName,
          quantity: row.quantity,
          unitPrice: row.unitPrice,
          amount: row.amount,
          date: row.date,
          createdAt: new Date().toISOString(),
        });
      }
      onSaved(true);
      setSavedSummary({
        items: validItems,
        previousPending,
        newGrandTotal: Math.round((previousPending + listTotal) * 100) / 100,
        wasOffline: true,
      });
    };

    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      saveOfflineBatch();
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/customers/${customerId}/transactions/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: payloadItems }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not save list.');
        return;
      }
      onSaved(false);
      onCloudSaved(t.savedToCloud);
      setSavedSummary({
        items: validItems,
        previousPending:
          typeof data?.previousPending === 'number' ? data.previousPending : previousPending,
        newGrandTotal:
          typeof data?.newGrandTotal === 'number'
            ? data.newGrandTotal
            : Math.round((previousPending + listTotal) * 100) / 100,
        wasOffline: false,
      });
    } catch {
      saveOfflineBatch();
    } finally {
      setSaving(false);
    }
  };

  const handleSendWhatsAppList = () => {
    if (!savedSummary) return;
    const msg = buildQuickListMessage({
      lang: language,
      shopName,
      customerName,
      items: savedSummary.items,
      previousPending: savedSummary.previousPending,
      newGrandTotal: savedSummary.newGrandTotal,
      plain: false,
    });
    window.open(buildWhatsAppLink(customerPhone, msg), '_blank', 'noopener,noreferrer');
  };

  const handleSendSmsList = () => {
    if (!savedSummary) return;
    const msg = buildQuickListMessage({
      lang: language,
      shopName,
      customerName,
      items: savedSummary.items,
      previousPending: savedSummary.previousPending,
      newGrandTotal: savedSummary.newGrandTotal,
      plain: true,
    });
    window.location.href = buildSmsLink(customerPhone, msg);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[150] flex items-end md:items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={ui.title}
      onClick={onClose}
    >
      <div
        className="kk-animate-pop flex h-[92dvh] md:h-[85vh] w-full md:max-w-4xl flex-col rounded-t-3xl md:rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <ShoppingBasket className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base sm:text-lg font-extrabold text-slate-900">
                {ui.title}
              </h2>
              <p className="truncate text-xs font-medium text-slate-500">{customerName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Optional post-save send prompt */}
        {savedSummary ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center space-y-5">
            <CheckCircle2 className="h-14 w-14 text-emerald-600" />
            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-slate-900">
                {savedSummary.wasOffline
                  ? ui.savedLocalTitle(savedSummary.items.length)
                  : ui.savedCloudTitle(savedSummary.items.length)}
              </h3>
              <p className="text-sm text-slate-600">
                {ui.newGrandTotal}:{' '}
                <strong className="text-red-600 tabular-nums">
                  {formatINR(savedSummary.newGrandTotal)}
                </strong>
              </p>
            </div>

            <div className="w-full max-w-sm space-y-2.5">
              <Button variant="whatsapp" size="lg" fullWidth onClick={handleSendWhatsAppList}>
                <MessageCircle className="h-5 w-5" />
                {ui.sendWa}
              </Button>
              <Button variant="outline" size="lg" fullWidth onClick={handleSendSmsList}>
                <MessageSquare className="h-5 w-5" />
                {ui.sendSms}
              </Button>
              <Button variant="ghost" fullWidth onClick={onClose}>
                {ui.done}
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Search + Category Pills */}
            <div className="border-b border-slate-100 px-4 py-2.5 space-y-2.5 shrink-0 bg-slate-50/70">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={ui.searchPlaceholder}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {CATALOG_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={cn(
                      'inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap',
                      category === cat.id
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                    )}
                  >
                    <span>{cat.icon}</span>
                    <span>{getCategoryLabel(cat, language)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Body: Split-pane on desktop, stacked on mobile */}
            <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12">
              {/* Catalog items + instant custom add */}
              <div className="md:col-span-7 overflow-y-auto p-3 sm:p-4 space-y-3">
                {/* One-tap custom/unmatched item adder (even with spelling mismatch!) */}
                {trimmedQuery && !hasExactMatch && (
                  <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3 space-y-1.5">
                    <button
                      type="button"
                      onClick={handleAddCustomQuery}
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 cursor-pointer"
                    >
                      <Plus className="h-4 w-4 shrink-0" />
                      <span className="truncate">{ui.addCustomBtn(trimmedQuery)}</span>
                    </button>
                    <p className="text-[11px] font-medium text-emerald-900/80 text-center">
                      {ui.addCustomHint}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {filteredItems.map((item) => {
                    const label = getCatalogLabel(item, language);
                    const inDraft = draft[item.id];
                    const cachedPrice =
                      lastPrices[item.id] ?? lastPrices[item.en.toLowerCase()];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          toggleOrIncrement(item.id, label, item.icon, cachedPrice)
                        }
                        className={cn(
                          'flex min-h-[68px] flex-col items-start justify-between rounded-2xl border p-2.5 text-left transition-all active:scale-[0.97] cursor-pointer',
                          inDraft
                            ? 'border-emerald-600 bg-emerald-50 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-emerald-300'
                        )}
                      >
                        <div className="flex w-full items-start justify-between gap-1">
                          <span className="text-xl leading-none">{item.icon}</span>
                          {inDraft ? (
                            <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-extrabold text-white">
                              ×{inDraft.qty || '1'}
                            </span>
                          ) : cachedPrice ? (
                            <span className="text-[10px] font-bold text-slate-400">
                              ₹{cachedPrice}
                            </span>
                          ) : null}
                        </div>
                        <span className="mt-1.5 line-clamp-2 text-xs font-bold text-slate-900 leading-tight">
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {filteredItems.length === 0 && !trimmedQuery && (
                  <p className="py-10 text-center text-sm text-slate-500">{ui.noMatches}</p>
                )}
              </div>

              {/* Draft tray */}
              <div className="md:col-span-5 border-t md:border-t-0 md:border-l border-slate-200 bg-slate-50/70 overflow-y-auto p-3 sm:p-4 space-y-2 max-h-[34dvh] md:max-h-none">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {ui.selectedItems(draftEntries.length)}
                </p>

                {draftEntries.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-500">
                    {ui.emptyTray}
                  </p>
                ) : (
                  draftEntries.map((d) => {
                    const qtyNum = d.qty.trim() === '' ? 1 : Number(d.qty) || 0;
                    const priceNum = Number(d.price) || 0;
                    const rowTotal = Math.round(qtyNum * priceNum * 100) / 100;
                    return (
                      <div
                        key={d.id}
                        className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.02)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-bold text-slate-900">
                            {d.icon} {d.itemName}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeDraft(d.id)}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                            aria-label="Remove item"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50">
                            <button
                              type="button"
                              onClick={() => adjustQty(d.id, -1)}
                              className="flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-200 rounded-l-lg cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={d.qty}
                              onChange={(e) => {
                                const v = e.target.value;
                                if (/^\d*\.?\d{0,2}$/.test(v)) {
                                  setDraft((prev) => ({
                                    ...prev,
                                    [d.id]: { ...d, qty: v },
                                  }));
                                }
                              }}
                              className="h-8 w-10 bg-white text-center text-xs font-extrabold text-slate-900 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => adjustQty(d.id, 1)}
                              className="flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-200 rounded-r-lg cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder={ui.pricePlaceholder}
                            value={d.price}
                            onChange={(e) => {
                              const v = e.target.value;
                              if (/^\d*\.?\d{0,2}$/.test(v)) {
                                setDraft((prev) => ({
                                  ...prev,
                                  [d.id]: { ...d, price: v },
                                }));
                              }
                            }}
                            className="h-8 flex-1 min-w-[70px] rounded-lg border border-slate-300 px-2 text-xs font-bold text-slate-900 focus:border-emerald-700 focus:outline-none"
                          />

                          <span className="text-xs font-extrabold tabular-nums text-emerald-800 shrink-0 min-w-[48px] text-right">
                            {rowTotal > 0 ? formatINR(rowTotal) : '—'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Sticky footer */}
            <div className="border-t border-slate-200 bg-white px-4 pt-3 pb-safe shrink-0 space-y-2">
              {!isOnline && (
                <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-[11px] font-semibold text-amber-900">
                  {t.savedLocallyOffline}
                </p>
              )}
              {error && (
                <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs sm:text-sm">
                  <span className="font-semibold text-slate-600">
                    {ui.selectedItems(draftEntries.length)}
                  </span>
                  <span className="mx-1.5 text-slate-300">•</span>
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {ui.listTotal}: {formatINR(listTotal)}
                  </span>
                </div>
                <Button
                  loading={saving}
                  disabled={draftEntries.length === 0}
                  onClick={handleSaveAll}
                >
                  {ui.saveAll}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
