import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createStaticHandler } from '../../server.mjs';

describe('production static server', () => {
  let directory = '';
  let origin = '';
  let server: Server;

  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), 'ajeebha-server-'));
    await mkdir(join(directory, 'media'));
    await writeFile(join(directory, 'index.html'), '<main>أجيبها</main>');
    await writeFile(join(directory, 'sw.js'), 'self.addEventListener("fetch", () => undefined)');
    await writeFile(join(directory, 'offline-assets.json'), '{"version":5,"assets":[]}');
    await writeFile(join(directory, 'media', 'cue.mp3'), Buffer.from('0123456789'));
    await writeFile(join(directory, 'media', 'clip.mp4'), Buffer.from('abcdefghij'));
    await writeFile(join(directory, 'media', 'commons-clip.ogv'), Buffer.from('klmnopqrst'));

    server = createServer(createStaticHandler(directory));
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('تعذر تشغيل خادم الاختبار');
    origin = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
    await rm(directory, { recursive: true, force: true });
  });

  it('serves the SPA shell with production security headers', async () => {
    const response = await fetch(`${origin}/match/active`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(response.headers.get('content-security-policy')).toContain("media-src 'self'");
    expect(response.headers.get('content-security-policy')).toContain("connect-src 'self';");
    expect(response.headers.get('content-security-policy')).toContain("worker-src 'self';");
    expect(response.headers.get('content-security-policy')).not.toContain("connect-src 'self' https:");
    expect(response.headers.get('cross-origin-opener-policy')).toBe('same-origin');
    await expect(response.text()).resolves.toContain('أجيبها');
  });

  it('serves audio and video ranges with correct MIME types', async () => {
    const audio = await fetch(`${origin}/media/cue.mp3`);
    const videoRange = await fetch(`${origin}/media/clip.mp4`, { headers: { Range: 'bytes=2-5' } });
    const commonsVideo = await fetch(`${origin}/media/commons-clip.ogv`, { headers: { Range: 'bytes=0-3' } });

    expect(audio.headers.get('content-type')).toBe('audio/mpeg');
    expect(videoRange.status).toBe(206);
    expect(videoRange.headers.get('content-type')).toBe('video/mp4');
    expect(videoRange.headers.get('accept-ranges')).toBe('bytes');
    expect(videoRange.headers.get('content-range')).toBe('bytes 2-5/10');
    await expect(videoRange.text()).resolves.toBe('cdef');
    expect(commonsVideo.status).toBe(206);
    expect(commonsVideo.headers.get('content-type')).toBe('video/ogg');
    await expect(commonsVideo.text()).resolves.toBe('klmn');
  });

  it('supports HEAD without sending a body', async () => {
    const response = await fetch(`${origin}/media/cue.mp3`, { method: 'HEAD' });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-length')).toBe('10');
    await expect(response.text()).resolves.toBe('');
  });

  it('does not pin the service worker or its offline manifest in the HTTP cache', async () => {
    const worker = await fetch(`${origin}/sw.js`);
    const manifest = await fetch(`${origin}/offline-assets.json`);

    expect(worker.headers.get('cache-control')).toBe('no-cache');
    expect(manifest.headers.get('cache-control')).toBe('no-cache');
  });

  it('rejects unsupported methods', async () => {
    const response = await fetch(`${origin}/`, { method: 'POST' });

    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET, HEAD');
  });
});
