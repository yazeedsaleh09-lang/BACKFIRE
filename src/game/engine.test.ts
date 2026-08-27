import { describe, expect, it } from 'vitest';
import { targets } from '../content';
import { createMatch, transition, type AbilityId, type MatchState } from './engine';
import { abilityCatalog, defaultRules } from './rules';

const otherTeam = (team: 'blue' | 'amber') => team === 'blue' ? 'amber' : 'blue';
const completeAbilityPair = (selected: AbilityId[] = []): AbilityId[] => {
  const completed = [...selected];
  for (const abilityId of Object.keys(abilityCatalog) as AbilityId[]) {
    if (completed.length >= 2) break;
    if (!completed.includes(abilityId)) completed.push(abilityId);
  }
  return completed;
};

const makeMatch = (abilities: Partial<Record<'blue' | 'amber', AbilityId[]>> = {
  blue: ['riskBonus', 'lockCut'],
  amber: ['secondChance', 'revealNext'],
}) => createMatch({
  teams: [{ id: 'blue', name: 'الصقور' }, { id: 'amber', name: 'النشامى' }],
  length: 'quick',
  selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
  abilities: { blue: completeAbilityPair(abilities.blue), amber: completeAbilityPair(abilities.amber) },
  seed: 7,
});

function openAuction(match = makeMatch()): MatchState {
  return transition(
    transition(transition(match, { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' }),
    { type: 'OPEN_AUCTION' },
  );
}

function lockBid(match = makeMatch(), bid = 3): MatchState {
  let next = openAuction(match);
  const opener = next.auction.turnTeamId;
  next = transition(next, { type: 'PLACE_BID', teamId: opener, clues: bid });
  return transition(next, { type: 'PASS', teamId: otherTeam(opener) });
}

function requestAndUnlockFirstHint(match = makeMatch(), bid = 3): MatchState {
  let next = lockBid(match, bid);
  next = transition(next, { type: 'REQUEST_FIRST_HINT' });
  next = transition(next, { type: 'HINT_READY' });
  return transition(next, { type: 'TICK', seconds: 2 });
}

function requestAndUnlockNextHint(match: MatchState): MatchState {
  let next = transition(match, { type: 'REQUEST_NEXT_HINT' });
  next = transition(next, { type: 'HINT_READY' });
  return transition(next, { type: 'TICK', seconds: 2 });
}

describe('V3 canonical game state machine', () => {
  it('creates a V3 match and exposes the canonical Arabic ability names', () => {
    const match = makeMatch();
    expect(match.version).toBe(3);
    expect(Object.values(abilityCatalog).map((ability) => ability.label)).toEqual([
      'دبل النقاط', 'راجع جوابك', 'الأولوية لنا', 'تلميح زيادة', 'غيّر الهدف',
    ]);
    expect(() => makeMatch({ blue: ['riskBonus', 'lockCut', 'revealNext'], amber: ['secondChance', 'revealNext'] })).toThrow(/قدرتين/);
    expect(() => createMatch({
      teams: [{ id: 'blue', name: 'أ' }, { id: 'amber', name: 'ب' }],
      length: 'quick', selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
      abilities: { blue: ['riskBonus'], amber: ['secondChance', 'revealNext'] }, seed: 1,
    })).toThrow(/بالضبط/);
    expect(() => createMatch({
      teams: [{ id: 'blue', name: 'أ' }, { id: 'amber', name: 'ب' }],
      length: 'quick', selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
      abilities: { blue: ['riskBonus', 'riskBonus'], amber: ['secondChance', 'revealNext'] }, seed: 1,
    })).toThrow(/مختلفتين/);
  });

  it('reveals category, opens a pre-auction window, and leaks no hint before the bid locks', () => {
    let match = transition(makeMatch(), { type: 'BEGIN_ROUND' });
    match = transition(match, { type: 'REVEAL_CATEGORY' });
    const target = targets.find((candidate) => candidate.id === match.round.schedule.targetId)!;
    expect(match.phase).toBe('preAuction');
    expect(match.round.revealedClues).toBe(0);
    expect(match.round.pendingHintNumber).toBeUndefined();
    const preAuctionState = JSON.stringify(match.round);
    expect(preAuctionState).not.toContain(target.primaryAnswer);
    for (const clue of target.clues) expect(preAuctionState).not.toContain(clue);
    match = transition(match, { type: 'OPEN_AUCTION' });
    expect(match.phase).toBe('auction');
    expect(match.round.revealedClues).toBe(0);
    expect(() => transition(match, { type: 'REQUEST_FIRST_HINT' })).toThrow();
  });

  it('makes the category-owner opponent open and enforces strictly lower, in-turn bids', () => {
    let match = openAuction();
    const opener = otherTeam(match.round.schedule.ownerTeamId);
    expect(match.auction.turnTeamId).toBe(opener);
    match = transition(match, { type: 'PLACE_BID', teamId: opener, clues: 4 });
    expect(() => transition(match, { type: 'PLACE_BID', teamId: opener, clues: 3 })).toThrow();
    expect(() => transition(match, { type: 'PLACE_BID', teamId: otherTeam(opener), clues: 4 })).toThrow();
    match = transition(match, { type: 'PLACE_BID', teamId: otherTeam(opener), clues: 2 });
    match = transition(match, { type: 'PASS', teamId: opener });
    expect(match.round).toMatchObject({ bid: 2, value: 4, attemptTeamId: otherTeam(opener), revealedClues: 0 });
  });

  it.each([[1, 5], [2, 4], [3, 3], [4, 2], [5, 1]])(
    'locks %i purchased hints to %i points',
    (bid, value) => expect(lockBid(makeMatch(), bid).round.value).toBe(value),
  );

  it('loads the first hint only after auction and enforces a two-second reading lock', () => {
    let match = lockBid(makeMatch(), 3);
    match = transition(match, { type: 'REQUEST_FIRST_HINT' });
    expect(match.phase).toBe('hintLoading');
    expect(match.round.revealedClues).toBe(0);
    expect(() => transition(match, { type: 'SUBMIT_MAIN', correct: true })).toThrow();
    match = transition(match, { type: 'HINT_READY' });
    expect(match.phase).toBe('hintReadingLock');
    expect(match.round.revealedClues).toBe(1);
    expect(match.round.hintLockRemaining).toBe(2);
    expect(() => transition(match, { type: 'SUBMIT_MAIN', correct: true })).toThrow();
    expect(() => transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: otherTeam(match.round.attemptTeamId!) })).toThrow();
    match = transition(match, { type: 'TICK' });
    expect(match.phase).toBe('hintReadingLock');
    match = transition(match, { type: 'TICK' });
    expect(match.phase).toBe('mainAttempt');
    expect(match.round.timerRemaining).toBe(match.rules.mainAttemptSeconds);
  });

  it('uses an accessible fallback without skipping the reading lock when media loading fails', () => {
    let match = transition(lockBid(makeMatch(), 2), { type: 'REQUEST_FIRST_HINT' });
    match = transition(match, { type: 'HINT_FAILED' });
    expect(match.phase).toBe('hintReadingLock');
    expect(match.round.hintLoadStatus).toBe('fallback');
    expect(match.round.revealedClues).toBe(1);
  });

  it('reveals purchased hints progressively and never changes the auction-locked value', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 2);
    expect(match.round.value).toBe(4);
    match = requestAndUnlockNextHint(match);
    expect(match.round).toMatchObject({ revealedClues: 2, value: 4 });
    expect(() => transition(match, { type: 'REQUEST_NEXT_HINT' })).toThrow(/المشتراة/);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: true, answer: 'صحيح' });
    expect(match.teams[match.round.attemptTeamId!].score).toBe(4);
  });

  it('awards a correct أجيبها interruption value minus one with a minimum of one', () => {
    for (const bid of [1, 5]) {
      let match = requestAndUnlockFirstHint(makeMatch(), bid);
      const opponent = otherTeam(match.round.attemptTeamId!);
      match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
      expect(match.phase).toBe('ajeebhaAttempt');
      match = transition(match, { type: 'SUBMIT_AJEEBHA', teamId: opponent, correct: true, answer: 'صح' });
      expect(match.teams[opponent].score).toBe(Math.max(1, match.round.value - 1));
      expect(match.round.resolution).toBe('ajeebha');
    }
  });

  it('allows only the opponent to interrupt after the lock and freezes the exact active timer', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 3);
    const active = match.round.attemptTeamId!;
    const opponent = otherTeam(active);
    match = transition(match, { type: 'TICK', seconds: 7 });
    const remaining = match.round.timerRemaining;
    expect(() => transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: active })).toThrow();
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
    expect(match.round.timerRemaining).toBe(remaining);
    expect(transition(match, { type: 'TICK', seconds: 3 }).round.timerRemaining).toBe(remaining);
  });

  it('penalizes failed أجيبها by one, resumes the same hint/time, and rejects repeats', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 2);
    const opponent = otherTeam(match.round.attemptTeamId!);
    match = transition(match, { type: 'TICK', seconds: 6 });
    const remaining = match.round.timerRemaining;
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
    match = transition(match, { type: 'SUBMIT_AJEEBHA', teamId: opponent, correct: false, answer: '' });
    expect(match.phase).toBe('mainAttempt');
    expect(match.teams[opponent].score).toBe(-1);
    expect(match.round).toMatchObject({ revealedClues: 1, timerRemaining: remaining, ajeebhaUsed: true, failedAjeebhaTeamId: opponent });
    expect(() => transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent })).toThrow(/الجولة/);
  });

  it('gives one other-team opportunity after an ordinary active-team failure', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 2);
    const active = match.round.attemptTeamId!;
    const opponent = otherTeam(active);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false, answer: 'خطأ' });
    expect(match.phase).toBe('mainResult');
    expect(match.teams[active].score).toBe(0);
    match = transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    expect(match.phase).toBe('opponentOpportunity');
    expect(match.round.revealedClues).toBe(1);
    match = transition(match, { type: 'SUBMIT_OPPONENT', teamId: opponent, correct: true, answer: 'صح' });
    expect(match.teams[opponent].score).toBe(3);
    expect(match.round.resolution).toBe('opportunity');
  });

  it('resolves the active-team timeout authoritatively and rejects stale scoring actions', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 4);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'TICK', seconds: match.rules.mainAttemptSeconds });
    expect(match.phase).toBe('mainResult');
    expect(match.round.timerRemaining).toBe(0);
    expect(() => transition(match, { type: 'SUBMIT_MAIN', correct: true })).toThrow();
    expect(() => transition(match, { type: 'REQUEST_ANSWER_REVIEW', subject: 'main', teamId: active, answer: 'متأخر' })).toThrow();
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'riskBonus' })).toThrow();
    match = transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    const opponent = otherTeam(match.round.attemptTeamId!);
    match = transition(match, { type: 'SUBMIT_OPPONENT', teamId: opponent, correct: false, answer: '' });
    expect(match.phase).toBe('finalReveal');
    expect(match.teams[opponent].score).toBe(0);
  });

  it('rejects invalid timer deltas and caps elapsed time to the remaining attempt', () => {
    const match = requestAndUnlockFirstHint(makeMatch(), 4);
    expect(() => transition(match, { type: 'TICK', seconds: 0 })).toThrow(/المؤقت/);
    expect(() => transition(match, { type: 'TICK', seconds: Number.NaN })).toThrow(/المؤقت/);
    const expired = transition(match, { type: 'TICK', seconds: match.rules.mainAttemptSeconds + 50 });
    expect(expired.round.timerRemaining).toBe(0);
    expect(expired.round.timerElapsed).toBe(match.rules.mainAttemptSeconds);
  });

  it('does not grant a second opportunity after the opponent already failed أجيبها', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 3);
    const opponent = otherTeam(match.round.attemptTeamId!);
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
    match = transition(match, { type: 'SUBMIT_AJEEBHA', teamId: opponent, correct: false });
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    expect(match.phase).toBe('finalReveal');
  });

  it('pauses timers during host review and pause', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 3);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'TICK', seconds: 4 });
    match = transition(match, { type: 'REQUEST_ANSWER_REVIEW', subject: 'main', teamId: active, answer: 'قريب' });
    expect(() => transition(match, { type: 'TICK', seconds: 2 })).toThrow();
    match = transition(match, { type: 'HOST_VERDICT', verdict: 'incorrect' });
    match = transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    match = transition(match, { type: 'PAUSE' });
    const frozen = match.round.timerRemaining;
    expect(() => transition(match, { type: 'TICK' })).toThrow();
    match = transition(match, { type: 'RESUME' });
    expect(match.round.timerRemaining).toBe(frozen);
  });

  it('makes الأولوية لنا protect only the currently visible hint', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['lockCut'], amber: ['lockCut'] }), 2);
    const active = match.round.attemptTeamId!;
    const opponent = otherTeam(active);
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'lockCut' });
    expect(match.round.priorityProtectedHint).toBe(1);
    expect(() => transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent })).toThrow(/الأولوية/);
    match = transition(match, { type: 'REQUEST_NEXT_HINT' });
    expect(match.round.priorityProtectedHint).toBeUndefined();
    match = transition(transition(match, { type: 'HINT_READY' }), { type: 'TICK', seconds: 2 });
    expect(transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent }).phase).toBe('ajeebhaAttempt');
  });

  it('offers تلميح زيادة after purchased hints and reduces reward by one', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['revealNext'], amber: ['revealNext'] }), 1);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'revealNext' });
    expect(match.phase).toBe('hintLoading');
    expect(match.round.value).toBe(4);
    match = transition(transition(match, { type: 'HINT_READY' }), { type: 'TICK', seconds: 2 });
    expect(match.round.revealedClues).toBe(2);
  });

  it('rejects تلميح زيادة when every hint is already visible', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['revealNext'], amber: ['revealNext'] }), 5);
    for (let index = 1; index < 5; index += 1) match = requestAndUnlockNextHint(match);
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: match.round.attemptTeamId!, abilityId: 'revealNext' })).toThrow(/تلميح/);
  });

  it('offers راجع جوابك after the first miss and gives a final timed attempt', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['secondChance'], amber: ['secondChance'] }), 1);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'secondChance' });
    expect(match.phase).toBe('hintLoading');
    expect(match.round.value).toBe(3);
    match = transition(transition(match, { type: 'HINT_READY' }), { type: 'TICK', seconds: 2 });
    expect(match.round).toMatchObject({ revealedClues: 2, secondChanceUsed: true, timerRemaining: match.rules.opportunitySeconds });
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    expect(transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' }).phase).toBe('opponentOpportunity');
  });

  it('rejects راجع جوابك when no additional hint exists', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['secondChance'], amber: ['secondChance'] }), 5);
    for (let index = 1; index < 5; index += 1) match = requestAndUnlockNextHint(match);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'secondChance' })).toThrow(/تلميح/);
  });

  it('uses دبل النقاط before an answer: correct +2, incorrect exactly -1', () => {
    let correct = requestAndUnlockFirstHint(makeMatch({ blue: ['riskBonus'], amber: ['riskBonus'] }), 2);
    const active = correct.round.attemptTeamId!;
    correct = transition(correct, { type: 'USE_ABILITY', teamId: active, abilityId: 'riskBonus' });
    correct = transition(correct, { type: 'SUBMIT_MAIN', correct: true });
    expect(correct.teams[active].score).toBe(6);
    let wrong = requestAndUnlockFirstHint(makeMatch({ blue: ['riskBonus'], amber: ['riskBonus'] }), 2);
    const wrongActive = wrong.round.attemptTeamId!;
    wrong = transition(wrong, { type: 'USE_ABILITY', teamId: wrongActive, abilityId: 'riskBonus' });
    wrong = transition(wrong, { type: 'SUBMIT_MAIN', correct: false });
    expect(wrong.teams[wrongActive].score).toBe(-1);
  });

  it('changes a target only before auction and permanently discards the old target', () => {
    let match = transition(transition(makeMatch({ blue: ['replaceTarget'], amber: ['replaceTarget'] }), { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' });
    const current = match.round.schedule;
    const replacementTarget = targets.find((target) => target.categoryId === current.categoryId
      && target.difficulty === current.difficulty && !match.schedule.some((round) => round.targetId === target.id));
    expect(replacementTarget).toBeDefined();
    match = transition(match, {
      type: 'USE_ABILITY', teamId: current.ownerTeamId, abilityId: 'replaceTarget', replacement: { ...current, targetId: replacementTarget!.id },
    });
    expect(match.round.discardedTargetIds).toContain(current.targetId);
    expect(match.round.revealedClues).toBe(0);
    match = transition(match, { type: 'OPEN_AUCTION' });
    expect(() => transition(match, {
      type: 'USE_ABILITY', teamId: current.ownerTeamId, abilityId: 'replaceTarget', replacement: current,
    })).toThrow();
  });

  it('deduplicates event ids so rapid double submissions cannot duplicate scoring', () => {
    const match = requestAndUnlockFirstHint(makeMatch(), 3);
    const active = match.round.attemptTeamId!;
    const scored = transition(match, { type: 'SUBMIT_MAIN', correct: true, eventId: 'answer-1' });
    const duplicate = transition(scored, { type: 'SUBMIT_MAIN', correct: true, eventId: 'answer-1' });
    expect(duplicate).toBe(scored);
    expect(duplicate.teams[active].score).toBe(3);
    expect(duplicate.metrics.correct[active]).toBe(1);
  });

  it('excludes ticks from undo and safely restores state actions', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 3);
    const historyLength = match.history.past.length;
    match = transition(match, { type: 'TICK', seconds: 2 });
    expect(match.history.past).toHaveLength(historyLength);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: true });
    match = transition(match, { type: 'UNDO' });
    expect(match.phase).toBe('mainAttempt');
    match = transition(match, { type: 'REDO' });
    expect(match.phase).toBe('finalReveal');
  });

  it('restarts a resolved round without leaking scores, metrics, or ability use', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['riskBonus'], amber: ['riskBonus'] }), 3);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'riskBonus' });
    match = transition(match, { type: 'SUBMIT_MAIN', correct: true });
    match = transition(match, { type: 'RESTART_ROUND' });
    expect(match.phase).toBe('roundIntro');
    expect(match.teams[active].score).toBe(0);
    expect(match.metrics.correct[active]).toBe(0);
    expect(match.teams[active].abilities.riskBonus).toMatchObject({ available: true, used: false });
  });

  it('keeps host score corrections independent from round restart', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 3);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'HOST_ADJUST_SCORE', teamId: active, delta: 2, reason: 'تصحيح المنظم' });
    match = transition(match, { type: 'SUBMIT_MAIN', correct: true });
    match = transition(match, { type: 'RESTART_ROUND' });
    expect(match.teams[active].score).toBe(2);
    expect(match.metrics.hostAdjustments).toHaveLength(1);
  });

  it('reviews a main answer without ticking the frozen timer', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 3);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'REQUEST_ANSWER_REVIEW', subject: 'main', teamId: active, answer: 'قريب' });
    expect(match.phase).toBe('answerReview');
    match = transition(match, { type: 'HOST_VERDICT', verdict: 'correct' });
    expect(match.phase).toBe('finalReveal');
    expect(match.teams[active].score).toBe(3);
  });

  it('caps history and processed event ids to bounded sizes', () => {
    let match = makeMatch();
    for (let index = 0; index < 130; index += 1) {
      match = transition(match, { type: 'HOST_ADJUST_SCORE', teamId: 'blue', delta: 1, reason: `تصحيح ${index}`, eventId: `event-${index}` });
    }
    expect(match.history.past.length).toBeLessThanOrEqual(100);
    expect(match.processedEventIds.length).toBeLessThanOrEqual(100);
  });

  it('resolves an أجيبها! timeout authoritatively and rejects its stale answer', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 2);
    const opponent = otherTeam(match.round.attemptTeamId!);
    match = transition(match, { type: 'TICK', seconds: 9 });
    const activeTime = match.round.timerRemaining;
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
    match = transition(match, { type: 'TICK', seconds: match.rules.ajeebhaAnswerSeconds });
    expect(match).toMatchObject({ phase: 'mainAttempt', round: { timerRemaining: activeTime, ajeebhaUsed: true } });
    expect(match.teams[opponent].score).toBe(-1);
    expect(() => transition(match, { type: 'SUBMIT_AJEEBHA', teamId: opponent, correct: true })).toThrow();
  });

  it('resolves an other-team timeout authoritatively and rejects stale scoring or review', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 2);
    match = transition(match, { type: 'TICK', seconds: match.rules.mainAttemptSeconds });
    match = transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    const opponent = match.round.opponentOpportunityTeamId!;
    const revealed = match.round.revealedClues;
    match = transition(match, { type: 'TICK', seconds: match.rules.opportunitySeconds });
    expect(match).toMatchObject({ phase: 'finalReveal', round: { resolution: 'none', revealedClues: revealed } });
    expect(() => transition(match, { type: 'SUBMIT_OPPONENT', teamId: opponent, correct: true })).toThrow();
    expect(() => transition(match, { type: 'REQUEST_ANSWER_REVIEW', subject: 'opportunity', teamId: opponent, answer: 'متأخر' })).toThrow();
  });

  it('keeps explicit timeout actions authoritative for defensive integrations', () => {
    let interruption = requestAndUnlockFirstHint(makeMatch(), 3);
    const opponent = otherTeam(interruption.round.attemptTeamId!);
    interruption = transition(interruption, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
    expect(() => transition(interruption, { type: 'AJEEBHA_TIMEOUT' })).toThrow(/ما زال/);
    interruption = transition(
      { ...interruption, round: { ...interruption.round, cutTimerRemaining: 0 } },
      { type: 'AJEEBHA_TIMEOUT' },
    );
    expect(interruption).toMatchObject({ phase: 'mainAttempt', teams: { [opponent]: { score: -1 } } });

    let opportunity = requestAndUnlockFirstHint(makeMatch(), 3);
    opportunity = transition(opportunity, { type: 'SUBMIT_MAIN', correct: false });
    opportunity = transition(opportunity, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    expect(() => transition(opportunity, { type: 'OPPONENT_TIMEOUT' })).toThrow(/ما زال/);
    opportunity = transition(
      { ...opportunity, round: { ...opportunity.round, timerRemaining: 0 } },
      { type: 'OPPONENT_TIMEOUT' },
    );
    expect(opportunity).toMatchObject({ phase: 'finalReveal', round: { resolution: 'none' } });
  });

  it('treats a missing timer on an active recovered أجيبها! attempt as a full attempt', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 3);
    const opponent = otherTeam(match.round.attemptTeamId!);
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
    const recovered = { ...match, round: { ...match.round, cutTimerRemaining: undefined } };

    expect(transition(recovered, {
      type: 'REQUEST_ANSWER_REVIEW', subject: 'ajeebha', teamId: opponent, answer: 'قريب',
    }).phase).toBe('answerReview');
    expect(transition(recovered, {
      type: 'SUBMIT_AJEEBHA', teamId: opponent, correct: true,
    }).phase).toBe('finalReveal');
  });

  it('rejects abilities for the wrong actor and outside their exact timing windows', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['riskBonus', 'revealNext'], amber: ['riskBonus', 'revealNext'] }), 3);
    const active = match.round.attemptTeamId!;
    const opponent = otherTeam(active);
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: opponent, abilityId: 'riskBonus' })).toThrow(/المسيطر/);
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'revealNext' })).toThrow(/المشتراة/);
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'riskBonus' });
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'riskBonus' })).toThrow(/متاحة/);
  });

  it('clears current-hint priority protection as soon as the active team answers', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['lockCut'], amber: ['lockCut'] }), 3);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'lockCut' });
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    expect(match.round.priorityProtectedHint).toBeUndefined();
    match = transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    expect(match.phase).toBe('opponentOpportunity');
  });

  it('deduplicates a rapid bid event before turn validation can mutate auction state twice', () => {
    const match = openAuction();
    const bidder = match.auction.turnTeamId;
    const bid = transition(match, { type: 'PLACE_BID', teamId: bidder, clues: 4, eventId: 'bid-4' });
    const duplicate = transition(bid, { type: 'PLACE_BID', teamId: bidder, clues: 4, eventId: 'bid-4' });
    expect(duplicate).toBe(bid);
    expect(duplicate.metrics.bids[bidder]).toEqual([4]);
  });

  it('preserves a loading or reading-lock recovery phase through pause and exact resume', () => {
    let loading = transition(lockBid(makeMatch(), 2), { type: 'REQUEST_FIRST_HINT' });
    loading = transition(loading, { type: 'PAUSE' });
    expect(transition(loading, { type: 'RESUME' }).phase).toBe('hintLoading');

    let reading = transition(transition(lockBid(makeMatch(), 2), { type: 'REQUEST_FIRST_HINT' }), { type: 'HINT_READY' });
    reading = transition(reading, { type: 'TICK' });
    const remaining = reading.round.hintLockRemaining;
    reading = transition(reading, { type: 'PAUSE' });
    reading = transition(reading, { type: 'RESUME' });
    expect(reading).toMatchObject({ phase: 'hintReadingLock', round: { hintLockRemaining: remaining } });
  });

  it('rolls back a failed interruption penalty and metrics when the host skips the round', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 2);
    const opponent = otherTeam(match.round.attemptTeamId!);
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
    match = transition(match, { type: 'SUBMIT_AJEEBHA', teamId: opponent, correct: false });
    const current = match.round.schedule;
    const replacementTarget = targets.find((target) => target.categoryId === current.categoryId
      && target.difficulty === current.difficulty && !match.schedule.some((round) => round.targetId === target.id));
    expect(replacementTarget).toBeDefined();
    match = transition(match, { type: 'HOST_SKIP_TARGET', replacement: { ...current, targetId: replacementTarget!.id } });
    expect(match.teams[opponent].score).toBe(0);
    expect(match.metrics.failedAjeebha[opponent]).toBe(0);
    expect(match.phase).toBe('roundIntro');
  });

  it('covers the complete reveal, scoring, recap, next-round, tie-break, and results transitions', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 3);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: true });
    match = transition(match, { type: 'REVEAL_ANSWER' });
    expect(match.phase).toBe('scoring');
    match = transition(match, { type: 'COMPLETE_SCORING' });
    expect(match.phase).toBe('recap');
    match = transition(match, { type: 'NEXT_ROUND' });
    expect(match).toMatchObject({ phase: 'roundIntro', roundIndex: 1, round: { revealedClues: 0, ajeebhaUsed: false } });

    const tiedEnd = { ...match, phase: 'recap' as const, roundIndex: match.schedule.length - 1, teams: {
      blue: { ...match.teams.blue, score: 4 }, amber: { ...match.teams.amber, score: 4 },
    } };
    let tied = transition(tiedEnd, { type: 'NEXT_ROUND' });
    expect(tied.phase).toBe('tieBreakCoin');
    tied = transition(tied, { type: 'COIN_TOSS_COMPLETE' });
    expect(tied.phase).toBe('categoryReveal');

    const wonEnd = { ...tiedEnd, teams: { ...tiedEnd.teams, blue: { ...tiedEnd.teams.blue, score: 5 } } };
    expect(transition(wonEnd, { type: 'NEXT_ROUND' }).phase).toBe('results');
  });

  it('supports host review for أجيبها! and the other-team opportunity', () => {
    let interruption = requestAndUnlockFirstHint(makeMatch(), 3);
    const opponent = otherTeam(interruption.round.attemptTeamId!);
    interruption = transition(interruption, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
    interruption = transition(interruption, { type: 'REQUEST_ANSWER_REVIEW', subject: 'ajeebha', teamId: opponent, answer: 'قريب' });
    interruption = transition(interruption, { type: 'HOST_VERDICT', verdict: 'correct' });
    expect(interruption).toMatchObject({ phase: 'finalReveal', round: { resolution: 'ajeebha' } });

    let opportunity = requestAndUnlockFirstHint(makeMatch(), 3);
    opportunity = transition(opportunity, { type: 'SUBMIT_MAIN', correct: false });
    opportunity = transition(opportunity, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    const other = opportunity.round.opponentOpportunityTeamId!;
    opportunity = transition(opportunity, { type: 'REQUEST_ANSWER_REVIEW', subject: 'opportunity', teamId: other, answer: 'خطأ' });
    opportunity = transition(opportunity, { type: 'HOST_VERDICT', verdict: 'incorrect' });
    expect(opportunity).toMatchObject({ phase: 'finalReveal', round: { resolution: 'none' } });
  });

  it('allows manual correction to move a resolved round between answer subjects', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 3);
    const active = match.round.attemptTeamId!;
    const opponent = otherTeam(active);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    match = transition(match, { type: 'SUBMIT_OPPONENT', teamId: opponent, correct: false });
    match = transition(match, { type: 'MANUAL_CORRECT', subject: 'opportunity' });
    expect(match.teams[opponent].score).toBe(2);
    expect(match.metrics.opportunities[opponent]).toBe(1);
    match = transition(match, { type: 'MANUAL_CORRECT', subject: 'main' });
    expect(match.teams[opponent].score).toBe(0);
    expect(match.teams[active].score).toBe(3);
  });

  it('preserves دبل النقاط when manual correction awards the active answer', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['riskBonus', 'lockCut'], amber: ['riskBonus', 'lockCut'] }), 3);
    const active = match.round.attemptTeamId!;
    const opponent = otherTeam(active);
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'riskBonus' });
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    match = transition(match, { type: 'SUBMIT_OPPONENT', teamId: opponent, correct: true });
    match = transition(match, { type: 'MANUAL_CORRECT', subject: 'main' });
    expect(match.teams[active].score).toBe(5);
    expect(match.teams[opponent].score).toBe(0);
    expect(match.round.scoreBreakdown).toMatchObject({ base: 3, abilityBonus: 2, total: 5 });
  });

  it('removes دبل النقاط when manual correction awards an أجيبها! answer', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['riskBonus', 'lockCut'], amber: ['riskBonus', 'lockCut'] }), 3);
    const active = match.round.attemptTeamId!;
    const opponent = otherTeam(active);
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
    match = transition(match, { type: 'SUBMIT_AJEEBHA', teamId: opponent, correct: false });
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'riskBonus' });
    match = transition(match, { type: 'SUBMIT_MAIN', correct: true });
    expect(match.teams[active].score).toBe(5);
    match = transition(match, { type: 'MANUAL_CORRECT', subject: 'ajeebha' });
    expect(match.teams[active].score).toBe(0);
    expect(match.teams[opponent].score).toBe(2);
    expect(match.round.scoreBreakdown).toMatchObject({ base: 2, abilityBonus: 0, total: 2 });
  });

  it('keeps compatibility action aliases deterministic under V3 scoring', () => {
    let match = requestAndUnlockFirstHint(makeMatch(), 3);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'BEGIN_STEAL' });
    match = transition(match, { type: 'SUBMIT_STEAL', correct: true });
    expect(match.round.resolution).toBe('opportunity');
    expect(match.round.opponentOpportunityTeamId && match.teams[match.round.opponentOpportunityTeamId].score).toBe(2);
  });

  it('rejects malformed ownership, pending hints, passes, answers, and timeouts without mutation', () => {
    const auction = openAuction();
    expect(() => transition(auction, { type: 'PASS', teamId: auction.auction.turnTeamId })).toThrow(/التمرير/);

    const loading = transition(lockBid(makeMatch(), 2), { type: 'REQUEST_FIRST_HINT' });
    expect(() => transition({ ...loading, round: { ...loading.round, pendingHintNumber: 2 } }, { type: 'HINT_READY' })).toThrow(/ترتيب/);

    const attempt = requestAndUnlockFirstHint(makeMatch(), 2);
    expect(() => transition({ ...attempt, round: { ...attempt.round, attemptTeamId: undefined } }, { type: 'SUBMIT_MAIN', correct: true })).toThrow(/فريق/);
    expect(() => transition({ ...attempt, round: { ...attempt.round, attemptTeamId: undefined, timerRemaining: 0 } }, { type: 'MAIN_TIMEOUT' })).toThrow(/فريق/);
    expect(() => transition({ ...attempt, phase: 'ajeebhaAttempt', round: { ...attempt.round, ajeebhaTeamId: undefined, failedCutTeamId: undefined } }, { type: 'AJEEBHA_TIMEOUT' })).toThrow(/نشطة/);
    expect(() => transition({ ...attempt, phase: 'opponentOpportunity', round: { ...attempt.round, opponentOpportunityTeamId: undefined, stealTeamId: undefined } }, { type: 'SUBMIT_STEAL', correct: true })).toThrow(/نشطة/);
  });

  it('validates replacement equality, ownership, availability, and host-score inputs', () => {
    let match = transition(transition(makeMatch({ blue: ['replaceTarget'], amber: ['replaceTarget'] }), { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' });
    const current = match.round.schedule;
    const replacementTarget = targets.find((target) => target.categoryId === current.categoryId
      && target.difficulty === current.difficulty && !match.schedule.some((round) => round.targetId === target.id));
    expect(replacementTarget).toBeDefined();
    const replacement = { ...current, targetId: replacementTarget!.id };
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: otherTeam(current.ownerTeamId), abilityId: 'replaceTarget', replacement })).toThrow(/مالك/);
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: current.ownerTeamId, abilityId: 'replaceTarget' })).toThrow(/بديل/);
    expect(() => transition(match, { type: 'HOST_REPLACE_TARGET', replacement: { ...replacement, ownerTeamId: otherTeam(current.ownerTeamId) } })).toThrow(/ملكية/);
    expect(() => transition(match, { type: 'HOST_REPLACE_TARGET', replacement: { ...replacement, difficulty: current.difficulty === 'easy' ? 'hard' : 'easy' } })).toThrow(/الصعوبة/);
    expect(() => transition(match, { type: 'HOST_REPLACE_TARGET', replacement: current })).toThrow(/مستخدم/);
    match = transition(match, { type: 'HOST_REPLACE_TARGET', replacement });
    expect(match.round.schedule.targetId).toBe(replacementTarget!.id);

    expect(() => transition(match, { type: 'HOST_ADJUST_SCORE', teamId: 'blue', delta: 0, reason: 'x' })).toThrow(/صحيح/);
    expect(() => transition(match, { type: 'HOST_ADJUST_SCORE', teamId: 'blue', delta: 21, reason: 'x' })).toThrow(/صحيح/);
    expect(() => transition(match, { type: 'HOST_ADJUST_SCORE', teamId: 'blue', delta: 1, reason: '  ' })).toThrow(/مطلوب/);
  });

  it('keeps every replaced target excluded across restart and later replacement attempts', () => {
    let match = transition(transition(makeMatch({ blue: ['replaceTarget', 'riskBonus'], amber: ['replaceTarget', 'riskBonus'] }), { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' });
    const original = match.round.schedule;
    const replacementTarget = targets.find((target) => target.categoryId === original.categoryId
      && target.difficulty === original.difficulty && !match.schedule.some((round) => round.targetId === target.id));
    expect(replacementTarget).toBeDefined();
    match = transition(match, { type: 'USE_ABILITY', teamId: original.ownerTeamId, abilityId: 'replaceTarget', replacement: { ...original, targetId: replacementTarget!.id } });
    expect(match.excludedTargetIds).toContain(original.targetId);
    match = transition(match, { type: 'RESTART_ROUND' });
    expect(match.excludedTargetIds).toContain(original.targetId);
    expect(() => transition({ ...match, phase: 'preAuction' }, { type: 'HOST_REPLACE_TARGET', replacement: original })).toThrow(/مستبعد/);
  });

  it('rejects empty undo/redo and resumes a defensive paused snapshot to round intro', () => {
    const match = makeMatch();
    expect(() => transition(match, { type: 'UNDO' })).toThrow(/تراجع/);
    expect(() => transition(match, { type: 'REDO' })).toThrow(/إعادة/);
    const paused = { ...match, phase: 'paused' as const, phaseBeforePause: undefined };
    expect(transition(paused, { type: 'RESUME' }).phase).toBe('roundIntro');
  });

  it('rejects a repeated راجع جوابك state even if a corrupt client re-enables its button', () => {
    let match = requestAndUnlockFirstHint(makeMatch({ blue: ['secondChance'], amber: ['secondChance'] }), 2);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    const corrupt = {
      ...match,
      round: { ...match.round, secondChanceUsed: true },
      teams: { ...match.teams, [active]: { ...match.teams[active], abilities: {
        ...match.teams[active].abilities,
        secondChance: { ...match.teams[active].abilities.secondChance!, available: true, used: false },
      } } },
    };
    expect(() => transition(corrupt, { type: 'USE_ABILITY', teamId: active, abilityId: 'secondChance' })).toThrow(/من قبل/);
  });

  it('records only the actual راجع جوابك reduction when the one-point floor applies', () => {
    const custom = createMatch({
      teams: [{ id: 'blue', name: 'الصقور' }, { id: 'amber', name: 'النشامى' }],
      length: 'quick',
      selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
      abilities: { blue: ['secondChance', 'lockCut'], amber: ['secondChance', 'lockCut'] },
      rules: { ...defaultRules, secondChancePenalty: 10 },
      seed: 7,
    });
    let match = requestAndUnlockFirstHint(custom, 1);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'secondChance' });
    expect(match.round).toMatchObject({ value: 1, scoreBreakdown: { abilityPenalty: -4, total: 1 } });
  });

  it('records only the actual تلميح زيادة reduction when the one-point floor applies', () => {
    const custom = createMatch({
      teams: [{ id: 'blue', name: 'الصقور' }, { id: 'amber', name: 'النشامى' }],
      length: 'quick',
      selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
      abilities: { blue: ['revealNext', 'lockCut'], amber: ['revealNext', 'lockCut'] },
      rules: { ...defaultRules, revealNextPenalty: 10 },
      seed: 7,
    });
    let match = requestAndUnlockFirstHint(custom, 1);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'revealNext' });
    expect(match.round).toMatchObject({ value: 1, scoreBreakdown: { abilityPenalty: -4, total: 1 } });
  });

  it('keeps the defensive START_ATTEMPT alias behind the reading lock', () => {
    let match = transition(transition(lockBid(makeMatch(), 2), { type: 'REQUEST_FIRST_HINT' }), { type: 'HINT_READY' });
    expect(() => transition(match, { type: 'START_ATTEMPT' })).toThrow(/قراءة/);
    match = { ...match, round: { ...match.round, hintLockRemaining: 0 } };
    expect(transition(match, { type: 'START_ATTEMPT' })).toMatchObject({ phase: 'mainAttempt', round: { timerElapsed: 0 } });
  });

  it('defends fallback ids, timers, ownership, and absent controlling-team branches', () => {
    const unseeded = createMatch({
      teams: [{ id: 'blue', name: 'أ' }, { id: 'amber', name: 'ب' }],
      length: 'quick',
      selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
      abilities: { blue: ['riskBonus', 'lockCut'], amber: ['secondChance', 'revealNext'] },
    });
    expect(unseeded.id).toMatch(/^match-\d+$/);

    const attempt = requestAndUnlockFirstHint(makeMatch(), 2);
    const opponent = otherTeam(attempt.round.attemptTeamId!);
    const interrupting = transition(attempt, { type: 'ACTIVATE_AJEEBHA', teamId: opponent });
    const timerFallback = transition({ ...interrupting, round: { ...interrupting.round, cutTimerRemaining: undefined } }, { type: 'TICK' });
    expect(timerFallback.round.cutTimerRemaining).toBe(interrupting.rules.ajeebhaAnswerSeconds - 1);
    expect(() => transition(interrupting, { type: 'SUBMIT_AJEEBHA', teamId: interrupting.round.attemptTeamId!, correct: true })).toThrow(/غير صحيح/);

    const failed = transition(attempt, { type: 'SUBMIT_MAIN', correct: false });
    expect(() => transition({ ...failed, round: { ...failed.round, attemptTeamId: undefined } }, { type: 'BEGIN_OPPONENT_OPPORTUNITY' })).toThrow(/فريق أساسي/);
    expect(() => transition(attempt, { type: 'REQUEST_ANSWER_REVIEW', subject: 'main', teamId: opponent, answer: 'x' })).toThrow(/ملكية/);
    expect(() => transition({ ...attempt, phase: 'steal' }, { type: 'REQUEST_ANSWER_REVIEW', subject: 'main', teamId: attempt.round.attemptTeamId!, answer: 'x' })).toThrow(/غير مسموح/);
  });
});
