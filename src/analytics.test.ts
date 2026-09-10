import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createLocalAdapter, exportAnalytics, setAnalyticsAdapter, track, trackTransition, type ProductEvent,
} from './analytics';
import { createMatch, transition, type MatchState } from './game/engine';
import type { TeamId } from './game/schedule';

const other = (teamId: TeamId): TeamId => teamId === 'blue' ? 'amber' : 'blue';

function makeMatch(): MatchState {
  return createMatch({
    teams: [{ id: 'blue', name: 'الصقور' }, { id: 'amber', name: 'النشامى' }],
    length: 'quick',
    selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
    abilities: { blue: ['riskBonus', 'lockCut'], amber: ['revealNext', 'extraTime'] },
    seed: 9,
  });
}

function toThinking(match: MatchState): MatchState {
  let next = transition(match, { type: 'OPEN_AUCTION' });
  const opener = next.auction.turnTeamId;
  next = transition(next, { type: 'PLACE_BID', teamId: opener, clues: 2 });
  next = transition(next, { type: 'PASS', teamId: other(opener) });
  next = transition(next, { type: 'REQUEST_FIRST_HINT' });
  return transition(next, { type: 'HINT_READY' });
}

let recorded: ProductEvent[];

beforeEach(() => {
  recorded = [];
  setAnalyticsAdapter({ record: (event) => recorded.push(event), export: () => recorded, reset: () => { recorded = []; } });
});

afterEach(() => setAnalyticsAdapter(null));

describe('local analytics adapter', () => {
  it('ring-buffers privacy-safe events in storage and exports them', () => {
    const store = new Map<string, string>();
    const adapter = createLocalAdapter({
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => void store.set(key, value),
      removeItem: (key) => void store.delete(key),
    });
    for (let index = 0; index < 510; index += 1) adapter.record({ type: 'undo', at: `2026-09-03T00:00:${index}` });
    expect(adapter.export()).toHaveLength(500);
    adapter.reset();
    expect(adapter.export()).toEqual([]);
  });

  it('serializes an export envelope with a version', () => {
    track('setup_started');
    const parsed = JSON.parse(exportAnalytics()) as { version: number; events: ProductEvent[] };
    expect(parsed.version).toBe(1);
    expect(parsed.events[0].type).toBe('setup_started');
  });
});

describe('trackTransition mapping', () => {
  it('emits ajeebha_shown when the decision window opens and ajeebha_used on activation', () => {
    const thinking = toThinking(makeMatch());
    const windowOpen = transition(thinking, { type: 'REQUEST_NEXT_HINT' });
    trackTransition(thinking, windowOpen, { type: 'REQUEST_NEXT_HINT' }, 1000);
    const challenger = other(windowOpen.round.attemptTeamId!);
    const challenged = transition(windowOpen, { type: 'ACTIVATE_AJEEBHA', teamId: challenger });
    trackTransition(windowOpen, challenged, { type: 'ACTIVATE_AJEEBHA', teamId: challenger }, 3000);
    const types = recorded.map((event) => event.type);
    expect(types).toContain('ajeebha_shown');
    expect(types).toContain('ajeebha_used');
    expect(types).toContain('phase_duration');
    expect(JSON.stringify(recorded)).not.toContain('الصقور');
  });

  it('emits ability, fallback, and round events with numeric data only', () => {
    const thinking = toThinking(makeMatch());
    const active = thinking.round.attemptTeamId!;
    const boosted = transition(thinking, { type: 'USE_ABILITY', teamId: active, abilityId: 'extraTime' });
    trackTransition(thinking, boosted, { type: 'USE_ABILITY', teamId: active, abilityId: 'extraTime' }, 1000);
    expect(recorded.find((event) => event.type === 'ability_used')?.data).toEqual({ abilityId: 'extraTime' });

    let flow = transition(boosted, { type: 'START_SPOKEN_ANSWER' });
    flow = transition(flow, { type: 'LOCK_FIRST_ANSWER' });
    flow = transition(flow, { type: 'LOCK_SECOND_ANSWER' });
    flow = transition(flow, { type: 'MARK_ANSWER', slot: 'first', correct: true });
    flow = transition(flow, { type: 'MARK_ANSWER', slot: 'second', correct: false });
    const result = transition(flow, { type: 'CONFIRM_JUDGMENT' });
    const nextRound = transition(result, { type: 'NEXT_ROUND' });
    trackTransition(result, nextRound, { type: 'NEXT_ROUND' }, 65000);
    expect(recorded.find((event) => event.type === 'hints_revealed')?.data).toEqual({ count: 1 });
    expect(recorded.find((event) => event.type === 'round_duration')?.data).toEqual({ seconds: 64 });
  });
});
