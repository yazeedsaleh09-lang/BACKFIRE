import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMatch, transition } from './engine';
import { clearSavedMatch, loadRecentTargets, loadSavedMatch, rememberTargets, saveMatch } from './persistence';

const input = {
  teams: [{ id: 'blue' as const, name: 'الأزرق' }, { id: 'amber' as const, name: 'الكهرماني' }] as const,
  length: 'quick' as const,
  selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] } as const,
  seed: 20,
};

describe('saved match recovery', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips every major phase and restores timers paused', () => {
    let match = createMatch(input);
    match = transition(transition(transition(match, { type: 'BEGIN_ROUND' }), { type: 'REVEAL_CATEGORY' }), { type: 'REVEAL_FIRST_CLUE' });
    const opener = match.auction.turnTeamId;
    match = transition(match, { type: 'PLACE_BID', teamId: opener, clues: 3 });
    match = transition(match, { type: 'PASS', teamId: opener === 'blue' ? 'amber' : 'blue' });
    match = transition(match, { type: 'START_ATTEMPT' });
    match = transition(match, { type: 'TICK', seconds: 7 });
    saveMatch(match);
    const restored = loadSavedMatch();
    expect(restored?.phase).toBe('paused');
    expect(restored?.phaseBeforePause).toBe('mainAttempt');
    expect(restored?.round.timerRemaining).toBe(18);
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
    expect(loadSavedMatch()?.phase).toBe('matchReady');
  });
});
