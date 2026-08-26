import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { targets } from '../src/content';
import { createMatch, transition, type MatchState } from '../src/game/engine';

const engineInput = {
  teams: [{ id: 'blue' as const, name: 'الصقور' }, { id: 'amber' as const, name: 'النشامى' }] as const,
  length: 'quick' as const,
  selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] } as const,
  seed: 77,
};

function mainAttemptState() {
  let match = createMatch(engineInput);
  match = transition(transition(transition(match, { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' }), { type: 'REVEAL_FIRST_CLUE' });
  const opener = match.auction.turnTeamId;
  match = transition(match, { type: 'PLACE_BID', teamId: opener, clues: 3 });
  match = transition(match, { type: 'PASS', teamId: opener === 'blue' ? 'amber' : 'blue' });
  match = transition(match, { type: 'REVEAL_EARNED_CLUES' });
  match = transition(match, { type: 'START_ATTEMPT' });
  return transition(match, { type: 'TICK', seconds: 12 });
}

async function openSavedMatch(page: Page, match: MatchState) {
  await page.addInitScript((saved) => localStorage.setItem('ajeebha.match.v1', JSON.stringify(saved)), match);
  await page.goto('/match');
  if (await page.getByText('المباراة موقفة').isVisible()) await page.getByRole('button', { name: 'نكمل', exact: true }).click();
}

async function setupMatch(page: Page, length: 'سريعة' | 'وسط' | 'طويلة') {
  await page.goto('/setup');
  await page.getByLabel(/الفريق الأول/).fill('الصقور');
  await page.getByLabel(/الفريق الثاني/).fill('النشامى');
  await page.getByText(length, { exact: true }).click();
  await page.getByRole('button', { name: 'اختاروا فئاتكم' }).click();
  const picks = length === 'سريعة' ? 6 : length === 'وسط' ? 8 : 10;
  for (let index = 0; index < picks; index += 1) await page.locator('.category-grid button:not(:disabled)').first().click();
  await page.getByRole('button', { name: 'جهزتوا؟ يلا نبدأ' }).click();
  await expect(page).toHaveURL(/\/match$/);
}

async function solveCurrentRound(page: Page, bid = 5) {
  await page.getByRole('button', { name: 'ابدأ الجولة' }).click();
  await page.getByRole('button', { name: 'شوفوا أول دليل' }).click();
  await page.getByRole('button', { name: 'ابدأوا المزايدة' }).click();
  await page.locator('.bid-controls button').nth(5 - bid).click();
  await page.getByRole('button', { name: 'خذوها' }).click();
  await page.getByRole('button', { name: 'اكشفوا الأدلة' }).click();
  await page.getByRole('button', { name: 'وقتكم بدأ' }).click();
  const targetId = await page.evaluate(() => JSON.parse(localStorage.getItem('ajeebha.match.v1')!).round.schedule.targetId as string);
  const target = targets.find((item) => item.id === targetId)!;
  await page.getByLabel('اكتبوا نفس اللي قاله الكابتن').fill(target.primaryAnswer);
  await page.getByRole('button', { name: 'ثبتوا إجابتكم' }).click();
  await expect(page.getByText(target.primaryAnswer, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'احتساب النقاط' }).click();
  await page.getByRole('button', { name: 'ملخص الجولة' }).click();
}

for (const [length, rounds] of [['سريعة', 6], ['وسط', 8], ['طويلة', 10]] as const) {
  test(`complete ${length} match`, async ({ page }) => {
    await setupMatch(page, length);
    for (let index = 0; index < rounds; index += 1) {
      await solveCurrentRound(page, index === 0 ? 1 : 5);
      await page.getByRole('button', { name: index === rounds - 1 ? 'شوفوا النتيجة' : 'الجولة اللي بعدها' }).click();
    }
    await expect(page.getByText('الفوز لكم')).toBeVisible();
    await expect(page.getByRole('button', { name: 'تلعبون وحدة ثانية؟' })).toBeVisible();
  });
}

test('refresh during auction restores safely paused', async ({ page }) => {
  await setupMatch(page, 'سريعة');
  await page.getByRole('button', { name: 'ابدأ الجولة' }).click();
  await page.getByRole('button', { name: 'شوفوا أول دليل' }).click();
  await page.getByRole('button', { name: 'ابدأوا المزايدة' }).click();
  await page.reload();
  await expect(page.getByText('المباراة موقفة')).toBeVisible();
  await page.getByRole('button', { name: 'نكمل', exact: true }).click();
  await expect(page.getByText('المزايدة الآن')).toBeVisible();
});

test('landing and setup pass automated accessibility checks', async ({ page }) => {
  await page.goto('/');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto('/setup');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('mute and fullscreen controls are present and old routes redirect', async ({ page }) => {
  await setupMatch(page, 'سريعة');
  await expect(page.getByRole('button', { name: /اكتم الصوت/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'تكبير الشاشة' })).toBeVisible();
  await page.goto('/hotel');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'كم دليل تحتاج عشان تجيبها؟' })).toBeVisible();
});

test('correct cut wins the full round and reveals only after validation', async ({ page }) => {
  const match = mainAttemptState();
  const cutter = match.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
  const target = targets.find((item) => item.id === match.round.schedule.targetId)!;
  await openSavedMatch(page, match);
  await page.getByRole('button', { name: new RegExp(`اقطع.*${match.teams[cutter].name}`) }).click();
  await page.getByLabel('اكتبوا نفس اللي قاله الكابتن').fill(target.primaryAnswer);
  await page.getByRole('button', { name: 'ثبتوا إجابتكم' }).click();
  await expect(page.getByText('خطفوها منكم!')).toBeVisible();
  await expect(page.getByText(target.primaryAnswer, { exact: true })).toBeVisible();
});

test('failed cut resumes main attempt, blocks steal, and can be manually corrected', async ({ page }) => {
  const match = mainAttemptState();
  const cutter = match.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
  await openSavedMatch(page, match);
  await page.getByRole('button', { name: new RegExp(`اقطع.*${match.teams[cutter].name}`) }).click();
  await page.getByLabel('اكتبوا نفس اللي قاله الكابتن').fill('جواب مختلف');
  await page.getByRole('button', { name: 'ثبتوا إجابتكم' }).click();
  await expect(page.getByText('وقتكم بدأ')).toBeVisible();
  await page.getByLabel('اكتبوا نفس اللي قاله الكابتن').fill('جواب مختلف ثاني');
  await page.getByRole('button', { name: 'ثبتوا إجابتكم' }).click();
  await page.getByRole('button', { name: 'ابدأ الخطف' }).click();
  await expect(page.getByText('ما جابها أحد')).toBeVisible();
  await page.getByRole('button', { name: 'احتساب النقاط' }).click();
  await page.getByRole('button', { name: 'ملخص الجولة' }).click();
  await page.getByRole('button', { name: 'احتساب يدوي للقطع' }).click();
  await expect(page.locator('.recap-score').getByText('٣', { exact: true })).toBeVisible();
});

test('tied match enters a visible fair tie-break coin flow', async ({ page }) => {
  const base = createMatch(engineInput);
  const last = base.schedule.at(-1)!;
  const tied: MatchState = {
    ...base,
    roundIndex: base.schedule.length - 1,
    phase: 'recap',
    round: { schedule: last, value: 1, revealedClues: 5, timerRemaining: 0, timerElapsed: 0, scoreDelta: { blue: 0, amber: 0 }, resolution: 'none' },
  };
  await openSavedMatch(page, tied);
  await page.getByRole('button', { name: 'شوفوا النتيجة' }).click();
  await expect(page.getByText('قرعة عادلة للمزايدة')).toBeVisible();
  await page.getByRole('button', { name: 'شوفوا الفئة' }).click();
  await expect(page.getByText('كسر التعادل · القطع مقفل')).toBeVisible();
});
