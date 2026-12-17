// Keeps the gallery's photos on the kiosk so it loads from disk, not the internet.
// Photos: served from cache first. Page + photo list: network first (so new
// photos show up), falling back to the cache when offline or slow.
const PAGE_CACHE = 'gallery-pages';
let imgCache = null; // name of the current image cache, e.g. 'gallery-img-<version>'

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', ev => ev.waitUntil(self.clients.claim()));

function isImage(url) {
  return url.pathname.includes('/img/') || url.pathname.endsWith('.svg');
}

async function currentImgCache() {
  if (imgCache) return imgCache;
  const names = (await caches.keys()).filter(n => n.startsWith('gallery-img-'));
  imgCache = names[names.length - 1] || 'gallery-img-initial';
  return imgCache;
}

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (isImage(url)) {
    ev.respondWith((async () => {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) {
        const c = await caches.open(await currentImgCache());
        c.put(req, res.clone());
      }
      return res;
    })());
    return;
  }

  ev.respondWith((async () => {
    const cache = await caches.open(PAGE_CACHE);
    const net = fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    });
    const cached = await cache.match(req);
    if (!cached) return net;
    // Use the network if it answers within 3 seconds, otherwise the saved copy.
    const timeout = new Promise(r => setTimeout(() => r(cached), 3000));
    return Promise.race([net.catch(() => cached), timeout]);
  })());
});

// The page sends the full photo list; download anything missing, one at a time,
// in the background. A new version (photos added/changed) starts a fresh cache.
let precaching = null;
self.addEventListener('message', ev => {
  const msg = ev.data || {};
  if (msg.type !== 'precache' || precaching === msg.version) return;
  precaching = msg.version;
  ev.waitUntil((async () => {
    const name = 'gallery-img-' + msg.version;
    const old = (await caches.keys()).filter(n => n.startsWith('gallery-img-') && n !== name);
    imgCache = name;
    const cache = await caches.open(name);
    for (const u of msg.urls) {
      const url = new URL(u, self.registration.scope).href;
      if (await cache.match(url)) continue;
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (res.ok) await cache.put(url, res);
      } catch (e) { precaching = null; return; } // offline: try again next load
    }
    for (const n of old) await caches.delete(n);
  })());
});
