import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { targets, type Target } from '../src/content';
import { createMatch, transition, type Action, type MatchState } from '../src/game/engine';
import type { TeamId } from '../src/game/schedule';
import { labels, resumeIfPaused, seedMatch, storageKeys } from './helpers';

/* لقطات بمعطيات المراجع نفسها (أهل الديرة ٨ / نجوم التحدي ٦، الجولة ٣ من ٦، رهان ٤←٣…) لمقارنة overlay/diff
   مع screens/*.png عند 1672×941. لا تعمل ضمن `npm run e2e`؛ شغّلها بـ FIDELITY=1. كل حالة تُبنى بأفعال المحرك. */
test.skip(!process.env.FIDELITY, 'reference-fixture captures; run with FIDELITY=1');

const output = process.env.FIDELITY_OUT ?? 'artifacts/v5-fidelity/after';
const reference = { width: 1672, height: 941 };
const names = { blue: 'أهل الديرة', amber: 'نجوم التحدي' } as const;
const other = (id: TeamId): TeamId => id === 'blue' ? 'amber' : 'blue';
const apply = (match: MatchState, actions: readonly Action[]) => actions.reduce((state, action) => transition(state, action), match);

function pickTarget(filter: (target: Target) => boolean, fallback: (target: Target) => boolean): Target {
  const target = targets.find(filter) ?? targets.find(fallback);
  expect(target, 'fixture target exists').toBeTruthy();
  return target!;
}

const saudiImage = () => pickTarget(
  (t) => t.categoryId === 'saudi' && ['image', 'progressive-image'].includes(t.hints[1]?.type ?? '') && Boolean(t.hints[1]?.media?.assetPath),
  (t) => t.hints.some((hint, index) => index >= 1 && ['image', 'progressive-image'].includes(hint.type) && Boolean(hint.media?.assetPath)),
);
const generalText = () => pickTarget(
  (t) => t.categoryId === 'general' && t.hints.every((hint) => hint.type === 'text'),
  (t) => t.hints.every((hint) => hint.type === 'text'),
);
const hegra = () => pickTarget(
  (t) => /الحجر|مدائن صالح/.test(t.primaryAnswer),
  (t) => t.categoryId === 'saudi' && t.hints.every((hint) => hint.type === 'text'),
);

/** مباراة بأسماء المرجع في الجولة ٣ من ٦ بنتيجة ٨ / ٦، والهدف المطلوب في الجولة الحالية. */
function referenceMatch(target: Target, scores: readonly [number, number] = [8, 6]): MatchState {
  let match = createMatch({
    teams: [{ id: 'blue', name: names.blue }, { id: 'amber', name: names.amber }],
    length: 'quick',
    selections: { blue: ['saudi', 'football', 'general'], amber: ['saudi', 'football', 'general'] },
    abilities: { blue: ['revealNext', 'extraTime'], amber: ['riskBonus', 'lockCut'] },
    seed: 20260909,
    recentTargetIds: [],
  });
  for (let round = 0; round < 2; round += 1) {
    const bidder = match.auction.turnTeamId;
    match = apply(match, [
      { type: 'OPEN_AUCTION' }, { type: 'PLACE_BID', teamId: bidder, clues: 3 }, { type: 'PASS', teamId: other(bidder) },
      { type: 'REQUEST_FIRST_HINT' }, { type: 'HINT_READY' }, { type: 'START_SPOKEN_ANSWER' },
      { type: 'LOCK_FIRST_ANSWER' }, { type: 'LOCK_SECOND_ANSWER' },
      { type: 'MARK_ANSWER', slot: 'first', correct: true }, { type: 'MARK_ANSWER', slot: 'second', correct: false },
      { type: 'CONFIRM_JUDGMENT' }, { type: 'NEXT_ROUND' },
    ]);
  }
  const schedule = match.schedule.map((round, index) => index === match.roundIndex
    ? { ...round, categoryId: target.categoryId, targetId: target.id, difficulty: target.difficulty }
    : round);
  match = { ...match, schedule, round: { ...match.round, schedule: schedule[match.roundIndex] } };
  for (const [id, wanted] of [['blue', scores[0]], ['amber', scores[1]]] as const) {
    const delta = wanted - match.teams[id].score;
    if (delta !== 0) match = transition(match, { type: 'HOST_ADJUST_SCORE', teamId: id, delta, reason: 'reference fixture' });
  }
  return match;
}

/** أهل الديرة يراهنون بـ٣ ويكشفون `reveal` تلميحات، والمؤقت عند ١٨ ثانية كما في image-hint.png. */
function thinking(target: Target, reveal = 2, ticks = 12): MatchState {
  let match = transition(referenceMatch(target), { type: 'OPEN_AUCTION' });
  match = match.auction.turnTeamId === 'blue'
    ? apply(match, [{ type: 'PLACE_BID', teamId: 'blue', clues: 3 }, { type: 'PASS', teamId: 'amber' }])
    : apply(match, [{ type: 'PLACE_BID', teamId: 'amber', clues: 4 }, { type: 'PLACE_BID', teamId: 'blue', clues: 3 }, { type: 'PASS', teamId: 'amber' }]);
  match = apply(match, [{ type: 'REQUEST_FIRST_HINT' }, { type: 'HINT_READY' }]);
  while (match.round.revealedClues < reveal) {
    match = transition(match, { type: 'REQUEST_NEXT_HINT' });
    if (match.phase === 'ajeebhaWindow') match = transition(match, { type: 'ALLOW_NEXT_HINT' });
    match = transition(match, { type: 'HINT_READY' });
  }
  return ticks > 0 ? transition(match, { type: 'TICK', seconds: ticks }) : match;
}

async function settle(page: Page) {
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
  await page.waitForTimeout(500);
}

async function shot(page: Page, name: string, options: { fullPage?: boolean } = {}) {
  await settle(page);
  await page.screenshot({ path: `${output}/${name}.png`, animations: 'disabled', fullPage: options.fullPage ?? false });
}

test.beforeAll(async () => mkdir(output, { recursive: true }));
test.beforeEach(async ({ page }) => page.setViewportSize(reference));

test('pre-play references: home, how-to, teams, categories, abilities', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((keys) => {
    for (const key of keys) localStorage.removeItem(key);
    localStorage.removeItem('ajeebha.setup-draft.v1');
  }, [...storageKeys]);
  await page.goto('/');
  await shot(page, 'ref-home');
  /* تمرير كامل ليدخل كل قسم مرة، ثم لقطة الصفحة كاملة للمقارنة مع home-below-hero.png */
  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    window.scrollTo(0, 0);
  });
  await shot(page, 'ref-home-full', { fullPage: true });

  await page.goto('/how-to-play');
  await shot(page, 'ref-how-to');

  await page.goto('/setup');
  await page.getByRole('textbox').first().fill(names.blue);
  await page.getByRole('textbox').nth(1).fill(names.amber);
  await page.getByRole('textbox').nth(1).blur();
  await shot(page, 'ref-teams');

  await page.getByRole('button', { name: labels.next }).click();
  await page.locator('.category').filter({ hasText: 'السعودية' }).click();
  await page.locator('.category').filter({ hasText: 'كرة القدم' }).click();
  await shot(page, 'ref-categories');

  await page.locator('.category').filter({ hasText: 'معلومات عامة' }).click();
  await page.getByRole('button', { name: labels.next }).click();
  await page.locator('.ability').first().click();
  await shot(page, 'ref-abilities');
});

test('auction reference: أهل الديرة hold 4, نجوم التحدي answer with 3', async ({ page }) => {
  let match = transition(referenceMatch(generalText()), { type: 'OPEN_AUCTION' });
  match = match.auction.turnTeamId === 'blue'
    ? transition(match, { type: 'PLACE_BID', teamId: 'blue', clues: 4 })
    : apply(match, [{ type: 'PLACE_BID', teamId: 'amber', clues: 5 }, { type: 'PLACE_BID', teamId: 'blue', clues: 4 }]);
  expect(match.auction.turnTeamId).toBe('amber');
  await seedMatch(page, match);
  await shot(page, 'ref-auction');
  /* بيت قفل الرهان ثم التلميح الأول وحده */
  await page.getByRole('button', { name: labels.withdraw }).click();
  await page.waitForTimeout(140);
  await page.screenshot({ path: `${output}/ref-lock-beat.png` });
});

test('hint references: image, text, challenge', async ({ page }) => {
  await seedMatch(page, thinking(saudiImage(), 2, 12));
  await expect(page.locator('.stage-media img')).toBeVisible();
  await shot(page, 'ref-image-hint');

  await seedMatch(page, thinking(generalText(), 2, 12));
  await shot(page, 'ref-text-hint');

  const window = transition(thinking(generalText(), 1, 0), { type: 'REQUEST_NEXT_HINT' });
  expect(window.phase).toBe('ajeebhaWindow');
  await seedMatch(page, window);
  await expect(page.getByRole('dialog')).toBeVisible();
  await shot(page, 'ref-challenge');
});

test('judgment and result references', async ({ page }) => {
  let match = thinking(hegra(), 2, 0);
  match = apply(match, [{ type: 'START_SPOKEN_ANSWER' }, { type: 'LOCK_FIRST_ANSWER' }, { type: 'LOCK_SECOND_ANSWER' }]);
  expect(match.phase).toBe('hostJudgment');
  await seedMatch(page, match);
  await shot(page, 'ref-judgment');
  /* الاختيار يُطبَّق فورًا؛ نلتقط بيت التأكيد قبل ظهور النتيجة */
  await page.getByRole('button', { name: names.amber, exact: true }).click();
  await page.screenshot({ path: `${output}/ref-judgment-selected.png`, animations: 'disabled' });

  /* خطفتوها: نجوم التحدي ٦ ← ٩ عبر أجيبها الناجحة على هدف الحجر بقيمة ٣ */
  let steal = transition(thinking(hegra(), 1, 0), { type: 'REQUEST_NEXT_HINT' });
  steal = apply(steal, [
    { type: 'ACTIVATE_AJEEBHA', teamId: 'amber' }, { type: 'LOCK_FIRST_ANSWER' }, { type: 'LOCK_SECOND_ANSWER' },
    { type: 'MARK_ANSWER', slot: 'first', correct: true }, { type: 'MARK_ANSWER', slot: 'second', correct: false },
    { type: 'CONFIRM_JUDGMENT' },
  ]);
  expect(steal.teams.amber.score).toBe(9);
  await seedMatch(page, steal);
  await resumeIfPaused(page);
  await shot(page, 'ref-result');
});
