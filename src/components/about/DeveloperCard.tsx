'use client';

import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  Github,
  Mail,
  MessageCircle,
  Phone,
  Send,
  User,
} from 'lucide-react';
import { useApp } from '@/components/layout/AppProvider';
import { buildWhatsAppLink } from '@/lib/utils';

export function DeveloperCard() {
  const { billing, shop, language } = useApp();
  const [imgError, setImgError] = useState(false);
  const [supportPhone, setSupportPhone] = useState<string | null>(billing?.adminPhone || null);

  useEffect(() => {
    if (billing?.adminPhone) {
      setSupportPhone(billing.adminPhone);
      return;
    }
    fetch('/api/public/support', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d?.supportPhone) setSupportPhone(d.supportPhone);
      })
      .catch(() => {});
  }, [billing?.adminPhone]);

  const helpHeading =
    language === 'te'
      ? 'నేరుగా సహాయం కావాలా?'
      : language === 'hi'
        ? 'सीधी मदद चाहिए?'
        : 'Need Quick Help?';
  const helpSub =
    language === 'te'
      ? 'యాప్ ఉపయోగించడం, రీన్యూవల్ లేదా సమస్యల కోసం నేరుగా కాల్ చేయండి లేదా WhatsApp చేయండి.'
      : language === 'hi'
        ? 'ऐप उपयोग, रिन्यूअल या किसी समस्या के लिए सीधे कॉल या WhatsApp करें।'
        : 'For setup, renewal, or any issue with your ledger, call or WhatsApp directly.';
  const callLabel = language === 'te' ? 'కాల్ చేయండి' : language === 'hi' ? 'कॉल करें' : 'Call Support';
  const waLabel = language === 'te' ? 'WhatsApp సహాయం' : language === 'hi' ? 'WhatsApp मदद' : 'WhatsApp Help';

  const waHref = supportPhone
    ? buildWhatsAppLink(
        supportPhone,
        shop
          ? `Namaste, I need help with KiranaKhata.\nShop: ${shop.shopName}\nPhone: ${shop.phone || shop.email}`
          : 'Namaste, I need help with KiranaKhata.'
      )
    : '#';

  return (
    <div className="space-y-4">
      {/* PRIMARY HIGHLIGHT: Phone Call & WhatsApp Help for Shopkeepers */}
      {supportPhone && (
        <div className="rounded-3xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full bg-emerald-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Direct Support
            </span>
            <h2 className="text-xl font-extrabold text-slate-900">{helpHeading}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{helpSub}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={`tel:+91${supportPhone}`}
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 text-sm font-bold text-white shadow-sm hover:bg-slate-800 active:scale-[0.98] transition-all"
            >
              <Phone className="h-5 w-5" />
              <span>{callLabel} (+91 {supportPhone})</span>
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#16A34A] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#15803D] active:scale-[0.98] transition-all"
            >
              <MessageCircle className="h-5 w-5" />
              <span>{waLabel}</span>
            </a>
          </div>
        </div>
      )}

      {/* Developer Profile & Reference Links */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          <div className="relative h-24 w-24 shrink-0 rounded-full overflow-hidden border-4 border-emerald-100 bg-emerald-50 shadow-md flex items-center justify-center">
            {!imgError ? (
              <img
                src="/images/dev-profile.png"
                alt="Gonaboyina Anand"
                className="h-full w-full object-cover"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-emerald-800">
                <User className="h-10 w-10" />
                <span className="text-xs font-extrabold mt-0.5">GA</span>
              </div>
            )}
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center justify-center sm:justify-start gap-1.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Gonaboyina Anand
              </h1>
              <BadgeCheck className="h-5 w-5 text-emerald-600 shrink-0" />
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Full Stack Developer
            </p>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
              I built <strong>KiranaKhata</strong> so neighborhood kirana shops can replace paper
              credit notebooks with a fast, multi-language ledger that works smoothly on any phone —
              even when the network drops.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Developer Links (Reference)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <a
              href="https://www.linkedin.com/in/anand-kumar-gonaboyina-b63946378"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-900 hover:bg-sky-100 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3.5 w-3.5 text-[#0077b5]"
              >
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                <rect x="2" y="9" width="4" height="12" />
                <circle cx="4" cy="4" r="2" />
              </svg>
              LinkedIn
            </a>

            <a
              href="https://github.com/anandgonaboyina"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <Github className="h-3.5 w-3.5" />
              GitHub
            </a>

            <a
              href="https://gonaboyina-anand-kumar-portfolio.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100 transition-colors"
            >
              <Briefcase className="h-3.5 w-3.5 text-emerald-700" />
              Portfolio
            </a>

            <a
              href="https://t.me/gAnandKumar"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50 px-3 text-xs font-bold text-cyan-900 hover:bg-cyan-100 transition-colors"
            >
              <Send className="h-3.5 w-3.5 text-cyan-700" />
              Telegram
            </a>
          </div>

          <a
            href="mailto:anandgonaboyina@gmail.com?subject=KiranaKhata%20Feedback%20%2F%20Inquiry"
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Mail className="h-3.5 w-3.5 text-slate-500" />
            anandgonaboyina@gmail.com
          </a>
        </div>
      </div>
    </div>
  );
}
