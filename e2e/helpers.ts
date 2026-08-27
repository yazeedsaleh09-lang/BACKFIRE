import { expect, type Page } from '@playwright/test';
import { categories, targets, type CategoryId, type Target } from '../src/content';
import { createMatch, type AbilityId, type MatchLength, type MatchState } from '../src/game/engine';
import type { TeamId } from '../src/game/schedule';

export const storageKeys = ['ajeebha.match.v3', 'ajeebha.match.v2', 'ajeebha.match.v1'] as const;

export const labels = {
  startRound: /ابدأ(?:وا)? الجولة/,
  categoryAuction: /جهّزوا المزاد|جهزوا المزاد/,
  openAuction: /افتحوا المزاد/,
  auctionQuestion: /كم تلميح يكفيكم/,
  firstHint: /حمّلوا أول تلميح|حملوا أول تلميح/,
  hintReady: /التلميح جاهز/,
  fallbackHint: /استخدم النص البديل/,
  startDecision: /ابدأوا القرار|ابدأ(?:وا)? وقت الإجابة/,
  revealHint: /اكشف(?:وا)? التلميح/,
  submitAnswer: /ثبّت(?:وا)? الإجابة|ثبت(?:وا)? إجابتكم|ثبتوا إجابتكم|اعتماد الإجابة/,
  incorrectVerdict: /نحسبها خاطئة/,
  correctVerdict: /نحسبها صحيحة/,
  nextRound: /الجولة التالية|الجولة اللي بعدها/,
  finalResult: /شوف(?:وا)? النتيجة|النتيجة النهائية/,
  opponentOpportunity: 'الفرصة للفريق الآخر',
  interruption: /أجيبها!/,
  sameSetup: /إعادة بنفس الإعداد/,
};

function term(...codePoints: number[]): string {
  return String.fromCodePoint(...codePoints);
}

export function legacyPattern(): RegExp {
  return new RegExp([
    term(0x062f, 0x0644, 0x064a, 0x0644),
    term(0x0627, 0x0644, 0x0623, 0x062f, 0x0644, 0x0629),
    term(0x0627, 0x0642, 0x0637, 0x0639),
    term(0x0627, 0x0644, 0x062e, 0x0637, 0x0641),
    term(0x0641, 0x0631, 0x0635, 0x0629, 0x0020, 0x062b, 0x0627, 0x0646, 0x064a, 0x0629),
    term(0x0628, 0x062f, 0x0651, 0x0644, 0x0020, 0x0627, 0x0644, 0x0628, 0x0637, 0x0627, 0x0642, 0x0629),
    term(0x0631, 0x0647, 0x0627, 0x0646, 0x0020, 0x0645, 0x0636, 0x0627, 0x0639, 0x0641),
  ].join('|'), 'u');
}

export async function expectNoLegacyText(page: Page) {
  await expect(page.locator('body')).not.toContainText(legacyPattern());
}

export async function savedMatch(page: Page): Promise<MatchState | undefined> {
  return page.evaluate((keys) => {
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      } catch {
        continue;
      }
    }
    return undefined;
  }, storageKeys);
}

export function targetHints(target: Target): readonly string[] {
  return target.hints.map((hint) => hint.text).filter(Boolean);
}

export async function currentTarget(page: Page): Promise<Target> {
  const match = await savedMatch(page);
  const targetId = match?.round?.schedule?.targetId
    ?? match?.schedule?.[match?.roundIndex ?? 0]?.targetId;
  const target = targets.find((item) => item.id === targetId);
  expect(target, `target ${String(targetId)} exists in the content bank`).toBeTruthy();
  return target!;
}

export async function expectNoSecretsVisible(page: Page, target: Target) {
  const secrets = [target.primaryAnswer, ...target.acceptedAnswers, ...targetHints(target)]
    .map((value) => value.trim())
    .filter((value) => value.length >= 6);
  for (const secret of secrets) {
    await expect(page.locator('body'), `pre-auction secret leaked: ${secret}`).not.toContainText(secret);
  }
}

export function makeSeededMatch(options: {
  length?: MatchLength;
  abilities?: Partial<Record<TeamId, readonly AbilityId[]>>;
  categoryIds?: readonly CategoryId[];
  targetId?: string;
  phase?: MatchState['phase'];
  seed?: number;
} = {}): MatchState {
  const length = options.length ?? 'quick';
  const pickCount = length === 'quick' ? 3 : length === 'standard' ? 4 : 5;
  const categoryIds = options.categoryIds ?? categories.slice(0, pickCount).map((category) => category.id);
  const selections = {
    blue: categoryIds.slice(0, pickCount),
    amber: categoryIds.slice(0, pickCount),
  };
  let match = createMatch({
    teams: [{ id: 'blue', name: 'فريق باسم عربي طويل' }, { id: 'amber', name: 'نجوم التحدي' }],
    length,
    selections,
    abilities: {
      blue: options.abilities?.blue ?? ['riskBonus', 'lockCut'],
      amber: options.abilities?.amber ?? ['secondChance', 'revealNext'],
    },
    seed: options.seed ?? 112358,
    recentTargetIds: [],
  });
  if (options.targetId) {
    const target = targets.find((item) => item.id === options.targetId);
    expect(target, `seed target ${options.targetId}`).toBeTruthy();
    const schedule = match.schedule.map((round, index) => index === 0 ? { ...round, categoryId: target!.categoryId, targetId: target!.id, difficulty: target!.difficulty } : round);
    match = { ...match, schedule, round: { ...match.round, schedule: schedule[0] } };
  }
  if (options.phase) match = { ...match, phase: options.phase };
  return match;
}

export async function gotoSeededMatch(page: Page, match: MatchState) {
  await page.goto('/');
  await page.evaluate((seeded) => {
    localStorage.setItem('ajeebha.match.v3', JSON.stringify(seeded));
  }, match);
  await page.reload();
  await page.goto('/match');
  await expect(page).toHaveURL(/\/match$/);
}

export async function setupMatchViaUi(page: Page, length: 'سريعة' | 'وسط' | 'طويلة') {
  await page.goto('/setup');
  await page.getByLabel(/الفريق الأول/).fill('فريق باسم عربي طويل');
  await page.getByLabel(/الفريق الثاني/).fill('نجوم التحدي');
  await page.getByRole('radio', { name: new RegExp(length) }).check();
  await expectNoLegacyText(page);
  await page.getByRole('button', { name: 'اختاروا فئاتكم' }).click();
  const picks = length === 'سريعة' ? 6 : length === 'وسط' ? 8 : 10;
  for (let index = 0; index < picks; index += 1) {
    await page.getByRole('button', { name: /متاحة/ }).first().click();
  }
  await page.getByRole('button', { name: /ابدأوا|ابدؤوا|جهزت الفئات/ }).click();
  await expect(page).toHaveURL(/\/match$/);
}

export async function openAuction(page: Page) {
  const coin = page.getByRole('button', { name: /شوفوا الفئة/ });
  if (await coin.isVisible().catch(() => false)) await coin.click();
  const start = page.getByRole('button', { name: labels.startRound });
  if (await start.isVisible().catch(() => false)) await start.click();
  const target = await currentTarget(page);
  await expectNoSecretsVisible(page, target);
  const category = page.getByRole('button', { name: labels.categoryAuction });
  if (await category.isVisible().catch(() => false)) await category.click();
  await expectNoSecretsVisible(page, target);
  const auction = page.getByRole('button', { name: labels.openAuction });
  if (await auction.isVisible().catch(() => false)) await auction.click();
  await expect(page.getByRole('heading', { name: labels.auctionQuestion })).toBeVisible();
  await expectNoSecretsVisible(page, target);
}

export async function lockBid(page: Page, hints: 1 | 2 | 3 | 4 | 5) {
  await page.locator(`[data-bid="${hints}"]`).click();
  await page.getByRole('button', { name: /خذوها|عليكم|ثبّت|ثبت|اقفل|احسم/ }).click();
}

export async function revealOneHint(page: Page) {
  const match = await savedMatch(page);
  if (match?.phase !== 'hintLoading') {
    await page.getByRole('button', { name: labels.firstHint }).or(page.getByRole('button', { name: labels.revealHint })).click();
  }
  await expect(page.locator('body')).toContainText(/يتحضّر|يتحضر|التلميح/);
  const ready = page.getByRole('button', { name: labels.hintReady });
  const fallback = page.getByRole('button', { name: labels.fallbackHint });
  if (await ready.isEnabled().catch(() => false)) await ready.click();
  else await fallback.click();
  await expect(page.getByRole('heading', { name: /اقرأوا التلميح قبل القرار/ })).toBeVisible();
  await expect(page.locator('input[name="captain-answer"]')).not.toBeVisible();
}

export async function startDecisionAfterLock(page: Page) {
  await expect.poll(async () => (await savedMatch(page))?.phase, { timeout: 6_000 }).toBe('mainAttempt');
  await expect(page.locator('input[name="captain-answer"]')).toBeVisible();
}

export async function revealHintAndStartAttempt(page: Page) {
  await revealOneHint(page);
  await startDecisionAfterLock(page);
}

export async function answerCurrentTarget(page: Page, value?: string) {
  const target = await currentTarget(page);
  await page.locator('input[name="captain-answer"]').fill(value ?? target.primaryAnswer);
  await page.getByRole('button', { name: labels.submitAnswer }).click();
  return target;
}

export async function resolveReviewIfPresent(page: Page, verdict: 'correct' | 'incorrect') {
  const review = page.getByRole('heading', { name: /هل نحسبها/ });
  if (!(await review.isVisible().catch(() => false))) return;
  await page.getByRole('button', { name: verdict === 'correct' ? labels.correctVerdict : labels.incorrectVerdict }).click();
}

export async function answerWrong(page: Page) {
  await answerCurrentTarget(page, 'جواب مستحيل غير مطابق');
  await resolveReviewIfPresent(page, 'incorrect');
}

export async function finishRoundCorrectly(page: Page) {
  await openAuction(page);
  await lockBid(page, 5);
  await revealHintAndStartAttempt(page);
  await answerCurrentTarget(page);
  await expect(page.locator('body')).toContainText(/جبتوها|صحيحة|الإجابة الصحيحة/);
}

export async function advanceResultToRecap(page: Page) {
  await page.getByRole('button', { name: /اكشفوا النتيجة|ثبتت النتيجة|ملخص الجولة/ }).click();
}

export async function completeResultSequence(page: Page) {
  await page.getByRole('button', { name: /اكشفوا النتيجة|ثبتت النتيجة/ }).click();
  await page.getByRole('button', { name: /ملخص الجولة/ }).click();
}

export async function openHostMenu(page: Page) {
  await page.locator('details.game-menu > summary').click();
}
