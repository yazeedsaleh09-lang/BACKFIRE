import { describe, expect, it } from 'vitest';
import { createMatch, transition } from './engine';

const makeMatch = () => createMatch({
  teams: [{ id: 'blue', name: 'الصقور' }, { id: 'amber', name: 'النشامى' }],
  length: 'quick',
  selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
  seed: 7,
});

describe('game state machine', () => {
  it('follows the legal intro to auction path', () => {
    let match = makeMatch();
    match = transition(match, { type: 'BEGIN_ROUND' });
    match = transition(match, { type: 'REVEAL_CATEGORY' });
    match = transition(match, { type: 'REVEAL_FIRST_CLUE' });
    expect(match.phase).toBe('auction');
  });

  it('rejects illegal transitions without changing state', () => {
    const match = makeMatch();
    expect(() => transition(match, { type: 'PLACE_BID', teamId: 'blue', clues: 3 })).toThrow();
  });

  it('requires strictly lower bids and locks on pass', () => {
    let match = makeMatch();
    match = transition(transition(transition(match, { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' }), { type: 'REVEAL_FIRST_CLUE' });
    const opener = match.auction.turnTeamId;
    const other = opener === 'blue' ? 'amber' : 'blue';
    match = transition(match, { type: 'PLACE_BID', teamId: opener, clues: 4 });
    expect(() => transition(match, { type: 'PLACE_BID', teamId: other, clues: 4 })).toThrow();
    match = transition(match, { type: 'PLACE_BID', teamId: other, clues: 2 });
    match = transition(match, { type: 'PASS', teamId: opener });
    expect(match.phase).toBe('bidLocked');
    expect(match.round.attemptTeamId).toBe(other);
    expect(match.round.value).toBe(4);
  });

  it.each([[1, 5], [2, 4], [3, 3], [4, 2], [5, 1]])('scores bid %i as %i', (bid, value) => {
    let match = makeMatch();
    match = transition(transition(transition(match, { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' }), { type: 'REVEAL_FIRST_CLUE' });
    const opener = match.auction.turnTeamId;
    match = transition(match, { type: 'PLACE_BID', teamId: opener, clues: bid });
    match = transition(match, { type: 'PASS', teamId: opener === 'blue' ? 'amber' : 'blue' });
    expect(match.round.value).toBe(value);
  });

  it('prevents another bid after a bid of one', () => {
    let match = makeMatch();
    match = transition(transition(transition(match, { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' }), { type: 'REVEAL_FIRST_CLUE' });
    const opener = match.auction.turnTeamId;
    const other = opener === 'blue' ? 'amber' : 'blue';
    match = transition(match, { type: 'PLACE_BID', teamId: opener, clues: 1 });
    expect(() => transition(match, { type: 'PLACE_BID', teamId: other, clues: 0 })).toThrow();
  });

  it('protects the first 12 seconds, then allows a correct cut for full points', () => {
    let match = readyAttempt(makeMatch(), 3);
    const cutter = match.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
    expect(() => transition(match, { type: 'ACTIVATE_CUT', teamId: cutter })).toThrow();
    match = transition(match, { type: 'TICK', seconds: 12 });
    const frozen = match.round.timerRemaining;
    match = transition(match, { type: 'ACTIVATE_CUT', teamId: cutter });
    expect(match.round.timerRemaining).toBe(frozen);
    match = transition(match, { type: 'SUBMIT_CUT', teamId: cutter, correct: true });
    expect(match.phase).toBe('finalReveal');
    expect(match.teams[cutter].score).toBe(3);
    expect(match.teams[cutter].cutAvailable).toBe(false);
  });

  it('deducts a failed cut, resumes exact time, blocks steal and clamps score at zero', () => {
    let match = readyAttempt(makeMatch(), 2);
    const cutter = match.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
    match = transition(match, { type: 'TICK', seconds: 13 });
    const remaining = match.round.timerRemaining;
    match = transition(match, { type: 'ACTIVATE_CUT', teamId: cutter });
    match = transition(match, { type: 'SUBMIT_CUT', teamId: cutter, correct: false });
    expect(match.teams[cutter].score).toBe(0);
    expect(match.round.timerRemaining).toBe(remaining);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'BEGIN_STEAL' });
    expect(match.phase).toBe('finalReveal');
  });

  it('reveals one extra clue for a normal steal, except after a bid of five', () => {
    let match = readyAttempt(makeMatch(), 3);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'BEGIN_STEAL' });
    expect(match.round.revealedClues).toBe(4);
    match = readyAttempt(makeMatch(), 5);
    match = transition(match, { type: 'MAIN_TIMEOUT' });
    match = transition(match, { type: 'BEGIN_STEAL' });
    expect(match.round.revealedClues).toBe(5);
  });

  it('manual correction after a failed cut safely replaces the round ledger', () => {
    let match = readyAttempt(makeMatch(), 2);
    const cutter = match.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
    match = transition(match, { type: 'TICK', seconds: 12 });
    match = transition(match, { type: 'ACTIVATE_CUT', teamId: cutter });
    match = transition(match, { type: 'SUBMIT_CUT', teamId: cutter, correct: false });
    match = transition(match, { type: 'SUBMIT_MAIN', correct: true });
    match = transition(match, { type: 'MANUAL_CORRECT', subject: 'cut' });
    expect(match.teams[cutter].score).toBe(4);
    expect(match.teams[match.round.attemptTeamId!].score).toBe(0);
  });

  it('scores a successful steal and supports steal correction', () => {
    let match = readyAttempt(makeMatch(), 4);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false, answer: 'خطأ' });
    match = transition(match, { type: 'BEGIN_STEAL' });
    const thief = match.round.stealTeamId!;
    match = transition(match, { type: 'SUBMIT_STEAL', correct: true, answer: 'صحيح' });
    expect(match.teams[thief].score).toBe(2);
    expect(match.metrics.steals[thief]).toBe(1);
    match = transition(match, { type: 'MANUAL_CORRECT', subject: 'main' });
    expect(match.teams[thief].score).toBe(0);
    expect(match.teams[match.round.attemptTeamId!].score).toBe(2);
  });

  it('handles a failed or timed-out steal without points', () => {
    let match = readyAttempt(makeMatch(), 5);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'BEGIN_STEAL' });
    expect(transition(match, { type: 'SUBMIT_STEAL', correct: false }).round.resolution).toBe('none');
    expect(transition(match, { type: 'STEAL_TIMEOUT' }).round.resolution).toBe('none');
  });

  it('advances rounds, pauses safely, and ends a non-tied match', () => {
    let match = readyAttempt(makeMatch(), 5);
    match = transition(match, { type: 'PAUSE' });
    expect(transition(match, { type: 'RESUME' }).phase).toBe('mainAttempt');
    match = { ...match, phase: 'recap', roundIndex: 0 };
    match = transition(match, { type: 'NEXT_ROUND' });
    expect(match.phase).toBe('roundIntro');
    match = { ...match, phase: 'recap', roundIndex: match.schedule.length - 1, teams: { ...match.teams, blue: { ...match.teams.blue, score: 1 } } };
    expect(transition(match, { type: 'NEXT_ROUND' }).phase).toBe('results');
  });

  it('creates a cut-free tie-break and continues after the visible coin toss', () => {
    let match = makeMatch();
    match = { ...match, phase: 'recap', roundIndex: match.schedule.length - 1 };
    match = transition(match, { type: 'NEXT_ROUND' });
    expect(match.phase).toBe('tieBreakCoin');
    expect(match.tieBreak).toBe(true);
    match = transition(match, { type: 'COIN_TOSS_COMPLETE' });
    expect(match.phase).toBe('categoryReveal');
    const attempt = { ...match, phase: 'mainAttempt' as const, round: { ...match.round, attemptTeamId: 'blue' as const, timerElapsed: 12, timerRemaining: 13 } };
    expect(() => transition(attempt, { type: 'ACTIVATE_CUT', teamId: 'amber' })).toThrow();
  });

  it('walks answer reveal, scoring and recap phases', () => {
    let match = readyAttempt(makeMatch(), 5);
    match = transition(match, { type: 'SUBMIT_MAIN', correct: true });
    match = transition(match, { type: 'REVEAL_ANSWER' });
    match = transition(match, { type: 'COMPLETE_SCORING' });
    expect(match.phase).toBe('recap');
  });
});

function readyAttempt(match: ReturnType<typeof makeMatch>, bid: number) {
  let next = transition(transition(transition(match, { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' }), { type: 'REVEAL_FIRST_CLUE' });
  const opener = next.auction.turnTeamId;
  next = transition(next, { type: 'PLACE_BID', teamId: opener, clues: bid });
  next = transition(next, { type: 'PASS', teamId: opener === 'blue' ? 'amber' : 'blue' });
  next = transition(next, { type: 'REVEAL_EARNED_CLUES' });
  return transition(next, { type: 'START_ATTEMPT' });
}
