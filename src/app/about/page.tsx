'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { DeveloperCard } from '@/components/about/DeveloperCard';
import { useApp } from '@/components/layout/AppProvider';

export default function AboutPage() {
  const { shop } = useApp();

  return (
    <AppShell allowWhenExpired>
      <div className="max-w-2xl mx-auto space-y-5">
        <Link
          href={shop ? (shop.role === 'admin' ? '/admin' : '/dashboard') : '/'}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <DeveloperCard />
      </div>
    </AppShell>
  );
}
