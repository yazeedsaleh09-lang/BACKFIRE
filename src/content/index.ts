import { brandsTargets } from './categories/brands';
import { childhoodTargets } from './categories/childhood';
import { foodTargets } from './categories/food';
import { footballTargets } from './categories/football';
import { gamesTargets } from './categories/games';
import { generalTargets } from './categories/general';
import { islamicTargets } from './categories/islamic';
import { saudiTargets } from './categories/saudi';
import { screenTargets } from './categories/screen';

export type CategoryId = 'football' | 'saudi' | 'screen' | 'games' | 'childhood' | 'brands' | 'food' | 'general' | 'islamic';

export interface Target {
  readonly id: string;
  readonly categoryId: CategoryId;
  readonly primaryAnswer: string;
  readonly acceptedAnswers: readonly string[];
  readonly rejectedCommonAnswers?: readonly string[];
  readonly clues: readonly [string, string, string, string, string];
  readonly fact: string;
  readonly sources: readonly string[];
  readonly difficulty: 'easy' | 'medium' | 'hard';
  readonly sensitivity: 'general' | 'respectful';
}

export const categories = [
  { id: 'football', name: 'كرة القدم', glyph: '⚽' },
  { id: 'saudi', name: 'السعودية', glyph: 'ن' },
  { id: 'screen', name: 'أفلام ومسلسلات', glyph: 'ش' },
  { id: 'games', name: 'ألعاب', glyph: 'ل' },
  { id: 'childhood', name: 'سبيستون والطفولة', glyph: 'ط' },
  { id: 'brands', name: 'براندات وشعارات', glyph: 'ب' },
  { id: 'food', name: 'أكل ومطاعم', glyph: 'ص' },
  { id: 'general', name: 'معلومات عامة', glyph: 'م' },
  { id: 'islamic', name: 'دين وإسلاميات', glyph: 'د' },
] as const satisfies readonly { id: CategoryId; name: string; glyph: string }[];

export const targets: readonly Target[] = [
  ...footballTargets,
  ...saudiTargets,
  ...screenTargets,
  ...gamesTargets,
  ...childhoodTargets,
  ...brandsTargets,
  ...foodTargets,
  ...generalTargets,
  ...islamicTargets,
] as readonly Target[];

export const targetById = new Map(targets.map((target) => [target.id, target]));
export const categoryById = new Map(categories.map((category) => [category.id, category]));

