import { expect, type Page } from '@playwright/test';
import { categories, targets, type Target } from '../src/content';
import { arabicNumber, fill, t } from '../src/copy';
import { createMatch, transition, type Action, type MatchLength, type MatchState } from '../src/game/engine';
import type { SelectableAbilityId } from '../src/game/rules';
import type { TeamId } from '../src/game/schedule';

export const storageKeys = ['ajeebha.match.v4', 'ajeebha.match.v3', 'ajeebha.match.v2', 'ajeebha.match.v1'] as const;

/** النصوص المعتمدة في الواجهة (saudi-copy.json) التي تقودها الاختبارات. */
export const labels = {
  start: 'ابدأوا اللعب',
  next: 'متابعة',
  lockAbilities: 'ثبّتوا الاختيار',
  startMatch: 'ابدأوا المباراة',
  openAuction: 'افتحوا المزاد',
  lockOpeningBid: 'نثبت الرهان',
  bidWith: /نراهن بـ/,
  withdraw: 'ننسحب، المزاد لكم',
  answerNow: 'نجيبها',
  nextHint: 'التلميح التالي',
  abilities: 'قدرات',
  ajeebha: 'أجيبها',
  keepGoing: 'كمّلوا',
  commit: 'تمّت الإجابة',
  nobody: 'محد',
  nextRound: 'الجولة الجاية',
  lastRound: 'شوفوا النتيجة',
  undo: 'تراجع عن الحكم',
  confirmUndo: 'نرجع للحكم',
  hostOptions: 'خيارات المنظم',
  backToPlay: 'رجوع للعب',
  reviewAnswers: 'نراجع الإجابات',
  replay: 'نلعب مرة ثانية',
} as const;

export const teamNames = { blue: 'فريق باسم عربي طويل جدًا للاختبار', amber: 'نجوم التحدي' } as const;

export async function savedMatch(page: Page): Promise<MatchState> {
  const match = await page.evaluate((keys) => {
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try { return JSON.parse(raw); } catch { /* keep looking */ }
    }
    return undefined;
  }, storageKeys);
  expect(match, 'a persisted match is available').toBeTruthy();
  return match as MatchState;
}

export async function expectPhase(page: Page, phase: MatchState['phase']) {
  await expect.poll(async () => (await savedMatch(page)).phase, { timeout: 15_000 }).toBe(phase);
}

export function targetOf(match: MatchState): Target {
  const target = targets.find((item) => item.id === match.round.schedule.targetId);
  expect(target, `target ${match.round.schedule.targetId} exists`).toBeTruthy();
  return target!;
}

/** لا يظهر الجواب ولا نص تلميح غير مكشوف على الشاشة. */
export async function expectNoAnswerLeak(page: Page, target: Target, revealed = 0) {
  const secrets = [
    target.primaryAnswer,
    ...target.acceptedAnswers,
    ...target.hints.slice(revealed).map((hint) => hint.text),
  ].map((value) => value.trim()).filter((value) => value.length >= 6);
  const html = await page.content();
  for (const secret of secrets) expect(html, `leaked: ${secret}`).not.toContain(secret);
}

export function mediaTarget(type: string): Target {
  const target = targets.find((item) => item.hints.some((hint) => hint.type === type && hint.media?.assetPath));
  expect(target, `content contains a ${type} target`).toBeTruthy();
  return target!;
}

export function textOnlyTarget(): Target {
  const target = targets.find((item) => item.hints.every((hint) => hint.type === 'text'));
  expect(target, 'content contains a text-only target').toBeTruthy();
  return target!;
}

function apply(match: MatchState, actions: readonly Action[]): MatchState {
  return actions.reduce((state, action) => transition(state, action), match);
}

export function baseMatch(options: {
  length?: MatchLength;
  abilities?: Partial<Record<TeamId, readonly SelectableAbilityId[]>>;
  targetId?: string;
  seed?: number;
} = {}): MatchState {
  const length = options.length ?? 'quick';
  const picks = length === 'quick' ? 3 : length === 'standard' ? 4 : 5;
  const categoryIds = categories.slice(0, picks).map((category) => category.id);
  let match = createMatch({
    teams: [{ id: 'blue', name: teamNames.blue }, { id: 'amber', name: teamNames.amber }],
    length,
    selections: { blue: categoryIds, amber: categoryIds },
    abilities: {
      blue: options.abilities?.blue ?? ['riskBonus', 'lockCut'],
      amber: options.abilities?.amber ?? ['revealNext', 'extraTime'],
    },
    seed: options.seed ?? 112358,
    recentTargetIds: [],
  });
  if (options.targetId) {
    const target = targets.find((item) => item.id === options.targetId);
    expect(target, `seed target ${options.targetId}`).toBeTruthy();
    const schedule = match.schedule.map((round, index) => index === 0
      ? { ...round, categoryId: target!.categoryId, targetId: target!.id, difficulty: target!.difficulty }
      : round);
    match = { ...match, schedule, round: { ...match.round, schedule: schedule[0] } };
  }
  return match;
}

/** يبني حالة المحرك عند مرحلة محددة بأفعال حقيقية، بلا تعديل يدوي على الحالة. */
export function stateAt(phase: MatchState['phase'], options: Parameters<typeof baseMatch>[0] & { bid?: 1 | 2 | 3 | 4 | 5; reveal?: number } = {}): MatchState {
  const bid = options.bid ?? 3;
  let match = baseMatch(options);
  if (phase === 'roundIntro') return match;

  match = transition(match, { type: 'OPEN_AUCTION' });
  if (phase === 'auction') return match;

  const bidder = match.auction.turnTeamId;
  match = apply(match, [
    { type: 'PLACE_BID', teamId: bidder, clues: bid },
    { type: 'PASS', teamId: bidder === 'blue' ? 'amber' : 'blue' },
  ]);
  if (phase === 'bidLocked') return match;

  match = transition(match, { type: 'REQUEST_FIRST_HINT' });
  if (phase === 'hintLoading') return match;

  match = transition(match, { type: 'HINT_READY' });
  while (match.round.revealedClues < (options.reveal ?? 1)) {
    match = transition(match, { type: 'REQUEST_NEXT_HINT' });
    if (match.phase === 'ajeebhaWindow') match = transition(match, { type: 'ALLOW_NEXT_HINT' });
    match = transition(match, { type: 'HINT_READY' });
  }
  if (phase === 'mainAttempt') return match;

  if (phase === 'ajeebhaWindow') return transition(match, { type: 'REQUEST_NEXT_HINT' });

  match = transition(match, { type: 'START_SPOKEN_ANSWER' });
  if (phase === 'spokenAnswerFirst') return match;

  match = transition(match, { type: 'LOCK_FIRST_ANSWER' });
  if (phase === 'spokenAnswerSecond') return match;

  match = transition(match, { type: 'LOCK_SECOND_ANSWER' });
  if (phase === 'hostJudgment') return match;

  match = apply(match, [
    { type: 'MARK_ANSWER', slot: 'first', correct: true },
    { type: 'MARK_ANSWER', slot: 'second', correct: false },
    { type: 'CONFIRM_JUDGMENT' },
  ]);
  if (phase === 'roundResult') return match;

  throw new Error(`stateAt does not build ${phase}`);
}

/** نتيجة خاطئة: لا أحد أجاب صحيحًا. */
export function failedRoundState(options: Parameters<typeof baseMatch>[0] = {}): MatchState {
  const match = stateAt('hostJudgment', options);
  return apply(match, [
    { type: 'MARK_ANSWER', slot: 'first', correct: false },
    { type: 'MARK_ANSWER', slot: 'second', correct: false },
    { type: 'CONFIRM_JUDGMENT' },
  ]);
}

/** انتهاء المهلة لكلا الفريقين: يصل التحكيم بحالة «خلص الوقت». */
export function timedOutState(options: Parameters<typeof baseMatch>[0] & { bid?: 1 | 2 | 3 | 4 | 5 } = {}): MatchState {
  const match = stateAt('spokenAnswerFirst', options);
  return apply(match, [
    { type: 'LOCK_FIRST_ANSWER', timedOut: true },
    { type: 'LOCK_SECOND_ANSWER', timedOut: true },
  ]);
}

/** يلعب المباراة كاملة عبر المحرك؛ يستخدم لبناء الختام وجولة الحسم. */
export function playWholeMatch(options: { draw?: boolean } = {}): MatchState {
  let match = baseMatch();
  for (let round = 0; round < match.schedule.length; round += 1) {
    const bidder = match.auction.turnTeamId;
    match = apply(match, [
      { type: 'OPEN_AUCTION' },
      { type: 'PLACE_BID', teamId: bidder, clues: 3 },
      { type: 'PASS', teamId: bidder === 'blue' ? 'amber' : 'blue' },
      { type: 'REQUEST_FIRST_HINT' },
      { type: 'HINT_READY' },
      { type: 'START_SPOKEN_ANSWER' },
      { type: 'LOCK_FIRST_ANSWER' },
      { type: 'LOCK_SECOND_ANSWER' },
      { type: 'MARK_ANSWER', slot: 'first', correct: !options.draw && round % 2 === 0 },
      { type: 'MARK_ANSWER', slot: 'second', correct: false },
      { type: 'CONFIRM_JUDGMENT' },
      { type: 'NEXT_ROUND' },
    ]);
  }
  return match;
}

export async function seedMatch(page: Page, match: MatchState, route: '/match' | '/results' = '/match', resume = true) {
  await page.goto('/');
  await page.evaluate(({ keys, seeded }) => {
    for (const key of keys) localStorage.removeItem(key);
    sessionStorage.removeItem('ajeebha.demo.v1');
    localStorage.setItem('ajeebha.match.v4', JSON.stringify(seeded));
  }, { keys: storageKeys, seeded: match });
  await page.goto(route);
  await page.waitForSelector('.screen.match');
  /* سياسة الحفظ توقف المباراة عند الاستعادة؛ نستأنف قبل قياس الحالة. */
  if (resume) await resumeIfPaused(page);
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
}

/** ينزل بالمزاد من ٥ إلى الرقم المطلوب عبر دوائر الأرقام وزر الرهان. */
export async function lowerBidTo(page: Page, target: number) {
  for (let value = 5; value >= target; value -= 1) {
    await page.getByRole('radio', { name: fill(t.round.bidOption, { hints: arabicNumber(value) }), exact: true }).click();
    const opening = value === 5;
    await page.getByRole('button', { name: opening ? labels.lockOpeningBid : labels.bidWith }).click();
  }
}

export async function resumeIfPaused(page: Page) {
  const pauseDialog = page.getByRole('dialog').filter({ hasText: 'خذوا راحتكم' });
  if (await pauseDialog.count() === 0) return;
  await pauseDialog.getByRole('button', { name: labels.keepGoing, exact: true }).click();
  await expect(page.getByRole('heading', { name: 'خذوا راحتكم' })).toHaveCount(0);
}

/** يمر بالتجهيز من الواجهة كما يفعل زائر جديد. */
export async function setupViaUi(page: Page, rounds: '٦' | '٨' | '١٠' = '٦') {
  await page.goto('/setup');
  await page.getByRole('textbox').first().fill(teamNames.blue);
  await page.getByRole('textbox').nth(1).fill(teamNames.amber);
  await page.getByRole('radio', { name: fill(t.setup.roundsOption, { count: rounds }), exact: true }).click();
  await page.getByRole('button', { name: labels.next }).click();

  const picks = rounds === '٦' ? 3 : rounds === '٨' ? 4 : 5;
  for (let index = 0; index < picks; index += 1) {
    await page.locator('.category:not([aria-pressed="true"]):not(:disabled)').first().click();
  }
  await page.getByRole('button', { name: labels.next }).click();

  for (let team = 0; team < 2; team += 1) {
    await page.locator('.ability').nth(0).click();
    await page.locator('.ability').nth(1).click();
    await page.getByRole('button', { name: labels.lockAbilities }).click();
  }
  await expect(page).toHaveURL(/\/ready$/);
  await page.getByRole('button', { name: labels.startMatch }).click();
  await expect(page).toHaveURL(/\/match$/);
}
