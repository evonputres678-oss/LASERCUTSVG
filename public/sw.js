// Service worker for Laser SVG Maker: lets phones install the app.
// App code is always fetched from the web; only the small offline screen is cached.
const OFFLINE_PREFIX = 'laser-offline-';
const OFFLINE = OFFLINE_PREFIX + 'v3';
const OFFLINE_PAGE = '/offline.html';
const OFFLINE_ICON = '/icons/icon-192.png';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(OFFLINE).then(c => c.addAll([OFFLINE_PAGE, OFFLINE_ICON])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // This origin can host unrelated apps. Only remove previous caches we own.
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(OFFLINE_PREFIX) && k !== OFFLINE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(async () => {
      const fallback = await (await caches.open(OFFLINE)).match(OFFLINE_PAGE);
      return fallback || new Response('No internet. Check your connection and try again.', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }));
  } else if (new URL(req.url).pathname === OFFLINE_ICON) {
    // The offline screen uses the cached icon too, not an impossible network request.
    e.respondWith(fetch(req).catch(async () => {
      return await (await caches.open(OFFLINE)).match(OFFLINE_ICON) || Response.error();
    }));
  }
});
