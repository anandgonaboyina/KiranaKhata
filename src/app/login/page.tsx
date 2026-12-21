'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Store, User } from 'lucide-react';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useApp } from '@/components/layout/AppProvider';
import {
  CUSTOMER_CACHE_KEY,
  CUSTOMER_PHONE_KEY,
} from '@/components/layout/CustomerReturnRedirect';
import { getAuthDict } from '@/lib/auth-i18n';
import { cn } from '@/lib/utils';

export default function LoginPage() {
  const router = useRouter();
  const { refreshProfile, language } = useApp();
  const a = getAuthDict(language);

  const [mode, setMode] = useState<'shopkeeper' | 'customer'>('shopkeeper');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleShopLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.code === 'EMAIL_NOT_VERIFIED' && data?.email) {
          router.push(`/verify-otp?email=${encodeURIComponent(data.email)}`);
          return;
        }
        setError(data?.error || 'Login failed. Please check your details.');
        return;
      }
      await refreshProfile();
      router.push(data?.redirectTo || '/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(
        `/api/public/customer-balance?phone=${encodeURIComponent(customerPhone.trim())}`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Enter a valid 10-digit mobile number.');
        return;
      }
      if (!Array.isArray(data?.records) || data.records.length === 0) {
        setError(a.notRegisteredCustomer);
        return;
      }
      const cleanPhone = String(data.phone || customerPhone.replace(/\D/g, '').slice(-10));
      try {
        window.localStorage.setItem(CUSTOMER_PHONE_KEY, cleanPhone);
        window.localStorage.setItem(
          CUSTOMER_CACHE_KEY,
          JSON.stringify({ phone: cleanPhone, records: data.records, cachedAt: Date.now() })
        );
      } catch {
        // Ignore storage errors
      }
      router.push(`/check-balance?phone=${encodeURIComponent(cleanPhone)}`);
    } catch {
      setError('Network error. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardLayout
      title={mode === 'shopkeeper' ? a.loginTitle : a.customerLoginTitle}
      subtitle={mode === 'shopkeeper' ? a.loginSubtitle : a.customerLoginSubtitle}
    >
      {/* Shopkeeper / Customer switch */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => {
            setMode('shopkeeper');
            setError('');
          }}
          className={cn(
            'inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
            mode === 'shopkeeper'
              ? 'bg-white text-emerald-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <Store className="h-4 w-4" />
          {a.shopkeeperTab}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('customer');
            setError('');
          }}
          className={cn(
            'inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
            mode === 'customer'
              ? 'bg-white text-emerald-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <User className="h-4 w-4" />
          {a.customerTab}
        </button>
      </div>

      {mode === 'shopkeeper' ? (
        <>
          <form onSubmit={handleShopLogin} className="space-y-4">
            <Input
              label={a.phoneOrEmailLabel}
              placeholder={a.phoneOrEmailPlaceholder}
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
            <Input
              label={a.passwordLabel}
              type="password"
              placeholder={a.passwordPlaceholder}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div className="text-right">
              <Link
                href="/forgot-password"
                className="text-xs font-bold text-emerald-700 hover:underline"
              >
                {a.forgotPasswordLink}
              </Link>
            </div>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" fullWidth loading={loading}>
              {a.loginButton}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600">
            {a.newShopkeeper}{' '}
            <Link href="/register" className="font-bold text-emerald-700 hover:underline">
              {a.registerFreeLink}
            </Link>
          </p>
        </>
      ) : (
        <form onSubmit={handleCustomerCheck} className="space-y-4">
          <Input
            label={a.mobileOnlyLabel}
            placeholder={a.mobileOnlyPlaceholder}
            inputMode="tel"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            required
          />

          {error && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" fullWidth loading={loading}>
            <Search className="h-4 w-4" />
            {a.checkBalanceButton}
          </Button>
        </form>
      )}
    </AuthCardLayout>
  );
}
