import { expect, type Page } from '@playwright/test';
import { categories, targets, type Target } from '../src/content';
import { createMatch, type MatchLength, type MatchState } from '../src/game/engine';
import type { SelectableAbilityId } from '../src/game/rules';
import type { TeamId } from '../src/game/schedule';

export const storageKeys = ['ajeebha.match.v4', 'ajeebha.match.v3', 'ajeebha.match.v2', 'ajeebha.match.v1'] as const;
export const labels = {
  openAuction: 'افتحوا المزاد', auctionQuestion: 'كم تلميح يكفيكم؟',
  firstHint: /حمّلوا أول تلميح|حملوا أول تلميح/, hintReady: 'التلميح جاهز',
  fallbackHint: 'استخدم تلميح احتياطي', answerNow: 'نجيبها', requestHint: 'اكشفوا التلميح التالي',
  allowHint: 'افتحوا التلميح التالي', ajeebha: 'أجيبها!', lockFirst: 'ثبّت إجابة الفريق الأول',
  lockSecond: 'ثبّت إجابة الفريق الثاني', confirmJudgment: 'ثبّت الحكم واعرض النتيجة',
  nextRound: /الجولة التالية|الجولة اللي بعدها/, finalResult: /شوفوا النتيجة|النتيجة النهائية/,
  sameSetup: 'إعادة بنفس الإعداد', newMatch: 'مباراة جديدة',
} as const;

export async function savedMatch(page: Page): Promise<MatchState> {
  let navigationError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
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
    } catch (error) {
      navigationError = error;
      await page.waitForLoadState('domcontentloaded');
    }
  }
  throw navigationError;
}

export async function expectPhase(page: Page, phase: MatchState['phase']) {
  await expect.poll(async () => (await savedMatch(page)).phase).toBe(phase);
}

export async function currentTarget(page: Page): Promise<Target> {
  const match = await savedMatch(page);
  const target = targets.find((item) => item.id === match.round.schedule.targetId);
  expect(target, `target ${match.round.schedule.targetId} exists`).toBeTruthy();
  return target!;
}

export async function expectNoSecretsVisible(page: Page, target: Target) {
  const secrets = [target.primaryAnswer, ...target.acceptedAnswers, ...target.hints.map((hint) => hint.text)]
    .map((value) => value.trim()).filter((value) => value.length >= 6);
  for (const secret of secrets) await expect(page.locator('body')).not.toContainText(secret);
}

export function makeSeededMatch(options: {
  length?: MatchLength; abilities?: Partial<Record<TeamId, readonly SelectableAbilityId[]>>;
  targetId?: string; seed?: number;
} = {}): MatchState {
  const length = options.length ?? 'quick';
  const pickCount = length === 'quick' ? 3 : length === 'standard' ? 4 : 5;
  const categoryIds = categories.slice(0, pickCount).map((category) => category.id);
  let match = createMatch({
    teams: [{ id: 'blue', name: 'فريق باسم عربي طويل' }, { id: 'amber', name: 'نجوم التحدي' }],
    length, selections: { blue: categoryIds, amber: categoryIds },
    abilities: {
      blue: options.abilities?.blue ?? ['riskBonus', 'lockCut'],
      amber: options.abilities?.amber ?? ['revealNext', 'replaceTarget'],
    },
    seed: options.seed ?? 112358, recentTargetIds: [],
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

export async function gotoSeededMatch(page: Page, match: MatchState) {
  await page.goto('/');
  await page.evaluate(({ keys, seeded }) => {
    for (const key of keys) localStorage.removeItem(key);
    localStorage.setItem('ajeebha.match.v4', JSON.stringify(seeded));
  }, { keys: storageKeys, seeded: match });
  await page.goto('/match');
  await expect(page).toHaveURL(match.phase === 'results' ? /\/(?:match|results)$/ : /\/match$/);
}

export async function setupMatchViaUi(page: Page, length: 'سريعة' | 'وسط' | 'طويلة') {
  await page.goto('/setup');
  await page.getByLabel(/الفريق الأول/).fill('فريق باسم عربي طويل');
  await page.getByLabel(/الفريق الثاني/).fill('نجوم التحدي');
  await page.getByRole('radio', { name: new RegExp(length) }).check();
  await page.getByRole('button', { name: 'اختاروا فئاتكم' }).click();
  const picks = length === 'سريعة' ? 6 : length === 'وسط' ? 8 : 10;
  for (let index = 0; index < picks; index += 1) await page.getByRole('button', { name: /متاحة/ }).first().click();
  await page.getByRole('button', { name: /جهزت الفئات/ }).click();
  await expect(page).toHaveURL(/\/match$/);
}

export async function openAuction(page: Page) {
  const target = await currentTarget(page);
  await expectNoSecretsVisible(page, target);
  await page.getByRole('button', { name: labels.openAuction }).click();
  await expect(page.getByRole('heading', { name: labels.auctionQuestion })).toBeVisible();
  await expectNoSecretsVisible(page, target);
}

export async function lockBid(page: Page, hints: 1 | 2 | 3 | 4 | 5) {
  await page.locator(`[data-bid="${hints}"]`).click();
  await page.getByRole('button', { name: 'ننسحب' }).click();
  await expectPhase(page, 'bidLocked');
}

export async function prepareHint(page: Page, fallback = false) {
  if ((await savedMatch(page)).phase === 'bidLocked') await page.getByRole('button', { name: labels.firstHint }).click();
  await expectPhase(page, 'hintLoading');
  await expect(page.getByRole('heading', { name: /التلميح(?: [٠-٩\d]+)? يتحضّر/ })).toBeVisible();
  await page.getByRole('button', { name: fallback ? labels.fallbackHint : labels.hintReady }).click();
  if (fallback && (await savedMatch(page)).phase === 'hintLoading') {
    await page.getByRole('button', { name: labels.hintReady }).click();
  }
  await expectPhase(page, 'mainAttempt');
  await expect(page.locator('input[name="captain-answer"]')).toHaveCount(0);
}

export async function startNormalAnswers(page: Page) {
  await page.getByRole('button', { name: labels.answerNow }).click();
  await expectPhase(page, 'spokenAnswerFirst');
}

export async function lockBothAnswers(page: Page) {
  await page.getByRole('button', { name: labels.lockFirst }).click();
  await expectPhase(page, 'spokenAnswerSecond');
  await page.getByRole('button', { name: labels.lockSecond }).click();
  await expectPhase(page, 'hostJudgment');
}

export async function markJudgment(page: Page, firstCorrect: boolean, secondCorrect: boolean) {
  const cards = page.locator('.judgment-teams article');
  await cards.nth(0).getByRole('button', { name: firstCorrect ? 'صحيح' : 'خطأ', exact: true }).click();
  await cards.nth(1).getByRole('button', { name: secondCorrect ? 'صحيح' : 'خطأ', exact: true }).click();
  await page.getByRole('button', { name: labels.confirmJudgment }).click();
  await expectPhase(page, 'roundResult');
}

export async function resolveNormalRound(page: Page, firstCorrect = true, secondCorrect = false) {
  await startNormalAnswers(page); await lockBothAnswers(page); await markJudgment(page, firstCorrect, secondCorrect);
}

export async function enterAjeebha(page: Page) {
  await page.getByRole('button', { name: labels.requestHint }).click();
  await expectPhase(page, 'ajeebhaWindow');
  await page.locator('.cut-button').click();
  await expectPhase(page, 'spokenAnswerFirst');
}

export async function resolveAjeebhaRound(page: Page, challengerCorrect: boolean, activeCorrect: boolean) {
  await enterAjeebha(page); await lockBothAnswers(page); await markJudgment(page, challengerCorrect, activeCorrect);
}

export async function playRound(page: Page, options: {
  bid?: 1 | 2 | 3 | 4 | 5; firstCorrect?: boolean; secondCorrect?: boolean; ajeebha?: boolean; fallback?: boolean;
} = {}) {
  await openAuction(page); await lockBid(page, options.bid ?? (options.ajeebha ? 2 : 1));
  await prepareHint(page, options.fallback);
  if (options.ajeebha) await resolveAjeebhaRound(page, options.firstCorrect ?? true, options.secondCorrect ?? false);
  else await resolveNormalRound(page, options.firstCorrect ?? true, options.secondCorrect ?? false);
}

export async function scores(page: Page) {
  const match = await savedMatch(page);
  return { blue: match.teams.blue.score, amber: match.teams.amber.score };
}

export function mediaTarget(type: string): Target {
  const target = targets.find((item) => item.hints.some((hint) => hint.type === type && hint.media?.assetPath));
  expect(target, `content contains a ${type} target`).toBeTruthy();
  return target!;
}
