import { expect, test } from '@playwright/test';
import {
  currentTarget, enterAjeebha, expectNoSecretsVisible, expectPhase, gotoSeededMatch, labels, lockBid,
  lockBothAnswers, makeSeededMatch, markJudgment, openAuction, playRound, prepareHint,
  savedMatch, scores, setupMatchViaUi, startNormalAnswers,
} from './helpers';

const browserErrors = new WeakMap<object, string[]>();

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  browserErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
});

test.afterEach(async ({ page }) => {
  expect(browserErrors.get(page) ?? [], 'unexpected browser/runtime errors').toEqual([]);
});

test('V4 setup offers only answer-safe abilities and remains keyboard reachable', async ({ page }) => {
  await page.goto('/setup');
  const body = page.locator('body');
  await expect(body).toContainText('الأولوية لنا');
  await expect(body).toContainText('تلميح زيادة');
  await expect(body).toContainText('غيّر الهدف');
  await expect(body).toContainText('دبل النقاط');
  await expect(body).not.toContainText('راجع جوابك');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByLabel(/الفريق الأول/).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel(/الفريق الثاني/)).toBeFocused();
  await page.getByRole('radio', { name: /سريعة/ }).check();
  await expect(page.getByRole('radio', { name: /سريعة/ })).toBeChecked();
});

test('merged round intro and auction never expose answer-bearing content', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  const target = await currentTarget(page);
  await expect(page.getByRole('heading', { name: target.categoryId === 'saudi' ? /السعودية/ : /.*/ })).toBeVisible();
  await expectNoSecretsVisible(page, target);
  await openAuction(page);
  await expectNoSecretsVisible(page, target);
  await expect(page.getByText('تواصلون المزاد أم تنسحبون؟')).not.toBeVisible();
  await page.locator('[data-bid="3"]').click();
  await expect(page.getByText('تواصلون المزاد أم تنسحبون؟')).toBeVisible();
});

test('PWA update stays waiting during a match and activates only after results', async ({ page }) => {
  await page.addInitScript(() => {
    const messages: Array<{ channel: string; message: unknown }> = [];
    const active = { postMessage: (message: unknown) => messages.push({ channel: 'active', message }) };
    const waiting = { postMessage: (message: unknown) => messages.push({ channel: 'waiting', message }) };
    Object.defineProperty(window, '__ajeebhaSwMessages', { configurable: true, value: messages });
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: active,
        ready: Promise.resolve({ active }),
        getRegistration: async () => ({ active, waiting }),
        register: async () => ({ active, waiting }),
      },
    });
  });
  await page.goto('/');

  const activeMatch = makeSeededMatch();
  await gotoSeededMatch(page, activeMatch);
  await expect.poll(() => page.evaluate(() => (
    (window as unknown as { __ajeebhaSwMessages: Array<{ message: { type?: string } }> }).__ajeebhaSwMessages
      .some((entry) => entry.message.type === 'SET_MATCH_ASSETS')
  ))).toBe(true);
  expect(await page.evaluate(() => (
    (window as unknown as { __ajeebhaSwMessages: Array<{ message: { type?: string } }> }).__ajeebhaSwMessages
      .some((entry) => entry.message.type === 'ACTIVATE_UPDATE')
  ))).toBe(false);

  await gotoSeededMatch(page, { ...activeMatch, phase: 'results' });
  await expect.poll(() => page.evaluate(() => (
    (window as unknown as { __ajeebhaSwMessages: Array<{ message: { type?: string } }> }).__ajeebhaSwMessages
      .map((entry) => entry.message.type)
  ))).toEqual(expect.arrayContaining(['MATCH_ENDED', 'ACTIVATE_UPDATE']));
});

test('hint preparation supports a manual fallback and enters 30-second spoken gameplay without an input', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await openAuction(page); await lockBid(page, 2);
  const originalTarget = (await savedMatch(page)).round.schedule.targetId;
  await prepareHint(page, true);
  const recovered = await savedMatch(page);
  expect(recovered.round.timerRemaining).toBe(30);
  expect(recovered.round.revealedClues).toBe(1);
  expect(recovered.round.schedule.targetId !== originalTarget || recovered.round.fallbackLog.length > 0).toBe(true);
  await expect(page.getByRole('button', { name: labels.answerNow })).toBeVisible();
  await expect(page.locator('input')).not.toHaveAttribute('name', 'captain-answer');
});

test.describe('normal spoken judgment matrix', () => {
  const cases = [
    { first: true, second: false, deltas: [3, 0] },
    { first: false, second: true, deltas: [0, 3] },
    { first: true, second: true, deltas: [3, 0] },
    { first: false, second: false, deltas: [-1, 0] },
  ] as const;
  for (const scenario of cases) test(`first=${scenario.first} second=${scenario.second}`, async ({ page }) => {
    await gotoSeededMatch(page, makeSeededMatch());
    await playRound(page, { bid: 3, firstCorrect: scenario.first, secondCorrect: scenario.second });
    const match = await savedMatch(page);
    const flow = match.round.answerFlow!;
    expect(match.round.scoreDelta[flow.firstTeamId]).toBe(scenario.deltas[0]);
    expect(match.round.scoreDelta[flow.secondTeamId]).toBe(scenario.deltas[1]);
    await expect(page.getByText('الإجابة الصحيحة')).toBeVisible();
  });
});

test('Ajeebha success and failure use the full locked value and challenger risk matrix', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await openAuction(page); await lockBid(page, 3); await prepareHint(page);
  await enterAjeebha(page); await lockBothAnswers(page); await markJudgment(page, true, false);
  let match = await savedMatch(page);
  let flow = match.round.answerFlow!;
  expect(match.round.scoreDelta[flow.firstTeamId]).toBe(3);
  expect(match.round.scoreDelta[flow.secondTeamId]).toBe(0);

  await page.getByRole('button', { name: labels.nextRound }).click();
  await openAuction(page); await lockBid(page, 3); await prepareHint(page);
  await enterAjeebha(page); await lockBothAnswers(page); await markJudgment(page, false, true);
  match = await savedMatch(page); flow = match.round.answerFlow!;
  expect(match.round.scoreDelta[flow.firstTeamId]).toBe(-1);
  expect(match.round.scoreDelta[flow.secondTeamId]).toBe(3);
});

test('Ajeebha both-correct preserves first-speaker priority and both-wrong penalizes only challenger', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await playRound(page, { bid: 2, ajeebha: true, firstCorrect: true, secondCorrect: true });
  let match = await savedMatch(page); let flow = match.round.answerFlow!;
  expect(match.round.scoreDelta[flow.firstTeamId]).toBe(4);
  expect(match.round.scoreDelta[flow.secondTeamId]).toBe(0);
  await page.getByRole('button', { name: labels.nextRound }).click();
  await playRound(page, { bid: 2, ajeebha: true, firstCorrect: false, secondCorrect: false });
  match = await savedMatch(page); flow = match.round.answerFlow!;
  expect(match.round.scoreDelta[flow.firstTeamId]).toBe(-1);
  expect(match.round.scoreDelta[flow.secondTeamId]).toBe(0);
});

test('دبل النقاط is legal immediately before either commitment and applies exact +2/-1 semantics', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch({ abilities: {
    blue: ['riskBonus', 'lockCut'], amber: ['riskBonus', 'lockCut'],
  } }));
  await openAuction(page); await lockBid(page, 2); await prepareHint(page); await startNormalAnswers(page);
  const first = (await savedMatch(page)).round.answerFlow!.firstTeamId;
  await page.getByRole('button', { name: /دبل النقاط/ }).click();
  await lockBothAnswers(page); await markJudgment(page, true, false);
  expect((await savedMatch(page)).round.scoreDelta[first]).toBe(6);

  await gotoSeededMatch(page, makeSeededMatch({ abilities: {
    blue: ['riskBonus', 'lockCut'], amber: ['riskBonus', 'lockCut'],
  }, seed: 112359 }));
  await openAuction(page); await lockBid(page, 2); await prepareHint(page); await startNormalAnswers(page);
  await page.getByRole('button', { name: labels.lockFirst }).click();
  const second = (await savedMatch(page)).round.answerFlow!.secondTeamId;
  await page.getByRole('button', { name: /دبل النقاط/ }).click();
  await page.getByRole('button', { name: labels.lockSecond }).click();
  await markJudgment(page, false, false);
  expect((await savedMatch(page)).round.scoreDelta[second]).toBe(-1);
});

test('الأولوية لنا skips one decision window and تلميح زيادة passes through the next one', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch({ abilities: {
    blue: ['lockCut', 'revealNext'], amber: ['lockCut', 'revealNext'],
  } }));
  await openAuction(page); await lockBid(page, 2); await prepareHint(page);
  await page.getByRole('button', { name: /الأولوية لنا/ }).click();
  await page.getByRole('button', { name: labels.requestHint }).click();
  await expectPhase(page, 'mainAttempt');
  expect((await savedMatch(page)).round.revealedClues).toBe(2);

  const active = (await savedMatch(page)).round.attemptTeamId!;
  await page.getByRole('button', { name: /تلميح زيادة/ }).click();
  await expectPhase(page, 'ajeebhaWindow');
  const before = (await savedMatch(page)).round.value;
  await page.getByRole('button', { name: labels.allowHint }).click();
  await expectPhase(page, 'mainAttempt');
  const after = await savedMatch(page);
  expect(after.round.value).toBe(Math.max(1, before));
  expect(after.metrics.abilities[active].revealNext).toBe(1);
});

test('غيّر الهدف is available only on round intro and discards the original target', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch({ abilities: {
    blue: ['replaceTarget', 'lockCut'], amber: ['replaceTarget', 'lockCut'],
  } }));
  const original = (await savedMatch(page)).round.schedule.targetId;
  await page.getByRole('button', { name: /غيّر الهدف/ }).click();
  const replaced = await savedMatch(page);
  expect(replaced.round.schedule.targetId).not.toBe(original);
  expect(replaced.excludedTargetIds).toContain(original);
  await page.getByRole('button', { name: labels.openAuction }).click();
  await expect(page.getByRole('button', { name: /غيّر الهدف/ })).toHaveCount(0);
});

test('refresh safely pauses and resumes both commitment and host-judgment boundaries', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await openAuction(page); await lockBid(page, 2); await prepareHint(page); await startNormalAnswers(page);
  await page.getByRole('button', { name: labels.lockFirst }).click();
  await page.reload();
  await expectPhase(page, 'paused');
  await page.getByRole('button', { name: 'نكمل', exact: true }).click();
  await expectPhase(page, 'spokenAnswerSecond');
  await page.getByRole('button', { name: labels.lockSecond }).click();
  await page.reload();
  await expectPhase(page, 'paused');
  await page.getByRole('button', { name: 'نكمل', exact: true }).click();
  await expectPhase(page, 'hostJudgment');
  await expect(page.getByText('الحكم عند المنظّم')).toBeVisible();
});

test('pause, host correction, undo, redo, restart, and recovery remain deterministic', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await openAuction(page); await lockBid(page, 2); await prepareHint(page);
  await page.locator('details.game-menu > summary').click();
  await expectPhase(page, 'paused');
  await page.locator('details.game-menu').getByRole('button', { name: 'نكمل', exact: true }).click();
  await expectPhase(page, 'mainAttempt');

  await page.getByRole('button', { name: /إضافة نقطة/ }).first().click();
  const adjusted = await scores(page);
  await page.getByRole('button', { name: 'تراجع', exact: true }).click();
  expect(await scores(page)).not.toEqual(adjusted);
  await page.getByRole('button', { name: 'إعادة', exact: true }).click();
  expect(await scores(page)).toEqual(adjusted);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'إعادة الجولة', exact: true }).click();
  await expectPhase(page, 'roundIntro');
});

test('negative scoring and sudden-death tie-break complete through the visible flow', async ({ page }) => {
  await gotoSeededMatch(page, makeSeededMatch());
  await playRound(page, { bid: 3, firstCorrect: false, secondCorrect: false });
  const negative = await savedMatch(page);
  expect(Math.min(negative.teams.blue.score, negative.teams.amber.score)).toBe(-1);

  const tiedEnd = {
    ...negative, roundIndex: negative.schedule.length - 1,
    teams: { blue: { ...negative.teams.blue, score: 0 }, amber: { ...negative.teams.amber, score: 0 } },
  };
  await gotoSeededMatch(page, tiedEnd);
  await page.getByRole('button', { name: labels.finalResult }).click();
  await expectPhase(page, 'roundIntro');
  expect((await savedMatch(page)).tieBreak).toBe(true);
  await playRound(page, { bid: 1, firstCorrect: true, secondCorrect: false });
  await page.getByRole('button', { name: labels.finalResult }).click();
  await expectPhase(page, 'results');
});

for (const [length, rounds] of [['quick', 6], ['standard', 8], ['long', 10]] as const) {
  test(`complete V4 ${rounds}-round match`, async ({ page }) => {
    await gotoSeededMatch(page, makeSeededMatch({ length, seed: 9000 + rounds }));
    for (let index = 0; index < rounds; index += 1) {
      await openAuction(page); await lockBid(page, 1); await prepareHint(page); await startNormalAnswers(page);
      const flow = (await savedMatch(page)).round.answerFlow!;
      await lockBothAnswers(page);
      await markJudgment(page, flow.firstTeamId === 'blue', flow.secondTeamId === 'blue');
      await page.getByRole('button', { name: index === rounds - 1 ? labels.finalResult : labels.nextRound }).click();
    }
    await expectPhase(page, 'results');
    await expect(page.getByTestId('final-winner')).toBeVisible();
  });
}

test('results support replay with the same setup and starting a genuinely new match', async ({ page }) => {
  const result = { ...makeSeededMatch(), phase: 'results' as const };
  await gotoSeededMatch(page, result);
  await page.getByRole('button', { name: labels.sameSetup }).click();
  await expectPhase(page, 'roundIntro');
  const replay = await savedMatch(page);
  expect(replay.roundIndex).toBe(0);

  const newResult = { ...replay, phase: 'results' as const };
  await gotoSeededMatch(page, newResult);
  await page.getByRole('button', { name: labels.newMatch }).click();
  await expect(page).toHaveURL(/\/setup$/);
});

test('UI setup still creates a playable six-round V4 match', async ({ page }) => {
  await setupMatchViaUi(page, 'سريعة');
  const match = await savedMatch(page);
  expect(match.version).toBe(4);
  expect(match.schedule).toHaveLength(6);
  await expect(page.getByRole('button', { name: labels.openAuction })).toBeVisible();
});
