'use client';

import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Loader2 } from 'lucide-react';
import {
  getExistingPushEndpoint,
  isPushSupported,
  subscribeBrowserToPush,
} from '@/lib/push-client';
import { cn } from '@/lib/utils';

interface PushAlertToggleProps {
  mode: 'shop' | 'customer';
  customerId?: string;
  customerPhone?: string;
  label?: string;
  className?: string;
}

export function PushAlertToggle({
  mode,
  customerId,
  customerPhone,
  label,
  className,
}: PushAlertToggleProps) {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const ok = isPushSupported();
    setSupported(ok);
    if (!ok) return;
    getExistingPushEndpoint().then((ep) => {
      if (ep && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const key =
          mode === 'shop' ? 'kk_push_shop_enabled' : `kk_push_cust_${customerId || '0'}`;
        if (window.localStorage.getItem(key) === '1') {
          setEnabled(true);
        }
      }
    });
  }, [mode, customerId]);

  if (!supported) return null;

  const storageKey =
    mode === 'shop' ? 'kk_push_shop_enabled' : `kk_push_cust_${customerId || '0'}`;

  const handleToggle = async () => {
    setMessage('');
    setBusy(true);
    try {
      if (enabled) {
        const endpoint = await getExistingPushEndpoint();
        if (endpoint) {
          if (mode === 'shop') {
            await fetch('/api/push/shop', {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ endpoint }),
            });
          } else if (customerId) {
            await fetch('/api/push/customer', {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ customerId, endpoint }),
            });
          }
        }
        window.localStorage.removeItem(storageKey);
        setEnabled(false);
        return;
      }

      const subRes = await subscribeBrowserToPush();
      if (!subRes.ok) {
        setMessage(subRes.reason);
        return;
      }

      const apiRes =
        mode === 'shop'
          ? await fetch('/api/push/shop', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(subRes.subscription),
            })
          : await fetch('/api/push/customer', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                customerId,
                phone: customerPhone,
                subscription: subRes.subscription,
              }),
            });

      if (!apiRes.ok) {
        const d = await apiRes.json().catch(() => ({}));
        setMessage(d?.error || 'Could not enable alerts.');
        return;
      }
      window.localStorage.setItem(storageKey, '1');
      setEnabled(true);
    } catch {
      setMessage('Could not update alert setting.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn('space-y-1', className)}>
      <button
        type="button"
        disabled={busy}
        onClick={handleToggle}
        className={cn(
          'inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer',
          enabled
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
        )}
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : enabled ? (
          <Bell className="h-3.5 w-3.5 text-emerald-700" />
        ) : (
          <BellOff className="h-3.5 w-3.5 text-slate-500" />
        )}
        <span>
          {enabled
            ? 'Alerts On'
            : label || (mode === 'shop' ? 'Enable Alerts' : 'Enable Bill Alerts')}
        </span>
      </button>
      {message && <p className="text-[11px] font-medium text-amber-800">{message}</p>}
    </div>
  );
}
