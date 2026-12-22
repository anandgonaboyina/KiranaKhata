import { KIRANA_CATALOG } from '@/lib/items-catalog';

const CUSTOM_ITEMS_KEY = (shopId?: string) => `kk_recent_custom_items_${shopId || 'default'}`;
const LAST_PRICES_KEY = (shopId?: string) => `kk_last_item_prices_${shopId || 'default'}`;
const RECENT_KEYS_KEY = (shopId?: string) => `kk_recent_item_keys_${shopId || 'default'}`;

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

export function getShopCustomItems(shopId?: string): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_ITEMS_KEY(shopId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function getShopLastPrices(shopId?: string): Record<string, number> {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(LAST_PRICES_KEY(shopId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function getShopRecentKeys(shopId?: string): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEYS_KEY(shopId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberSavedItem(params: {
  shopId?: string;
  itemName: string;
  unitPrice?: number;
  catalogId?: string;
}): void {
  if (!isBrowser()) return;
  const { shopId, itemName, unitPrice, catalogId } = params;
  const cleanName = itemName.trim();
  if (!cleanName) return;

  const baseLow = cleanName.replace(/\s+\d+(?:\.\d+)?(?:g|kg|ml|l|L|pkt)$/i, '').trim().toLowerCase();
  const matchedCatalog =
    (catalogId ? KIRANA_CATALOG.find((c) => c.id === catalogId) : undefined) ||
    KIRANA_CATALOG.find(
      (c) =>
        c.en.toLowerCase() === baseLow ||
        c.te.toLowerCase() === baseLow ||
        c.hi.toLowerCase() === baseLow ||
        c.aliases.some((a) => a.toLowerCase() === baseLow)
    );

  // 1. Remember custom item if not in catalog
  if (!matchedCatalog) {
    try {
      const current = getShopCustomItems(shopId).filter(
        (x) => x.toLowerCase() !== cleanName.toLowerCase()
      );
      window.localStorage.setItem(
        CUSTOM_ITEMS_KEY(shopId),
        JSON.stringify([cleanName, ...current].slice(0, 40))
      );
    } catch {
      // ignore
    }
  }

  // 2. Remember recent usage key for autocomplete sorting
  const recKey = matchedCatalog ? matchedCatalog.id : baseLow;
  try {
    const recent = getShopRecentKeys(shopId).filter((k) => k !== recKey);
    window.localStorage.setItem(
      RECENT_KEYS_KEY(shopId),
      JSON.stringify([recKey, ...recent].slice(0, 50))
    );
  } catch {
    // ignore
  }

  // 3. Remember last-used unit price per item
  if (typeof unitPrice === 'number' && Number.isFinite(unitPrice) && unitPrice > 0) {
    try {
      const prices = getShopLastPrices(shopId);
      prices[cleanName.toLowerCase()] = unitPrice;
      prices[baseLow] = unitPrice;
      if (matchedCatalog) {
        prices[matchedCatalog.id] = unitPrice;
        prices[matchedCatalog.en.toLowerCase()] = unitPrice;
      }
      window.localStorage.setItem(LAST_PRICES_KEY(shopId), JSON.stringify(prices));
    } catch {
      // ignore
    }
  }
}
