'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { LANGUAGES, PRIMARY_LANGUAGES } from '@/lib/i18n';
import { getAuthDict } from '@/lib/auth-i18n';
import { LanguagePickerModal } from '@/components/modals/LanguagePickerModal';
import { useApp } from '@/components/layout/AppProvider';
import { cn } from '@/lib/utils';
import type { Language } from '@/types';

export default function RegisterPage() {
  const router = useRouter();
  const { language, setLanguage } = useApp();
  const [shopName, setShopName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const a = getAuthDict(language);
  const isExtraLang = !PRIMARY_LANGUAGES.some((l) => l.code === language);
  const extraMeta = LANGUAGES.find((l) => l.code === language);

  const handleSelectLanguage = (code: Language) => {
    setLanguage(code);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError(a.passwordMismatch);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopName: shopName.trim(),
          email: email.trim().toLowerCase(),
          password,
          preferredLanguage: language,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not create account.');
        return;
      }
      router.push(
        `/verify-otp?email=${encodeURIComponent(data.email || email.trim().toLowerCase())}`
      );
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardLayout title={a.registerTitle} subtitle={a.registerSubtitle}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={a.shopNameLabel}
          placeholder={a.shopNamePlaceholder}
          value={shopName}
          onChange={(e) => setShopName(e.target.value)}
          required
        />
        <Input
          label={a.emailLabel}
          type="email"
          placeholder={a.emailPlaceholder}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          label={a.passwordLabel}
          type="password"
          placeholder={a.passwordPlaceholder}
          autoComplete="new-password"
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Input
          label={a.confirmPasswordLabel}
          type="password"
          placeholder={a.confirmPasswordPlaceholder}
          autoComplete="new-password"
          minLength={6}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={confirmPassword && confirmPassword !== password ? a.passwordMismatch : undefined}
          required
        />

        <div className="space-y-1.5">
          <span className="block text-sm font-semibold text-slate-800">
            {a.preferredLanguageLabel}
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {PRIMARY_LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => handleSelectLanguage(l.code)}
                className={cn(
                  'min-h-[44px] rounded-xl border text-xs font-bold transition-colors cursor-pointer',
                  language === l.code
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                )}
              >
                {l.nativeLabel}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setLangModalOpen(true)}
              className={cn(
                'min-h-[44px] rounded-xl border text-xs font-bold transition-colors cursor-pointer',
                isExtraLang
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              )}
            >
              {isExtraLang ? extraMeta?.nativeLabel : 'More'}
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={loading}>
          {a.sendOtpButton}
        </Button>
      </form>

      <p className="text-center text-sm text-slate-600">
        {a.alreadyHaveAccount}{' '}
        <Link href="/login" className="font-bold text-emerald-700 hover:underline">
          {a.loginLink}
        </Link>
      </p>

      <LanguagePickerModal
        open={langModalOpen}
        value={language}
        onSelect={handleSelectLanguage}
        onClose={() => setLangModalOpen(false)}
      />
    </AuthCardLayout>
  );
}
