import { readdir, writeFile } from 'node:fs/promises';
import { basename, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const excludedFiles = new Set(['offline-assets.json', 'sw.js']);
// أيقونات التطبيق المعلنة في manifest.webmanifest وindex.html جزء من الغلاف حتى تعمل التثبيت والتشغيل دون اتصال
const shellRootFiles = new Set([
  'index.html', 'icon.svg', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'icon-maskable-192.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
]);
const shellDirectories = new Set(['audio', 'fonts']);
const shellIdentityFiles = new Set([
  // كولاج الرئيسية هو هوية الشاشة الأولى في V5 ولازم يفتح دون اتصال
  'brand/hero-collage.webp', 'brand/hero-collage-1000.webp',
  // أغلفة الفئات التسعة مستخرجة من المرجع المقفل وتظهر في التجهيز والتيزر
  'category-covers/saudi.webp', 'category-covers/football.webp', 'category-covers/screen.webp',
  'category-covers/games.webp', 'category-covers/anime.webp', 'category-covers/brands.webp',
  'category-covers/food.webp', 'category-covers/general.webp', 'category-covers/islamic.webp',
]);

export async function listPublicAssets(publicRoot) {
  const root = resolve(publicRoot);
  const files = [];

  async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const absolute = join(directory, entry.name);
      if (entry.isDirectory()) await walk(absolute);
      else if (!excludedFiles.has(entry.name)) files.push(absolute);
    }
  }

  await walk(root);
  return files
    .map((file) => relative(root, file).split(sep).join('/'))
    .filter((file) => shellRootFiles.has(file) || shellDirectories.has(file.split('/')[0]) || shellIdentityFiles.has(file))
    .map((file) => `/${file}`)
    .sort((left, right) => left.localeCompare(right, 'en'));
}

export async function writeOfflineManifest(publicRoot) {
  const assets = await listPublicAssets(publicRoot);
  const output = join(resolve(publicRoot), 'offline-assets.json');
  await writeFile(output, `${JSON.stringify({ version: 6, strategy: 'shell-only', assets }, null, 2)}\n`, 'utf8');
  return { output, assets };
}

const isMainModule = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMainModule) {
  const publicRoot = join(process.cwd(), 'public');
  const { output, assets } = await writeOfflineManifest(publicRoot);
  process.stdout.write(`Offline manifest: ${assets.length} assets -> ${basename(output)}\n`);
}
