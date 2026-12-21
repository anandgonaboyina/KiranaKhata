'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not send reset code.');
        return;
      }
      setInfo(data?.message || 'Reset code sent to your email.');
      setStep('reset');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
          newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not reset password.');
        return;
      }
      setInfo('Password updated! Redirecting to login...');
      setTimeout(() => router.push('/login'), 1200);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardLayout
      title="Reset Password"
      subtitle={
        step === 'request'
          ? 'Enter your registered email to receive a 6-digit reset OTP.'
          : 'Enter the OTP from your email and choose a new password. All old sessions will be logged out.'
      }
    >
      {step === 'request' ? (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <Input
            label="Registered Email"
            type="email"
            placeholder="you@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" fullWidth loading={loading}>
            Send Reset OTP
          </Button>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-4">
          <Input
            label="6-Digit OTP"
            inputMode="numeric"
            maxLength={6}
            className="text-center text-2xl font-extrabold tracking-[0.5em] font-mono"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
          />
          <Input
            label="New Password"
            type="password"
            minLength={6}
            placeholder="Minimum 6 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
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
            Update Password
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-slate-600">
        <Link href="/login" className="font-bold text-emerald-700 hover:underline">
          Back to Login
        </Link>
      </p>
    </AuthCardLayout>
  );
}
