'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export const CUSTOMER_PHONE_KEY = 'kk_customer_phone';
export const CUSTOMER_CACHE_KEY = 'kk_customer_records_cache';

export function CustomerReturnRedirect() {
  const router = useRouter();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CUSTOMER_PHONE_KEY);
      if (saved && /^[6-9]\d{9}$/.test(saved)) {
        router.replace(`/check-balance?phone=${encodeURIComponent(saved)}`);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [router]);

  return null;
}
