import { mkdir } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  answerCurrentTarget,
  answerWrong,
  expectNoLegacyText,
  gotoSeededMatch,
  labels,
  lockBid,
  makeSeededMatch,
  openAuction as openSeededAuction,
  revealOneHint,
  startDecisionAfterLock,
} from './helpers';

const output = 'artifacts/v3-visual-release';
const viewports = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(() => ({
    html: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }));
  expect(overflow.html, `${label}: html overflow`).toBeLessThanOrEqual(1);
  expect(overflow.body, `${label}: body overflow`).toBeLessThanOrEqual(1);
}

async function expectLocalFont(page: Page, label: string) {
  await expect.poll(() => page.evaluate(() => document.fonts.status), { message: `${label}: font loading status` }).toBe('loaded');
  for (const weight of [300, 400, 500, 700]) {
    await page.evaluate((fontWeight) => document.fonts.load(`${fontWeight} 36px "Ajeebha Ghroob"`), weight);
    const loaded = await page.evaluate((fontWeight) => document.fonts.check(`${fontWeight} 36px "Ajeebha Ghroob"`), weight);
    expect(loaded, `${label}: Ajeebha Ghroob ${weight}`).toBe(true);
  }
}

async function expectVisibleFocus(page: Page, label: string) {
  await page.keyboard.press('Tab');
  const focus = await page.evaluate(() => {
    const active = document.activeElement;
    if (!active || active === document.body) return { hasFocus: false, outline: '', boxShadow: '', tag: '' };
    const style = getComputedStyle(active);
    return { hasFocus: true, outline: style.outlineStyle, boxShadow: style.boxShadow, tag: active.tagName };
  });
  expect(focus.hasFocus, `${label}: focus target`).toBe(true);
  expect(focus.outline !== 'none' || focus.boxShadow !== 'none', `${label}: visible focus on ${focus.tag}`).toBe(true);
}

async function capture(page: Page, viewport: string, screen: string, axe = false) {
  await page.waitForTimeout(550);
  await expect(page.locator('html')).toHaveAttribute('dir', /rtl/i);
  await expectLocalFont(page, `${viewport}-${screen}`);
  await expectNoHorizontalOverflow(page, `${viewport}-${screen}`);
  await expectNoLegacyText(page);
  if (axe) {
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations, `${viewport}-${screen}: axe violations`).toEqual([]);
  }
  await page.screenshot({ path: `${output}/${viewport}-${screen}.png`, fullPage: true, animations: 'disabled' });
}

async function setupShell(page: Page) {
  await page.goto('/setup');
  await page.getByLabel(/الفريق الأول/).fill('الفريق الأزرق باسم طويل');
  await page.getByLabel(/الفريق الثاني/).fill('الفريق البرتقالي باسم أطول');
}

async function openCategories(page: Page) {
  await setupShell(page);
  await page.getByRole('radio', { name: /سريعة/ }).check();
  await page.getByRole('button', { name: 'اختاروا فئاتكم' }).click();
}

async function openAuction(page: Page) {
  await openCategories(page);
  for (let index = 0; index < 6; index += 1) {
    await page.getByRole('button', { name: /متاحة/ }).first().click();
  }
  await page.getByRole('button', { name: /ابدأوا|ابدؤوا|جهزت الفئات/ }).click();
  await page.getByRole('button', { name: labels.startRound }).click();
  await page.getByRole('button', { name: labels.categoryAuction }).click();
  await page.getByRole('button', { name: labels.openAuction }).click();
}

test.beforeAll(async () => mkdir(output, { recursive: true }));

for (const viewport of viewports) {
  test(`V3 visual and accessibility release matrix ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const runAxe = true;

    await page.goto('/');
    await capture(page, viewport.name, 'landing', runAxe);
    await expectVisibleFocus(page, `${viewport.name}-landing`);

    await setupShell(page);
    await capture(page, viewport.name, 'setup', runAxe);

    await openCategories(page);
    await capture(page, viewport.name, 'categories', runAxe);

    await openAuction(page);
    await capture(page, viewport.name, 'auction', runAxe);
  });
}

test('major gameplay states pass visual and accessibility review', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await gotoSeededMatch(page, makeSeededMatch());
  await openSeededAuction(page);
  await lockBid(page, 2);
  await revealOneHint(page);
  await capture(page, '1280x720', 'hint-reading', true);
  await startDecisionAfterLock(page);
  await capture(page, '1280x720', 'main-attempt', true);
  await page.getByRole('button', { name: labels.interruption }).click();
  await capture(page, '1280x720', 'ajeebha-attempt', true);
  await answerCurrentTarget(page);
  await capture(page, '1280x720', 'round-result', true);

  await gotoSeededMatch(page, makeSeededMatch({ seed: 98765 }));
  await openSeededAuction(page);
  await lockBid(page, 2);
  await revealOneHint(page);
  await startDecisionAfterLock(page);
  await answerWrong(page);
  await capture(page, '1280x720', 'opponent-offer', true);
  await page.getByRole('button', { name: /أعطوا الفرصة للفريق الآخر/ }).click();
  await capture(page, '1280x720', 'opponent-attempt', true);
});

test('reduced motion keeps the canonical match controls usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 720 });
  await openAuction(page);
  await expect(page.getByRole('heading', { name: labels.auctionQuestion })).toBeVisible();
  await expect(page.locator('[data-bid="2"]')).toBeEnabled();
  await expectNoHorizontalOverflow(page, 'reduced-motion-auction');
});
