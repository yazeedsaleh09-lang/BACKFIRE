import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const baseUrl = process.env.AJEEBHA_OFFLINE_URL ?? 'http://127.0.0.1:4180';
const preview = process.env.AJEEBHA_OFFLINE_URL ? undefined : spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4180'],
  { cwd: process.cwd(), stdio: 'ignore', windowsHide: true },
);

let previewReady = false;
for (let attempt = 0; attempt < 60; attempt += 1) {
  try {
    const response = await globalThis.fetch(baseUrl);
    if (response.ok) { previewReady = true; break; }
  } catch { /* preview is still starting */ }
  await new Promise((resolve) => globalThis.setTimeout(resolve, 250));
}
if (!previewReady) throw new Error(`تعذر تشغيل معاينة الإنتاج على ${baseUrl}.`);

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
const browserErrors = [];

page.on('pageerror', (error) => browserErrors.push(`pageerror: ${error.message}`));
page.on('requestfailed', (request) => browserErrors.push(`requestfailed: ${request.url()} — ${request.failure()?.errorText}`));

try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  if (!await page.evaluate(() => Boolean(navigator.serviceWorker.controller))) {
    await page.evaluate(() => new Promise((resolve) => {
      navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
    }));
  }
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'كل تلميح يرفع الرهان.' }).waitFor();
  const cacheSnapshot = await page.evaluate(async () => {
    const cacheName = (await globalThis.caches.keys()).find((name) => name.startsWith('ajeebha-shell-v'));
    if (!cacheName) return { cacheName: '', cachedPaths: [], manifestAssets: [] };
    const cache = await globalThis.caches.open(cacheName);
    const cachedPaths = (await cache.keys()).map((request) => new globalThis.URL(request.url).pathname);
    const manifest = await cache.match('/offline-assets.json').then((response) => response?.json());
    return { cacheName, cachedPaths, manifestAssets: Array.isArray(manifest?.assets) ? manifest.assets : [] };
  });
  if (!cacheSnapshot.cachedPaths.some((path) => path.endsWith('.js')) || !cacheSnapshot.cachedPaths.some((path) => path.endsWith('.css'))) {
    throw new Error('لم تُخزّن حزم JavaScript وCSS للإنتاج.');
  }
  const missingInstalledAssets = cacheSnapshot.manifestAssets.filter((path) => !cacheSnapshot.cachedPaths.includes(path));
  if (missingInstalledAssets.length) throw new Error(`حزمة دون الاتصال ناقصة: ${missingInstalledAssets.slice(0, 8).join(', ')}`);
  await context.setOffline(true);
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  let heading;
  try {
    heading = await page.getByRole('heading', { name: 'كل تلميح يرفع الرهان.' }).textContent({ timeout: 10_000 });
  } catch (error) {
    const diagnostics = await page.evaluate(async () => ({
      body: globalThis.document.body.innerHTML.slice(0, 1_000),
      cachedPaths: await globalThis.caches.keys().then(async (keys) => {
        const name = keys.find((key) => key.startsWith('ajeebha-shell-v'));
        return name ? (await globalThis.caches.open(name).then((cache) => cache.keys())).map((request) => new globalThis.URL(request.url).pathname) : [];
      }),
      controlled: Boolean(navigator.serviceWorker.controller),
    }));
    throw new Error(`فشل فتح الواجهة دون اتصال. ${JSON.stringify({ browserErrors, diagnostics })}`, { cause: error });
  }
  if (!heading) throw new Error('لم تُفتح الواجهة من ذاكرة التخزين دون اتصال.');
  const photosLoaded = await page.locator('.category-photo img').evaluateAll((images) => images.length === 3 && images.every((image) => image.complete && image.naturalWidth > 0));
  if (!photosLoaded) throw new Error('صور الفئات الرئيسية لم تُفتح من ذاكرة التخزين دون اتصال.');
  const mediaProbe = await page.evaluate(async (assets) => {
    const chosen = [
      assets.find((path) => /\.webp$/i.test(path)),
      assets.find((path) => path.startsWith('/v3-media/av/') && /\.(?:mp3|ogg|wav)$/i.test(path)),
      assets.find((path) => path.startsWith('/v3-media/av/') && /\.(?:mp4|ogv|webm)$/i.test(path)),
    ].filter(Boolean);
    const results = [];
    for (const path of chosen) {
      const ranged = /\.(?:mp3|ogg|wav|mp4|ogv|webm)$/i.test(path);
      const response = await globalThis.fetch(path, ranged ? { headers: { Range: 'bytes=0-31' } } : undefined);
      results.push({ path, status: response.status, bytes: (await response.arrayBuffer()).byteLength });
    }
    return results;
  }, cacheSnapshot.manifestAssets);
  if (mediaProbe.some((item) => ![200, 206].includes(item.status) || item.bytes === 0)) throw new Error(`فشل وسيط دون اتصال: ${JSON.stringify(mediaProbe)}`);
  process.stdout.write(`Offline production shell and ${cacheSnapshot.manifestAssets.length} installed assets verified; media probes: ${JSON.stringify(mediaProbe)}\n`);
} finally {
  await browser.close();
  preview?.kill();
}
