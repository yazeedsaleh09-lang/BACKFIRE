import { readdir, writeFile } from 'node:fs/promises';
import { basename, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const excludedFiles = new Set(['offline-assets.json', 'sw.js']);
const shellRootFiles = new Set(['index.html', 'icon.svg', 'manifest.webmanifest']);
const shellDirectories = new Set(['audio', 'fonts']);
const shellIdentityFiles = new Set([
  'category-photos/anime-640.webp', 'category-photos/anime-1280.webp',
  'category-photos/saudi-640.webp', 'category-photos/saudi-1280.webp',
  'category-photos/football-640.webp', 'category-photos/football-1280.webp',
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
