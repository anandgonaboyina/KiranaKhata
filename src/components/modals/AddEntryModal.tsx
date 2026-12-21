'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Language, TransactionRecord, TransactionType } from '@/types';
import { getDictionary } from '@/lib/i18n';
import { formatINR, generateClientTxId, toInputDateValue } from '@/lib/utils';
import { enqueueOfflineItem } from '@/lib/offline-queue';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface AddEntryModalProps {
  open: boolean;
  mode: TransactionType;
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
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [date, setDate] = useState(toInputDateValue());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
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
    setError('');
  }, [open, editingTx, mode]);

  if (!open) return null;

  const isPayment = (editingTx?.type || mode) === 'payment';

  // Parse freely so user can backspace "1" cleanly to "" without getting stuck
  const parsedQty = quantity.trim() === '' ? 1 : Number(quantity);
  const parsedPrice = Number(unitPrice);
  const totalAmount =
    isPayment
      ? Number.isFinite(parsedPrice) && parsedPrice > 0
        ? Math.round(parsedPrice * 100) / 100
        : 0
      : Number.isFinite(parsedQty) && parsedQty > 0 && Number.isFinite(parsedPrice) && parsedPrice > 0
        ? Math.round(parsedQty * parsedPrice * 100) / 100
        : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // STRICT online requirement for payments (and edits)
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
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }
    if (totalAmount <= 0) {
      setError('Total amount must be greater than 0.');
      return;
    }

    // Editing an existing entry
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

    // Offline credit item -> queue locally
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
      <div className="kk-animate-pop w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 pb-safe">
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
          <Input
            label={isPayment ? 'Payment Note' : 'Item Name'}
            placeholder={isPayment ? 'e.g., Cash / UPI Payment' : 'e.g., Sugar 1kg, Oil Packet'}
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            required
          />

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
