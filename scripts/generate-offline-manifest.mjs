import { readdir, writeFile } from 'node:fs/promises';
import { basename, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const excludedFiles = new Set(['offline-assets.json', 'sw.js']);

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
    .map((file) => `/${relative(root, file).split(sep).join('/')}`)
    .sort((left, right) => left.localeCompare(right, 'en'));
}

export async function writeOfflineManifest(publicRoot) {
  const assets = await listPublicAssets(publicRoot);
  const output = join(resolve(publicRoot), 'offline-assets.json');
  await writeFile(output, `${JSON.stringify({ version: 5, assets }, null, 2)}\n`, 'utf8');
  return { output, assets };
}

const isMainModule = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMainModule) {
  const publicRoot = join(process.cwd(), 'public');
  const { output, assets } = await writeOfflineManifest(publicRoot);
  process.stdout.write(`Offline manifest: ${assets.length} assets -> ${basename(output)}\n`);
}
