const build = '__BUILD_ID__';
const files = ['__APP_FILES__'];
const scope = new URL(self.registration.scope);
const cachePrefix = 'four-thousand-weeks:' + scope.href + ':';
const cacheName = cachePrefix + build;
const assets = new Map(files.map(file => {
  const url = new URL(file, scope);
  url.searchParams.set('build', build);
  return [url.pathname, url.href];
}));
assets.set(scope.pathname, assets.get(new URL('index.html', scope).pathname));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...new Set(assets.values())])
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  const asset = assets.get(url.pathname);
  if (request.method !== 'GET' || url.origin !== scope.origin || !asset) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(asset) ?? fetch(request);
  })());
});
