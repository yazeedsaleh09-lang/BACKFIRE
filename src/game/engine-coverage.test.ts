import { describe, expect, it } from 'vitest';
import { targets } from '../content';
import { createMatch, transition, type MatchState } from './engine';
import type { SelectableAbilityId } from './rules';
import type { ScheduleRound, TeamId } from './schedule';

const other = (teamId: TeamId): TeamId => teamId === 'blue' ? 'amber' : 'blue';

function makeMatch(abilities: Record<TeamId, readonly [SelectableAbilityId, SelectableAbilityId]> = {
  blue: ['riskBonus', 'lockCut'],
  amber: ['revealNext', 'replaceTarget'],
}) {
  return createMatch({
    teams: [{ id: 'blue', name: 'الصقور' }, { id: 'amber', name: 'النشامى' }],
    length: 'quick',
    selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
    abilities,
    seed: 11,
  });
}

function lockBid(match = makeMatch(), bid: 1 | 2 | 3 | 4 | 5 = 3): MatchState {
  let next = transition(match, { type: 'OPEN_AUCTION' });
  const opener = next.auction.turnTeamId;
  next = transition(next, { type: 'PLACE_BID', teamId: opener, clues: bid });
  return transition(next, { type: 'PASS', teamId: other(opener) });
}

function revealFirst(match = makeMatch(), bid: 1 | 2 | 3 | 4 | 5 = 3): MatchState {
  return transition(transition(lockBid(match, bid), { type: 'REQUEST_FIRST_HINT' }), { type: 'HINT_READY' });
}

function spokenJudgment(match: MatchState): MatchState {
  let next = transition(match, { type: 'START_SPOKEN_ANSWER' });
  next = transition(next, { type: 'LOCK_FIRST_ANSWER' });
  return transition(next, { type: 'LOCK_SECOND_ANSWER' });
}

function markBoth(match: MatchState, firstCorrect: boolean, secondCorrect: boolean): MatchState {
  let next = transition(match, { type: 'MARK_ANSWER', slot: 'first', correct: firstCorrect });
  next = transition(next, { type: 'MARK_ANSWER', slot: 'second', correct: secondCorrect });
  return transition(next, { type: 'CONFIRM_JUDGMENT' });
}

function replacementFor(match: MatchState): ScheduleRound {
  const current = match.round.schedule;
  const target = targets.find((candidate) => candidate.categoryId === current.categoryId
    && candidate.difficulty === current.difficulty
    && !match.schedule.some((round) => round.targetId === candidate.id)
    && candidate.id !== current.targetId)!;
  return { ...current, targetId: target.id };
}

describe('engine compatibility and defensive V4 paths', () => {
  it('rejects missing, duplicate, and out-of-catalog ability selections', () => {
    const base = {
      teams: [{ id: 'blue' as const, name: 'أ' }, { id: 'amber' as const, name: 'ب' }] as const,
      length: 'quick' as const,
      selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] } as const,
      seed: 21,
    };

    expect(() => createMatch(base)).toThrow(/قدرتين/);
    expect(() => createMatch({
      ...base,
      abilities: { blue: ['riskBonus', 'riskBonus'], amber: ['lockCut', 'revealNext'] },
    })).toThrow(/مختلفتين/);
    expect(() => createMatch({
      ...base,
      abilities: { blue: ['riskBonus', 'secondChance'], amber: ['lockCut', 'revealNext'] },
    })).toThrow(/غير متاحة/);
  });

  it('rejects illegal auction turns and non-descending bids', () => {
    let match = transition(makeMatch(), { type: 'OPEN_AUCTION' });
    expect(() => transition(match, { type: 'PLACE_BID', teamId: other(match.auction.turnTeamId), clues: 4 })).toThrow(/المزايدة/);
    match = transition(match, { type: 'PLACE_BID', teamId: match.auction.turnTeamId, clues: 3 });
    expect(() => transition(match, { type: 'PLACE_BID', teamId: other(match.auction.turnTeamId), clues: 2 })).toThrow(/المزايدة/);
    expect(() => transition(match, { type: 'PLACE_BID', teamId: match.auction.turnTeamId, clues: 4 })).toThrow(/المزايدة/);
    expect(() => transition(makeMatch(), { type: 'PASS', teamId: 'blue' })).toThrow(/غير مسموح/);
  });

  it('covers hint-loading validation and explicit allow-next paths', () => {
    let match = revealFirst(makeMatch(), 2);
    match = transition(match, { type: 'REQUEST_NEXT_HINT' });
    expect(transition(match, { type: 'ALLOW_NEXT_HINT' })).toMatchObject({ phase: 'hintLoading', round: { pendingHintNumber: 2 } });

    const corrupted = { ...match, phase: 'hintLoading' as const, round: { ...match.round, pendingHintNumber: 3 } };
    expect(() => transition(corrupted, { type: 'HINT_READY' })).toThrow(/ترتيب/);
    expect(() => transition({ ...match, round: { ...match.round, nextHintNumber: 6 } }, { type: 'ALLOW_NEXT_HINT' })).toThrow(/لا يوجد تلميح/);
  });

  it('rejects invalid timer pulses and inactive timer phases', () => {
    const match = makeMatch();
    expect(() => transition(match, { type: 'TICK' })).toThrow(/المؤقت غير نشط/);
    expect(() => transition(revealFirst(), { type: 'TICK', seconds: 0 })).toThrow(/نبضة/);
    expect(transition(revealFirst(), { type: 'TICK' }).round.timerRemaining).toBe(29);
  });

  it('keeps Ajeebha activation constrained to the opponent decision window', () => {
    const main = revealFirst(makeMatch(), 2);
    expect(() => transition(main, { type: 'ACTIVATE_AJEEBHA', teamId: other(main.round.attemptTeamId!) })).toThrow(/نافذة القرار/);

    const window = transition(main, { type: 'REQUEST_NEXT_HINT' });
    expect(() => transition(window, { type: 'ACTIVATE_AJEEBHA', teamId: window.round.attemptTeamId! })).toThrow();
    expect(() => transition({ ...window, round: { ...window.round, ajeebhaUsed: true } }, {
      type: 'ACTIVATE_AJEEBHA',
      teamId: other(window.round.attemptTeamId!),
    })).toThrow(/استخدمت/);
  });

  it('supports legacy submit aliases through the spoken judgment model', () => {
    const main = transition(revealFirst(makeMatch(), 1), { type: 'SUBMIT_MAIN', correct: true });
    expect(main).toMatchObject({ phase: 'roundResult', round: { resolution: 'main' } });

    const window = transition(revealFirst(makeMatch(), 2), { type: 'REQUEST_NEXT_HINT' });
    const challenger = other(window.round.attemptTeamId!);
    const ajeebha = transition(window, { type: 'SUBMIT_AJEEBHA', teamId: challenger, correct: false });
    expect(ajeebha).toMatchObject({ phase: 'roundResult', round: { resolution: 'none' } });
    const cut = transition(window, { type: 'SUBMIT_CUT', teamId: challenger, correct: true });
    expect(cut).toMatchObject({ phase: 'roundResult', round: { resolution: 'ajeebha' } });
  });

  it('supports legacy opponent and steal aliases when the second answer is active', () => {
    const second = transition(transition(revealFirst(), { type: 'START_SPOKEN_ANSWER' }), { type: 'LOCK_FIRST_ANSWER' });
    const secondTeam = second.round.answerFlow!.secondTeamId;
    const opportunity = transition(second, { type: 'SUBMIT_OPPONENT', teamId: secondTeam, correct: true });
    expect(opportunity.round.scoreDelta[secondTeam]).toBe(3);

    const steal = transition(second, { type: 'SUBMIT_STEAL', correct: true });
    expect(steal.round.scoreDelta[secondTeam]).toBe(3);
    expect(() => transition(revealFirst(), { type: 'SUBMIT_STEAL', correct: true })).toThrow(/لا توجد فرصة/);
    expect(() => transition(second, { type: 'SUBMIT_OPPONENT', teamId: other(secondTeam), correct: true })).toThrow(/مخصصة/);
  });

  it('handles timeout and reveal compatibility aliases', () => {
    const main = { ...revealFirst(), round: { ...revealFirst().round, timerRemaining: 0 } };
    expect(transition(main, { type: 'MAIN_TIMEOUT' }).phase).toBe('spokenAnswerFirst');
    expect(() => transition(revealFirst(), { type: 'MAIN_TIMEOUT' })).toThrow(/ما زال/);

    const first = transition(revealFirst(), { type: 'START_SPOKEN_ANSWER' });
    const second = transition(first, { type: 'LOCK_FIRST_ANSWER' });
    expect(transition(second, { type: 'OPPONENT_TIMEOUT' })).toMatchObject({ phase: 'hostJudgment' });
    expect(transition(markBoth(spokenJudgment(revealFirst()), true, false), { type: 'REVEAL_ANSWER' }).phase).toBe('roundResult');
    expect(transition(markBoth(spokenJudgment(revealFirst()), true, false), { type: 'COMPLETE_SCORING' }).phase).toBe('roundResult');

    const window = transition(revealFirst(makeMatch(), 2), { type: 'REQUEST_NEXT_HINT' });
    const activated = transition(window, { type: 'ACTIVATE_AJEEBHA', teamId: other(window.round.attemptTeamId!) });
    const legacyAjeebha = transition({ ...activated, phase: 'ajeebhaAttempt' as const }, {
      type: 'AJEEBHA_TIMEOUT',
    });
    expect(legacyAjeebha).toMatchObject({ phase: 'spokenAnswerSecond', round: { answerFlow: { firstTimedOut: true } } });
    expect(transition({ ...makeMatch(), phase: 'tieBreakCoin' as const }, { type: 'COIN_TOSS_COMPLETE' }).phase).toBe('roundIntro');
  });

  it('honors legacy round-start aliases and history guardrails', () => {
    const match = makeMatch();
    expect(transition({ ...match, phase: 'matchReady' as const }, { type: 'BEGIN_ROUND' }).phase).toBe('roundIntro');
    expect(transition({ ...match, phase: 'categoryReveal' as const }, { type: 'REVEAL_CATEGORY' }).phase).toBe('roundIntro');
    expect(transition({ ...match, phase: 'firstClue' as const }, { type: 'REVEAL_FIRST_CLUE' }).phase).toBe('auction');
    expect(transition(lockBid(), { type: 'REVEAL_EARNED_CLUES' }).phase).toBe('hintLoading');
    expect(() => transition(match, { type: 'UNDO' })).toThrow(/تراجع/);
    expect(() => transition(match, { type: 'REDO' })).toThrow(/إعادة/);
  });

  it('starts spoken answers through compatibility aliases only from valid states', () => {
    const ready = revealFirst();
    expect(transition(ready, { type: 'START_ATTEMPT' }).phase).toBe('spokenAnswerFirst');
    expect(transition(ready, { type: 'REQUEST_ANSWER_REVIEW', subject: 'main', teamId: ready.round.attemptTeamId!, answer: 'x' }).phase).toBe('spokenAnswerFirst');
    expect(transition(ready, { type: 'BEGIN_OPPONENT_OPPORTUNITY' }).phase).toBe('spokenAnswerFirst');
    expect(transition(ready, { type: 'BEGIN_STEAL' }).phase).toBe('spokenAnswerFirst');
  });

  it('pauses, resumes, and restores round intro when no prior phase exists', () => {
    const paused = transition(revealFirst(), { type: 'PAUSE' });
    expect(paused).toMatchObject({ phase: 'paused', phaseBeforePause: 'mainAttempt' });
    expect(transition(paused, { type: 'RESUME' }).phase).toBe('mainAttempt');
    expect(transition({ ...paused, phaseBeforePause: undefined }, { type: 'RESUME' }).phase).toBe('roundIntro');
  });

  it('rejects ability misuse and supports target replacement ability', () => {
    const match = makeMatch({ blue: ['replaceTarget', 'riskBonus'], amber: ['replaceTarget', 'lockCut'] });
    const owner = match.round.schedule.ownerTeamId;
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: other(owner), abilityId: 'replaceTarget', replacement: replacementFor(match) })).toThrow(/لمالك/);
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: owner, abilityId: 'replaceTarget' })).toThrow(/بديل/);
    const replaced = transition(match, { type: 'USE_ABILITY', teamId: owner, abilityId: 'replaceTarget', replacement: replacementFor(match) });
    expect(replaced.teams[owner].abilities.replaceTarget?.used).toBe(true);

    const ready = revealFirst(makeMatch({ blue: ['revealNext', 'riskBonus'], amber: ['revealNext', 'lockCut'] }), 3);
    const active = ready.round.attemptTeamId!;
    expect(() => transition(ready, { type: 'USE_ABILITY', teamId: other(active), abilityId: 'revealNext' })).toThrow();
    expect(() => transition(ready, { type: 'USE_ABILITY', teamId: active, abilityId: 'revealNext' })).toThrow(/المشتراة/);

    const fiveClueStart = revealFirst(makeMatch({ blue: ['revealNext', 'riskBonus'], amber: ['revealNext', 'lockCut'] }), 5);
    const fiveClueWindow = transition(fiveClueStart, { type: 'REQUEST_NEXT_HINT' });
    const fiveClues = transition(fiveClueWindow, { type: 'ALLOW_NEXT_HINT' });
    const fullyRevealed = { ...fiveClues, phase: 'mainAttempt' as const, round: { ...fiveClues.round, revealedClues: 5 } };
    expect(() => transition(fullyRevealed, { type: 'USE_ABILITY', teamId: fullyRevealed.round.attemptTeamId!, abilityId: 'revealNext' })).toThrow(/لا يوجد/);

    const legacyAbility = {
      ...ready,
      teams: {
        ...ready.teams,
        [active]: {
          ...ready.teams[active],
          abilities: {
            ...ready.teams[active].abilities,
            secondChance: { id: 'secondChance' as const, label: 'قدرة قديمة', available: true, used: false },
          },
        },
      },
    };
    expect(() => transition(legacyAbility, { type: 'USE_ABILITY', teamId: active, abilityId: 'secondChance' })).toThrow(/غير متاحة/);
    expect(() => transition(ready, { type: 'USE_ABILITY', teamId: active, abilityId: 'lockCut' })).toThrow(/القدرة غير متاحة/);
  });

  it('covers risk bonus restrictions and wrong-first penalties', () => {
    const ready = revealFirst(makeMatch({ blue: ['riskBonus', 'lockCut'], amber: ['riskBonus', 'replaceTarget'] }), 1);
    expect(() => transition(ready, { type: 'USE_ABILITY', teamId: ready.round.attemptTeamId!, abilityId: 'riskBonus' })).toThrow(/قبل تثبيت/);

    let first = transition(ready, { type: 'START_SPOKEN_ANSWER' });
    expect(() => transition(first, { type: 'USE_ABILITY', teamId: first.round.answerFlow!.secondTeamId, abilityId: 'riskBonus' })).toThrow();
    first = transition(first, { type: 'USE_ABILITY', teamId: first.round.answerFlow!.firstTeamId, abilityId: 'riskBonus' });
    first = transition(first, { type: 'LOCK_FIRST_ANSWER' });
    first = transition(first, { type: 'LOCK_SECOND_ANSWER' });
    expect(markBoth(first, false, true).round.scoreBreakdown.abilityPenalty).toBe(-1);
  });

  it('supports host verdicts, manual corrections, and host score adjustments', () => {
    let judgment = spokenJudgment(revealFirst());
    judgment = transition(judgment, { type: 'HOST_VERDICT', verdict: 'incorrect' });
    judgment = transition(judgment, { type: 'MARK_ANSWER', slot: 'second', correct: true });
    const result = transition(judgment, { type: 'CONFIRM_JUDGMENT' });
    expect(result.round.resolution).toBe('opportunity');

    const corrected = transition(result, { type: 'MANUAL_CORRECT', subject: 'main' });
    expect(corrected.phase).toBe('roundResult');
    expect(corrected.round.resolution).toBe('main');
    expect(transition(result, { type: 'MANUAL_CORRECT', subject: 'steal' }).round.resolution).toBe('opportunity');
    const window = transition(revealFirst(makeMatch(), 2), { type: 'REQUEST_NEXT_HINT' });
    const activated = transition(window, { type: 'ACTIVATE_AJEEBHA', teamId: other(window.round.attemptTeamId!) });
    const ajeebhaResult = markBoth(transition(transition(activated, { type: 'LOCK_FIRST_ANSWER' }), { type: 'LOCK_SECOND_ANSWER' }), false, true);
    expect(transition(ajeebhaResult, { type: 'MANUAL_CORRECT', subject: 'cut' }).round.resolution).toBe('ajeebha');
    expect(() => transition({ ...result, round: { ...result.round, answerFlow: undefined } }, { type: 'MANUAL_CORRECT', subject: 'main' })).toThrow(/قابلة/);

    expect(() => transition(result, { type: 'HOST_ADJUST_SCORE', teamId: 'blue', delta: 0, reason: ' ' })).toThrow(/تعديل/);
    expect(() => transition(result, { type: 'HOST_ADJUST_SCORE', teamId: 'blue', delta: 1, reason: ' ' })).toThrow(/سبب/);
    const adjusted = transition(result, { type: 'HOST_ADJUST_SCORE', teamId: 'blue', delta: 2, reason: 'تصحيح حكم طويل'.repeat(10) });
    expect(adjusted.metrics.hostAdjustments[0]).toMatchObject({ teamId: 'blue', delta: 2 });
    expect(adjusted.metrics.hostAdjustments[0].reason.length).toBeLessThanOrEqual(80);
  });

  it('restarts and skips rounds by abandoning used abilities and score', () => {
    let match = revealFirst(makeMatch({ blue: ['lockCut', 'riskBonus'], amber: ['lockCut', 'replaceTarget'] }), 2);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'lockCut' });
    const scored = markBoth(spokenJudgment(match), true, false);
    const restarted = transition(scored, { type: 'RESTART_ROUND' });
    expect(restarted).toMatchObject({ phase: 'roundIntro', round: { scoreDelta: { blue: 0, amber: 0 } } });
    expect(restarted.teams[active].abilities.lockCut?.used).toBe(false);

    const skipped = transition(match, { type: 'HOST_SKIP_TARGET', replacement: replacementFor(match) });
    expect(skipped).toMatchObject({ phase: 'roundIntro', hostReview: undefined });
  });

  it('advances through regular rounds and finishes untied matches', () => {
    const firstResult = markBoth(spokenJudgment(revealFirst(makeMatch(), 1)), true, false);
    const next = transition(firstResult, { type: 'NEXT_ROUND' });
    expect(next).toMatchObject({ phase: 'roundIntro', roundIndex: firstResult.roundIndex + 1 });
    const finalRound = { ...firstResult, roundIndex: firstResult.schedule.length - 1 };
    expect(transition(finalRound, { type: 'NEXT_ROUND' }).phase).toBe('results');
  });

  it('surfaces explicit guardrails for malformed spoken-answer states', () => {
    const ready = revealFirst();
    expect(() => transition({ ...ready, round: { ...ready.round, attemptTeamId: undefined } }, { type: 'REQUEST_NEXT_HINT' })).toThrow(/لا يوجد فريق مسيطر/);
    expect(() => transition({ ...ready, round: { ...ready.round, attemptTeamId: undefined } }, { type: 'START_SPOKEN_ANSWER' })).toThrow(/الإجابة الأولى/);
    expect(() => transition(ready, { type: 'LOCK_FIRST_ANSWER' })).toThrow(/لا توجد إجابات/);
    const judgment = { ...spokenJudgment(ready), round: { ...spokenJudgment(ready).round, answerFlow: undefined } };
    expect(() => transition(judgment, { type: 'MARK_ANSWER', slot: 'first', correct: true })).toThrow(/ثبّتوا/);
    expect(() => transition(judgment, { type: 'CONFIRM_JUDGMENT' })).toThrow(/حددوا/);
  });

  it('keeps second hint decisions open after a used Ajeebha and protects backup replacement timing', () => {
    let match = transition(revealFirst(makeMatch(), 3), { type: 'REQUEST_NEXT_HINT' });
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: other(match.round.attemptTeamId!) });
    const postAjeebhaMain = { ...match, phase: 'mainAttempt' as const, round: { ...match.round, revealedClues: 2, bid: 3 } };
    expect(transition(postAjeebhaMain, { type: 'REQUEST_NEXT_HINT' }).phase).toBe('hintLoading');

    const loading = transition(lockBid(makeMatch(), 2), { type: 'REQUEST_FIRST_HINT' });
    const afterReveal = { ...loading, round: { ...loading.round, revealedClues: 1 } };
    expect(() => transition(afterReveal, { type: 'USE_BACKUP_TARGET', replacement: replacementFor(afterReveal) })).toThrow(/بعد كشف/);
  });

  it('covers fallback defaults for recovered engine states', () => {
    const ready = revealFirst(makeMatch({ blue: ['riskBonus', 'lockCut'], amber: ['riskBonus', 'replaceTarget'] }), 1);
    const active = ready.round.attemptTeamId!;

    const armedPreFlow = { ...ready, round: { ...ready.round, activeAbilityId: 'riskBonus' as const } };
    const riskFlow = transition(armedPreFlow, { type: 'START_SPOKEN_ANSWER' });
    expect(riskFlow.round.answerFlow?.riskTeamIds).toEqual([active]);
    const riskResult = markBoth(transition(transition(riskFlow, { type: 'LOCK_FIRST_ANSWER' }), { type: 'LOCK_SECOND_ANSWER' }), true, false);
    expect(riskResult.round.scoreBreakdown.abilityBonus).toBe(2);

    const noBid = { ...ready, round: { ...ready.round, bid: undefined, revealedClues: 1 } };
    expect(transition(noBid, { type: 'REQUEST_NEXT_HINT' }).phase).toBe('spokenAnswerFirst');

    const noNextHint = { ...transition(revealFirst(makeMatch(), 2), { type: 'REQUEST_NEXT_HINT' }), round: { ...transition(revealFirst(makeMatch(), 2), { type: 'REQUEST_NEXT_HINT' }).round, nextHintNumber: undefined } };
    expect(transition(noNextHint, { type: 'ALLOW_NEXT_HINT' })).toMatchObject({ phase: 'hintLoading', round: { pendingHintNumber: 2 } });

    const firstAnswer = transition(ready, { type: 'START_SPOKEN_ANSWER' });
    const noSpokenTimer = { ...firstAnswer, round: { ...firstAnswer.round, spokenTimerRemaining: undefined } };
    expect(transition(noSpokenTimer, { type: 'TICK', seconds: 1 }).round.spokenTimerRemaining).toBe(9);
    const secondAnswer = transition(firstAnswer, { type: 'LOCK_FIRST_ANSWER' });
    expect(transition({ ...secondAnswer, round: { ...secondAnswer.round, spokenTimerRemaining: undefined } }, { type: 'TICK', seconds: 1 }).round.spokenTimerRemaining).toBe(9);
    expect(transition({ ...secondAnswer, round: { ...secondAnswer.round, spokenTimerRemaining: 5 } }, { type: 'TICK', seconds: 1 }).phase).toBe('spokenAnswerSecond');
  });

  it('covers compatibility scoring and correction fallback branches', () => {
    const ready = revealFirst(makeMatch({ blue: ['riskBonus', 'lockCut'], amber: ['riskBonus', 'replaceTarget'] }), 2);
    const window = transition(ready, { type: 'REQUEST_NEXT_HINT' });
    const challenger = other(window.round.attemptTeamId!);
    const activated = transition(window, { type: 'ACTIVATE_AJEEBHA', teamId: challenger });

    const manualRisk = {
      ...transition(transition(activated, { type: 'LOCK_FIRST_ANSWER' }), { type: 'LOCK_SECOND_ANSWER' }),
      round: {
        ...transition(transition(activated, { type: 'LOCK_FIRST_ANSWER' }), { type: 'LOCK_SECOND_ANSWER' }).round,
        answerFlow: {
          ...transition(transition(activated, { type: 'LOCK_FIRST_ANSWER' }), { type: 'LOCK_SECOND_ANSWER' }).round.answerFlow!,
          riskTeamIds: [challenger],
        },
      },
    };
    expect(markBoth(manualRisk, true, false).round.scoreDelta[challenger]).toBe(ready.round.value + 2);

    const result = markBoth(spokenJudgment(revealFirst()), false, true);
    expect(transition(result, { type: 'MANUAL_CORRECT', subject: 'opportunity' }).round.resolution).toBe('opportunity');

    const legacyMain = transition(transition(revealFirst(), { type: 'START_SPOKEN_ANSWER' }), { type: 'SUBMIT_MAIN', correct: false });
    expect(legacyMain.phase).toBe('roundResult');

    const legacyAjeebha = transition(activated, { type: 'SUBMIT_AJEEBHA', teamId: challenger, correct: true });
    expect(legacyAjeebha.phase).toBe('roundResult');

    const presetFirst = {
      ...transition(transition(revealFirst(), { type: 'START_SPOKEN_ANSWER' }), { type: 'LOCK_FIRST_ANSWER' }),
      round: {
        ...transition(transition(revealFirst(), { type: 'START_SPOKEN_ANSWER' }), { type: 'LOCK_FIRST_ANSWER' }).round,
        answerFlow: {
          ...transition(transition(revealFirst(), { type: 'START_SPOKEN_ANSWER' }), { type: 'LOCK_FIRST_ANSWER' }).round.answerFlow!,
          firstCorrect: true,
        },
      },
    };
    const opponent = transition(presetFirst, { type: 'SUBMIT_OPPONENT', teamId: presetFirst.round.answerFlow!.secondTeamId, correct: false });
    expect(opponent.round.resolution).toBe('main');
  });

  it('covers report and migration pending fallbacks', () => {
    const loading = transition(lockBid(), { type: 'REQUEST_FIRST_HINT' });
    const reportedDuringLoad = transition(loading, { type: 'REPORT_QUESTION', reason: 'media-failure' });
    expect(reportedDuringLoad.metrics.reports[0].hintPosition).toBe(1);

    const unknownTarget = {
      ...loading,
      round: {
        ...loading.round,
        schedule: { ...loading.round.schedule, targetId: 'missing-target' },
      },
    };
    expect(transition(unknownTarget, { type: 'REPORT_QUESTION', reason: 'other' }).metrics.reports[0].mediaType).toBe('text');

    const match = { ...makeMatch(), abilityReselection: { blue: true, amber: true }, recoveryNotice: 'اختاروا قدرة بديلة' };
    const selected = transition(match, { type: 'SELECT_MIGRATION_ABILITY', teamId: 'blue', abilityId: 'revealNext' });
    expect(selected.recoveryNotice).toBe('اختاروا قدرة بديلة');
    expect(selected.abilityReselection?.amber).toBe(true);
  });

  it('covers abandoned rounds with already-missing ability records', () => {
    const ready = revealFirst(makeMatch({ blue: ['lockCut', 'riskBonus'], amber: ['lockCut', 'replaceTarget'] }), 2);
    const active = ready.round.attemptTeamId!;
    const used = transition(ready, { type: 'USE_ABILITY', teamId: active, abilityId: 'lockCut' });
    const missingAbility = {
      ...markBoth(spokenJudgment(used), true, false),
      teams: {
        ...used.teams,
        [active]: { ...used.teams[active], abilities: {} },
      },
    };
    const restarted = transition(missingAbility, { type: 'RESTART_ROUND' });
    expect(restarted.phase).toBe('roundIntro');
    expect(restarted.metrics.abilities[active].lockCut).toBe(0);
  });

  it('validates replacement identity, category, difficulty, ownership, and reused targets', () => {
    const match = makeMatch();
    const replacement = replacementFor(match);
    const wrongCategory = targets.find((target) => target.categoryId !== match.round.schedule.categoryId)!;
    expect(() => transition(match, { type: 'HOST_REPLACE_TARGET', replacement: { ...replacement, categoryId: wrongCategory.categoryId, targetId: wrongCategory.id } })).toThrow(/الفئة/);
    expect(() => transition(match, { type: 'HOST_REPLACE_TARGET', replacement: { ...replacement, difficulty: 'hard' } })).toThrow(/مستوى/);
    expect(() => transition(match, { type: 'HOST_REPLACE_TARGET', replacement: { ...replacement, ownerTeamId: other(match.round.schedule.ownerTeamId) } })).toThrow(/ملكية/);
    expect(() => transition(match, { type: 'HOST_REPLACE_TARGET', replacement: { ...match.round.schedule } })).toThrow(/مستخدم/);
  });

  it('selects migration abilities only for teams that need them', () => {
    const match = { ...makeMatch(), phase: 'roundIntro' as const, abilityReselection: { blue: true, amber: false }, recoveryNotice: 'اختاروا قدرة بديلة' };
    expect(() => transition(match, { type: 'SELECT_MIGRATION_ABILITY', teamId: 'amber', abilityId: 'lockCut' })).toThrow(/لا يحتاج/);
    expect(() => transition(match, { type: 'SELECT_MIGRATION_ABILITY', teamId: 'blue', abilityId: 'riskBonus' })).toThrow(/قانونية/);
    const selected = transition(match, { type: 'SELECT_MIGRATION_ABILITY', teamId: 'blue', abilityId: 'revealNext' });
    expect(selected.recoveryNotice).toBeUndefined();
    expect(selected.teams.blue.abilities.revealNext).toMatchObject({ available: true, used: false });
  });
});
