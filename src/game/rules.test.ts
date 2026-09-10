import { describe, expect, it } from 'vitest';
import { abilityCatalog, defaultRules, scoreForBid } from './rules';

describe('V4 rules', () => {
  it('locks the canonical value table and timers', () => {
    expect([1, 2, 3, 4, 5].map((bid) => scoreForBid(bid))).toEqual([5, 4, 3, 2, 1]);
    expect(defaultRules).toMatchObject({ thinkingSeconds: 30, ajeebhaDecisionSeconds: 5, spokenAnswerSeconds: 10 });
  });

  it('offers only the four answer-safe V4.1 abilities with truthful names', () => {
    expect(Object.values(abilityCatalog).map((ability) => ability.label)).toEqual([
      'نزيدها +٢', 'الأولوية لنا', 'تلميح زيادة', 'وقت زيادة',
    ]);
    expect(abilityCatalog).not.toHaveProperty('secondChance');
    expect(abilityCatalog).not.toHaveProperty('replaceTarget');
  });

  it('rejects invalid bids', () => {
    expect(() => scoreForBid(0)).toThrow(/النطاق/);
    expect(() => scoreForBid(6)).toThrow(/النطاق/);
  });
});
