'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useApp } from '@/components/layout/AppProvider';

export default function LoginPage() {
  const router = useRouter();
  const { refreshProfile } = useApp();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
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

  return (
    <AuthCardLayout
      title="Welcome back"
      subtitle="Log in with your 10-digit mobile number or registered email."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Phone Number or Email"
          placeholder="e.g., 9876543210 or shop@gmail.com"
          autoComplete="username"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          required
        />
        <Input
          label="Password"
          type="password"
          placeholder="Enter your password"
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
            Forgot password?
          </Link>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={loading}>
          Login to Shop
        </Button>
      </form>

      <p className="text-center text-sm text-slate-600">
        New shopkeeper?{' '}
        <Link href="/register" className="font-bold text-emerald-700 hover:underline">
          Register free
        </Link>
      </p>
    </AuthCardLayout>
  );
}
