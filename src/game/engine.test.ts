import { describe, expect, it } from 'vitest';
import { contentBankV3, targets } from '../content';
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
    seed: 7,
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

function beginNormalJudgment(match: MatchState): MatchState {
  let next = transition(match, { type: 'START_SPOKEN_ANSWER' });
  next = transition(next, { type: 'LOCK_FIRST_ANSWER' });
  return transition(next, { type: 'LOCK_SECOND_ANSWER' });
}

function beginAjeebhaJudgment(match: MatchState): { state: MatchState; challenger: TeamId; active: TeamId } {
  const active = match.round.attemptTeamId!;
  const challenger = other(active);
  let next = transition(match, { type: 'REQUEST_NEXT_HINT' });
  next = transition(next, { type: 'ACTIVATE_AJEEBHA', teamId: challenger });
  next = transition(next, { type: 'LOCK_FIRST_ANSWER' });
  next = transition(next, { type: 'LOCK_SECOND_ANSWER' });
  return { state: next, challenger, active };
}

function judge(match: MatchState, firstCorrect: boolean, secondCorrect: boolean): MatchState {
  let next = transition(match, { type: 'MARK_ANSWER', slot: 'first', correct: firstCorrect });
  next = transition(next, { type: 'MARK_ANSWER', slot: 'second', correct: secondCorrect });
  return transition(next, { type: 'CONFIRM_JUDGMENT' });
}

describe('V4 explicit game state machine', () => {
  it('starts on one merged round intro and opens the fair auction without leaking hints', () => {
    const match = makeMatch();
    expect(match).toMatchObject({ version: 4, phase: 'roundIntro' });
    expect(match.auction.turnTeamId).toBe(other(match.round.schedule.ownerTeamId));
    expect(match.round.revealedClues).toBe(0);
    expect(match.round.pendingHintNumber).toBeUndefined();
    expect(transition(match, { type: 'OPEN_AUCTION' }).phase).toBe('auction');
  });

  it.each([[1, 5], [2, 4], [3, 3], [4, 2], [5, 1]] as const)(
    'locks %i hints to V=%i',
    (bid, value) => expect(lockBid(makeMatch(), bid).round.value).toBe(value),
  );

  it('starts 30 seconds only after the prepared hint is host-approved', () => {
    let match = transition(lockBid(), { type: 'REQUEST_FIRST_HINT' });
    expect(match).toMatchObject({ phase: 'hintLoading', round: { timerRemaining: 0, revealedClues: 0 } });
    match = transition(match, { type: 'HINT_READY' });
    expect(match).toMatchObject({ phase: 'mainAttempt', round: { timerRemaining: 30, revealedClues: 1 } });
  });

  it('opens a five-second Ajeebha decision only before another purchased hint', () => {
    let match = revealFirst(makeMatch({ blue: ['lockCut', 'riskBonus'], amber: ['lockCut', 'replaceTarget'] }), 2);
    match = transition(match, { type: 'REQUEST_NEXT_HINT' });
    expect(match).toMatchObject({ phase: 'ajeebhaWindow', round: { ajeebhaWindowRemaining: 5, nextHintNumber: 2 } });
    match = transition(match, { type: 'TICK', seconds: 5 });
    expect(match).toMatchObject({ phase: 'hintLoading', round: { pendingHintNumber: 2 } });
  });

  it('moves directly to spoken answers when no purchased hint remains', () => {
    const match = transition(revealFirst(makeMatch(), 1), { type: 'TICK', seconds: 30 });
    expect(match).toMatchObject({ phase: 'spokenAnswerFirst', round: { spokenTimerRemaining: 10 } });
  });

  it('freezes timer progress while media is buffering', () => {
    let match = revealFirst();
    match = transition(match, { type: 'MEDIA_BUFFERING' });
    const frozen = transition(match, { type: 'TICK', seconds: 5 });
    expect(frozen.round.timerRemaining).toBe(30);
    expect(transition(frozen, { type: 'MEDIA_PLAYABLE' }).round.mediaPaused).toBe(false);
  });

  it('locks two verbal commitments before official judgment is legal', () => {
    let match = transition(revealFirst(), { type: 'START_SPOKEN_ANSWER' });
    expect(match.phase).toBe('spokenAnswerFirst');
    expect(() => transition(match, { type: 'MARK_ANSWER', slot: 'first', correct: true })).toThrow();
    match = transition(match, { type: 'LOCK_FIRST_ANSWER' });
    expect(match.phase).toBe('spokenAnswerSecond');
    match = transition(match, { type: 'LOCK_SECOND_ANSWER' });
    expect(match.phase).toBe('hostJudgment');
  });

  it.each([
    [true, false, 3, 0],
    [false, true, 0, 3],
    [true, true, 3, 0],
    [false, false, -1, 0],
  ])('resolves normal first=%s second=%s as %i/%i', (first, second, firstDelta, secondDelta) => {
    const ready = revealFirst(makeMatch(), 3);
    const firstId = ready.round.attemptTeamId!;
    const secondId = other(firstId);
    const result = judge(beginNormalJudgment(ready), first, second);
    expect(result.phase).toBe('roundResult');
    expect(result.round.scoreDelta[firstId]).toBe(firstDelta);
    expect(result.round.scoreDelta[secondId]).toBe(secondDelta);
  });

  it.each([
    [true, false, 3, 0],
    [false, true, -1, 3],
    [true, true, 3, 0],
    [false, false, -1, 0],
  ])('resolves Ajeebha first=%s second=%s as %i/%i', (first, second, challengerDelta, activeDelta) => {
    const { state, challenger, active } = beginAjeebhaJudgment(revealFirst(makeMatch(), 3));
    const result = judge(state, first, second);
    expect(result.round.scoreDelta[challenger]).toBe(challengerDelta);
    expect(result.round.scoreDelta[active]).toBe(activeDelta);
  });

  it('treats answer-window timeouts as committed incorrect answers', () => {
    let match = transition(revealFirst(), { type: 'START_SPOKEN_ANSWER' });
    match = transition(match, { type: 'TICK', seconds: 10 });
    expect(match.round.answerFlow?.firstTimedOut).toBe(true);
    match = transition(match, { type: 'TICK', seconds: 10 });
    expect(match).toMatchObject({ phase: 'hostJudgment', round: { answerFlow: { secondTimedOut: true } } });

    match = transition(match, { type: 'MARK_ANSWER', slot: 'first', correct: true });
    match = transition(match, { type: 'MARK_ANSWER', slot: 'second', correct: true });
    expect(match.round.answerFlow).toMatchObject({ firstCorrect: false, secondCorrect: false });
    const result = transition(match, { type: 'CONFIRM_JUDGMENT' });
    expect(result.round.scoreDelta[result.round.answerFlow!.firstTeamId]).toBe(-1);
    expect(result.round.scoreDelta[result.round.answerFlow!.secondTeamId]).toBe(0);
  });

  it('rolls outcome metrics back before host correction or round restart', () => {
    const opportunityResult = judge(beginNormalJudgment(revealFirst()), false, true);
    const oldWinner = opportunityResult.round.answerFlow!.secondTeamId;
    const correctedWinner = opportunityResult.round.answerFlow!.firstTeamId;
    expect(opportunityResult.metrics.correct[oldWinner]).toBe(1);
    expect(opportunityResult.metrics.opportunities[oldWinner]).toBe(1);

    const corrected = transition(opportunityResult, { type: 'MANUAL_CORRECT', subject: 'main' });
    expect(corrected.metrics.correct[oldWinner]).toBe(0);
    expect(corrected.metrics.opportunities[oldWinner]).toBe(0);
    expect(corrected.metrics.correct[correctedWinner]).toBe(1);

    const restarted = transition(corrected, { type: 'RESTART_ROUND' });
    expect(restarted.metrics.correct).toEqual({ blue: 0, amber: 0 });
    expect(restarted.metrics.opportunities).toEqual({ blue: 0, amber: 0 });

    const ajeebhaJudgment = beginAjeebhaJudgment(revealFirst(makeMatch(), 3));
    const failedAjeebha = judge(ajeebhaJudgment.state, false, true);
    expect(failedAjeebha.metrics.failedAjeebha[ajeebhaJudgment.challenger]).toBe(1);
    const correctedAjeebha = transition(failedAjeebha, { type: 'MANUAL_CORRECT', subject: 'ajeebha' });
    expect(correctedAjeebha.metrics.failedAjeebha[ajeebhaJudgment.challenger]).toBe(0);
    expect(correctedAjeebha.metrics.correct[ajeebhaJudgment.active]).toBe(0);
    expect(correctedAjeebha.metrics.correct[ajeebhaJudgment.challenger]).toBe(1);
    expect(correctedAjeebha.metrics.ajeebha[ajeebhaJudgment.challenger]).toBe(1);
    const restartedAjeebha = transition(correctedAjeebha, { type: 'RESTART_ROUND' });
    expect(restartedAjeebha.metrics.correct).toEqual({ blue: 0, amber: 0 });
    expect(restartedAjeebha.metrics.ajeebha).toEqual({ blue: 0, amber: 0 });

    const successfulAjeebhaJudgment = beginAjeebhaJudgment(revealFirst(makeMatch(), 3));
    const successfulAjeebha = judge(successfulAjeebhaJudgment.state, true, false);
    const priorFailures = {
      ...successfulAjeebha,
      metrics: {
        ...successfulAjeebha.metrics,
        failedAjeebha: { ...successfulAjeebha.metrics.failedAjeebha, [successfulAjeebhaJudgment.challenger]: 2 },
        failedCuts: { ...successfulAjeebha.metrics.failedCuts, [successfulAjeebhaJudgment.challenger]: 2 },
      },
    };
    const restartedSuccess = transition(priorFailures, { type: 'RESTART_ROUND' });
    expect(restartedSuccess.metrics.failedAjeebha[successfulAjeebhaJudgment.challenger]).toBe(2);
    expect(restartedSuccess.metrics.failedCuts[successfulAjeebhaJudgment.challenger]).toBe(2);

    const legacyFailedAjeebha = {
      ...failedAjeebha,
      round: {
        ...failedAjeebha.round,
        answerFlow: undefined,
        failedAjeebhaTeamId: ajeebhaJudgment.challenger,
        failedCutTeamId: undefined,
      },
    };
    expect(transition(legacyFailedAjeebha, { type: 'RESTART_ROUND' }).metrics.failedAjeebha[ajeebhaJudgment.challenger]).toBe(0);
  });

  it('applies a score event once when duplicate browser events repeat', () => {
    const judgment = beginNormalJudgment(revealFirst());
    let match = transition(judgment, { type: 'MARK_ANSWER', slot: 'first', correct: true });
    match = transition(match, { type: 'MARK_ANSWER', slot: 'second', correct: false });
    const scored = transition(match, { type: 'CONFIRM_JUDGMENT', eventId: 'score-once' });
    const duplicate = transition(scored, { type: 'CONFIRM_JUDGMENT', eventId: 'score-once' });
    expect(duplicate).toBe(scored);
  });

  it('الأولوية لنا skips exactly one decision window', () => {
    let match = revealFirst(makeMatch({ blue: ['lockCut', 'riskBonus'], amber: ['lockCut', 'replaceTarget'] }), 2);
    const active = match.round.attemptTeamId!;
    expect(match.teams[active].abilities.lockCut).toMatchObject({ available: true, used: false });
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'lockCut' });
    match = transition(match, { type: 'REQUEST_NEXT_HINT' });
    expect(match.phase).toBe('hintLoading');
    expect(match.teams[active].abilities.lockCut?.used).toBe(true);
  });

  it('تلميح زيادة lowers V once and still opens the Ajeebha window', () => {
    let match = revealFirst(makeMatch({ blue: ['revealNext', 'riskBonus'], amber: ['revealNext', 'lockCut'] }), 1);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'revealNext' });
    expect(match).toMatchObject({ phase: 'ajeebhaWindow', round: { value: 4, nextHintNumber: 2 } });
  });

  it('دبل النقاط works for a counteranswer and never stacks a wrong penalty', () => {
    let match = transition(revealFirst(makeMatch({ blue: ['riskBonus', 'lockCut'], amber: ['riskBonus', 'replaceTarget'] })), { type: 'START_SPOKEN_ANSWER' });
    match = transition(match, { type: 'LOCK_FIRST_ANSWER' });
    const second = match.round.answerFlow!.secondTeamId;
    match = transition(match, { type: 'USE_ABILITY', teamId: second, abilityId: 'riskBonus' });
    match = transition(match, { type: 'LOCK_SECOND_ANSWER' });
    let correct = transition(match, { type: 'MARK_ANSWER', slot: 'first', correct: false });
    correct = transition(correct, { type: 'MARK_ANSWER', slot: 'second', correct: true });
    expect(transition(correct, { type: 'CONFIRM_JUDGMENT' }).round.scoreDelta[second]).toBe(5);

    let wrong = transition(match, { type: 'MARK_ANSWER', slot: 'first', correct: true });
    wrong = transition(wrong, { type: 'MARK_ANSWER', slot: 'second', correct: false });
    expect(transition(wrong, { type: 'CONFIRM_JUDGMENT' }).round.scoreDelta[second]).toBe(-1);
  });

  it('removes راجع جوابك from new selections', () => {
    expect(() => createMatch({
      teams: [{ id: 'blue', name: 'أ' }, { id: 'amber', name: 'ب' }], length: 'quick',
      selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
      abilities: { blue: ['riskBonus', 'secondChance'], amber: ['lockCut', 'revealNext'] }, seed: 1,
    })).toThrow(/غير متاحة/);
  });

  it('replaces a target only before auction and keeps the discarded target excluded', () => {
    const match = makeMatch();
    const current = match.round.schedule;
    const target = targets.find((candidate) => candidate.categoryId === current.categoryId
      && candidate.difficulty === current.difficulty && !match.schedule.some((round) => round.targetId === candidate.id))!;
    const replacement: ScheduleRound = { ...current, targetId: target.id };
    const changed = transition(match, { type: 'HOST_REPLACE_TARGET', replacement });
    expect(changed.excludedTargetIds).toContain(current.targetId);
    expect(changed.round.schedule.targetId).toBe(target.id);
  });

  it('uses a whole backup target before hint one without changing V', () => {
    const match = transition(lockBid(makeMatch(), 2), { type: 'REQUEST_FIRST_HINT' });
    const current = match.round.schedule;
    const target = targets.find((candidate) => candidate.categoryId === current.categoryId
      && candidate.difficulty === current.difficulty
      && candidate.hints.every((hint) => hint.type === 'text')
      && !match.schedule.some((round) => round.targetId === candidate.id))!;
    const changed = transition(match, { type: 'USE_BACKUP_TARGET', replacement: { ...current, targetId: target.id } });
    expect(changed).toMatchObject({ phase: 'hintLoading', round: { value: 4, pendingHintNumber: 1, revealedClues: 0 } });
    expect(changed.round.fallbackLog.at(-1)).toMatchObject({
      hintPosition: 1,
      contentVersion: String(contentBankV3.version),
    });
  });

  it('uses a same-position fallback after a media failure', () => {
    const match = transition(transition(lockBid(), { type: 'REQUEST_FIRST_HINT' }), { type: 'HINT_FAILED', reason: 'media-failure' });
    expect(match).toMatchObject({ phase: 'mainAttempt', round: { revealedClues: 1, hintLoadStatus: 'fallback' } });
    expect(match.round.fallbackLog.at(-1)).toMatchObject({
      hintPosition: 1,
      reason: 'media-failure',
      contentVersion: String(contentBankV3.version),
    });
  });

  it('queues answer-safe question reports without changing score', () => {
    const match = revealFirst();
    const reported = transition(match, { type: 'REPORT_QUESTION', reason: 'unclear-wording' });
    expect(reported.metrics.reports).toHaveLength(1);
    expect(reported.metrics.reports[0]).toMatchObject({
      targetId: match.round.schedule.targetId,
      hintPosition: 1,
      contentVersion: String(contentBankV3.version),
      queued: true,
    });
    expect(reported.teams).toEqual(match.teams);
  });

  it('supports negative scores, undo, redo, and a full sudden-death round', () => {
    const ready = revealFirst(makeMatch(), 1);
    const first = ready.round.attemptTeamId!;
    const wrong = judge(beginNormalJudgment(ready), false, false);
    expect(wrong.teams[first].score).toBe(-1);
    expect(transition(wrong, { type: 'UNDO' }).phase).toBe('hostJudgment');
    expect(transition(transition(wrong, { type: 'UNDO' }), { type: 'REDO' }).phase).toBe('roundResult');

    const tied = { ...wrong, teams: { blue: { ...wrong.teams.blue, score: 0 }, amber: { ...wrong.teams.amber, score: 0 } }, roundIndex: wrong.schedule.length - 1 };
    const suddenDeath = transition(tied, { type: 'NEXT_ROUND' });
    expect(suddenDeath).toMatchObject({ tieBreak: true, phase: 'roundIntro' });
    expect(suddenDeath.auction.turnTeamId).toBe(other(suddenDeath.round.schedule.ownerTeamId));
  });
});
