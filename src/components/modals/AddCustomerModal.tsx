'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { CustomerSummary, Language } from '@/types';
import { getDictionary } from '@/lib/i18n';
import { formatINR, generateClientTxId, toInputDateValue } from '@/lib/utils';
import { isValidIndianPhone, normalizeIndianPhone } from '@/lib/validators';
import { enqueueOfflineItem } from '@/lib/offline-queue';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface AddCustomerModalProps {
  open: boolean;
  language: Language;
  isOnline: boolean;
  onClose: () => void;
  onCreated: (customer: CustomerSummary, wasOffline: boolean) => void;
  onCloudSaved: (msg?: string) => void;
}

export function AddCustomerModal({
  open,
  language,
  isOnline,
  onClose,
  onCreated,
  onCloudSaved,
}: AddCustomerModalProps) {
  const t = getDictionary(language);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [date, setDate] = useState(toInputDateValue());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const parsedQty = quantity.trim() === '' ? 1 : Number(quantity);
  const parsedPrice = unitPrice.trim() ? Number(unitPrice) : 0;
  const totalAmount =
    Number.isFinite(parsedQty) && parsedQty > 0 && Number.isFinite(parsedPrice) && parsedPrice > 0
      ? Math.round(parsedQty * parsedPrice * 100) / 100
      : 0;

  const reset = () => {
    setName('');
    setPhone('');
    setItemName('');
    setQuantity('1');
    setUnitPrice('');
    setDate(toInputDateValue());
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanPhone = normalizeIndianPhone(phone);
    if (!cleanName) {
      setError('Customer name is required.');
      return;
    }
    if (!isValidIndianPhone(cleanPhone)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    const hasInitialItem = Boolean(itemName.trim() || unitPrice.trim());
    if (hasInitialItem) {
      if (!itemName.trim()) {
        setError('Enter an item description or leave price blank.');
        return;
      }
      if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
        setError('Quantity must be greater than 0.');
        return;
      }
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || totalAmount <= 0) {
        setError('Price must be greater than 0.');
        return;
      }
    }

    const clientTxId = generateClientTxId();
    const payload = {
      name: cleanName,
      phone: cleanPhone,
      initialItem: hasInitialItem
        ? {
            itemName: itemName.trim(),
            quantity: parsedQty,
            unitPrice: parsedPrice,
            amount: totalAmount,
            date,
            clientTxId,
          }
        : undefined,
    };

    const saveOfflineFallback = () => {
      const tempId = `temp_${Date.now()}`;
      enqueueOfflineItem({
        clientTxId,
        kind: 'new_customer_with_optional_item',
        tempCustomerId: tempId,
        customerName: cleanName,
        customerPhone: cleanPhone,
        itemName: hasInitialItem ? itemName.trim() : undefined,
        quantity: hasInitialItem ? parsedQty : undefined,
        unitPrice: hasInitialItem ? parsedPrice : undefined,
        amount: hasInitialItem ? totalAmount : undefined,
        date,
        createdAt: new Date().toISOString(),
      });
      onCreated(
        {
          id: tempId,
          shopId: 'offline',
          name: cleanName,
          phone: cleanPhone,
          photoUrl: null,
          totalPending: hasInitialItem ? totalAmount : 0,
          lastUpdatedAt: new Date().toISOString(),
          status: hasInitialItem ? 'active' : 'paid',
          deleteAt: null,
          createdAt: new Date().toISOString(),
        },
        true
      );
      reset();
      onClose();
    };

    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      saveOfflineFallback();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not add customer.');
        return;
      }
      onCreated(data.customer, false);
      onCloudSaved(t.savedToCloud);
      reset();
      onClose();
    } catch {
      saveOfflineFallback();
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
          <h2 className="text-lg font-extrabold text-slate-900">{t.addCustomer}</h2>
          <button
            type="button"
            onClick={() => {
              reset();
              onClose();
            }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Customer Name"
            placeholder="e.g., Ramesh Garu"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Mobile Number"
            placeholder="10-digit mobile number"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              First Credit Item (Optional)
            </p>
            <Input
              placeholder="e.g., Rice 5kg, Oil 1L"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
            />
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
              />
            </div>

            {totalAmount > 0 && (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                <span className="font-semibold text-emerald-900">
                  Total ({parsedQty} × {formatINR(parsedPrice)})
                </span>
                <span className="text-sm font-extrabold tabular-nums text-emerald-800">
                  {formatINR(totalAmount)}
                </span>
              </div>
            )}

            <Input
              label="Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          {!isOnline && (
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
            <Button
              variant="outline"
              onClick={() => {
                reset();
                onClose();
              }}
              disabled={loading}
            >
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
