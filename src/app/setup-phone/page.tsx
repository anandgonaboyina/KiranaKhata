'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Phone } from 'lucide-react';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useApp } from '@/components/layout/AppProvider';
import { getAuthDict } from '@/lib/auth-i18n';

export default function SetupPhonePage() {
  const router = useRouter();
  const { refreshProfile, logout, language } = useApp();
  const a = getAuthDict(language);

  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/setup-phone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not save mobile number.');
        return;
      }
      await refreshProfile();
      router.push(data?.redirectTo || '/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardLayout title={a.setupPhoneTitle} subtitle={a.setupPhoneSubtitle}>
      <div className="flex items-center justify-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <Phone className="h-6 w-6" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={a.mobileOnlyLabel}
          placeholder={a.mobileOnlyPlaceholder}
          inputMode="tel"
          hint={a.setupPhoneHint}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={loading}>
          {a.saveAndOpenLedger}
        </Button>
      </form>

      <div className="text-center">
        <button
          type="button"
          onClick={logout}
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer"
        >
          {a.useDifferentAccount}
        </button>
      </div>
    </AuthCardLayout>
  );
}
