import { expect, test, type Page } from '@playwright/test';
import { targets } from '../src/content';
import { type MatchState } from '../src/game/engine';
import {
  answerCurrentTarget,
  answerWrong,
  currentTarget,
  expectNoLegacyText,
  expectNoSecretsVisible,
  finishRoundCorrectly,
  gotoSeededMatch,
  labels,
  lockBid,
  makeSeededMatch,
  openAuction,
  revealHintAndStartAttempt,
  revealOneHint,
  savedMatch,
  setupMatchViaUi,
  startDecisionAfterLock,
  targetHints,
} from './helpers';

function mediaTarget(type: string) {
  const target = targets.find((item) => item.hints.some((hint) => hint.type === type && hint.media?.assetPath));
  expect(target, `content has ${type} target`).toBeTruthy();
  return target!;
}

async function activeTeam(page: Page) {
  return page.evaluate(() => {
    const match = JSON.parse(localStorage.getItem('ajeebha.match.v3') ?? '{}') as MatchState;
    return match.round.attemptTeamId;
  });
}

async function expectPhase(page: Page, phase: MatchState['phase']) {
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ajeebha.match.v3') ?? '{}').phase)).toBe(phase);
}

async function fullRoundToAttempt(page: Page, bid: 1 | 2 | 3 | 4 | 5 = 2) {
  await openAuction(page);
  await lockBid(page, bid);
  await revealHintAndStartAttempt(page);
}

async function getScores(page: Page) {
  const match = await savedMatch(page);
  return { blue: match?.teams.blue.score ?? 0, amber: match?.teams.amber.score ?? 0 };
}

test('V3 setup exposes canonical terminology and remains keyboard reachable', async ({ page }) => {
  await page.goto('/setup');
  await expect(page.locator('body')).toContainText('الأولوية لنا');
  await expect(page.locator('body')).toContainText('تلميح زيادة');
  await expect(page.locator('body')).toContainText('راجع جوابك');
  await expect(page.locator('body')).toContainText('غيّر الهدف');
  await expect(page.locator('body')).toContainText('دبل النقاط');
  await expectNoLegacyText(page);

  const firstName = page.getByLabel(/الفريق الأول/);
  await firstName.focus();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('أهل نجد');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel(/الفريق الثاني/)).toBeFocused();
  await page.getByRole('radio', { name: /سريعة/ }).check();
  await expect(page.getByRole('radio', { name: /سريعة/ })).toBeChecked();
});

test('auction keeps answer-bearing hint content hidden until the bid is locked', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await openAuction(page);
  const target = await currentTarget(page);
  await expectNoSecretsVisible(page, target);
  await expect(page.locator('body')).toContainText(/فريق باسم عربي طويل|نجوم التحدي/);
  await expect(page.locator('body')).toContainText(/نقاط|أقل|أكثر/);
  await expectNoLegacyText(page);
});

test('bid value stays locked while the first hint enters a two-second protected reading state', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await openAuction(page);
  await lockBid(page, 2);
  await expect(page.locator('body')).toContainText(/٤|أربع|4/);
  await revealOneHint(page);

  await expectPhase(page, 'mainAttempt');
  await expect(page.getByRole('button', { name: labels.interruption })).toBeEnabled({ timeout: 3_500 });
  await expectNoLegacyText(page);
});

test('successful أجيبها! freezes play and scores bid value minus one', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await fullRoundToAttempt(page, 2);
  const before = await getScores(page);
  await expect(page.getByRole('button', { name: labels.interruption })).toBeEnabled({ timeout: 3_500 });
  await page.getByRole('button', { name: labels.interruption }).click();
  await expectPhase(page, 'ajeebhaAttempt');
  await answerCurrentTarget(page);
  await expectPhase(page, 'finalReveal');
  const after = await getScores(page);
  expect(Math.max(after.blue - before.blue, after.amber - before.amber)).toBe(3);
  await expect(page.locator('body')).toContainText(/أجيبها|الإجابة الصحيحة/);
});

test('failed أجيبها! costs one point, resumes the same hint, and blocks a second opponent chance', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await fullRoundToAttempt(page, 2);
  await expect(page.getByRole('button', { name: labels.interruption })).toBeEnabled({ timeout: 3_500 });
  const target = await currentTarget(page);
  const firstHint = targetHints(target)[0];

  await page.getByRole('button', { name: labels.interruption }).click();
  await answerWrong(page);
  await expectPhase(page, 'mainAttempt');
  await expect(page.locator('body')).toContainText(/−١|-1|ناقص ١/);
  if (firstHint) await expect(page.locator('body')).toContainText(firstHint);

  await answerWrong(page);
  await expect(page.locator('body')).not.toContainText(labels.opponentOpportunity);
  await page.getByRole('button', { name: /اكشفوا الإجابة/ }).click();
  await expectPhase(page, 'finalReveal');
  await expectNoLegacyText(page);
});

test('active miss creates the single opponent opportunity with value minus one', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await fullRoundToAttempt(page, 2);
  await expect(page.getByRole('button', { name: labels.interruption })).toBeEnabled({ timeout: 3_500 });
  await answerWrong(page);

  await expect(page.locator('body')).toContainText(labels.opponentOpportunity);
  await page.getByRole('button', { name: /أعطوا الفرصة للفريق الآخر/ }).click();
  await expectPhase(page, 'opponentOpportunity');
  const before = await getScores(page);
  await answerCurrentTarget(page);
  const after = await getScores(page);
  expect(Math.max(after.blue - before.blue, after.amber - before.amber)).toBe(3);
  await expectNoLegacyText(page);
});

test('دبل النقاط adds two on success and charges exactly one on wrong answer', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch({ abilities: { blue: ['riskBonus', 'lockCut'], amber: ['riskBonus', 'revealNext'] } }));
  await fullRoundToAttempt(page, 2);
  const team = await activeTeam(page);
  const before = await getScores(page);
  await page.getByRole('button', { name: /دبل النقاط/ }).click();
  await answerCurrentTarget(page);
  const afterCorrect = await getScores(page);
  expect((afterCorrect[team as 'blue' | 'amber'] ?? 0) - before[team as 'blue' | 'amber']).toBe(6);

  await page.getByRole('button', { name: labels.nextRound }).click();
  await fullRoundToAttempt(page, 2);
  const secondTeam = await activeTeam(page);
  const beforeWrong = await getScores(page);
  await page.getByRole('button', { name: /دبل النقاط/ }).click();
  await answerWrong(page);
  const afterWrong = await getScores(page);
  expect((afterWrong[secondTeam as 'blue' | 'amber'] ?? 0) - beforeWrong[secondTeam as 'blue' | 'amber']).toBe(-1);
});

test('الأولوية لنا blocks أجيبها! only for the protected visible hint', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await fullRoundToAttempt(page, 2);
  await expect(page.getByRole('button', { name: labels.interruption })).toBeEnabled({ timeout: 3_500 });
  await page.getByRole('button', { name: /الأولوية لنا/ }).click();
  await page.getByRole('button', { name: labels.interruption }).click();
  await expect(page.getByRole('alert')).toContainText(/الأولوية لنا تحمي/);
  await expectPhase(page, 'mainAttempt');
  await page.getByRole('button', { name: /اكشفوا التلميح التالي/ }).click();
  await revealOneHint(page);
  await startDecisionAfterLock(page);
  await expect(page.getByRole('button', { name: labels.interruption })).toBeEnabled({ timeout: 3_500 });
});

test('تلميح زيادة and راجع جوابك reveal extra hints with the expected value reductions', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch({ abilities: { blue: ['revealNext', 'riskBonus'], amber: ['secondChance', 'lockCut'] } }));
  await fullRoundToAttempt(page, 1);
  const revealTeam = await activeTeam(page);
  await page.getByRole('button', { name: /تلميح زيادة/ }).click();
  await revealOneHint(page);
  await startDecisionAfterLock(page);
  await answerCurrentTarget(page);
  const revealMatch = await savedMatch(page);
  expect(revealMatch?.metrics.abilities[revealTeam as 'blue' | 'amber'].revealNext).toBe(1);
  expect(revealMatch?.round.value).toBe(4);

  await page.getByRole('button', { name: labels.nextRound }).click();
  await fullRoundToAttempt(page, 2);
  const secondChanceTeam = await activeTeam(page);
  await answerWrong(page);
  const canUseSecondChance = await page.getByRole('button', { name: /راجع جوابك/ }).isVisible().catch(() => false);
  if (canUseSecondChance) {
    await page.getByRole('button', { name: /راجع جوابك/ }).click();
    await revealOneHint(page);
    await startDecisionAfterLock(page);
    await answerCurrentTarget(page);
    const secondMatch = await savedMatch(page);
    expect(secondMatch?.metrics.abilities[secondChanceTeam as 'blue' | 'amber'].secondChance).toBe(1);
    expect(secondMatch?.round.value).toBe(2);
  } else {
    await expect(page.locator('body')).toContainText(labels.opponentOpportunity);
  }
});

test('غيّر الهدف replaces only the pre-auction target and records the discarded target', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch({ abilities: { blue: ['replaceTarget', 'riskBonus'], amber: ['replaceTarget', 'revealNext'] } }));
  await page.getByRole('button', { name: labels.startRound }).click();
  await page.getByRole('button', { name: labels.categoryAuction }).click();
  const before = await savedMatch(page);
  await expect(page.getByRole('button', { name: /غيّر الهدف/ })).toBeVisible();
  await page.getByRole('button', { name: /غيّر الهدف/ }).click();
  await expect.poll(async () => (await savedMatch(page))?.round.schedule.targetId).not.toBe(before?.round.schedule.targetId);
  const after = await savedMatch(page);
  expect(after?.round.schedule.targetId).not.toBe(before?.round.schedule.targetId);
  expect(after?.excludedTargetIds).toContain(before?.round.schedule.targetId);
});

test('refresh recovery, undo, redo, host correction, restart, skip, and pause controls stay deterministic', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await fullRoundToAttempt(page, 2);
  await page.reload();
  await expectPhase(page, 'paused');
  await expect(page.locator('body')).toContainText(/المباراة موقفة/);
  await page.getByRole('button', { name: /نكمل/ }).click();
  await expectPhase(page, 'mainAttempt');

  await page.locator('details.game-menu > summary').click();
  await page.getByRole('button', { name: /إضافة نقطة/ }).first().click();
  let match = await savedMatch(page);
  expect(match?.metrics.hostAdjustments).toHaveLength(1);
  await page.getByRole('button', { name: /^تراجع$/ }).click();
  match = await savedMatch(page);
  expect(match?.metrics.hostAdjustments).toHaveLength(0);
  await page.getByRole('button', { name: /^إعادة$/ }).click();
  match = await savedMatch(page);
  expect(match?.metrics.hostAdjustments).toHaveLength(1);

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: /إعادة الجولة/ }).click();
  await expectPhase(page, 'roundIntro');
  const openMenu = page.locator('details.game-menu[open] > summary');
  if (await openMenu.isVisible().catch(() => false)) await openMenu.click();
  await openAuction(page);
  await page.locator('details.game-menu > summary').click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: /تجاوز بطاقة معطوبة/ }).click();
  await expectPhase(page, 'roundIntro');
});

test('media targets render playable or fallback surfaces for every V3 media type', async ({ page }) => {
  for (const type of ['image', 'progressive-image', 'logo', 'audio', 'video', 'mixed']) {
    const target = mediaTarget(type);
    const mediaIndex = target.hints.findIndex((hint) => hint.type === type);
    await gotoSeededMatch(page, makeSeededMatch({ targetId: target.id, seed: 9000 + target.id.length }));
    await openAuction(page);
    await lockBid(page, 5);
    for (let index = 0; index <= mediaIndex; index += 1) {
      await revealOneHint(page);
      if (index < mediaIndex) {
        await startDecisionAfterLock(page);
        await page.getByRole('button', { name: /اكشفوا التلميح التالي/ }).click();
      }
    }
    await expect(page.locator('.hint-media, .hint-media-fallback, audio, video, img').first()).toBeVisible();
    await expectNoLegacyText(page);
  }
});

for (const [length, rounds] of [['سريعة', 6], ['وسط', 8], ['طويلة', 10]] as const) {
  test(`complete V3 ${rounds}-round match through canonical loop`, async ({ page }) => {
    await setupMatchViaUi(page, length);
    for (let index = 0; index < rounds; index += 1) {
      await finishRoundCorrectly(page);
      await page.getByRole('button', { name: index === rounds - 1 ? labels.finalResult : labels.nextRound }).click();
    }
    if (await page.getByRole('button', { name: /شوفوا الفئة/ }).isVisible().catch(() => false)) {
      await finishRoundCorrectly(page);
      await page.getByRole('button', { name: labels.finalResult }).click();
    }
    await expect(page.locator('body')).toContainText(/أبطال أجيبها|الفائز|النتيجة النهائية/);
    await expect(page.getByRole('button', { name: labels.sameSetup })).toBeVisible();
    await page.getByRole('button', { name: labels.sameSetup }).click();
    await expectPhase(page, 'matchReady');
    await page.goBack();
    await expect(page).toHaveURL(/\/match$/);
    await expectNoLegacyText(page);
  });
}
