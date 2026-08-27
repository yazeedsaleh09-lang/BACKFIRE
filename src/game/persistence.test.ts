import { beforeEach, describe, expect, it, vi } from 'vitest';
import { targets } from '../content';
import { createMatch, transition } from './engine';
import { clearSavedMatch, loadRecentTargets, loadSavedMatch, rememberTargets, saveMatch } from './persistence';
import type { TeamId } from './schedule';

const input = {
  teams: [{ id: 'blue' as const, name: 'الأزرق' }, { id: 'amber' as const, name: 'الكهرماني' }] as const,
  length: 'quick' as const,
  selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] } as const,
  abilities: { blue: ['riskBonus', 'lockCut'], amber: ['secondChance', 'revealNext'] } as const,
  seed: 20,
};

function createAjeebhaAttempt() {
  let match = createMatch(input);
  match = transition(transition(transition(match, { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' }), { type: 'OPEN_AUCTION' });
  const opener = match.auction.turnTeamId;
  match = transition(match, { type: 'PLACE_BID', teamId: opener, clues: 3 });
  match = transition(match, { type: 'PASS', teamId: opener === 'blue' ? 'amber' : 'blue' });
  match = transition(match, { type: 'REQUEST_FIRST_HINT' });
  match = transition(match, { type: 'HINT_READY' });
  match = transition(match, { type: 'TICK', seconds: 2 });
  const teamId: TeamId = match.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
  return { match: transition(match, { type: 'ACTIVATE_AJEEBHA', teamId }), teamId };
}

describe('saved match recovery', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips every major phase and restores timers paused', () => {
    let match = createMatch(input);
    match = transition(transition(transition(match, { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' }), { type: 'OPEN_AUCTION' });
    const opener = match.auction.turnTeamId;
    match = transition(match, { type: 'PLACE_BID', teamId: opener, clues: 3 });
    match = transition(match, { type: 'PASS', teamId: opener === 'blue' ? 'amber' : 'blue' });
    match = transition(match, { type: 'REQUEST_FIRST_HINT' });
    match = transition(match, { type: 'HINT_READY' });
    match = transition(match, { type: 'TICK', seconds: 2 });
    match = transition(match, { type: 'TICK', seconds: 7 });
    saveMatch(match);
    const restored = loadSavedMatch();
    expect(restored?.phase).toBe('paused');
    expect(restored?.phaseBeforePause).toBe('mainAttempt');
    expect(restored?.round.timerRemaining).toBe(18);
    expect(restored?.version).toBe(3);
  });

  it('discards corrupt and old BACKFIRE state safely', () => {
    localStorage.setItem('ajeebha.match.v1', '{bad json');
    localStorage.setItem('dass.product.v1.session', 'legacy');
    expect(loadSavedMatch()).toBeNull();
  });

  it('clears only the current saved match', () => {
    localStorage.setItem('ajeebha.audio.v1', 'keep');
    saveMatch(createMatch(input));
    clearSavedMatch();
    expect(loadSavedMatch()).toBeNull();
    expect(localStorage.getItem('ajeebha.audio.v1')).toBe('keep');
  });

  it('keeps, filters, deduplicates, and bounds recent targets', () => {
    localStorage.setItem('ajeebha.recent.v1', JSON.stringify(['one', 2, 'two']));
    expect(loadRecentTargets()).toEqual(['one', 'two']);
    rememberTargets(['two', ...Array.from({ length: 95 }, (_, index) => `target-${index}`)]);
    const recent = loadRecentTargets();
    expect(recent).toHaveLength(90);
    expect(new Set(recent).size).toBe(90);
  });

  it('handles invalid recent data and unavailable storage without stopping play', () => {
    localStorage.setItem('ajeebha.recent.v1', '{bad');
    expect(loadRecentTargets()).toEqual([]);
    localStorage.setItem('ajeebha.recent.v1', JSON.stringify({ nope: true }));
    expect(loadRecentTargets()).toEqual([]);
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(() => saveMatch(createMatch(input))).not.toThrow();
    expect(() => rememberTargets(['one'])).not.toThrow();
    setSpy.mockRestore();
  });

  it('rejects structurally invalid saved matches and returns safe unpaused phases unchanged', () => {
    localStorage.setItem('ajeebha.match.v1', JSON.stringify({ version: 1, id: 'broken' }));
    expect(loadSavedMatch()).toBeNull();
    const ready = createMatch(input);
    saveMatch(ready);
    expect(localStorage.getItem('ajeebha.match.v3')).not.toBeNull();
    expect(loadSavedMatch()?.phase).toBe('matchReady');
  });

  it('migrates a structurally valid V1 snapshot to deterministic V3 defaults', () => {
    const current = createMatch(input);
    const legacy = {
      ...current,
      version: 1,
      teams: {
        blue: { id: 'blue', name: current.teams.blue.name, score: 4, cutAvailable: true },
        amber: { id: 'amber', name: current.teams.amber.name, score: 2, cutAvailable: false },
      },
      schedule: current.schedule.map((round) => Object.fromEntries(Object.entries(round).filter(([key]) => key !== 'difficulty'))),
      round: {
        ...current.round,
        schedule: Object.fromEntries(Object.entries(current.round.schedule).filter(([key]) => key !== 'difficulty')),
        scoreBreakdown: undefined,
        usedAbilityIds: undefined,
      },
      rules: undefined,
      history: undefined,
      metrics: {
        bids: current.metrics.bids,
        steals: current.metrics.steals,
        correct: current.metrics.correct,
        cuts: current.metrics.cuts,
      },
    };
    localStorage.setItem('ajeebha.match.v1', JSON.stringify(legacy));

    const restored = loadSavedMatch();
    expect(restored).toMatchObject({ version: 3, phase: 'matchReady', rules: expect.any(Object), history: { past: [], future: [] } });
    expect(restored?.teams.blue.abilities).toEqual({});
    expect(restored?.schedule.every((round) => Boolean(round.difficulty))).toBe(true);
    expect(restored?.teams.blue.score).toBe(4);
    expect(restored?.round).toMatchObject({ ajeebhaUsed: false, hintLoadStatus: 'idle', hintLockRemaining: 0 });
    expect(restored?.processedEventIds).toEqual([]);
  });

  it('migrates an active V2 save without revealing a pre-auction hint or duplicating interruption state', () => {
    const current = createMatch(input);
    const legacy = {
      ...current,
      version: 2,
      phase: 'firstClue',
      round: { ...current.round, revealedClues: 1, failedCutTeamId: 'amber', ajeebhaUsed: undefined },
      processedEventIds: undefined,
    };
    localStorage.setItem('ajeebha.match.v2', JSON.stringify(legacy));

    const restored = loadSavedMatch();

    expect(restored?.version).toBe(3);
    expect(restored?.phase).toBe('preAuction');
    expect(restored?.round.revealedClues).toBe(0);
    expect(restored?.round.ajeebhaUsed).toBe(true);
    expect(restored?.round.failedAjeebhaTeamId).toBe('amber');
  });

  it('restores a legacy interruption without a timer so it can submit immediately', () => {
    const { match, teamId } = createAjeebhaAttempt();
    const legacy = {
      ...match,
      version: 2,
      phase: 'cutAttempt',
      round: { ...match.round, ajeebhaTeamId: undefined, failedCutTeamId: teamId, cutTimerRemaining: undefined },
    };
    localStorage.setItem('ajeebha.match.v2', JSON.stringify(legacy));

    const restored = loadSavedMatch()!;
    const resumed = transition(restored, { type: 'RESUME' });
    const scored = transition(resumed, { type: 'SUBMIT_AJEEBHA', teamId, correct: true });

    expect(resumed.round.cutTimerRemaining).toBe(resumed.rules.ajeebhaAnswerSeconds);
    expect(scored.phase).toBe('finalReveal');
  });

  it('restores a missing interruption timer so answer review is immediately available', () => {
    const { match, teamId } = createAjeebhaAttempt();
    localStorage.setItem('ajeebha.match.v3', JSON.stringify({
      ...match,
      round: { ...match.round, cutTimerRemaining: undefined },
    }));

    const resumed = transition(loadSavedMatch()!, { type: 'RESUME' });
    const review = transition(resumed, { type: 'REQUEST_ANSWER_REVIEW', subject: 'ajeebha', teamId, answer: 'جواب' });

    expect(resumed.round.cutTimerRemaining).toBe(resumed.rules.ajeebhaAnswerSeconds);
    expect(review.phase).toBe('answerReview');
  });

  it('drops persisted undo snapshots so stale content ids cannot return after recovery', () => {
    let match = createMatch(input);
    match = transition(match, { type: 'BEGIN_ROUND' });
    expect(match.history.past.length).toBeGreaterThan(0);
    saveMatch(match);

    const restored = loadSavedMatch();

    expect(restored?.history).toEqual({ past: [], future: [] });
  });

  it('migrates legacy Childhood category and target ids in saved matches', () => {
    const match = createMatch(input);
    const legacyRound = { ...match.round.schedule, categoryId: 'childhood', targetId: 'childhood-pokemon' };
    const legacy = {
      ...match,
      selections: { ...match.selections, amber: ['childhood', ...match.selections.amber.slice(1)] },
      schedule: match.schedule.map((round, index) => index === 0 ? legacyRound : round),
      round: { ...match.round, schedule: legacyRound },
    };
    localStorage.setItem('ajeebha.match.v1', JSON.stringify(legacy));

    const restored = loadSavedMatch();
    expect(restored?.selections.amber[0]).toBe('anime');
    expect(restored?.schedule[0].categoryId).toBe('anime');
    expect(restored?.schedule[0].targetId).toBe('anime-pokemon');
    expect(restored?.round.schedule.categoryId).toBe('anime');
    expect(restored?.round.schedule.targetId).toBe('anime-pokemon');
  });

  it('migrates legacy recent target ids to Anime ids', () => {
    localStorage.setItem('ajeebha.recent.v1', JSON.stringify(['childhood-pokemon', 'anime-dragon-ball']));
    expect(loadRecentTargets()).toEqual(['anime-pokemon', 'anime-dragon-ball']);
  });

  it.each([
    ['clueReveal', 'mainAttempt'],
    ['cutAttempt', 'ajeebhaAttempt'],
    ['steal', 'opponentOpportunity'],
  ] as const)('maps the retired %s phase to %s', (legacyPhase, expectedPhase) => {
    const match = createMatch(input);
    localStorage.setItem('ajeebha.match.v2', JSON.stringify({ ...match, version: 2, phase: legacyPhase }));
    const restored = loadSavedMatch();
    expect(restored).toMatchObject({ phase: 'paused', phaseBeforePause: expectedPhase });
  });

  it('infers V2 ability ownership for safe round rollback and refreshes saved labels', () => {
    const match = createMatch({ ...input, abilities: { blue: ['riskBonus', 'lockCut'], amber: ['replaceTarget', 'revealNext'] } });
    const attemptTeamId = 'blue' as const;
    const ownerTeamId = match.round.schedule.ownerTeamId;
    const legacy = {
      ...match,
      version: 2,
      teams: {
        ...match.teams,
        blue: { ...match.teams.blue, abilities: { riskBonus: { ...match.teams.blue.abilities.riskBonus, label: 'old' } } },
      },
      round: {
        ...match.round,
        attemptTeamId,
        usedAbilityIds: ['riskBonus', 'replaceTarget'],
        usedAbilities: undefined,
      },
    };
    localStorage.setItem('ajeebha.match.v2', JSON.stringify(legacy));
    const restored = loadSavedMatch();
    expect(restored?.teams.blue.abilities.riskBonus?.label).toBe('دبل النقاط');
    expect(restored?.round.usedAbilities).toEqual([
      { teamId: attemptTeamId, abilityId: 'riskBonus' },
      { teamId: ownerTeamId, abilityId: 'replaceTarget' },
    ]);
  });

  it('rejects a structurally valid save whose scheduled target cannot be resolved', () => {
    const match = createMatch(input);
    const invalid = {
      ...match,
      schedule: match.schedule.map((round, index) => index === 0 ? { ...round, targetId: 'missing-target' } : round),
      round: { ...match.round, schedule: { ...match.round.schedule, targetId: 'missing-target' } },
    };
    localStorage.setItem('ajeebha.match.v3', JSON.stringify(invalid));
    expect(loadSavedMatch()).toBeNull();
    expect(localStorage.getItem('ajeebha.match.v3')).toBeNull();
  });

  it('rejects JSON null as a saved match instead of dereferencing it', () => {
    localStorage.setItem('ajeebha.match.v3', 'null');
    expect(loadSavedMatch()).toBeNull();
  });

  it('rejects only a corrupt newer key and recovers the next valid legacy save', () => {
    const legacy = createMatch(input);
    localStorage.setItem('ajeebha.match.v3', '{broken');
    localStorage.setItem('ajeebha.match.v2', JSON.stringify({ ...legacy, version: 2, metrics: undefined }));

    const restored = loadSavedMatch();

    expect(restored?.version).toBe(3);
    expect(restored?.id).toBe(legacy.id);
    expect(localStorage.getItem('ajeebha.match.v3')).toBeNull();
    expect(localStorage.getItem('ajeebha.match.v2')).not.toBeNull();
  });

  it('recovers a partial V1 save without selections, metrics, or ability metrics', () => {
    const current = createMatch(input);
    const unscheduledTargetId = targets.find((target) => !current.schedule.some((round) => round.targetId === target.id))!.id;
    const legacy = {
      ...current,
      version: 1,
      selections: undefined,
      metrics: undefined,
      excludedTargetIds: undefined,
      teams: {
        blue: { ...current.teams.blue, abilities: undefined },
        amber: { ...current.teams.amber, abilities: undefined },
      },
      round: {
        ...current.round,
        usedAbilities: undefined,
        discardedTargetIds: [unscheduledTargetId],
      },
    };
    localStorage.setItem('ajeebha.match.v1', JSON.stringify(legacy));

    const restored = loadSavedMatch();

    expect(restored).not.toBeNull();
    expect(restored?.version).toBe(3);
    expect(restored?.selections.blue).toEqual(current.schedule.filter((round) => round.ownerTeamId === 'blue').map((round) => round.categoryId));
    expect(restored?.metrics).toMatchObject({
      bids: { blue: [], amber: [] }, correct: { blue: 0, amber: 0 }, abilities: { blue: {}, amber: {} },
    });
    expect(restored?.teams.blue.abilities).toEqual({});
    expect(restored?.excludedTargetIds).toContain(unscheduledTargetId);
  });

  it('fills missing nested team metrics while preserving recoverable V2 values', () => {
    const current = createMatch(input);
    const legacy = {
      ...current,
      version: 2,
      metrics: {
        bids: { blue: [3] },
        correct: { amber: 2 },
        abilities: { blue: { riskBonus: 1 } },
      },
    };
    localStorage.setItem('ajeebha.match.v2', JSON.stringify(legacy));

    const restored = loadSavedMatch();

    expect(restored?.metrics.bids).toEqual({ blue: [3], amber: [] });
    expect(restored?.metrics.correct).toEqual({ blue: 0, amber: 2 });
    expect(restored?.metrics.abilities).toEqual({ blue: { riskBonus: 1 }, amber: {} });
  });
});
