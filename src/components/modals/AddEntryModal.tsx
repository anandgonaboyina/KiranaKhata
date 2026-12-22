'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { Language, TransactionRecord, TransactionType } from '@/types';
import { getDictionary } from '@/lib/i18n';
import { QUICK_UNIT_CHIPS, searchKiranaItems } from '@/lib/items-catalog';
import {
  getShopCustomItems,
  getShopLastPrices,
  getShopRecentKeys,
  rememberSavedItem,
} from '@/lib/item-memory';
import { formatINR, generateClientTxId, toInputDateValue } from '@/lib/utils';
import { enqueueOfflineItem } from '@/lib/offline-queue';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface AddEntryModalProps {
  open: boolean;
  mode: TransactionType;
  shopId?: string;
  customerId: string;
  customerName: string;
  editingTx?: TransactionRecord | null;
  language: Language;
  isOnline: boolean;
  onClose: () => void;
  onSaved: (wasOffline: boolean) => void;
  onCloudSaved: (msg?: string) => void;
  onOfflinePaymentBlocked: () => void;
}

export function AddEntryModal({
  open,
  mode,
  shopId,
  customerId,
  customerName,
  editingTx,
  language,
  isOnline,
  onClose,
  onSaved,
  onCloudSaved,
  onOfflinePaymentBlocked,
}: AddEntryModalProps) {
  const t = getDictionary(language);
  const [itemName, setItemName] = useState('');
  const [selectedCatalogId, setSelectedCatalogId] = useState<string | undefined>(undefined);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [date, setDate] = useState(toInputDateValue());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [customItems, setCustomItems] = useState<string[]>([]);
  const [recentKeys, setRecentKeys] = useState<string[]>([]);
  const [lastPrices, setLastPrices] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!open) return;
    setCustomItems(getShopCustomItems(shopId));
    setRecentKeys(getShopRecentKeys(shopId));
    setLastPrices(getShopLastPrices(shopId));

    if (editingTx) {
      setItemName(editingTx.itemName);
      const q = editingTx.quantity && editingTx.quantity > 0 ? editingTx.quantity : 1;
      setQuantity(String(q));
      const p =
        editingTx.unitPrice && editingTx.unitPrice > 0
          ? editingTx.unitPrice
          : Math.round((editingTx.amount / q) * 100) / 100;
      setUnitPrice(String(p));
      setDate(toInputDateValue(editingTx.date));
    } else {
      setItemName(mode === 'payment' ? 'Cash Payment' : '');
      setQuantity('1');
      setUnitPrice('');
      setDate(toInputDateValue());
    }
    setSelectedCatalogId(undefined);
    setShowSuggestions(false);
    setError('');
  }, [open, editingTx, mode, shopId]);

  const isPayment = (editingTx?.type || mode) === 'payment';

  // Strictly in-memory autocomplete, capped at top 6 matches
  const suggestions = useMemo(() => {
    if (isPayment) return [];
    return searchKiranaItems({
      query: itemName,
      language,
      customItems,
      recentKeys,
      lastPrices,
      limit: 6,
    });
  }, [isPayment, itemName, language, customItems, recentKeys, lastPrices]);

  if (!open) return null;

  const parsedQty = quantity.trim() === '' ? 1 : Number(quantity);
  const parsedPrice = Number(unitPrice);
  const totalAmount = isPayment
    ? Number.isFinite(parsedPrice) && parsedPrice > 0
      ? Math.round(parsedPrice * 100) / 100
      : 0
    : Number.isFinite(parsedQty) &&
        parsedQty > 0 &&
        Number.isFinite(parsedPrice) &&
        parsedPrice > 0
      ? Math.round(parsedQty * parsedPrice * 100) / 100
      : 0;

  const handleAppendUnit = (unit: string) => {
    const trimmed = itemName.trim();
    if (!trimmed) return;
    const stripped = trimmed.replace(/\s+(250g|500g|1kg|1L|1pkt)$/i, '').trim();
    setItemName(`${stripped} ${unit}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (
      (isPayment || editingTx) &&
      (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine))
    ) {
      onOfflinePaymentBlocked();
      return;
    }

    const cleanName = itemName.trim();
    if (!cleanName) {
      setError('Enter a description.');
      return;
    }
    if (!isPayment && (!Number.isFinite(parsedQty) || parsedQty <= 0)) {
      setError('Quantity must be greater than 0.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || totalAmount <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }

    if (!isPayment) {
      rememberSavedItem({
        shopId,
        itemName: cleanName,
        unitPrice: parsedPrice,
        catalogId: selectedCatalogId,
      });
    }

    if (editingTx) {
      setLoading(true);
      try {
        const res = await fetch(`/api/transactions/${editingTx.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemName: cleanName,
            quantity: isPayment ? undefined : parsedQty,
            unitPrice: isPayment ? undefined : parsedPrice,
            amount: totalAmount,
            date,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data?.error || 'Could not update entry.');
          return;
        }
        onSaved(false);
        onCloudSaved(t.savedToCloud);
        onClose();
      } catch {
        onOfflinePaymentBlocked();
      } finally {
        setLoading(false);
      }
      return;
    }

    const clientTxId = generateClientTxId();

    const saveItemOffline = () => {
      enqueueOfflineItem({
        clientTxId,
        kind: 'add_item',
        customerId,
        customerName,
        itemName: cleanName,
        quantity: parsedQty,
        unitPrice: parsedPrice,
        amount: totalAmount,
        date,
        createdAt: new Date().toISOString(),
      });
      onSaved(true);
      onClose();
    };

    if (!isPayment && (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine))) {
      saveItemOffline();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/customers/${customerId}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientTxId,
          type: mode,
          itemName: cleanName,
          quantity: isPayment ? undefined : parsedQty,
          unitPrice: isPayment ? undefined : parsedPrice,
          amount: totalAmount,
          date,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not save entry.');
        return;
      }
      onSaved(false);
      onCloudSaved(t.savedToCloud);
      onClose();
    } catch {
      if (isPayment) {
        onOfflinePaymentBlocked();
      } else {
        saveItemOffline();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="kk-animate-pop w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto pb-safe">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {editingTx ? 'Edit Entry' : isPayment ? t.recordPayment : t.addItem}
            </h2>
            <p className="text-xs font-medium text-slate-500">{customerName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative space-y-2">
            <Input
              label={isPayment ? 'Payment Note' : 'Item Name'}
              placeholder={
                isPayment ? 'e.g., Cash / UPI Payment' : 'Type item (e.g., biyyam, doodh, soap)...'
              }
              value={itemName}
              onFocus={() => {
                if (!isPayment) setShowSuggestions(true);
              }}
              onChange={(e) => {
                setItemName(e.target.value);
                setSelectedCatalogId(undefined);
                if (!isPayment) setShowSuggestions(true);
              }}
              autoComplete="off"
              required
            />

            {/* Anti-overflow top-6 autocomplete dropdown */}
            {!isPayment && showSuggestions && suggestions.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden divide-y divide-slate-100">
                {suggestions.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => {
                      setItemName(s.label);
                      setSelectedCatalogId(s.catalogId);
                      if (s.lastPrice && !unitPrice) {
                        setUnitPrice(String(s.lastPrice));
                      } else if (s.lastPrice) {
                        setUnitPrice(String(s.lastPrice));
                      }
                      setShowSuggestions(false);
                    }}
                    className="flex w-full min-h-[42px] items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-emerald-50 cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="text-base shrink-0">{s.icon}</span>
                      <span className="truncate font-bold text-slate-900">{s.label}</span>
                      {s.secondary && (
                        <span className="truncate text-xs text-slate-400">({s.secondary})</span>
                      )}
                    </span>
                    {s.lastPrice ? (
                      <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                        ₹{s.lastPrice}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            )}

            {/* Quick unit chips */}
            {!isPayment && (
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_UNIT_CHIPS.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleAppendUnit(u)}
                    className="min-h-[30px] rounded-full border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-bold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
                  >
                    {u}
                  </button>
                ))}
              </div>
            )}
          </div>

          {isPayment ? (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Amount (₹)"
                placeholder="0"
                type="text"
                inputMode="decimal"
                value={unitPrice}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/^\d*\.?\d{0,2}$/.test(val)) setUnitPrice(val);
                }}
                required
              />
              <Input
                label="Date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Quantity"
                  placeholder="1"
                  type="text"
                  inputMode="decimal"
                  value={quantity}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^\d*\.?\d{0,2}$/.test(val)) setQuantity(val);
                  }}
                />
                <Input
                  label="Price Each (₹)"
                  placeholder="0"
                  type="text"
                  inputMode="decimal"
                  value={unitPrice}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^\d*\.?\d{0,2}$/.test(val)) setUnitPrice(val);
                  }}
                  required
                />
              </div>

              {totalAmount > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm">
                  <span className="font-semibold text-emerald-900">
                    Total ({parsedQty} × {formatINR(parsedPrice)})
                  </span>
                  <span className="text-base font-extrabold tabular-nums text-emerald-800">
                    {formatINR(totalAmount)}
                  </span>
                </div>
              )}

              <Input
                label="Date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          )}

          {!isOnline && !isPayment && !editingTx && (
            <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              {t.savedLocallyOffline}
            </p>
          )}

          {error && (
            <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              {t.cancel}
            </Button>
            <Button type="submit" loading={loading}>
              {t.save}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
