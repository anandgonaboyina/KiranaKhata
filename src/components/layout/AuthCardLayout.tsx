'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BookOpen, Globe } from 'lucide-react';
import { useApp } from '@/components/layout/AppProvider';
import { getDictionary, LANGUAGES, PRIMARY_LANGUAGES } from '@/lib/i18n';
import { LanguagePickerModal } from '@/components/modals/LanguagePickerModal';
import { cn } from '@/lib/utils';

export function AuthCardLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { language, setLanguage } = useApp();
  const [langOpen, setLangOpen] = useState(false);
  const t = getDictionary(language);
  const isExtraLang = !PRIMARY_LANGUAGES.some((l) => l.code === language);
  const activeMeta = LANGUAGES.find((l) => l.code === language);

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f8f6]">
      <header className="w-full border-b border-slate-200/70 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="text-base font-extrabold text-slate-900">
              Kirana<span className="text-emerald-700">Khata</span>
            </span>
          </Link>
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            {PRIMARY_LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLanguage(l.code)}
                className={cn(
                  'min-h-[30px] rounded-lg px-2 text-xs font-bold transition-colors cursor-pointer',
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
              onClick={() => setLangOpen(true)}
              className={cn(
                'inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2 text-xs font-bold transition-colors cursor-pointer',
                isExtraLang
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              )}
              title={t.chooseLanguage}
            >
              <Globe className="h-3 w-3" />
              <span>{isExtraLang ? activeMeta?.shortLabel : t.moreLanguages}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm space-y-5">
          <div className="space-y-1 text-center">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-slate-600 leading-relaxed">{subtitle}</p>
            )}
          </div>
          {children}
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-slate-500 flex items-center justify-center gap-4">
        <Link href="/check-balance" className="hover:text-emerald-700 font-medium">
          {t.checkBalanceLink}
        </Link>
        <Link href="/about" className="hover:text-emerald-700 font-medium">
          About Developer
        </Link>
      </footer>

      <LanguagePickerModal
        open={langOpen}
        value={language}
        onSelect={setLanguage}
        onClose={() => setLangOpen(false)}
      />
    </div>
  );
}
