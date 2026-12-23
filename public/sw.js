/* Presence service worker — offline shell with safe runtime caching. */
const VERSION = 'presence-v3';
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-512.png', '/icons/apple-touch-icon.png', '/brand/presence-branding.jpg'];
const MAX_ASSET_ENTRIES = 100;

function isCacheableAsset(pathname) {
  return pathname.startsWith('/assets/')
    || pathname.startsWith('/icons/')
    || pathname.startsWith('/brand/')
    || pathname === '/manifest.webmanifest';
}

async function cacheAsset(request, response) {
  const cache = await caches.open(ASSET_CACHE);
  await cache.put(request, response);
  const keys = await cache.keys();
  const expired = keys.slice(0, Math.max(0, keys.length - MAX_ASSET_ENTRIES));
  await Promise.all(expired.map(key => cache.delete(key)));
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(cache => cache.addAll(SHELL)).catch(() => undefined).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => !key.startsWith(VERSION)).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // App navigations: network first so deploys are picked up, offline shell as fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then(cache => cache.put('/index.html', copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(() => caches.match('/index.html').then(cached => cached || caches.match('/')))
    );
    return;
  }

  if (!isCacheableAsset(url.pathname)) return;

  // Cache only versioned app assets; API and other same-origin requests bypass runtime caching.
  const update = fetch(request)
    .then(response => {
      if (response.ok && response.type === 'basic') {
        return cacheAsset(request, response.clone()).catch(() => undefined).then(() => response);
      }
      return response;
    });
  event.waitUntil(update.then(() => undefined, () => undefined));
  event.respondWith(
    caches.match(request).then(cached => cached ?? update).catch(() => Response.error())
  );
});
