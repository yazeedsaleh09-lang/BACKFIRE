import { describe, expect, it } from 'vitest';
import { createMatch, transition, type MatchState } from '../game/engine';
import { createResultPresentation, formatSignedDelta } from './resultPresentation';

const input = {
  teams: [{ id: 'blue' as const, name: 'الصقور' }, { id: 'amber' as const, name: 'النشامى' }] as const,
  length: 'quick' as const,
  selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] } as const,
  abilities: { blue: ['riskBonus', 'lockCut'], amber: ['replaceTarget', 'revealNext'] } as const,
  seed: 77,
};

function attemptState(): MatchState {
  let match = createMatch(input);
  match = transition(match, { type: 'OPEN_AUCTION' });
  const bidder = match.auction.turnTeamId;
  match = transition(match, { type: 'PLACE_BID', teamId: bidder, clues: 3 });
  match = transition(match, { type: 'PASS', teamId: bidder === 'blue' ? 'amber' : 'blue' });
  match = transition(match, { type: 'REQUEST_FIRST_HINT' });
  return transition(match, { type: 'HINT_READY' });
}

function normalResult(firstCorrect: boolean, secondCorrect: boolean): MatchState {
  let match = transition(attemptState(), { type: 'START_SPOKEN_ANSWER' });
  match = transition(match, { type: 'LOCK_FIRST_ANSWER' });
  match = transition(match, { type: 'LOCK_SECOND_ANSWER' });
  match = transition(match, { type: 'MARK_ANSWER', slot: 'first', correct: firstCorrect });
  match = transition(match, { type: 'MARK_ANSWER', slot: 'second', correct: secondCorrect });
  return transition(match, { type: 'CONFIRM_JUDGMENT' });
}

function ajeebhaResult(challengerCorrect: boolean, activeCorrect: boolean, challengerScore = 0): MatchState {
  let match = transition(attemptState(), { type: 'REQUEST_NEXT_HINT' });
  const challenger = match.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
  match = { ...match, teams: { ...match.teams, [challenger]: { ...match.teams[challenger], score: challengerScore } } };
  match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: challenger });
  match = transition(match, { type: 'LOCK_FIRST_ANSWER' });
  match = transition(match, { type: 'LOCK_SECOND_ANSWER' });
  match = transition(match, { type: 'MARK_ANSWER', slot: 'first', correct: challengerCorrect });
  match = transition(match, { type: 'MARK_ANSWER', slot: 'second', correct: activeCorrect });
  return transition(match, { type: 'CONFIRM_JUDGMENT' });
}

describe('V4 result presentation', () => {
  it('isolates signed Arabic score deltas', () => {
    expect(formatSignedDelta(3)).toBe('+٣');
    expect(formatSignedDelta(-2)).toBe('−٢');
    expect(formatSignedDelta(0)).toBe('٠');
  });

  it('builds winner math from the already-applied score', () => {
    const match = normalResult(true, false);
    const teamId = match.round.attemptTeamId!;
    expect(createResultPresentation(match)).toMatchObject({
      kind: 'correct', teamId, title: 'جبتوها!', delta: 3, change: '+٣', math: '٠ + ٣ = ٣',
    });
  });

  it('shows the failed Ajeebha penalty and permits a negative total', () => {
    const match = ajeebhaResult(false, false);
    const challenger = match.round.ajeebhaTeamId!;
    expect(createResultPresentation(match)).toMatchObject({
      kind: 'failed-ajeebha', teamId: challenger, delta: -1, change: '−١', math: '٠ − ١ = -١',
    });
  });

  it('shows full V for a successful active counteranswer after failed Ajeebha', () => {
    const match = ajeebhaResult(false, true, 6);
    const active = match.round.attemptTeamId!;
    const result = createResultPresentation(match);
    expect(result).toMatchObject({ kind: 'correct', teamId: active, delta: 3, change: '+٣' });
    expect(match.round.scoreDelta[match.round.ajeebhaTeamId!]).toBe(-1);
  });

  it('distinguishes an opponent counteranswer and a scoreless tied round', () => {
    const opportunity = normalResult(false, true);
    expect(createResultPresentation(opportunity)).toMatchObject({ kind: 'opportunity', title: 'استغلوا الفرصة!', change: '+٣' });
    const tied = {
      ...opportunity,
      teams: { blue: { ...opportunity.teams.blue, score: 4 }, amber: { ...opportunity.teams.amber, score: 4 } },
      round: { ...opportunity.round, resolution: 'none' as const, scoreDelta: { blue: 0, amber: 0 } },
    };
    expect(createResultPresentation(tied)).toMatchObject({ kind: 'tie', title: 'الجولة تعادلت', delta: 0, change: '٠' });
  });
});
