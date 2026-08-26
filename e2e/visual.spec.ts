import { expect, test, type Page, type TestInfo } from '@playwright/test';

const viewports = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1440x900', width: 1440, height: 900 },
] as const;

async function capture(page: Page, testInfo: TestInfo, viewport: string, screen: string) {
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${screen} must not overflow horizontally at ${viewport}`).toBeLessThanOrEqual(1);
  await page.screenshot({ path: testInfo.outputPath(`${viewport}-${screen}.png`), animations: 'disabled' });
}

for (const viewport of viewports) {
  test(`visual QA ${viewport.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await capture(page, testInfo, viewport.name, 'landing');

    await page.goto('/setup');
    await capture(page, testInfo, viewport.name, 'setup');
    await page.getByText('سريعة', { exact: true }).click();
    await page.getByRole('button', { name: 'اختاروا فئاتكم' }).click();
    await capture(page, testInfo, viewport.name, 'categories');

    for (let index = 0; index < 6; index += 1) await page.locator('.category-grid button:not(:disabled)').first().click();
    await page.getByRole('button', { name: 'جهزتوا؟ يلا نبدأ' }).click();
    await page.getByRole('button', { name: 'ابدأ الجولة' }).click();
    await page.getByRole('button', { name: 'شوفوا أول دليل' }).click();
    await page.getByRole('button', { name: 'ابدأوا المزايدة' }).click();
    await capture(page, testInfo, viewport.name, 'auction');

    await page.locator('.bid-controls button').first().click();
    await page.getByRole('button', { name: 'خذوها' }).click();
    await page.getByRole('button', { name: 'اكشفوا الأدلة' }).click();
    await page.getByRole('button', { name: 'وقتكم بدأ' }).click();
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('ajeebha.match.v1')!);
      state.phase = 'mainAttempt';
      state.round.timerElapsed = 12;
      state.round.timerRemaining = 13;
      localStorage.setItem('ajeebha.match.v1', JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole('button', { name: 'نكمل', exact: true }).click();
    await expect(page.locator('.score-team strong').first()).toBeVisible();
    await page.waitForTimeout(250);
    await capture(page, testInfo, viewport.name, 'attempt');

    await page.getByRole('button', { name: /اقطع!/ }).click();
    await capture(page, testInfo, viewport.name, 'cut');

    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('ajeebha.match.v1')!);
      state.phase = 'results';
      state.teams.blue.score = 17;
      state.teams.amber.score = 12;
      localStorage.setItem('ajeebha.match.v1', JSON.stringify(state));
    });
    await page.reload();
    await capture(page, testInfo, viewport.name, 'results');
  });
}
