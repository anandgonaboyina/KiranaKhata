'use client';

import React, { useState } from 'react';
import { BadgeCheck, Briefcase, Github, Mail, Send, User } from 'lucide-react';

export function DeveloperCard() {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
        <div className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 rounded-full overflow-hidden border-4 border-emerald-100 bg-emerald-50 shadow-md flex items-center justify-center">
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

        <div className="space-y-2 min-w-0">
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
            even when the network drops — with simple one-tap WhatsApp bill reminders.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        <a
          href="https://www.linkedin.com/in/anand-kumar-gonaboyina-b63946378"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-bold text-sky-900 hover:bg-sky-100 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4 text-[#0077b5]"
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
          className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <Github className="h-4 w-4" />
          GitHub
        </a>

        <a
          href="https://gonaboyina-anand-kumar-portfolio.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900 hover:bg-emerald-100 transition-colors"
        >
          <Briefcase className="h-4 w-4 text-emerald-700" />
          Portfolio
        </a>

        <a
          href="https://t.me/gAnandKumar"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm font-bold text-cyan-900 hover:bg-cyan-100 transition-colors"
        >
          <Send className="h-4 w-4 text-cyan-700" />
          Telegram
        </a>

        <a
          href="mailto:anandgonaboyina@gmail.com?subject=KiranaKhata%20Feedback%20%2F%20Inquiry"
          className="sm:col-span-2 flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
        >
          <Mail className="h-4 w-4 text-slate-600" />
          anandgonaboyina@gmail.com
        </a>
      </div>
    </div>
  );
}
