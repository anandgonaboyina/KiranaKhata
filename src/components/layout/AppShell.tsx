'use client';

import React from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { AppFooter } from '@/components/layout/AppFooter';
import { PreExpiryBanner } from '@/components/layout/PreExpiryBanner';
import { OfflineSyncBar } from '@/components/layout/OfflineSyncBar';
import { EnableAlertsBanner } from '@/components/ui/EnableAlertsBanner';
import { useApp } from '@/components/layout/AppProvider';
import { SubscriptionExpiredModal } from '@/components/modals/SubscriptionExpiredModal';

interface AppShellProps {
  children: React.ReactNode;
  allowWhenExpired?: boolean;
}

export function AppShell({ children, allowWhenExpired = false }: AppShellProps) {
  const {
    shop,
    billing,
    pendingQueue,
    isSyncing,
    triggerSync,
    refreshProfile,
    logout,
  } = useApp();

  const showBlockedModal =
    !allowWhenExpired && shop && shop.role !== 'admin' && shop.isExpired && billing;

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f8f6]">
      <AppHeader />
      <PreExpiryBanner />
      <OfflineSyncBar />
      {shop && shop.role !== 'admin' && (
        <EnableAlertsBanner mode="shop" language={shop.preferredLanguage || 'en'} />
      )}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:py-6">
        {children}
      </main>
      <AppFooter />

      {showBlockedModal && shop && billing && (
        <SubscriptionExpiredModal
          shop={shop}
          billing={billing}
          pendingOfflineCount={pendingQueue.length}
          isSyncing={isSyncing}
          onSyncNow={async () => {
            await triggerSync(true);
          }}
          onRecheck={async () => {
            await refreshProfile();
          }}
          onLogout={logout}
        />
      )}
    </div>
  );
}
