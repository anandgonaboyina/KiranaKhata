import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BookOpen, Globe, MessageCircle, ShieldCheck, WifiOff } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { CustomerReturnRedirect } from '@/components/layout/CustomerReturnRedirect';

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    if (!session.phoneVerified) redirect('/setup-phone');
    redirect(session.role === 'admin' ? '/admin' : '/dashboard');
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f8f6]">
      <CustomerReturnRedirect />
      <header className="w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              Kirana<span className="text-emerald-700">Khata</span>
            </span>
          </div>
          <Link
            href="/login"
            className="inline-flex min-h-[40px] items-center rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800 transition-colors"
          >
            Login
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
              30-Day Free Trial · Installable PWA
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.12]">
              Simple digital credit ledger for local kirana shops.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Replace messy paper khata books. Track daily customer credit, send itemized
              WhatsApp bills in English, Telugu, or Hindi, and never lose an entry even when
              the internet drops.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/register"
                className="inline-flex min-h-[50px] items-center justify-center rounded-xl bg-emerald-700 px-6 text-base font-bold text-white shadow-sm hover:bg-emerald-800 transition-colors"
              >
                Create Free Shop Account
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[50px] items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-base font-bold text-slate-900 hover:bg-slate-50 transition-colors"
              >
                Shopkeeper Login
              </Link>
            </div>
            <div className="pt-1">
              <Link
                href="/check-balance"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800 underline underline-offset-4"
              >
                Customer? Check your pending balance by mobile number →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {[
              {
                icon: Globe,
                title: 'English, తెలుగు & हिन्दी',
                desc: 'Switch languages anytime — including WhatsApp bill headers and status prompts.',
              },
              {
                icon: WifiOff,
                title: 'Offline Add, Online Pay',
                desc: 'Add credit items offline anytime; they sync automatically and clear locally once saved.',
              },
              {
                icon: MessageCircle,
                title: 'One-Tap WhatsApp Remind Queue',
                desc: 'Send itemized pending bills to every customer sequentially with zero API cost.',
              },
              {
                icon: ShieldCheck,
                title: 'Cloud Safe & Auto-Cleanup',
                desc: 'Append-only ledger with server-verified balances and 30-day grace after full payment.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">{f.title}</h2>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70 px-4 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between text-xs text-slate-500">
          <span>
            <strong className="text-slate-700">KiranaKhata</strong> · Local Shop Credit Ledger
          </span>
          <Link href="/about" className="font-semibold hover:text-emerald-700 transition-colors">
            About Developer
          </Link>
        </div>
      </footer>
    </div>
  );
}
