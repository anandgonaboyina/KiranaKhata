'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CustomerSummary, Language } from '@/types';
import { getDictionary } from '@/lib/i18n';
import { isValidIndianPhone, normalizeIndianPhone } from '@/lib/validators';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface EditCustomerModalProps {
  open: boolean;
  customer: CustomerSummary;
  language: Language;
  isOnline: boolean;
  onClose: () => void;
  onUpdated: (customer: CustomerSummary) => void;
  onCloudSaved: (msg?: string) => void;
  onOfflineBlocked: () => void;
}

export function EditCustomerModal({
  open,
  customer,
  language,
  isOnline,
  onClose,
  onUpdated,
  onCloudSaved,
  onOfflineBlocked,
}: EditCustomerModalProps) {
  const t = getDictionary(language);
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(customer.name);
    setPhone(customer.phone);
    setError('');
  }, [open, customer]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      onOfflineBlocked();
      return;
    }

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

    setLoading(true);
    try {
      const res = await fetch(`/api/customers/${customer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: cleanName, phone: cleanPhone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not update customer details.');
        return;
      }
      onUpdated(data.customer);
      onCloudSaved(t.savedToCloud);
      onClose();
    } catch {
      onOfflineBlocked();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[86] flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="kk-animate-pop w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 pb-safe">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold text-slate-900">{t.editCustomer}</h2>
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
            label="Customer Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Mobile Number"
            inputMode="tel"
            hint="10-digit Indian mobile number (+91/spaces stripped automatically)."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />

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
