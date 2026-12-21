'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  CreditCard,
  Globe,
  LogOut,
  Menu,
  QrCode,
  Settings,
  ShieldCheck,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '@/components/layout/AppProvider';
import { getDictionary, LANGUAGES, PRIMARY_LANGUAGES } from '@/lib/i18n';
import { LanguagePickerModal } from '@/components/modals/LanguagePickerModal';
import { ShopQrModal } from '@/components/modals/ShopQrModal';
import { cn } from '@/lib/utils';

export function AppHeader() {
  const pathname = usePathname();
  const { shop, language, setLanguage, isOnline, logout } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const t = getDictionary(language);
  const isExtraLangActive = !PRIMARY_LANGUAGES.some((l) => l.code === language);
  const currentLangMeta = LANGUAGES.find((l) => l.code === language);

  const navItems = [
    ...(shop?.role === 'admin'
      ? [{ href: '/admin', label: t.adminPanel, icon: ShieldCheck }]
      : []),
    { href: '/dashboard', label: t.dashboard, icon: BookOpen },
    { href: '/subscription', label: t.subscription, icon: CreditCard },
    ...(shop ? [{ href: '/settings', label: t.settings, icon: Settings }] : []),
    { href: '/about', label: t.aboutDev, icon: User },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md pt-safe">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4">
        <Link
          href={shop?.role === 'admin' ? '/admin' : '/dashboard'}
          className="flex items-center gap-2.5 min-w-0 shrink-0"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm shrink-0">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block text-base font-extrabold tracking-tight text-slate-900 leading-none">
              Kirana<span className="text-emerald-700">Khata</span>
            </span>
            {shop && (
              <span className="block max-w-[140px] sm:max-w-[200px] truncate text-[11px] font-medium text-slate-500 mt-0.5">
                {shop.shopName}
              </span>
            )}
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Instant Shop Payment QR button */}
          {shop?.qrCodeUrl && (
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              title="Show My Payment QR"
            >
              <QrCode className="h-4 w-4" />
              <span className="hidden sm:inline">My QR</span>
            </button>
          )}

          {/* Online/Offline status pill */}
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border',
              isOnline
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-300'
            )}
            title={isOnline ? t.online : t.offline}
          >
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            <span className="hidden sm:inline">{isOnline ? t.online : t.offline}</span>
          </span>

          {/* Desktop language quick switch (top 3 + More overlay modal) */}
          <div className="hidden sm:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            {PRIMARY_LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLanguage(l.code)}
                className={cn(
                  'min-h-[32px] rounded-lg px-2 py-1 text-xs font-bold transition-colors cursor-pointer',
                  language === l.code
                    ? 'bg-white text-emerald-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                )}
              >
                {l.shortLabel}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setLangModalOpen(true)}
              className={cn(
                'inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold transition-colors cursor-pointer',
                isExtraLangActive
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              )}
              title={t.chooseLanguage}
            >
              <Globe className="h-3 w-3" />
              <span>{isExtraLangActive ? currentLangMeta?.shortLabel : t.moreLanguages}</span>
            </button>
          </div>

          {shop && (
            <button
              type="button"
              onClick={logout}
              className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-red-600 transition-colors cursor-pointer"
              title={t.logout}
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 cursor-pointer"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-3 shadow-lg">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    'flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors',
                    active
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-slate-700 hover:bg-slate-100'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mb-2">
              <Globe className="h-3.5 w-3.5" />
              <span>{t.language}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {PRIMARY_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLanguage(l.code);
                    setMenuOpen(false);
                  }}
                  className={cn(
                    'min-h-[44px] rounded-xl border text-xs font-bold transition-colors cursor-pointer',
                    language === l.code
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  )}
                >
                  {l.nativeLabel}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setLangModalOpen(true);
                }}
                className={cn(
                  'min-h-[44px] rounded-xl border text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1',
                  isExtraLangActive
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-300'
                )}
              >
                {isExtraLangActive ? currentLangMeta?.shortLabel : t.moreLanguages}
              </button>
            </div>
          </div>

          {shop && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                logout();
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 text-sm font-bold text-red-700 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>{t.logout}</span>
            </button>
          )}
        </div>
      )}
      <LanguagePickerModal
        open={langModalOpen}
        value={language}
        onSelect={setLanguage}
        onClose={() => setLangModalOpen(false)}
      />

      <ShopQrModal
        open={qrOpen}
        qrUrl={shop?.qrCodeUrl || null}
        shopName={shop?.shopName || 'Shop'}
        onClose={() => setQrOpen(false)}
      />
    </header>
  );
}
