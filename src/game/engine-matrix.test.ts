import { describe, expect, it } from 'vitest';
import { createMatch, transition, type MatchState } from './engine';
import type { TeamId } from './schedule';

type Bid = 1 | 2 | 3 | 4 | 5;

const other = (teamId: TeamId): TeamId => teamId === 'blue' ? 'amber' : 'blue';

function readyMatch(bid: Bid): MatchState {
  let state = createMatch({
    teams: [{ id: 'blue', name: 'الصقور' }, { id: 'amber', name: 'النشامى' }],
    length: 'quick',
    selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
    abilities: { blue: ['riskBonus', 'lockCut'], amber: ['revealNext', 'replaceTarget'] },
    seed: 41,
  });
  state = transition(state, { type: 'OPEN_AUCTION' });
  const opener = state.auction.turnTeamId;
  state = transition(state, { type: 'PLACE_BID', teamId: opener, clues: bid });
  state = transition(state, { type: 'PASS', teamId: other(opener) });
  state = transition(state, { type: 'REQUEST_FIRST_HINT' });
  return transition(state, { type: 'HINT_READY' });
}

function normalJudgment(state: MatchState): MatchState {
  let next = transition(state, { type: 'START_SPOKEN_ANSWER' });
  next = transition(next, { type: 'LOCK_FIRST_ANSWER' });
  return transition(next, { type: 'LOCK_SECOND_ANSWER' });
}

function ajeebhaJudgment(state: MatchState): MatchState {
  const active = state.round.attemptTeamId!;
  let next = transition(state, { type: 'REQUEST_NEXT_HINT' });
  next = transition(next, { type: 'ACTIVATE_AJEEBHA', teamId: other(active) });
  next = transition(next, { type: 'LOCK_FIRST_ANSWER' });
  return transition(next, { type: 'LOCK_SECOND_ANSWER' });
}

function judge(state: MatchState, firstCorrect: boolean, secondCorrect: boolean): MatchState {
  let next = transition(state, { type: 'MARK_ANSWER', slot: 'first', correct: firstCorrect });
  next = transition(next, { type: 'MARK_ANSWER', slot: 'second', correct: secondCorrect });
  return transition(next, { type: 'CONFIRM_JUDGMENT' });
}

const bids = [[1, 5], [2, 4], [3, 3], [4, 2], [5, 1]] as const;
const outcomes = [[true, false], [false, true], [true, true], [false, false]] as const;

function readyAjeebhaValue(bid: Bid, value: number): MatchState {
  const ready = readyMatch(bid === 1 ? 2 : bid);
  return bid === 1 ? { ...ready, round: { ...ready.round, value } } : ready;
}

describe.each(bids)('normal scoring matrix at bid %i / V=%i', (bid, value) => {
  it.each(outcomes)('scores first=%s and second=%s', (firstCorrect, secondCorrect) => {
    const ready = readyMatch(bid);
    const first = ready.round.attemptTeamId!;
    const second = other(first);
    const result = judge(normalJudgment(ready), firstCorrect, secondCorrect);

    expect(result.round.scoreDelta[first]).toBe(firstCorrect ? value : secondCorrect ? 0 : -1);
    expect(result.round.scoreDelta[second]).toBe(firstCorrect ? 0 : secondCorrect ? value : 0);
  });
});

describe.each(bids)('Ajeebha scoring matrix at bid %i / V=%i', (bid, value) => {
  it.each(outcomes)('scores challenger=%s and active=%s', (challengerCorrect, activeCorrect) => {
    // V=5 cannot naturally reach an Ajeebha window because a one-hint bid has no
    // next purchased hint. Injecting that value here isolates the scoring invariant.
    const ready = readyAjeebhaValue(bid, value);
    const active = ready.round.attemptTeamId!;
    const challenger = other(active);
    const result = judge(ajeebhaJudgment(ready), challengerCorrect, activeCorrect);

    expect(result.round.scoreDelta[challenger]).toBe(challengerCorrect ? value : -1);
    expect(result.round.scoreDelta[active]).toBe(challengerCorrect ? 0 : activeCorrect ? value : 0);
  });
});
