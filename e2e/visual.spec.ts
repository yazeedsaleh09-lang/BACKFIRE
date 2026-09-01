import { mkdir } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  gotoSeededMatch, labels, lockBid, lockBothAnswers, makeSeededMatch, markJudgment, openAuction,
  prepareHint, startNormalAnswers,
} from './helpers';

const output = 'artifacts/v4-visual-release';
const browserErrors = new WeakMap<object, string[]>();
const viewports = [
  { name: 'tv', width: 1920, height: 1080 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'small-tv', width: 1280, height: 720 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

async function capture(page: Page, viewport: string, screen: string, axe = false) {
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
  const overflow = await page.evaluate(() => ({
    html: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }));
  expect(overflow.html, `${viewport}-${screen}: html overflow`).toBeLessThanOrEqual(1);
  expect(overflow.body, `${viewport}-${screen}: body overflow`).toBeLessThanOrEqual(1);
  await expect(page.locator('body')).not.toContainText(/راجع جوابك|استخدم النص البديل|التلميح ا يتحضّر/);
  if (axe) {
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations, `${viewport}-${screen}: axe violations`).toEqual([]);
  }
  await page.screenshot({ path: `${output}/${viewport}-${screen}.png`, fullPage: true, animations: 'disabled' });
}

async function expectVisibleFocus(page: Page, label: string) {
  await page.keyboard.press('Tab');
  const focus = await page.evaluate(() => {
    const active = document.activeElement;
    if (!active || active === document.body) return false;
    const style = getComputedStyle(active);
    return style.outlineStyle !== 'none' || style.boxShadow !== 'none';
  });
  expect(focus, `${label}: visible keyboard focus`).toBe(true);
}

test.beforeAll(async () => mkdir(output, { recursive: true }));
test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  browserErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
});
test.afterEach(async ({ page }) => {
  expect(browserErrors.get(page) ?? [], 'unexpected browser/runtime errors').toEqual([]);
});

for (const viewport of viewports) {
  test(`V4 responsive and accessibility matrix ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/setup');
    await capture(page, viewport.name, 'setup', true);
    await expectVisibleFocus(page, `${viewport.name}-setup`);

    await gotoSeededMatch(page, makeSeededMatch());
    await capture(page, viewport.name, 'round-intro', true);
    await openAuction(page);
    await capture(page, viewport.name, 'auction', true);
  });
}

test('all major V4 gameplay states pass visual and accessibility review', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await gotoSeededMatch(page, makeSeededMatch());
  await openAuction(page); await lockBid(page, 2);
  await capture(page, 'desktop', 'hint-preparation', true);
  await prepareHint(page);
  await capture(page, 'desktop', 'thinking', true);

  await page.getByRole('button', { name: labels.requestHint }).click();
  await capture(page, 'desktop', 'ajeebha-window', true);
  await page.getByRole('button', { name: labels.allowHint }).click();
  await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('ajeebha.match.v4') ?? '{}').phase))).toBe('mainAttempt');
  await startNormalAnswers(page);
  await capture(page, 'desktop', 'first-commitment', true);
  await page.getByRole('button', { name: labels.lockFirst }).click();
  await capture(page, 'desktop', 'counteranswer', true);
  await page.getByRole('button', { name: labels.lockSecond }).click();
  await capture(page, 'desktop', 'host-judgment', true);
  await markJudgment(page, true, false);
  await capture(page, 'desktop', 'round-result', true);
});

test('reduced motion preserves the canonical V4 controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoSeededMatch(page, makeSeededMatch());
  await openAuction(page);
  await expect(page.getByRole('heading', { name: labels.auctionQuestion })).toBeVisible();
  await expect(page.locator('[data-bid="2"]')).toBeEnabled();
  await lockBid(page, 2); await prepareHint(page); await startNormalAnswers(page); await lockBothAnswers(page);
  await expect(page.getByRole('button', { name: labels.confirmJudgment })).toBeDisabled();
});
