'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Settings } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useApp } from '@/components/layout/AppProvider';
import { getDictionary, LANGUAGES, PRIMARY_LANGUAGES } from '@/lib/i18n';
import { LanguagePickerModal } from '@/components/modals/LanguagePickerModal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { PhotoUploader } from '@/components/ui/PhotoUploader';
import { cn } from '@/lib/utils';
import type { Language } from '@/types';

export default function SettingsPage() {
  const { shop, loadingAuth, language, isOnline, refreshProfile, showCloudSaved, showOfflinePaymentBlocked } = useApp();
  const t = getDictionary(language);

  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [prefLang, setPrefLang] = useState<Language>(language);
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const isExtraLang = !PRIMARY_LANGUAGES.some((l) => l.code === prefLang);
  const extraMeta = LANGUAGES.find((l) => l.code === prefLang);

  useEffect(() => {
    if (!shop) return;
    setShopName(shop.shopName || '');
    setPhone(shop.phone || '');
    setPrefLang(shop.preferredLanguage || 'en');
  }, [shop]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      showOfflinePaymentBlocked();
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/shop/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopName: shopName.trim(),
          phone,
          preferredLanguage: prefLang,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not save settings.');
        return;
      }
      await refreshProfile();
      showCloudSaved(t.savedToCloud);
    } catch {
      setError('Network error while saving settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell allowWhenExpired>
      <div className="max-w-xl mx-auto space-y-5">
        <Link
          href={shop?.role === 'admin' ? '/admin' : '/dashboard'}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{t.settings}</h1>
            <p className="text-xs font-medium text-slate-500">
              Update your shop name, mobile number, and language.
            </p>
          </div>
        </div>

        {loadingAuth || !shop ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            <div className="space-y-3 rounded-2xl bg-slate-50 border border-slate-200 p-4">
              <div className="flex items-center gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{shop.shopName}</p>
                  <p className="truncate text-xs text-slate-500">{shop.email}</p>
                </div>
              </div>
              <PhotoUploader
                currentUrl={shop.photoUrl}
                alt={shop.shopName}
                endpoint="/api/shop/photo"
                kind="shop"
                isOnline={isOnline}
                onUpdated={async () => {
                  await refreshProfile();
                  showCloudSaved(t.savedToCloud);
                }}
                onOfflineBlocked={showOfflinePaymentBlocked}
                onError={(msg) => setError(msg)}
              />
            </div>

            <div className="space-y-2 rounded-2xl bg-emerald-50/60 border border-emerald-200 p-4">
              <div>
                <p className="text-sm font-extrabold text-emerald-950">
                  Shop Payment QR Code (Optional)
                </p>
                <p className="text-xs text-emerald-900/80">
                  Upload your PhonePe / GPay / Paytm QR so you can show it instantly and
                  customers can scan or save it when checking their balance.
                </p>
              </div>
              <PhotoUploader
                currentUrl={shop.qrCodeUrl}
                alt={`${shop.shopName} Payment QR`}
                endpoint="/api/shop/qr-code"
                kind="qr"
                isOnline={isOnline}
                onUpdated={async () => {
                  await refreshProfile();
                  showCloudSaved(t.savedToCloud);
                }}
                onOfflineBlocked={showOfflinePaymentBlocked}
                onError={(msg) => setError(msg)}
              />
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <Input
                label="Shop Name"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                minLength={2}
                required
              />

              <Input
                label="Mobile Number"
                inputMode="tel"
                hint="10-digit Indian mobile number used for login."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />

              <div className="space-y-1.5">
                <span className="block text-sm font-semibold text-slate-800">
                  {t.language}
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {PRIMARY_LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setPrefLang(l.code)}
                      className={cn(
                        'min-h-[44px] rounded-xl border text-xs font-bold transition-colors cursor-pointer',
                        prefLang === l.code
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
                    {isExtraLang ? extraMeta?.nativeLabel : t.moreLanguages}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}

              <Button type="submit" size="lg" fullWidth loading={saving}>
                {t.save}
              </Button>
            </form>
          </section>
        )}
      </div>
      <LanguagePickerModal
        open={langModalOpen}
        value={prefLang}
        onSelect={setPrefLang}
        onClose={() => setLangModalOpen(false)}
      />
    </AppShell>
  );
}
