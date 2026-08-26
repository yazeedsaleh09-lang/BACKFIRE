import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const output = 'artifacts/visual-approval';
const viewports = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1366x768', width: 1366, height: 768 },
] as const;

async function capture(page: Page, viewport: string, screen: string) {
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
  expect(await page.evaluate(() => document.fonts.check('700 32px "Ajeebha Ghroob"'))).toBe(true);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${screen} must not overflow horizontally at ${viewport}`).toBeLessThanOrEqual(1);
  await page.screenshot({ path: `${output}/${viewport}-${screen}.png`, animations: 'disabled' });
}

async function openPopulatedCategorySelection(page: Page) {
  await page.goto('/setup');
  await page.getByText('سريعة', { exact: true }).click();
  await page.getByRole('button', { name: 'اختاروا فئاتكم' }).click();
  await page.getByRole('button', { name: /كرة القدم/ }).click();
  await page.getByRole('button', { name: /السعودية/ }).click();
  await page.getByRole('button', { name: /أفلام ومسلسلات/ }).click();
}

async function finishSetupAndOpenAuction(page: Page) {
  for (let index = 0; index < 3; index += 1) await page.locator('.category-grid button:not(:disabled)').first().click();
  await page.getByRole('button', { name: 'جهزت الفئات — ابدأوا' }).click();
  await page.getByRole('button', { name: 'ابدأ الجولة' }).click();
  await page.getByRole('button', { name: 'شوفوا أول دليل' }).click();
  await page.getByRole('button', { name: 'ابدأوا المزايدة' }).click();
  await page.locator('.bid-controls button[data-bid="4"]').click();
}

async function openMainAttempt(page: Page) {
  await page.locator('.bid-controls button[data-bid="3"]').click();
  await page.getByRole('button', { name: 'خذوها — عليكم' }).click();
  await page.getByRole('button', { name: 'اكشفوا الأدلة' }).click();
  await page.getByRole('button', { name: 'وقتكم بدأ' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ajeebha.match.v1')!).phase)).toBe('mainAttempt');
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('ajeebha.match.v1')!);
    state.phase = 'mainAttempt';
    state.round.timerElapsed = 13;
    state.round.timerRemaining = 12;
    localStorage.setItem('ajeebha.match.v1', JSON.stringify(state));
  });
  await page.reload();
  await page.getByRole('button', { name: 'نكمل', exact: true }).click();
  await expect(page.getByRole('button', { name: /اقطع!/ })).toBeVisible();
}

test.beforeAll(async () => mkdir(output, { recursive: true }));

for (const viewport of viewports) {
  test(`approval screens ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await capture(page, viewport.name, 'landing');

    await openPopulatedCategorySelection(page);
    await capture(page, viewport.name, 'categories');

    await finishSetupAndOpenAuction(page);
    await capture(page, viewport.name, 'auction');

    await openMainAttempt(page);
    await capture(page, viewport.name, 'attempt');
  });
}
