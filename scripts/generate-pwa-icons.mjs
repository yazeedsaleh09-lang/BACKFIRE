// Rasterizes public/icon.svg into the PNG icon set required for installable
// PWAs (192/512 any + maskable, 180 apple-touch). Uses the repo's Playwright
// chromium so no extra image tooling is needed.
// Run: node scripts/generate-pwa-icons.mjs
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const root = resolve(process.cwd());
const svg = readFileSync(resolve(root, 'public/icon.svg'), 'utf8');

/** Full-bleed variants keep the cream ground so masks and iOS corners never
 * reveal transparency; `scale` shrinks the artwork into the maskable safe zone. */
function page(size, { fullBleed = false, scale = 1 } = {}) {
  const inner = Math.round(size * scale);
  const offset = Math.round((size - inner) / 2);
  return `<!doctype html><html><head><style>
    * { margin: 0; padding: 0; }
    body { width: ${size}px; height: ${size}px; overflow: hidden; ${fullBleed ? 'background: #f7f0df;' : 'background: transparent;'} }
    #icon { position: absolute; left: ${offset}px; top: ${offset}px; width: ${inner}px; height: ${inner}px; }
    #icon svg { width: 100%; height: 100%; display: block; }
  </style></head><body><div id="icon">${svg}</div></body></html>`;
}

const outputs = [
  { file: 'public/icon-192.png', size: 192 },
  { file: 'public/icon-512.png', size: 512 },
  { file: 'public/icon-maskable-192.png', size: 192, options: { fullBleed: true, scale: 0.8 } },
  { file: 'public/icon-maskable-512.png', size: 512, options: { fullBleed: true, scale: 0.8 } },
  { file: 'public/apple-touch-icon.png', size: 180, options: { fullBleed: true, scale: 0.88 } },
];

const browser = await chromium.launch();
const context = await browser.newContext({ deviceScaleFactor: 1 });
for (const output of outputs) {
  const tab = await context.newPage();
  await tab.setViewportSize({ width: output.size, height: output.size });
  await tab.setContent(page(output.size, output.options), { waitUntil: 'load' });
  await tab.screenshot({
    path: resolve(root, output.file),
    omitBackground: !output.options?.fullBleed,
    clip: { x: 0, y: 0, width: output.size, height: output.size },
  });
  await tab.close();
  process.stdout.write(`${output.file} (${output.size}x${output.size})\n`);
}
await browser.close();
