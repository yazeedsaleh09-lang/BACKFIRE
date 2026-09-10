import { expect, test, type Page } from '@playwright/test';
import {
  expectNoAnswerLeak, expectPhase, labels, lowerBidTo, mediaTarget, playWholeMatch, resumeIfPaused, savedMatch, seedMatch,
  setupViaUi, stateAt, storageKeys, targetOf, textOnlyTarget,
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

/** يمر بجولة كاملة من المزاد إلى النتيجة عبر الواجهة. */
async function playRoundViaUi(page: Page, options: { bid?: number; winner?: 'first' | 'nobody' } = {}) {
  const bid = options.bid ?? 3;
  await page.getByRole('button', { name: labels.openAuction }).click();
  await expectPhase(page, 'auction');

  await lowerBidTo(page, bid);
  await page.getByRole('button', { name: labels.withdraw }).click();
  /* بعد قفل الرهان يصل التلميح الأول وحده: لا صفحة تحضير ولا نقرة. */
  await expectPhase(page, 'mainAttempt');
  await expect(page.getByRole('button', { name: 'نبدأ التلميح' })).toHaveCount(0);

  await page.getByRole('button', { name: labels.answerNow }).click();
  await expectPhase(page, 'spokenAnswerFirst');
  await page.getByRole('button', { name: labels.commit }).click();
  await expectPhase(page, 'spokenAnswerSecond');
  await page.getByRole('button', { name: labels.commit }).click();
  await expectPhase(page, 'hostJudgment');

  const match = await savedMatch(page);
  const first = match.round.answerFlow!.firstTeamId;
  const name = options.winner === 'nobody' ? labels.nobody : match.teams[first].name;
  /* اختيار واحد يُطبَّق فورًا؛ لا زر «ثبّت الحكم». */
  await page.getByRole('button', { name, exact: true }).click();
  await expectPhase(page, 'roundResult');
  await expect(page.getByRole('button', { name: 'ثبّت الحكم' })).toHaveCount(0);
}

test('زائر جديد يجهز مباراة ٦ جولات ويكملها حتى النتيجة', async ({ page }) => {
  test.setTimeout(180_000);
  await setupViaUi(page, '٦');

  for (let round = 0; round < 6; round += 1) {
    await playRoundViaUi(page, { bid: 3, winner: round % 2 === 0 ? 'first' : 'nobody' });
    const label = round === 5 ? labels.lastRound : labels.nextRound;
    await page.getByRole('button', { name: label }).click();
  }

  await expect(page).toHaveURL(/\/(results|match)$/);
  await expect(page.locator('.sides')).toBeVisible();
});

test('٨ و١٠ جولات يبنيان جدولًا مكتملًا', async ({ page }) => {
  for (const length of ['standard', 'long'] as const) {
    const match = stateAt('roundIntro', { length });
    await seedMatch(page, match);
    const saved = await savedMatch(page);
    expect(saved.schedule.length).toBe(length === 'standard' ? 8 : 10);
    expect(new Set(saved.schedule.map((round) => round.targetId)).size).toBe(saved.schedule.length);
  }
});

test('المزاد ينزل من ٥ إلى ١ ويقفل القيمة من المحرك', async ({ page }) => {
  await seedMatch(page, stateAt('auction'));
  await lowerBidTo(page, 1);
  /* عندH=1 لا يوجد رقم أقل ولا زر رهان، والانسحاب هو المخرج الوحيد. */
  await expect(page.locator('.bidPaper .chip')).toHaveCount(0);
  await page.getByRole('button', { name: labels.withdraw }).click();
  const match = await savedMatch(page);
  expect(match.round.bid).toBe(1);
  expect(match.round.value).toBe(5);
});

test('أجيبها تفتح للفريق الآخر وتنتقل لإجابته أولًا', async ({ page }) => {
  const challengeState = stateAt('ajeebhaWindow', { bid: 3 });
  await seedMatch(page, challengeState);
  const challenger = challengeState.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
  await page.getByRole('button', { name: labels.ajeebha, exact: true }).click();
  await expectPhase(page, 'spokenAnswerFirst');
  const match = await savedMatch(page);
  expect(match.round.answerFlow?.firstTeamId).toBe(challenger);
  expect(match.round.ajeebhaUsed).toBe(true);
});

test('التحكيم يعطي ثلاثة خيارات فقط ويحسب النقاط مرة واحدة عند الاختيار', async ({ page }) => {
  const judgment = stateAt('hostJudgment', { bid: 3 });
  await seedMatch(page, judgment);
  await expect(page.locator('.judge')).toHaveCount(3);
  await expect(page.getByText('الفريقين صح')).toHaveCount(0);
  await expect(page.getByText('الفريقين غلط')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'ثبّت الحكم' })).toHaveCount(0);

  const before = await savedMatch(page);
  const first = before.round.answerFlow!.firstTeamId;
  await page.getByRole('button', { name: before.teams[first].name, exact: true }).click();
  await expectPhase(page, 'roundResult');
  const after = await savedMatch(page);
  expect(after.teams[first].score).toBe(before.round.value);
  await expect(page.getByRole('heading', { name: 'جبتوها!' })).toBeVisible();
});

test('إعادة التحميل أثناء تحميل التلميح الأول لا تعلّق المنظّم', async ({ page }) => {
  const loading = stateAt('hintLoading', { targetId: mediaTarget('progressive-image').id, bid: 3 });
  expect(loading.round.pendingHintNumber).toBe(1);
  await seedMatch(page, loading);
  await expectPhase(page, 'mainAttempt');
  await expect(page.locator('.stage-error')).toHaveCount(0);
  await expect(page.locator('.clue')).toBeVisible();

  await page.reload();
  await page.waitForSelector('.screen.match');
  await resumeIfPaused(page);
  await expectPhase(page, 'mainAttempt');
  await expect(page.locator('.stage-error')).toHaveCount(0);
  expect((await savedMatch(page)).round.revealedClues).toBe(1);
});

test('قفل الرهان ينتقل للتلميح الأول بلا نقرة وبلا مؤقّت إضافي', async ({ page }) => {
  await seedMatch(page, stateAt('auction', { targetId: textOnlyTarget().id, bid: 3 }));
  await lowerBidTo(page, 3);
  const started = Date.now();
  await page.getByRole('button', { name: labels.withdraw }).click();
  await expectPhase(page, 'mainAttempt');
  expect(Date.now() - started, 'الانتقال أقل من ثانيتين').toBeLessThan(2000);
  await expect(page.getByRole('heading', { name: 'نجهّز التلميح…' })).toHaveCount(0);
  const match = await savedMatch(page);
  expect(match.round.timerRemaining).toBe(match.rules.thinkingSeconds);
});

test('التراجع يعيد النقاط مرة واحدة داخل الجلسة', async ({ page }) => {
  // سجل التراجع يُبنى داخل الجلسة، فنثبّت الحكم من الواجهة قبل التراجع عنه
  const judgment = stateAt('hostJudgment', { bid: 3 });
  await seedMatch(page, judgment);
  const first = judgment.round.answerFlow!.firstTeamId;
  await page.getByRole('button', { name: judgment.teams[first].name, exact: true }).click();
  await expectPhase(page, 'roundResult');
  expect((await savedMatch(page)).teams[first].score).toBe(judgment.round.value);

  await page.getByRole('button', { name: labels.undo }).click();
  await page.getByRole('button', { name: labels.confirmUndo }).click();
  await expectPhase(page, 'hostJudgment');
  expect((await savedMatch(page)).teams[first].score).toBe(0);
});

test('تحديث الصفحة يستعيد بأمان ولا يمنح النقاط مرتين', async ({ page }) => {
  for (const phase of ['auction', 'mainAttempt', 'hostJudgment', 'roundResult'] as const) {
    const state = stateAt(phase, { bid: 3 });
    await seedMatch(page, state);
    const before = await savedMatch(page);

    await page.reload();
    await page.waitForSelector('.screen.match');
    const restored = await savedMatch(page);
    expect(restored.teams.blue.score, `${phase}: النقاط ما تكررت`).toBe(before.teams.blue.score);
    expect(restored.teams.amber.score, `${phase}: النقاط ما تكررت`).toBe(before.teams.amber.score);

    // المراحل الحية توقَف عند الاستعادة حتى لا يضيع وقت على أحد
    if (restored.phase === 'paused') {
      expect(restored.phaseBeforePause, `${phase}: يرجع لنفس المرحلة`).toBe(before.phase);
      await resumeIfPaused(page);
      await expectPhase(page, before.phase);
    } else {
      expect(restored.phase, `${phase} survives reload`).toBe(before.phase);
    }
  }
});

test('الإيقاف يرجع لنفس الحالة', async ({ page }) => {
  await seedMatch(page, stateAt('mainAttempt', { bid: 3 }));
  await page.getByRole('button', { name: labels.hostOptions }).click();
  await page.getByRole('button', { name: 'خذوا بريك' }).click();
  await expectPhase(page, 'paused');
  await page.getByRole('button', { name: labels.keepGoing, exact: true }).click();
  await expectPhase(page, 'mainAttempt');
});

test('لا تسريب للإجابة قبل التحكيم', async ({ page }) => {
  for (const phase of ['roundIntro', 'auction', 'bidLocked'] as const) {
    const state = stateAt(phase, { bid: 3 });
    await seedMatch(page, state);
    await expectNoAnswerLeak(page, targetOf(state));
  }
  const attempt = stateAt('mainAttempt', { bid: 3 });
  await seedMatch(page, attempt);
  await expectNoAnswerLeak(page, targetOf(attempt), 1);
});

test('اسم الفريق يعامل كنص لا HTML', async ({ page }) => {
  await page.goto('/setup');
  await page.getByRole('textbox').first().fill('<img src=x onerror=alert(1)>');
  await expect(page.getByRole('textbox').first()).toHaveValue('img src=x onerror=alert(1)');
});

test('الجولة التجريبية لا تمس المباراة المحفوظة', async ({ page }) => {
  const saved = playWholeMatch();
  await seedMatch(page, saved, saved.phase === 'results' ? '/results' : '/match');
  const before = await savedMatch(page);

  await page.goto('/how-to-play');
  await page.getByRole('button', { name: 'نجرّب جولة' }).click();
  await expect(page).toHaveURL(/\/match$/);
  await expect(page.getByText('جولة تجريبية')).toBeVisible();

  const after = await savedMatch(page);
  expect(after.id, 'الحفظ الحقيقي ما تغيّر').toBe(before.id);
  expect(after.phase).toBe(before.phase);
});

test('صفحة غير موجودة ترجع مسارًا مفيدًا', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByRole('link', { name: 'ارجعوا للرئيسية' })).toBeVisible();
});

test('النقر المزدوج السريع لا يكرر قفل الرهان ولا احتساب الحكم', async ({ page }) => {
  // A03: قفل الرهان مرة واحدة مهما تكرر النقر
  await seedMatch(page, stateAt('auction'));
  await lowerBidTo(page, 3);
  const withdraw = page.getByRole('button', { name: labels.withdraw });
  await withdraw.dblclick();
  await expectPhase(page, 'bidLocked');
  const locked = await savedMatch(page);
  expect(locked.round.bid).toBe(3);
  expect(locked.round.value).toBe(3);

  // J04: تثبيت الحكم مرة واحدة، والنقر المكرر لا يضاعف النقاط
  const judgment = stateAt('hostJudgment', { bid: 3 });
  await seedMatch(page, judgment);
  const first = judgment.round.answerFlow!.firstTeamId;
  await page.getByRole('button', { name: judgment.teams[first].name, exact: true }).dblclick();
  await expectPhase(page, 'roundResult');
  expect((await savedMatch(page)).teams[first].score).toBe(judgment.round.value);

  // وإعادة التحميل بعد التثبيت لا تعيد الاحتساب
  await page.reload();
  await page.waitForSelector('.screen.match');
  expect((await savedMatch(page)).teams[first].score).toBe(judgment.round.value);
});

test('استبدال المباراة المحفوظة يحتاج تأكيدًا صريحًا', async ({ page }) => {
  const saved = stateAt('mainAttempt', { bid: 3 });
  await seedMatch(page, saved);
  await page.goto('/');
  await page.getByRole('button', { name: 'نبدأ من جديد' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();

  // الإلغاء يبقي الحفظ كما هو
  await page.getByRole('button', { name: 'نحتفظ بمباراتنا' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect((await savedMatch(page)).id).toBe(saved.id);

  // التأكيد وحده يمسح ويأخذ للتجهيز
  await page.getByRole('button', { name: 'نبدأ من جديد' }).click();
  await page.getByRole('button', { name: 'إيه، نبدأ' }).click();
  await expect(page).toHaveURL(/\/setup$/);
  const cleared = await page.evaluate((keys) => keys.every((key) => localStorage.getItem(key) === null), [...storageKeys]);
  expect(cleared, 'الحفظ يُمسح بعد التأكيد وحده').toBe(true);
});
