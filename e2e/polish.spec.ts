import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { transition, type MatchState } from '../src/game/engine';
import type { TeamId } from '../src/game/schedule';
import { failedRoundState, labels, lowerBidTo, mediaTarget, playWholeMatch, seedMatch, stateAt, textOnlyTarget } from './helpers';

/* لقطات إضافية لمراجعة الصقل البصري (حالات لا تغطيها visual.spec).
   لا تعمل ضمن `npm run e2e`؛ شغّلها بـ POLISH=1، وحدد المجلد بـ POLISH_DIR (الافتراضي after). */
test.skip(!process.env.POLISH, 'ad-hoc visual polish captures; run with POLISH=1');

const output = `artifacts/v5-visual-polish/${process.env.POLISH_DIR ?? 'after'}`;
const reference = { width: 1672, height: 941 };

function otherTeam(id: TeamId): TeamId {
  return id === 'blue' ? 'amber' : 'blue';
}

/** يبني نتيجة أجيبها عبر أفعال المحرك الحقيقية: ناجحة (خطفتوها) أو خاسرة (عقوبة). */
function ajeebhaResult(success: boolean): MatchState {
  let match = stateAt('ajeebhaWindow', { bid: 3 });
  const challenger = otherTeam(match.round.attemptTeamId!);
  match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: challenger });
  match = transition(match, { type: 'LOCK_FIRST_ANSWER' });
  match = transition(match, { type: 'LOCK_SECOND_ANSWER' });
  const first = match.round.answerFlow!.firstTeamId;
  match = transition(match, { type: 'MARK_ANSWER', slot: 'first', correct: success && first === challenger });
  match = transition(match, { type: 'MARK_ANSWER', slot: 'second', correct: success && first !== challenger });
  return transition(match, { type: 'CONFIRM_JUDGMENT' });
}

async function settle(page: Page) {
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
  await page.waitForTimeout(420);
}

async function shot(page: Page, name: string, options: { fullPage?: boolean } = {}) {
  await settle(page);
  await page.screenshot({ path: `${output}/${name}.png`, animations: 'disabled', fullPage: options.fullPage ?? false });
}

test.beforeAll(async () => mkdir(output, { recursive: true }));
test.beforeEach(async ({ page }) => page.setViewportSize(reference));

test('home full page and how-to', async ({ page }) => {
  await page.goto('/');
  await shot(page, 'home-full', { fullPage: true });
  await page.goto('/how-to-play');
  await shot(page, 'how-to-full', { fullPage: true });
});

test('setup states', async ({ page }) => {
  await page.goto('/setup');
  await page.getByRole('textbox').first().fill('أهل الديرة');
  await page.getByRole('textbox').nth(1).fill('نجوم التحدي');
  await shot(page, 'setup-teams-filled');
  await page.getByRole('button', { name: labels.next }).click();
  await page.locator('.category:not([aria-pressed="true"]):not(:disabled)').first().click();
  await page.locator('.category:not([aria-pressed="true"]):not(:disabled)').first().click();
  await shot(page, 'setup-categories-two');
  await page.locator('.category:not([aria-pressed="true"]):not(:disabled)').first().click();
  await page.getByRole('button', { name: labels.next }).click();
  await page.locator('.ability').nth(0).click();
  await page.locator('.ability').nth(1).click();
  await shot(page, 'setup-abilities-two');
});

test('auction beats', async ({ page }) => {
  await seedMatch(page, stateAt('auction', { bid: 3 }));
  await shot(page, 'auction-open');
  await lowerBidTo(page, 1);
  await shot(page, 'auction-min');
  /* قفل الرهان بيت قصير ثم التلميح الأول وحده؛ نلتقط البيت قبل انقضائه. */
  await seedMatch(page, stateAt('auction', { bid: 3 }));
  await lowerBidTo(page, 3);
  await page.getByRole('button', { name: labels.withdraw }).click();
  await page.waitForTimeout(120);
  await page.screenshot({ path: `${output}/bid-locked-beat.png` });
  await page.waitForTimeout(900);
  await expect(page.locator('.stage-error')).toHaveCount(0);
  await shot(page, 'first-hint-auto');
});

test('reload while the first hint is loading shows no engine error', async ({ page }) => {
  await seedMatch(page, stateAt('hintLoading', { targetId: mediaTarget('progressive-image').id, bid: 3 }));
  await page.reload();
  await page.waitForSelector('.screen.match');
  const pauseDialog = page.getByRole('dialog').filter({ hasText: 'خذوا راحتكم' });
  if (await pauseDialog.count() > 0) await pauseDialog.getByRole('button', { name: labels.keepGoing, exact: true }).click();
  await page.waitForTimeout(900);
  await expect(page.locator('.stage-error')).toHaveCount(0);
  await shot(page, 'hint-after-reload');
});

test('hint variants', async ({ page }) => {
  await seedMatch(page, stateAt('mainAttempt', { targetId: mediaTarget('progressive-image').id, bid: 3, reveal: 2 }));
  await shot(page, 'hint-image-second');
  await seedMatch(page, stateAt('mainAttempt', { targetId: textOnlyTarget().id, bid: 5, reveal: 4 }));
  await shot(page, 'hint-text-fourth');
});

test('judgment selected and results', async ({ page }) => {
  const judgment = stateAt('hostJudgment', { bid: 3 });
  await seedMatch(page, judgment);
  await page.getByRole('button', { name: labels.nobody, exact: true }).click();
  await shot(page, 'judgment-nobody-selected');

  await seedMatch(page, ajeebhaResult(true));
  await shot(page, 'result-steal');
  await seedMatch(page, ajeebhaResult(false));
  await shot(page, 'result-penalty');
  await seedMatch(page, failedRoundState({ bid: 3 }));
  await shot(page, 'result-none');

  const finished = playWholeMatch();
  await seedMatch(page, finished, finished.phase === 'results' ? '/results' : '/match');
  await shot(page, 'finale');
});

test('mobile match states', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedMatch(page, stateAt('auction', { bid: 3 }));
  await lowerBidTo(page, 4);
  await shot(page, 'mobile-auction');
  await seedMatch(page, stateAt('mainAttempt', { targetId: textOnlyTarget().id, bid: 3 }));
  await shot(page, 'mobile-hint-text');
  await seedMatch(page, stateAt('hostJudgment', { bid: 3 }));
  await shot(page, 'mobile-judgment');
  await seedMatch(page, ajeebhaResult(true));
  await shot(page, 'mobile-result-steal');
  await seedMatch(page, stateAt('ajeebhaWindow', { bid: 3 }));
  await shot(page, 'mobile-challenge');
  await page.goto('/setup');
  await shot(page, 'mobile-setup-teams');

  await page.setViewportSize({ width: 360, height: 800 });
  await seedMatch(page, stateAt('mainAttempt', { targetId: mediaTarget('progressive-image').id, bid: 3 }));
  await shot(page, 'narrow-hint-image');
  await page.goto('/');
  await shot(page, 'narrow-home-full', { fullPage: true });
});

test('viewport matrix for auction and text hint', async ({ page }) => {
  const sizes = [
    ['tv', 1920, 1080],
    ['laptop', 1366, 768],
    ['tablet', 768, 1024],
  ] as const;
  for (const [name, width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await shot(page, `${name}-home`);
    await seedMatch(page, stateAt('auction', { bid: 3 }));
    await lowerBidTo(page, 4);
    await shot(page, `${name}-auction`);
    await seedMatch(page, stateAt('mainAttempt', { targetId: textOnlyTarget().id, bid: 3 }));
    await shot(page, `${name}-hint-text`);
    await seedMatch(page, stateAt('mainAttempt', { targetId: mediaTarget('progressive-image').id, bid: 3 }));
    await shot(page, `${name}-hint-image`);
    await seedMatch(page, stateAt('hostJudgment', { bid: 3 }));
    await shot(page, `${name}-judgment`);
  }
});

test('zoom 200 on match', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await seedMatch(page, stateAt('mainAttempt', { targetId: textOnlyTarget().id, bid: 3 }));
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  await shot(page, 'zoom-200-hint-text', { fullPage: true });
  await page.evaluate(() => { document.documentElement.style.zoom = '1'; });
});
