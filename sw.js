/* ==========================================================================
   OpsCommand 360 — Offline PWA Service Worker
   Serves same-origin assets via Network-First with Cache Fallback so live
   updates apply immediately while offline mode continues working seamlessly.
   ========================================================================== */
const CACHE_NAME = 'opscommand360-v2-ga';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './opscommand-icon.svg',
  './css/itil-core.css',
  './css/itil-mobile.css',
  './css/itil-ux-pro.css',
  './css/itil-liquid-theme.css'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(PRECACHE_URLS.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
