import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, extname, isAbsolute, join, normalize, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const types = {
  '.avif': 'image/avif',
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.ogg': 'audio/ogg',
  '.ogv': 'video/ogg',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
  '.webm': 'video/webm',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const revalidatedFiles = new Set(['index.html', 'manifest.webmanifest', 'offline-assets.json', 'sw.js']);

const setSecurityHeaders = (response) => {
  response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
  response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
};

const parseRange = (header, size) => {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? '');
  if (!match || (!match[1] && !match[2])) return null;

  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[2] && match[1] ? Number(match[2]) : size - 1;
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || start >= size) return null;
  return { start, end: Math.min(end, size - 1) };
};

export const createStaticHandler = (rootDirectory) => {
  const root = resolve(rootDirectory);

  return (request, response) => {
    setSecurityHeaders(response);

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' });
      response.end();
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    } catch {
      response.writeHead(400);
      response.end();
      return;
    }

    const rawSegments = pathname.split(/[\\/]+/).filter(Boolean);
    if (rawSegments.includes('..')) {
      response.writeHead(400);
      response.end();
      return;
    }

    const relativePath = normalize(pathname.replace(/^[/\\]+/, '') || 'index.html');
    const requestedFile = resolve(root, relativePath);
    const traversal = relative(root, requestedFile);
    if (traversal.startsWith('..') || isAbsolute(traversal)) {
      response.writeHead(400);
      response.end();
      return;
    }

    const file = existsSync(requestedFile) && !statSync(requestedFile).isDirectory()
      ? requestedFile
      : join(root, 'index.html');
    if (!existsSync(file)) {
      response.writeHead(404);
      response.end();
      return;
    }

    const { size } = statSync(file);
    const rangeHeader = request.headers.range;
    const range = rangeHeader ? parseRange(rangeHeader, size) : null;
    if (rangeHeader && !range) {
      response.writeHead(416, { 'Content-Range': `bytes */${size}` });
      response.end();
      return;
    }

    response.setHeader('Accept-Ranges', 'bytes');
    response.setHeader('Content-Type', types[extname(file).toLowerCase()] ?? 'application/octet-stream');
    response.setHeader('Cache-Control', revalidatedFiles.has(basename(file)) ? 'no-cache' : 'public, max-age=31536000, immutable');

    if (range) {
      response.statusCode = 206;
      response.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${size}`);
      response.setHeader('Content-Length', String(range.end - range.start + 1));
    } else {
      response.setHeader('Content-Length', String(size));
    }

    if (request.method === 'HEAD') {
      response.end();
      return;
    }

    const stream = createReadStream(file, range ? { start: range.start, end: range.end } : undefined);
    stream.on('error', () => {
      if (!response.headersSent) response.writeHead(500);
      response.end();
    });
    stream.pipe(response);
  };
};

const isMainModule = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMainModule) {
  const port = Number(process.env.PORT ?? 4173);
  const root = join(process.cwd(), 'dist');
  createServer(createStaticHandler(root)).listen(port, () => process.stdout.write(`أجيبها تعمل على المنفذ ${port}\n`));
}
