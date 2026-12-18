// Restrict offline support to this demo's own files. No wildcard caching.
function offlineFiles(names) {
  const base = self.registration.scope;
  const cacheName = 'junoui-starter:' + base + ':1';
  const page = new URL('./index.html', base).href;
  const files = names.map((path) => new URL(path, base).href);

  self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(files)));
  });
  self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
  });
  self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (event.request.mode === 'navigate') {
      url.search = '';
      url.hash = '';
    }
    const key = url.href === base ? page : url.href;
    if (!files.includes(key)) return;
    event.respondWith(
      (async () => {
        const cache = await caches.open(cacheName);
        try {
          const response = await fetch(event.request);
          if (response.ok && !response.redirected)
            await cache.put(key, response.clone()).catch(() => {});
          return response;
        } catch (error) {
          const cached = await cache.match(key);
          if (cached) return cached;
          throw error;
        }
      })(),
    );
  });
}
