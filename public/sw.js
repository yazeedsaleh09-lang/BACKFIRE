const CACHE = 'ajeebha-shell-v6';
const MATCH_CACHE = 'ajeebha-match-v4';
const CACHE_PREFIX = 'ajeebha-';
const MANIFEST_URL = '/offline-assets.json';

async function addInBatches(cache, urls, batchSize = 32) {
  for (let index = 0; index < urls.length; index += batchSize) {
    await cache.addAll(urls.slice(index, index + batchSize));
  }
}

async function productionBundles(cache) {
  const shell = await cache.match('/index.html');
  if (!shell) return [];
  const markup = await shell.text();
  return [...markup.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
    .map((match) => match[1])
    .filter((url) => url.startsWith('/assets/'));
}

async function installOfflinePackage() {
  const cache = await caches.open(CACHE);
  const manifestResponse = await fetch(new Request(MANIFEST_URL, { cache: 'reload' }));
  if (!manifestResponse.ok) throw new Error(`offline manifest ${manifestResponse.status}`);
  const manifest = await manifestResponse.clone().json();
  const urls = [...new Set(['/', MANIFEST_URL, ...(Array.isArray(manifest.assets) ? manifest.assets : [])])];
  await cache.put(MANIFEST_URL, manifestResponse);
  await addInBatches(cache, urls.filter((url) => url !== MANIFEST_URL));
  await addInBatches(cache, await productionBundles(cache));
}

self.addEventListener('install', (event) => {
  event.waitUntil(installOfflinePackage());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

async function cacheMatchAssets(urls) {
  const cache = await caches.open(MATCH_CACHE);
  const safeUrls = [...new Set(urls)]
    .filter((url) => typeof url === 'string' && url.startsWith('/') && !url.startsWith('//'));
  const existing = await cache.keys();
  const keep = new Set(safeUrls);
  await Promise.all(existing
    .filter((request) => !keep.has(new URL(request.url).pathname))
    .map((request) => cache.delete(request)));
  await Promise.allSettled(safeUrls.map(async (url) => {
    if (await cache.match(url)) return;
    const response = await fetch(url);
    if (response.ok) await cache.put(url, response);
  }));
}

async function clearMatchCaches() {
  await caches.delete(MATCH_CACHE);
  const keys = await caches.keys();
  await Promise.all(keys
    .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
    .map((key) => caches.delete(key)));
}

self.addEventListener('message', (event) => {
  const message = event.data ?? {};
  if (message.type === 'SET_MATCH_ASSETS' && Array.isArray(message.urls)) {
    event.waitUntil(cacheMatchAssets(message.urls));
  }
  if (message.type === 'MATCH_ENDED') event.waitUntil(clearMatchCaches());
  if (message.type === 'ACTIVATE_UPDATE') self.skipWaiting();
});

function requestedRange(request, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '');
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[2] && match[1] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || start >= size) return null;
  return { start, end };
}

async function rangedResponse(request, cached) {
  const bytes = await cached.arrayBuffer();
  const range = requestedRange(request, bytes.byteLength);
  if (!range) return cached;
  const headers = new Headers(cached.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Length', String(range.end - range.start + 1));
  headers.set('Content-Range', `bytes ${range.start}-${range.end}/${bytes.byteLength}`);
  return new Response(bytes.slice(range.start, range.end + 1), { status: 206, statusText: 'Partial Content', headers });
}

async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreVary: true });
  if (cached) return request.headers.has('range') ? rangedResponse(request, cached) : cached;
  try {
    const response = await fetch(request);
    if (response.ok && new URL(request.url).origin === self.location.origin && !request.headers.has('range')) {
      const path = new URL(request.url).pathname;
      const cache = await caches.open(path.startsWith('/v3-media/') || path.startsWith('/category-covers/') ? MATCH_CACHE : CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

async function navigationResponse(request) {
  try {
    const response = await fetch(request);
    if (response.ok) return response;
  } catch {
    // The installed shell is the intentional fallback.
  }
  return (await caches.match('/index.html', { ignoreVary: true }))
    ?? (await caches.match('/', { ignoreVary: true }))
    ?? new Response('أجيبها غير متاحة دون اتصال بعد', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(event.request.mode === 'navigate' ? navigationResponse(event.request) : cacheFirst(event.request));
});
