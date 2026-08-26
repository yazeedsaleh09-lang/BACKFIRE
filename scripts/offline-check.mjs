import { chromium } from '@playwright/test';

const baseUrl = process.env.AJEEBHA_OFFLINE_URL ?? 'http://127.0.0.1:4180';
const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: 'networkidle' });
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  const heading = await page.getByRole('heading', { name: 'كم دليل تحتاج عشان تجيبها؟' }).textContent();
  if (!heading) throw new Error('لم تُفتح الواجهة من ذاكرة التخزين دون اتصال.');
  process.stdout.write('Offline production shell verified.\n');
} finally {
  await browser.close();
}
