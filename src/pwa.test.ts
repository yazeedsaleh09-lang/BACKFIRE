import { describe, expect, it } from 'vitest';
import { createMatch } from './game/engine';
import { matchAssetUrls } from './pwa';

describe('match-scoped PWA assets', () => {
  it('includes only current and next round assets with local answer-safe paths', () => {
    const match = createMatch({
      teams: [{ id: 'blue', name: 'أ' }, { id: 'amber', name: 'ب' }], length: 'quick',
      selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] },
      abilities: { blue: ['riskBonus', 'lockCut'], amber: ['revealNext', 'extraTime'] }, seed: 33,
    });
    const urls = matchAssetUrls(match);
    expect(urls).toContain(`/category-covers/${match.schedule[0].categoryId}.webp`);
    expect(urls).toContain(`/category-covers/${match.schedule[1].categoryId}.webp`);
    expect(urls.every((url) => url.startsWith('/') && !url.startsWith('//'))).toBe(true);
    expect(urls.length).toBeLessThan(40);
  });
});
