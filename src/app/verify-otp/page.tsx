'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useApp } from '@/components/layout/AppProvider';
import { getAuthDict } from '@/lib/auth-i18n';

function VerifyOtpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshProfile, language } = useApp();
  const a = getAuthDict(language);

  const [email, setEmail] = useState(params.get('email') || '');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: otp.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Verification failed.');
        return;
      }
      await refreshProfile();
      router.push(data?.nextStep || '/setup-phone');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), purpose: 'verify_email' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not resend code.');
        return;
      }
      setInfo(data?.message || 'New code sent!');
      setCooldown(60);
    } catch {
      setError('Network error. Please try again.');
    }
  };

  return (
    <AuthCardLayout title={a.verifyTitle} subtitle={a.verifySubtitle}>
      <form onSubmit={handleVerify} className="space-y-4">
        <Input
          label={a.emailLabel}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          label={a.otpLabel}
          placeholder="••••••"
          inputMode="numeric"
          maxLength={6}
          className="text-center text-2xl font-extrabold tracking-[0.5em] font-mono"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          required
        />

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}
        {info && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
            {info}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={loading}>
          {a.verifyButton}
        </Button>

        <Button
          variant="outline"
          fullWidth
          disabled={cooldown > 0 || !email.trim()}
          onClick={handleResend}
        >
          {cooldown > 0 ? a.resendOtpIn(cooldown) : a.resendOtp}
        </Button>
      </form>
    </AuthCardLayout>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#f6f8f6]" />}>
      <VerifyOtpForm />
    </Suspense>
  );
}
