const STATIC_CACHE = 'kiranakhata-static-v2';
const MEDIA_CACHE = 'kiranakhata-media-v1';
const STATIC_ASSETS = [
  '/',
  '/dashboard',
  '/subscription',
  '/about',
  '/login',
  '/check-balance',
  '/manifest.webmanifest',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== STATIC_CACHE && k !== MEDIA_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache Cloudinary shop & customer photos locally so they display smoothly offline
  if (url.hostname === 'res.cloudinary.com') {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res && (res.ok || res.type === 'opaque')) {
              cache.put(request, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => cached || new Response('', { status: 503 }));
        return cached || networkPromise;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;
  // Never cache API responses — ledger data & payments must always come from cloud truth
  if (url.pathname.startsWith('/api/')) return;

  // Network-first for HTML navigations with cache fallback for offline app shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('/dashboard')))
    );
    return;
  }

  // Cache-first for static assets
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request)
          .then((res) => {
            if (
              res.ok &&
              (url.pathname.startsWith('/_next/static/') ||
                url.pathname.startsWith('/icons/') ||
                url.pathname.startsWith('/images/'))
            ) {
              const clone = res.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone)).catch(() => {});
            }
            return res;
          })
          .catch(() => new Response('', { status: 503 }))
    )
  );
});
