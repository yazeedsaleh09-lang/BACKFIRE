import { mkdir } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  expectNoAnswerLeak, failedRoundState, labels, lowerBidTo, mediaTarget, playWholeMatch, seedMatch, stateAt,
  targetOf, textOnlyTarget, timedOutState,
} from './helpers';

/* VISUAL_OUT يوجّه اللقطات إلى مجلد آخر (مثل مقارنة قبل/بعد) دون مسّ المجلد المرجعي. */
const output = process.env.VISUAL_OUT ?? 'artifacts/v5-implementation';
const browserErrors = new WeakMap<object, string[]>();
/** اختبار تعذّر الوسيط يقطع الطلب عمدًا، فخطأ الشبكة المتوقع لا يُحسب عيبًا. */
const expectsNetworkFailure = new WeakSet<object>();

const reference = { width: 1672, height: 941 };
const viewports = [
  { name: 'tv', width: 1920, height: 1080 },
  { name: 'reference', width: reference.width, height: reference.height },
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'small-tv', width: 1280, height: 720 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'narrow', width: 360, height: 800 },
] as const;

async function settle(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
  await page.waitForTimeout(420);
}

async function noOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(() => ({
    html: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }));
  expect(overflow.html, `${label}: html overflow`).toBeLessThanOrEqual(1);
  expect(overflow.body, `${label}: body overflow`).toBeLessThanOrEqual(1);
}

/** المسرح يُصمَّم شاشة واحدة عند مقاس المرجع؛ التمرير الرأسي فيه عيب لا تفصيل. */
async function noVerticalOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  expect(overflow, `${label}: vertical overflow`).toBeLessThanOrEqual(1);
}

async function capture(page: Page, name: string, options: { axe?: boolean } = {}) {
  await settle(page);
  await noOverflow(page, name);
  if (options.axe) {
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`), `${name}: axe`).toEqual([]);
  }
  await page.screenshot({ path: `${output}/${name}.png`, animations: 'disabled' });
}

test.beforeAll(async () => mkdir(output, { recursive: true }));

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  browserErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    if (expectsNetworkFailure.has(page) && message.text().includes('net::ERR_FAILED')) return;
    errors.push(`console: ${message.text()}`);
  });
  await page.setViewportSize(reference);
});

test.afterEach(async ({ page }) => {
  expect(browserErrors.get(page) ?? [], 'unexpected browser/runtime errors').toEqual([]);
});

test('01 / 25 / 02 / 27 / 03 / 04 / 24 — الصفحات المفتوحة والتجهيز', async ({ page }) => {
  await page.goto('/');
  await capture(page, '01-home', { axe: true });

  await page.goto('/how-to-play');
  await capture(page, '25-how-to-play', { axe: true });

  await page.goto('/setup');
  await capture(page, '02-teams', { axe: true });

  await page.getByRole('textbox').first().fill('أهل الديرة');
  await page.getByRole('button', { name: labels.next }).click();
  await expect(page.locator('.error')).toBeVisible();
  await expect(page.getByRole('textbox').first()).toHaveValue('أهل الديرة');
  await capture(page, '27-name-error');

  await page.getByRole('textbox').nth(1).fill('نجوم التحدي');
  await page.getByRole('button', { name: labels.next }).click();
  await capture(page, '03-categories', { axe: true });

  for (let index = 0; index < 3; index += 1) {
    await page.locator('.category:not([aria-pressed="true"]):not(:disabled)').first().click();
  }
  await page.getByRole('button', { name: labels.next }).click();
  await capture(page, '04-abilities-select', { axe: true });

  for (let team = 0; team < 2; team += 1) {
    await page.locator('.ability').nth(0).click();
    await page.locator('.ability').nth(1).click();
    await page.getByRole('button', { name: labels.lockAbilities }).click();
  }
  await capture(page, '24-ready', { axe: true });
});

test('05 / 06 — مقدمة الجولة والمزاد', async ({ page }) => {
  const intro = stateAt('roundIntro');
  await seedMatch(page, intro);
  await expectNoAnswerLeak(page, targetOf(intro));
  await capture(page, '05-category-intro', { axe: true });

  await page.getByRole('button', { name: labels.openAuction }).click();
  await lowerBidTo(page, 4);
  await expectNoAnswerLeak(page, targetOf(intro));
  await capture(page, '06-auction', { axe: true });
});

test('07 / 08 / 09 / 21 — أصناف الوسائط', async ({ page }) => {
  const image = stateAt('mainAttempt', { targetId: mediaTarget('progressive-image').id, bid: 1 });
  await seedMatch(page, image);
  await capture(page, '07-hint-image', { axe: true });

  const text = stateAt('mainAttempt', { targetId: textOnlyTarget().id, bid: 3 });
  await seedMatch(page, text);
  await capture(page, '08-hint-text', { axe: true });

  const audio = stateAt('mainAttempt', { targetId: mediaTarget('audio').id, bid: 3, reveal: 3 });
  await seedMatch(page, audio);
  await expect(page.locator('audio')).toHaveCount(1);
  await capture(page, '09-hint-audio');

  const video = stateAt('mainAttempt', { targetId: mediaTarget('video').id, bid: 3, reveal: 3 });
  await seedMatch(page, video);
  await expect(page.locator('video source')).toHaveCount(1);
  await capture(page, '21-hint-video');
});

test('10 / 11 — القدرات ونافذة أجيبها', async ({ page }) => {
  const attempt = stateAt('mainAttempt', { bid: 3, abilities: { blue: ['revealNext', 'extraTime'], amber: ['revealNext', 'extraTime'] } });
  await seedMatch(page, attempt);
  await page.getByRole('button', { name: labels.abilities }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await capture(page, '10-ability-tray', { axe: true });
  await page.keyboard.press('Escape');

  const challenge = stateAt('ajeebhaWindow', { bid: 3 });
  await seedMatch(page, challenge);
  await expect(page.getByRole('dialog')).toBeVisible();
  await capture(page, '11-challenge');
});

test('12 / 13 / 14 / 15 / 22 — الإجابة والحكم والنتيجة', async ({ page }) => {
  const spoken = stateAt('spokenAnswerFirst', { bid: 3 });
  await seedMatch(page, spoken);
  await expectNoAnswerLeak(page, targetOf(spoken), 1);
  await capture(page, '12-spoken', { axe: true });

  const judgment = stateAt('hostJudgment', { bid: 3 });
  await seedMatch(page, judgment);
  await capture(page, '13-judgment', { axe: true });

  // الحكم من الواجهة (اختيار واحد يُطبَّق فورًا) حتى يوجد سجل تراجع حقيقي خلف النافذة 22
  const first = judgment.round.answerFlow!.firstTeamId;
  await page.getByRole('button', { name: judgment.teams[first].name, exact: true }).click();
  await expect(page.getByRole('heading', { name: 'جبتوها!' })).toBeVisible();
  await capture(page, '14-result-success', { axe: true });

  await page.getByRole('button', { name: labels.undo }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await capture(page, '22-undo');
  await page.keyboard.press('Escape');

  const failed = failedRoundState({ bid: 3 });
  await seedMatch(page, failed);
  await capture(page, '15-result-failed', { axe: true });

  // 23: انتهاء المهلة يوصل التحكيم مع إشعار «خلص الوقت» قبل مراجعة الإجابات
  const timedOut = timedOutState({ bid: 3 });
  await seedMatch(page, timedOut);
  await expect(page.getByRole('heading', { name: 'خلص الوقت' })).toBeVisible();
  await capture(page, '23-timeout', { axe: true });
  await page.getByRole('button', { name: labels.reviewAnswers }).click();
  await expect(page.locator('.judge')).toHaveCount(3);
});

test('16 / 20 — الختام وجولة الحسم', async ({ page }) => {
  const finished = playWholeMatch();
  await seedMatch(page, finished, finished.phase === 'results' ? '/results' : '/match');
  await capture(page, '16-finale', { axe: true });

  const drawn = playWholeMatch({ draw: true });
  await seedMatch(page, drawn, drawn.phase === 'results' ? '/results' : '/match');
  await capture(page, '20-tiebreak');
});

test('17 / 18 / 19 / 26 — الإيقاف والاسترجاع والعطل والخيارات', async ({ page }) => {
  const attempt = stateAt('mainAttempt', { bid: 3 });

  await seedMatch(page, attempt);
  await page.getByRole('button', { name: labels.hostOptions }).click();
  await capture(page, '26-host-settings', { axe: true });
  await page.getByRole('button', { name: 'خذوا بريك' }).click();
  await expect(page.getByRole('heading', { name: 'خذوا راحتكم' })).toBeVisible();
  await capture(page, '17-pause');

  await seedMatch(page, { ...attempt, recoveryNotice: 'المباراة شغالة، بس آخر تغيير ما انحفظ' });
  await expect(page.getByRole('heading', { name: 'نكمل مباراتكم؟' })).toBeVisible();
  await capture(page, '18-recovery');

  const broken = stateAt('mainAttempt', { targetId: mediaTarget('progressive-image').id, bid: 1 });
  expectsNetworkFailure.add(page);
  await page.route('**/v3-media/**', (route) => route.abort());
  await seedMatch(page, broken);
  await expect(page.locator('.media-state')).toBeVisible();
  await capture(page, '19-error');
  await page.unroute('**/v3-media/**');
});

test('28 / 29 — الجوال', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await capture(page, '29-mobile-home', { axe: true });

  const attempt = stateAt('mainAttempt', { targetId: mediaTarget('progressive-image').id, bid: 3 });
  await seedMatch(page, attempt);
  await capture(page, '28-mobile-game', { axe: true });
});

test('المقاسات المطلوبة بلا تجاوز أفقي', async ({ page }) => {
  const attempt = stateAt('mainAttempt', { bid: 3 });
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await settle(page);
    await noOverflow(page, `${viewport.name}-home`);
    await seedMatch(page, attempt);
    await settle(page);
    await noOverflow(page, `${viewport.name}-match`);
    await page.screenshot({ path: `${output}/viewport-${viewport.name}.png`, animations: 'disabled' });
  }
});

test('تكبير 200% لا يقطع الواجهة', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  await settle(page);
  await noOverflow(page, 'zoom-200-home');
  await page.screenshot({ path: `${output}/zoom-200-home.png`, animations: 'disabled' });
});

test('تركيز لوحة المفاتيح ظاهر وحصر داخل النافذة', async ({ page }) => {
  const attempt = stateAt('mainAttempt', { bid: 3 });
  await seedMatch(page, attempt);

  await page.keyboard.press('Tab');
  const visibleFocus = await page.evaluate(() => {
    const active = document.activeElement;
    if (!active || active === document.body) return false;
    const style = getComputedStyle(active);
    return style.outlineStyle !== 'none' || style.boxShadow !== 'none';
  });
  expect(visibleFocus, 'تركيز ظاهر').toBe(true);

  await page.getByRole('button', { name: labels.abilities }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')));
    expect(inside, 'التركيز يبقى داخل النافذة').toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('تخفيف الحركة يلغي السفر ويبقي الوقت', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const attempt = stateAt('mainAttempt', { bid: 3 });
  await seedMatch(page, attempt);
  const travel = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--travel').trim());
  expect(travel).toBe('0px');
  await capture(page, 'reduced-motion-match');
  await page.emulateMedia({ reducedMotion: null });
});

test('مسرح المباراة يدخل شاشة المرجع بلا تمرير رأسي', async ({ page }) => {
  await page.setViewportSize(reference);
  const stages = [
    ['roundIntro', 'مقدمة الجولة'],
    ['auction', 'المزاد'],
    ['mainAttempt', 'التلميح'],
    ['spokenAnswerFirst', 'الإجابة الشفهية'],
    ['hostJudgment', 'الحكم'],
    ['roundResult', 'النتيجة'],
  ] as const;
  for (const [phase, label] of stages) {
    await seedMatch(page, stateAt(phase, { bid: 3 }));
    await settle(page);
    await noVerticalOverflow(page, label);
  }
});
