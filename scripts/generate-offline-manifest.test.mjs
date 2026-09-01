import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { listPublicAssets } from './generate-offline-manifest.mjs';

test('lists only the install-time shell deterministically and leaves question media on demand', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ajeebha-offline-'));
  try {
    await mkdir(join(root, 'media'), { recursive: true });
    await mkdir(join(root, 'fonts'), { recursive: true });
    await mkdir(join(root, 'audio'), { recursive: true });
    await mkdir(join(root, 'category-photos'), { recursive: true });
    await writeFile(join(root, 'index.html'), 'shell');
    await writeFile(join(root, 'sw.js'), 'worker');
    await writeFile(join(root, 'offline-assets.json'), 'old');
    await writeFile(join(root, 'media', 'b.webp'), 'b');
    await writeFile(join(root, 'media', 'a.mp3'), 'a');
    await writeFile(join(root, 'fonts', 'brand.woff2'), 'font');
    await writeFile(join(root, 'audio', 'bid.wav'), 'cue');
    await writeFile(join(root, 'manifest.webmanifest'), '{}');
    await writeFile(join(root, 'icon.svg'), '<svg/>');
    for (const category of ['anime', 'saudi', 'football']) {
      await writeFile(join(root, 'category-photos', `${category}-640.webp`), category);
      await writeFile(join(root, 'category-photos', `${category}-1280.webp`), category);
    }
    await writeFile(join(root, 'category-photos', 'games-640.webp'), 'not-shell');

    assert.deepEqual(await listPublicAssets(root), [
      '/audio/bid.wav',
      '/category-photos/anime-1280.webp',
      '/category-photos/anime-640.webp',
      '/category-photos/football-1280.webp',
      '/category-photos/football-640.webp',
      '/category-photos/saudi-1280.webp',
      '/category-photos/saudi-640.webp',
      '/fonts/brand.woff2',
      '/icon.svg',
      '/index.html',
      '/manifest.webmanifest',
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
