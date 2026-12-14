// Service worker Saudagro: network-first, HTML tidak pernah dari cache
// selama jaringan hidup. Cache hanya cadangan offline untuk aset.
const CACHE = 'saudagro-v3';
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(['/manifest.webmanifest', '/icon-192.png', '/icon-512.png']))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  const isNavigation = e.request.mode === 'navigate';
  e.respondWith(
    // Navigasi selalu ambil HTML segar dari jaringan, lewati HTTP cache,
    // supaya index lama tidak pernah berkedip saat reload.
    fetch(e.request, isNavigation ? { cache: 'no-store' } : undefined)
      .then((res) => {
        if (res.ok && !isNavigation) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
