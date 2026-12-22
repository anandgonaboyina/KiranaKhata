function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

async function waitForActiveServiceWorker(timeoutMs = 3500): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing && (existing.active || existing.waiting || existing.installing)) {
      return existing;
    }
    return await Promise.race<ServiceWorkerRegistration | null>([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs)),
    ]);
  } catch {
    return null;
  }
}

export async function subscribeBrowserToPush(): Promise<
  | { ok: true; subscription: PushSubscriptionJSON }
  | { ok: false; reason: string; denied?: boolean }
> {
  if (!isPushSupported()) {
    return { ok: false, reason: 'Notifications are not supported on this browser.' };
  }

  const publicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '').trim();
  if (!publicKey) {
    return { ok: false, reason: 'Push alerts are not configured on this server yet.' };
  }

  // Trigger Notification.requestPermission() FIRST directly inside the user click gesture
  // so mobile Chrome & iOS Safari always show the native Allow/Block popup.
  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      reason: 'Notification permission was blocked.',
      denied: permission === 'denied',
    };
  }

  // Prevent infinite spinner in dev mode where /sw.js is intentionally not registered
  const registration = await waitForActiveServiceWorker(3500);
  if (!registration) {
    return {
      ok: false,
      reason:
        'Push alerts activate in production / installed PWA (run build + start or open deployed site).',
    };
  }

  try {
    const existing = await registration.pushManager.getSubscription();
    const sub =
      existing ||
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
      }));
    return { ok: true, subscription: sub.toJSON() };
  } catch {
    return { ok: false, reason: 'Could not enable alerts on this device.' };
  }
}

export async function getExistingPushEndpoint(): Promise<string | null> {
  if (!isPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return null;
    const sub = await reg.pushManager.getSubscription();
    return sub?.endpoint || null;
  } catch {
    return null;
  }
}
