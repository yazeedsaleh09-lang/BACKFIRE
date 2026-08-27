import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { listPublicAssets } from './generate-offline-manifest.mjs';

test('lists every public asset deterministically without self-caching service worker metadata', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ajeebha-offline-'));
  try {
    await mkdir(join(root, 'media'), { recursive: true });
    await writeFile(join(root, 'index.html'), 'shell');
    await writeFile(join(root, 'sw.js'), 'worker');
    await writeFile(join(root, 'offline-assets.json'), 'old');
    await writeFile(join(root, 'media', 'b.webp'), 'b');
    await writeFile(join(root, 'media', 'a.mp3'), 'a');

    assert.deepEqual(await listPublicAssets(root), [
      '/index.html',
      '/media/a.mp3',
      '/media/b.webp',
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
