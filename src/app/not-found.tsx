import Link from 'next/link';
import { BookOpen } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#f6f8f6] p-6 text-center">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <BookOpen className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900">Page not found</h1>
          <p className="text-sm text-slate-600">
            This page does not exist or may have been moved.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
        >
          Back to KiranaKhata
        </Link>
      </div>
    </div>
  );
}
