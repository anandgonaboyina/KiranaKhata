'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Language, PublicBillingInfo, QueuedOfflineItem, ShopProfile } from '@/types';
import { isSupportedLanguage } from '@/lib/i18n';
import {
  flushOfflineQueue,
  readOfflineQueue,
  subscribeOfflineQueue,
} from '@/lib/offline-queue';
import { CloudSavedModal } from '@/components/modals/CloudSavedModal';
import { OfflinePaymentModal } from '@/components/modals/OfflinePaymentModal';
import { AppSplashScreen } from '@/components/layout/AppSplashScreen';

interface AppContextValue {
  shop: ShopProfile | null;
  billing: PublicBillingInfo | null;
  loadingAuth: boolean;
  language: Language;
  isOnline: boolean;
  pendingQueue: QueuedOfflineItem[];
  isSyncing: boolean;
  refreshProfile: () => Promise<ShopProfile | null>;
  setLanguage: (lang: Language) => Promise<void>;
  triggerSync: (showModalOnSuccess?: boolean) => Promise<number>;
  showCloudSaved: (message?: string) => void;
  showOfflinePaymentBlocked: () => void;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const SHOP_CACHE_KEY = 'kk_shop_profile_cache';
const SHOP_QR_CACHE_KEY = 'kk_shop_qr_dataurl';

function cacheQrImageLocally(url?: string | null) {
  if (typeof window === 'undefined' || !url) return;
  // Cache inside Service Worker media cache (production) AND compact DataURL in localStorage for guaranteed offline QR display
  if ('caches' in window) {
    caches
      .open('kiranakhata-media-v1')
      .then((cache) => cache.add(url).catch(() => {}))
      .catch(() => {});
  }
  fetch(url, { mode: 'cors' })
    .then((r) => (r.ok ? r.blob() : null))
    .then((blob) => {
      if (!blob || blob.size > 450 * 1024) return;
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          try {
            window.localStorage.setItem(SHOP_QR_CACHE_KEY, reader.result);
          } catch {
            // ignore storage quota
          }
        }
      };
      reader.readAsDataURL(blob);
    })
    .catch(() => {});
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [shop, setShop] = useState<ShopProfile | null>(null);
  const [billing, setBilling] = useState<PublicBillingInfo | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [language, setLangState] = useState<Language>('en');
  const [isOnline, setIsOnline] = useState(true);
  const [pendingQueue, setPendingQueue] = useState<QueuedOfflineItem[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const [cloudSavedOpen, setCloudSavedOpen] = useState(false);
  const [cloudSavedMessage, setCloudSavedMessage] = useState<string | undefined>(undefined);
  const [offlinePayOpen, setOfflinePayOpen] = useState(false);

  const showCloudSaved = useCallback((message?: string) => {
    setCloudSavedMessage(message);
    setCloudSavedOpen(true);
  }, []);

  const showOfflinePaymentBlocked = useCallback(() => {
    setOfflinePayOpen(true);
  }, []);

  const refreshProfile = useCallback(async (): Promise<ShopProfile | null> => {
    const restoreCachedShop = (): ShopProfile | null => {
      if (typeof window === 'undefined') return null;
      try {
        const raw = window.localStorage.getItem(SHOP_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { shop?: ShopProfile; billing?: PublicBillingInfo };
        if (parsed?.shop) {
          const cachedQr = window.localStorage.getItem(SHOP_QR_CACHE_KEY);
          setShop(
            cachedQr ? { ...parsed.shop, qrCodeUrl: parsed.shop.qrCodeUrl || cachedQr } : parsed.shop
          );
          if (parsed.billing) setBilling(parsed.billing);
          setLangState(parsed.shop.preferredLanguage || 'en');
          return parsed.shop;
        }
      } catch {
        // ignore invalid cache
      }
      return null;
    };

    // If completely offline, hydrate cached shop + QR immediately so ledger & My QR work offline
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const cached = restoreCachedShop();
      setLoadingAuth(false);
      return cached;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch('/api/auth/me', {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!res.ok) {
        if (res.status === 401) {
          setShop(null);
          setBilling(null);
          if (typeof window !== 'undefined') {
            window.localStorage.removeItem(SHOP_CACHE_KEY);
            window.localStorage.removeItem(SHOP_QR_CACHE_KEY);
          }
        }
        return null;
      }
      const data = await res.json();
      if (data?.shop) {
        setShop(data.shop);
        setLangState(data.shop.preferredLanguage || 'en');
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('kk_lang', data.shop.preferredLanguage || 'en');
          window.localStorage.setItem(
            SHOP_CACHE_KEY,
            JSON.stringify({ shop: data.shop, billing: data.billing || null })
          );
        }
        if (data.shop.qrCodeUrl) {
          cacheQrImageLocally(data.shop.qrCodeUrl);
        } else if (typeof window !== 'undefined') {
          window.localStorage.removeItem(SHOP_QR_CACHE_KEY);
        }
      }
      if (data?.billing) {
        setBilling(data.billing);
      }
      return data?.shop || null;
    } catch {
      return restoreCachedShop();
    } finally {
      window.clearTimeout(timeoutId);
      setLoadingAuth(false);
    }
  }, []);

  const setLanguage = useCallback(
    async (lang: Language) => {
      setLangState(lang);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('kk_lang', lang);
      }
      if (!shop) return;
      setShop((prev) => (prev ? { ...prev, preferredLanguage: lang } : prev));
      try {
        const res = await fetch('/api/shop/language', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ preferredLanguage: lang }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.shop) setShop(data.shop);
        }
      } catch {
        // Keep local preference active if offline
      }
    },
    [shop]
  );

  const triggerSync = useCallback(
    async (showModalOnSuccess = true): Promise<number> => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;
      const before = readOfflineQueue().length;
      if (before === 0) return 0;

      setIsSyncing(true);
      try {
        const result = await flushOfflineQueue();
        setPendingQueue(readOfflineQueue());
        if (result.synced > 0) {
          if (showModalOnSuccess) showCloudSaved();
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('kk-ledger-refresh'));
          }
        }
        return result.synced;
      } finally {
        setIsSyncing(false);
      }
    },
    [showCloudSaved]
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    setShop(null);
    setBilling(null);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(SHOP_CACHE_KEY);
      window.localStorage.removeItem(SHOP_QR_CACHE_KEY);
    }
    router.push('/login');
    router.refresh();
  }, [router]);

  // Initial hydration
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLang = window.localStorage.getItem('kk_lang');
      if (isSupportedLanguage(savedLang)) {
        setLangState(savedLang);
      }
      setIsOnline(navigator.onLine);
      setPendingQueue(readOfflineQueue());
    }
    refreshProfile();
  }, [refreshProfile]);

  // Subscribe to offline queue changes
  useEffect(() => {
    return subscribeOfflineQueue((items) => setPendingQueue(items));
  }, []);

  // Online/offline listeners + auto-sync on reconnect and window focus
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      refreshProfile();
      triggerSync(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    const handleFocus = () => {
      if (navigator.onLine) {
        setIsOnline(true);
        if (readOfflineQueue().length > 0) {
          triggerSync(true);
        }
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshProfile, triggerSync]);

  // Auto-sync once auth finishes loading if queue has items and we are online
  useEffect(() => {
    if (!loadingAuth && shop && isOnline && readOfflineQueue().length > 0) {
      triggerSync(false);
    }
  }, [loadingAuth, shop, isOnline, triggerSync]);

  return (
    <AppContext.Provider
      value={{
        shop,
        billing,
        loadingAuth,
        language,
        isOnline,
        pendingQueue,
        isSyncing,
        refreshProfile,
        setLanguage,
        triggerSync,
        showCloudSaved,
        showOfflinePaymentBlocked,
        logout,
      }}
    >
      <AppSplashScreen visible={loadingAuth} isOffline={!isOnline} />
      {children}
      <CloudSavedModal
        open={cloudSavedOpen}
        message={cloudSavedMessage}
        language={language}
        onClose={() => setCloudSavedOpen(false)}
      />
      <OfflinePaymentModal
        open={offlinePayOpen}
        language={language}
        onClose={() => setOfflinePayOpen(false)}
      />
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
