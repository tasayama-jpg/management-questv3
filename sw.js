// Service Worker for マネジメント・クエスト
// Caches the main HTML file for offline use

const CACHE_NAME = 'mgmt-quest-v2';
const ASSETS = [
  './management_quest.html',
  'https://fonts.googleapis.com/css2?family=DotGothic16&display=swap',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // Cache main HTML; fonts may fail due to CORS — ignore errors
      return cache.addAll(ASSETS).catch(() => cache.add('./management_quest.html'));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  // Cache-first for our main asset; network-first for fonts/external
  const url = new URL(event.request.url);
  if (url.pathname.endsWith('management_quest.html') || url.pathname === '/') {
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) {
          // Return cached, also update in background
          fetch(event.request).then(resp => {
            if (resp.ok) caches.open(CACHE_NAME).then(c => c.put(event.request, resp));
          }).catch(() => {});
          return cached;
        }
        return fetch(event.request).then(resp => {
          if (resp.ok) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
          }
          return resp;
        });
      })
    );
  }
  // Let other requests (fonts, etc.) go through network normally
});
