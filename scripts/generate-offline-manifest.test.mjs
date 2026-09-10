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
    await mkdir(join(root, 'category-covers'), { recursive: true });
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
      await writeFile(join(root, 'category-covers', `${category}.webp`), category);
      await writeFile(join(root, 'category-covers', `${category}.png`), 'png-fallback-not-shell');
    }
    await writeFile(join(root, 'category-covers', 'stray.webp'), 'not-shell');

    assert.deepEqual(await listPublicAssets(root), [
      '/audio/bid.wav',
      '/category-covers/anime.webp',
      '/category-covers/football.webp',
      '/category-covers/saudi.webp',
      '/fonts/brand.woff2',
      '/icon.svg',
      '/index.html',
      '/manifest.webmanifest',
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
