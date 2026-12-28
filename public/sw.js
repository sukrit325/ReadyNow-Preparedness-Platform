const SHELL = 'readynow-shell-v5';
const RUNTIME = 'readynow-runtime-v5';
const PRESERVED_CACHES = new Set([SHELL, RUNTIME, 'readynow-downloads-v1']);

const CORE_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
];

const IMMUTABLE_ASSET_RE = /^\/assets\/.*-[A-Za-z0-9_-]{6,}\.(js|css|woff2?|png|webp|svg)$/;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(CORE_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('readynow-') && !PRESERVED_CACHES.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isCacheableResponse(response) {
  return Boolean(response && response.ok && response.type === 'basic');
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept dev server internals, user-managed offline kit payloads, or the SW itself.
  if (
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/offline-data/') ||
    url.pathname.includes('node_modules') ||
    url.pathname === '/sw.js'
  ) {
    return;
  }

  // Never cache requests carrying authorization headers.
  if (request.headers.has('authorization')) return;

  // Navigation requests: network-first with SPA shell offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (isCacheableResponse(response)) {
            const copy = response.clone();
            caches.open(SHELL).then((cache) => cache.put('/index.html', copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cachedExact = await caches.match(request);
          if (cachedExact) return cachedExact;
          return (await caches.match('/index.html')) || (await caches.match('/'));
        }),
    );
    return;
  }

  // Immutable Vite-hashed JS/CSS bundles: cache-first for fast, lightweight offline loads.
  if (IMMUTABLE_ASSET_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (isCacheableResponse(response)) {
            const copy = response.clone();
            caches.open(RUNTIME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        });
      }),
    );
    return;
  }

  // Other same-origin static assets (manifest, icons, images): stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (isCacheableResponse(response)) {
            const copy = response.clone();
            caches.open(RUNTIME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    }),
  );
});
