const CACHE_NAME = 'portfolio-v47';
const ASSETS = [
    './',
    './index.html',
    './frame-guard.js',
    './style.min.css',
    './app.min.js',
    './firebase.min.js',
    './manifest.json',
    './icon.svg',
    './icon-192.png',
    './icon-512.png'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((cacheNames) =>
            Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            )
        ).then(() => self.clients.claim())
    );
});

// HTML navigations: Network-First (fresh deploys & maintenance state) with offline fallback.
// Static same-origin assets: Stale-While-Revalidate (fast repeat loads + background updates).
self.addEventListener('fetch', (e) => {
    if (e.request.method !== 'GET') return;
    if (!e.request.url.startsWith(self.location.origin)) return;

    if (e.request.mode === 'navigate') {
        e.respondWith(
            fetch(e.request)
                .then((res) => {
                    if (res.ok && res.type === 'basic') {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
                    }
                    return res;
                })
                .catch(() => caches.match('./index.html'))
        );
        return;
    }

    e.respondWith(
        caches.match(e.request).then((cached) => {
            const networkFetch = fetch(e.request)
                .then((res) => {
                    if (res.ok && res.type === 'basic') {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy)).catch(() => {});
                    }
                    return res;
                })
                .catch(() => cached);
            return cached || networkFetch;
        })
    );
});
