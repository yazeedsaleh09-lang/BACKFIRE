import type { CategoryId, TargetSeed } from './index';

export type FiveClues = readonly [string, string, string, string, string];

export function wiki(title: string): string {
  return `https://ar.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
}

/**
 * V4.1 editorial seed: explicit payoff fact, hard-to-easy clues, and varied
 * openings are the author's responsibility — the helper only fixes the shape.
 */
export function seedTarget(
  categoryId: CategoryId,
  id: string,
  primaryAnswer: string,
  acceptedAnswers: readonly string[],
  clues: FiveClues,
  fact: string,
  sourceTitle = primaryAnswer,
  difficulty: TargetSeed['difficulty'] = 'medium',
): TargetSeed {
  return {
    id: `${categoryId}-${id}`,
    categoryId,
    primaryAnswer,
    acceptedAnswers: [primaryAnswer, ...acceptedAnswers],
    clues,
    fact,
    sources: [wiki(sourceTitle)],
    difficulty,
    sensitivity: categoryId === 'islamic' ? 'respectful' : 'general',
  };
}
