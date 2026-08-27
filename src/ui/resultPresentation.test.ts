import { describe, expect, it } from 'vitest';
import { createMatch, transition, type MatchState } from '../game/engine';
import { createResultPresentation, formatSignedDelta } from './resultPresentation';

const input = {
  teams: [{ id: 'blue' as const, name: 'الصقور' }, { id: 'amber' as const, name: 'النشامى' }] as const,
  length: 'quick' as const,
  selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] } as const,
  abilities: { blue: ['riskBonus', 'lockCut'], amber: ['secondChance', 'revealNext'] } as const,
  seed: 77,
};

function attemptState(): MatchState {
  let match = createMatch(input);
  match = transition(match, { type: 'BEGIN_ROUND' });
  match = transition(match, { type: 'REVEAL_CATEGORY' });
  match = transition(match, { type: 'OPEN_AUCTION' });
  const bidder = match.auction.turnTeamId;
  match = transition(match, { type: 'PLACE_BID', teamId: bidder, clues: 3 });
  match = transition(match, { type: 'PASS', teamId: bidder === 'blue' ? 'amber' : 'blue' });
  match = transition(match, { type: 'REQUEST_FIRST_HINT' });
  match = transition(match, { type: 'HINT_READY' });
  match = transition(match, { type: 'TICK', seconds: 2 });
  match = transition(match, { type: 'REQUEST_NEXT_HINT' });
  match = transition(match, { type: 'HINT_READY' });
  match = transition(match, { type: 'TICK', seconds: 2 });
  match = transition(match, { type: 'REQUEST_NEXT_HINT' });
  match = transition(match, { type: 'HINT_READY' });
  return transition(match, { type: 'TICK', seconds: 2 });
}

describe('result presentation', () => {
  it('isolates signed Arabic score deltas', () => {
    expect(formatSignedDelta(3)).toBe('+٣');
    expect(formatSignedDelta(-2)).toBe('−٢');
    expect(formatSignedDelta(0)).toBe('٠');
  });

  it('builds correct-answer score math from the already-applied score', () => {
    let match = attemptState();
    const teamId = match.round.attemptTeamId!;
    match = { ...match, teams: { ...match.teams, [teamId]: { ...match.teams[teamId], score: 5 } } };
    match = transition(match, { type: 'SUBMIT_MAIN', correct: true });

    expect(createResultPresentation(match)).toMatchObject({
      kind: 'correct',
      teamId,
      title: 'جبتوها!',
      delta: 3,
      change: '+٣',
      math: '٥ + ٣ = ٨',
    });
  });

  it('shows the failed Ajeebha penalty and the new total in logical LTR order', () => {
    let match = transition(attemptState(), { type: 'TICK', seconds: 12 });
    const cutter = match.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
    match = { ...match, teams: { ...match.teams, [cutter]: { ...match.teams[cutter], score: 6 } } };
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: cutter });
    match = transition(match, { type: 'SUBMIT_AJEEBHA', teamId: cutter, correct: false });
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });

    expect(createResultPresentation(match)).toMatchObject({
      kind: 'failed-ajeebha',
      teamId: cutter,
      title: 'أجيبها! ما ضبطت',
      delta: -1,
      change: '−١',
      math: '٦ − ١ = ٥',
      scoreFloorApplied: false,
    });
  });

  it('allows the failed Ajeebha penalty to take a team below zero', () => {
    let match = transition(attemptState(), { type: 'TICK', seconds: 12 });
    const cutter = match.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: cutter });
    match = transition(match, { type: 'SUBMIT_AJEEBHA', teamId: cutter, correct: false });
    match = transition(match, { type: 'SUBMIT_MAIN', correct: false });
    match = transition(match, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });

    expect(createResultPresentation(match)).toMatchObject({
      kind: 'failed-ajeebha',
      teamId: cutter,
      delta: -1,
      change: '−١',
      math: '٠ − ١ = -١',
      scoreFloorApplied: false,
    });
  });

  it('distinguishes a successful opponent opportunity and a scoreless tied round', () => {
    let opportunity = attemptState();
    opportunity = transition(opportunity, { type: 'SUBMIT_MAIN', correct: false });
    opportunity = transition(opportunity, { type: 'BEGIN_OPPONENT_OPPORTUNITY' });
    opportunity = transition(opportunity, { type: 'SUBMIT_OPPONENT', teamId: opportunity.round.opponentOpportunityTeamId!, correct: true });
    expect(createResultPresentation(opportunity)).toMatchObject({ kind: 'opportunity', title: 'استغلوا الفرصة!', change: '+٢' });

    const tied = { ...opportunity, teams: { blue: { ...opportunity.teams.blue, score: 4 }, amber: { ...opportunity.teams.amber, score: 4 } }, round: { ...opportunity.round, resolution: 'none' as const, scoreDelta: { blue: 0, amber: 0 } } };
    expect(createResultPresentation(tied)).toMatchObject({ kind: 'tie', title: 'الجولة تعادلت', delta: 0, change: '٠' });
  });
});
