import { expect, test } from '@playwright/test';
import { labels, lowerBidTo, savedMatch, seedMatch, stateAt } from './helpers';

/* ثلاثة مقاطع من التطبيق المشغّل بنقر فعلي، لا تجميع لقطات.
   المطلوب في MOTION.md: 01-auction-to-hint, 02-challenge-judgment-result,
   03-reduced-motion-and-mobile. تُحفظ كـwebm ثم تُنسخ بأسمائها. */
test.use({ video: { mode: 'on', size: { width: 1280, height: 720 } } });

/* دخول الرئيسية: الكولاج المقفل أصل واحد يظهر ١٨٠ms، ثم العنوان فالفرشاة فالزر (motion-spec: hero/section). */
test('00-home-entrance', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await page.evaluate((keys) => { for (const key of keys) localStorage.removeItem(key); }, ['ajeebha.match.v4', 'ajeebha.match.v3', 'ajeebha.match.v2', 'ajeebha.match.v1']);
  await page.goto('/');
  await page.waitForTimeout(1400);
  await page.getByRole('link', { name: 'ابدأوا اللعب' }).click();
  await expect(page).toHaveURL(/\/setup$/);
  await page.waitForTimeout(900);
});

test('01-auction-to-hint', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await seedMatch(page, stateAt('roundIntro', { bid: 3 }));
  await page.getByRole('button', { name: labels.openAuction }).click();
  await page.waitForTimeout(600);
  await lowerBidTo(page, 3);
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: labels.withdraw }).click();
  /* قفل الرهان بيت قصير ثم التلميح الأول وحده، بلا نقرة ولا صفحة تحضير. */
  await expect.poll(async () => (await savedMatch(page)).phase).toBe('mainAttempt');
  await page.waitForTimeout(1200);
});

test('02-challenge-judgment-result', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await seedMatch(page, stateAt('ajeebhaWindow', { bid: 3 }));
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: labels.ajeebha, exact: true }).click();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: labels.commit }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: labels.commit }).click();
  await expect.poll(async () => (await savedMatch(page)).phase).toBe('hostJudgment');
  await page.waitForTimeout(700);
  const match = await savedMatch(page);
  const first = match.round.answerFlow!.firstTeamId;
  /* اختيار واحد: تأكيد لمسي قصير ثم النتيجة. */
  await page.getByRole('button', { name: match.teams[first].name, exact: true }).click();
  await expect.poll(async () => (await savedMatch(page)).phase).toBe('roundResult');
  await page.waitForTimeout(1500);
});

test('03-reduced-motion-and-mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await seedMatch(page, stateAt('mainAttempt', { bid: 3 }));
  const travel = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--travel').trim());
  expect(travel, 'تخفيف الحركة يلغي السفر').toBe('0px');
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: labels.answerNow }).click();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: labels.commit }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: labels.commit }).click();
  await expect.poll(async () => (await savedMatch(page)).phase).toBe('hostJudgment');
  await page.waitForTimeout(1200);
  await page.emulateMedia({ reducedMotion: null });
});
