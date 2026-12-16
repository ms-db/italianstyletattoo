const CACHE_NAME = 'tattoo-v6';
const ASSETS = [
  './',
  './index.html',
  './js/firebase-config.js',
  './styles.css',
  './manifest.json',
  './favicon.png',
  './logo.png',
  './logo_splash.webp',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png'
];

// 1. Installazione immediata senza attendere la chiusura dell'app
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

// 2. Pulizia automatica delle vecchie cache (es. tattoo-v1)
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// 3. Network-First solo per i file locali (esclude link pubblici ?ticket= e chiamate esterne)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') {
    return;
  }

  const reqUrl = new URL(e.request.url);
  if (reqUrl.origin !== self.location.origin) {
    return;
  }

  // Non cachare mai link con parametri ticket per evitare persistenza dati tra sessioni
  if (reqUrl.searchParams.has('ticket')) {
    return;
  }

  e.respondWith(
    fetch(e.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(e.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(e.request))
  );
});
