import { describe, expect, it } from 'vitest';
import { abilityCatalog, defaultRules, scoreForBid } from './rules';

describe('V3 rules metadata', () => {
  it.each([[1, 5], [2, 4], [3, 3], [4, 2], [5, 1]])('scores %i hints as %i points', (bid, points) => {
    expect(scoreForBid(bid)).toBe(points);
  });

  it('keeps the score curve configurable and exposes Arabic ability labels', () => {
    expect(defaultRules.scoreByBid).toEqual({ 1: 5, 2: 4, 3: 3, 4: 2, 5: 1 });
    expect(Object.keys(abilityCatalog)).toEqual(['riskBonus', 'secondChance', 'lockCut', 'revealNext', 'replaceTarget']);
    expect(defaultRules.hintReadingLockSeconds).toBe(2);
    expect(defaultRules.ajeebhaPenalty).toBe(-1);
    expect(defaultRules.opportunityRewardReduction).toBe(1);
    expect(abilityCatalog.riskBonus.label).toBe('دبل النقاط');
    expect(abilityCatalog.secondChance.label).toBe('راجع جوابك');
    expect(abilityCatalog.lockCut.label).toBe('الأولوية لنا');
    expect(abilityCatalog.revealNext.label).toBe('تلميح زيادة');
    expect(abilityCatalog.replaceTarget.label).toBe('غيّر الهدف');
  });

  it('rejects auction values outside the one-to-five range', () => {
    expect(() => scoreForBid(0)).toThrow(/النطاق/);
    expect(() => scoreForBid(6)).toThrow(/النطاق/);
  });
});
