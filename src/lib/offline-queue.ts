import type { QueuedOfflineItem } from '@/types';

export const OFFLINE_QUEUE_KEY = 'pendingItemsQueue';
const QUEUE_EVENT = 'kk-offline-queue-changed';

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

export function readOfflineQueue(): QueuedOfflineItem[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedOfflineItem[]) : [];
  } catch {
    return [];
  }
}

export function writeOfflineQueue(items: QueuedOfflineItem[]): void {
  if (!isBrowser()) return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(OFFLINE_QUEUE_KEY);
    } else {
      window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items));
    }
    window.dispatchEvent(new CustomEvent(QUEUE_EVENT, { detail: items.length }));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function enqueueOfflineItem(item: QueuedOfflineItem): QueuedOfflineItem[] {
  const current = readOfflineQueue();
  const exists = current.some((q) => q.clientTxId === item.clientTxId);
  const next = exists ? current : [...current, item];
  writeOfflineQueue(next);
  return next;
}

export function removeOfflineItem(clientTxId: string): QueuedOfflineItem[] {
  const next = readOfflineQueue().filter((q) => q.clientTxId !== clientTxId);
  writeOfflineQueue(next);
  return next;
}

export function updateOfflineItemError(clientTxId: string, lastError: string): void {
  const next = readOfflineQueue().map((q) =>
    q.clientTxId === clientTxId ? { ...q, lastError } : q
  );
  writeOfflineQueue(next);
}

export function subscribeOfflineQueue(callback: (items: QueuedOfflineItem[]) => void): () => void {
  if (!isBrowser()) return () => {};
  const handler = () => callback(readOfflineQueue());
  window.addEventListener(QUEUE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(QUEUE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

let isFlushing = false;

/**
 * Sequentially pushes queued offline items to MongoDB.
 * Immediately deletes each confirmed entry from localStorage so device stays clean.
 * Works even if subscription is expired (via X-Offline-Sync header handled on server).
 */
export async function flushOfflineQueue(): Promise<{
  synced: number;
  remaining: number;
  failed: boolean;
}> {
  if (!isBrowser() || isFlushing) {
    return { synced: 0, remaining: readOfflineQueue().length, failed: false };
  }
  if (!navigator.onLine) {
    return { synced: 0, remaining: readOfflineQueue().length, failed: true };
  }

  const queue = readOfflineQueue();
  if (queue.length === 0) {
    return { synced: 0, remaining: 0, failed: false };
  }

  isFlushing = true;
  let synced = 0;
  let failed = false;
  // Map temp customer IDs created offline to real MongoDB IDs during the same flush
  const tempToRealCustomerId = new Map<string, string>();

  try {
    for (const entry of queue) {
      try {
        if (entry.kind === 'new_customer_with_optional_item') {
          const res = await fetch('/api/customers', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Offline-Sync': '1',
            },
            body: JSON.stringify({
              name: entry.customerName,
              phone: entry.customerPhone,
              initialItem:
                entry.itemName && entry.amount && entry.amount > 0
                  ? {
                      itemName: entry.itemName,
                      quantity: entry.quantity,
                      unitPrice: entry.unitPrice,
                      amount: entry.amount,
                      date: entry.date,
                      clientTxId: entry.clientTxId,
                    }
                  : undefined,
            }),
          });

          if (res.ok || res.status === 409) {
            const data = await res.json().catch(() => ({}));
            if (entry.tempCustomerId && data?.customer?.id) {
              tempToRealCustomerId.set(entry.tempCustomerId, data.customer.id);
            }
            // Also if 409 duplicate customer phone, still try to attach item? Server handles upsert cleanly.
            removeOfflineItem(entry.clientTxId);
            synced += 1;
          } else if (res.status === 401) {
            failed = true;
            break;
          } else if (res.status >= 400 && res.status < 500) {
            const errData = await res.json().catch(() => ({}));
            updateOfflineItemError(entry.clientTxId, errData?.error || 'Sync rejected');
            failed = true;
          } else {
            failed = true;
            break;
          }
        } else if (entry.kind === 'add_item') {
          const targetId =
            (entry.customerId && tempToRealCustomerId.get(entry.customerId)) || entry.customerId;
          if (!targetId || targetId.startsWith('temp_')) {
            updateOfflineItemError(entry.clientTxId, 'Waiting for customer to sync');
            failed = true;
            continue;
          }

          const res = await fetch(`/api/customers/${targetId}/transactions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Offline-Sync': '1',
            },
            body: JSON.stringify({
              clientTxId: entry.clientTxId,
              type: 'item',
              itemName: entry.itemName,
              quantity: entry.quantity,
              unitPrice: entry.unitPrice,
              amount: entry.amount,
              date: entry.date,
            }),
          });

          if (res.ok) {
            removeOfflineItem(entry.clientTxId);
            synced += 1;
          } else if (res.status === 401) {
            failed = true;
            break;
          } else if (res.status >= 400 && res.status < 500) {
            const errData = await res.json().catch(() => ({}));
            updateOfflineItemError(entry.clientTxId, errData?.error || 'Sync rejected');
            failed = true;
          } else {
            failed = true;
            break;
          }
        }
      } catch {
        failed = true;
        break;
      }
    }
  } finally {
    isFlushing = false;
  }

  return {
    synced,
    remaining: readOfflineQueue().length,
    failed,
  };
}
