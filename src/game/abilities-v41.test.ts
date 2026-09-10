import { beforeEach, describe, expect, it } from 'vitest';
import { createMatch, transition, type MatchState } from './engine';
import { loadSavedMatch } from './persistence';
import { abilityCatalog, defaultRules, type SelectableAbilityId } from './rules';
import type { TeamId } from './schedule';

const other = (teamId: TeamId): TeamId => teamId === 'blue' ? 'amber' : 'blue';

function makeMatch(abilities: Record<TeamId, readonly [SelectableAbilityId, SelectableAbilityId]> = {
  blue: ['riskBonus', 'lockCut'],
  amber: ['revealNext', 'extraTime'],
}) {
  return createMatch({
    teams: [{ id: 'blue', name: 'الصقور' }, { id: 'amber', name: 'النشامى' }],
    length: 'quick',
    selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
    abilities,
    seed: 7,
  });
}

function revealFirst(match: MatchState, bid: 1 | 2 | 3 | 4 | 5 = 3): MatchState {
  let next = transition(match, { type: 'OPEN_AUCTION' });
  const opener = next.auction.turnTeamId;
  next = transition(next, { type: 'PLACE_BID', teamId: opener, clues: bid });
  next = transition(next, { type: 'PASS', teamId: other(opener) });
  next = transition(next, { type: 'REQUEST_FIRST_HINT' });
  return transition(next, { type: 'HINT_READY' });
}

beforeEach(() => {
  localStorage.clear();
});

describe('V4.1 ability catalog contract', () => {
  it('offers exactly the four V4.1 selectable abilities with names that equal their effects', () => {
    expect(Object.keys(abilityCatalog).sort()).toEqual(['extraTime', 'lockCut', 'revealNext', 'riskBonus']);
    expect(abilityCatalog.riskBonus.label).toBe('نزيدها +٢');
    expect(abilityCatalog.lockCut.label).toBe('الأولوية لنا');
    expect(abilityCatalog.revealNext.label).toBe('تلميح زيادة');
    expect(abilityCatalog.extraTime.label).toBe('وقت زيادة');
  });

  it('rejects the retired blind replaceTarget ability at match creation', () => {
    expect(() => makeMatch({
      blue: ['riskBonus', 'lockCut'],
      amber: ['revealNext', 'replaceTarget' as SelectableAbilityId],
    })).toThrow(/غير متاحة/);
  });

  it('documents +15 seconds as the extraTime effect in the default rules', () => {
    expect(defaultRules.extraTimeSeconds).toBe(15);
  });
});

describe('وقت زيادة (extraTime)', () => {
  it('adds exactly +15 seconds once to the controlling team thinking window', () => {
    const ready = revealFirst(makeMatch({ blue: ['extraTime', 'riskBonus'], amber: ['extraTime', 'lockCut'] }));
    const active = ready.round.attemptTeamId!;
    const base = ready.round.timerRemaining;
    const boosted = transition(ready, { type: 'USE_ABILITY', teamId: active, abilityId: 'extraTime' });
    expect(boosted.round.timerRemaining).toBe(base + 15);
    expect(boosted.phase).toBe('mainAttempt');
    expect(boosted.teams[active].abilities.extraTime).toMatchObject({ available: false, used: true });
    expect(boosted.metrics.abilities[active].extraTime).toBe(1);
    expect(() => transition(boosted, { type: 'USE_ABILITY', teamId: active, abilityId: 'extraTime' })).toThrow(/غير متاحة/);
  });

  it('is legal only during the thinking window', () => {
    const match = makeMatch({ blue: ['extraTime', 'riskBonus'], amber: ['extraTime', 'lockCut'] });
    expect(() => transition(match, { type: 'USE_ABILITY', teamId: 'blue', abilityId: 'extraTime' })).toThrow();
    const auction = transition(match, { type: 'OPEN_AUCTION' });
    expect(() => transition(auction, { type: 'USE_ABILITY', teamId: auction.auction.turnTeamId, abilityId: 'extraTime' })).toThrow();
  });

  it('belongs to the controlling team only', () => {
    const ready = revealFirst(makeMatch({ blue: ['extraTime', 'riskBonus'], amber: ['extraTime', 'lockCut'] }));
    const active = ready.round.attemptTeamId!;
    expect(() => transition(ready, { type: 'USE_ABILITY', teamId: other(active), abilityId: 'extraTime' })).toThrow(/المسيطر/);
  });

  it('returns to the team when the host restarts the round', () => {
    const ready = revealFirst(makeMatch({ blue: ['extraTime', 'riskBonus'], amber: ['extraTime', 'lockCut'] }));
    const active = ready.round.attemptTeamId!;
    const used = transition(ready, { type: 'USE_ABILITY', teamId: active, abilityId: 'extraTime' });
    const restarted = transition(used, { type: 'RESTART_ROUND' });
    expect(restarted.teams[active].abilities.extraTime).toMatchObject({ available: true, used: false });
    expect(restarted.metrics.abilities[active].extraTime ?? 0).toBe(0);
  });
});

describe('غيّر الهدف retirement', () => {
  it('directs USE_ABILITY replaceTarget to the host tools', () => {
    const ready = makeMatch();
    const owner = ready.round.schedule.ownerTeamId;
    expect(() => transition(ready, { type: 'USE_ABILITY', teamId: owner, abilityId: 'replaceTarget' }))
      .toThrow(/غير متاحة|المنظّم/);
  });

  it('migrates a V4 save holding replaceTarget into the ability reselection flow', () => {
    const base = makeMatch();
    const legacy: MatchState = {
      ...base,
      teams: {
        ...base.teams,
        amber: {
          ...base.teams.amber,
          abilities: {
            revealNext: { id: 'revealNext', label: 'تلميح زيادة', available: true, used: false },
            replaceTarget: { id: 'replaceTarget', label: 'غيّر الهدف', available: true, used: false },
          },
        },
      },
    };
    localStorage.setItem('ajeebha.match.v4', JSON.stringify(legacy));
    const restored = loadSavedMatch();
    expect(restored).not.toBeNull();
    expect(restored!.teams.amber.abilities.replaceTarget).toBeUndefined();
    expect(restored!.phase).toBe('paused');
    expect(restored!.abilityReselection?.amber).toBe(true);
    expect(restored!.abilityReselection?.blue ?? false).toBe(false);
    const reselected = transition(restored!, { type: 'SELECT_MIGRATION_ABILITY', teamId: 'amber', abilityId: 'extraTime' });
    expect(reselected.teams.amber.abilities.extraTime).toMatchObject({ available: true, used: false });
  });
});

describe('الأولوية لنا clarity', () => {
  it('cancels exactly the next أجيبها! window and then re-arms the confrontation', () => {
    let match = revealFirst(makeMatch({ blue: ['lockCut', 'riskBonus'], amber: ['lockCut', 'extraTime'] }), 3);
    const active = match.round.attemptTeamId!;
    match = transition(match, { type: 'USE_ABILITY', teamId: active, abilityId: 'lockCut' });
    expect(match.round.priorityProtectedHint).toBe(match.round.revealedClues);
    match = transition(match, { type: 'REQUEST_NEXT_HINT' });
    expect(match.phase).toBe('hintLoading');
    match = transition(match, { type: 'HINT_READY' });
    match = transition(match, { type: 'REQUEST_NEXT_HINT' });
    expect(match.phase).toBe('ajeebhaWindow');
  });
});
