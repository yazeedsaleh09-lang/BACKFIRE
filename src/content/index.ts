import { brandsTargets } from './categories/brands';
import { animeTargets } from './categories/anime';
import { foodTargets } from './categories/food';
import { footballTargets } from './categories/football';
import { gamesTargets } from './categories/games';
import { generalTargets } from './categories/general';
import { islamicTargets } from './categories/islamic';
import { saudiTargets } from './categories/saudi';
import { screenTargets } from './categories/screen';
import { expandedSeeds } from './expanded';
import { cultureSeeds } from './expanded-culture';
import { playSeeds } from './expanded-play';
import { dailySeeds } from './expanded-daily';
import { mediaByTarget, type ClientMediaRecord } from './media-map.generated';
import { researchedSourceByTarget } from './researched-sources.generated';
import type { ContentBankV3, HintMediaV3, HintType, OrderedHintsV3, SourceReferenceV2 } from './schema';

export type CategoryId = 'football' | 'saudi' | 'screen' | 'games' | 'anime' | 'brands' | 'food' | 'general' | 'islamic';

export interface TargetSeed {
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

export interface Target extends TargetSeed {
  /** Canonical V3 model. `clues` remains the answer-safe text fallback tuple. */
  readonly hints: OrderedHintsV3;
}

export const categories = [
  { id: 'football', name: 'كرة القدم', glyph: '⚽' },
  { id: 'saudi', name: 'السعودية', glyph: 'ن' },
  { id: 'screen', name: 'أفلام ومسلسلات', glyph: 'ش' },
  { id: 'games', name: 'ألعاب', glyph: 'ل' },
  { id: 'anime', name: 'أنمي', glyph: 'أ' },
  { id: 'brands', name: 'براندات وشعارات', glyph: 'ب' },
  { id: 'food', name: 'أكل ومطاعم', glyph: 'ص' },
  { id: 'general', name: 'معلومات عامة', glyph: 'م' },
  { id: 'islamic', name: 'دين وإسلاميات', glyph: 'د' },
] as const satisfies readonly { id: CategoryId; name: string; glyph: string }[];

const legacySeeds: readonly TargetSeed[] = [
  ...footballTargets,
  ...saudiTargets,
  ...screenTargets,
  ...gamesTargets,
  ...animeTargets,
  ...brandsTargets,
  ...foodTargets,
  ...generalTargets,
  ...islamicTargets,
] as readonly TargetSeed[];

const allSeeds = [...legacySeeds, ...expandedSeeds, ...cultureSeeds, ...playSeeds, ...dailySeeds] as const;

function sourceIdsFor(seed: TargetSeed): readonly string[] {
  return seed.sources.map((_, index) => `source-${seed.id}-${index + 1}`);
}

function safeAlt(type: HintType): string {
  if (type === 'logo') return 'جزء مقصوص من شعار حقيقي؛ لا يحتوي الوصف على اسم العلامة.';
  if (type === 'audio') return 'مقطع صوتي قصير بلا عنوان أو وصف يكشف الإجابة.';
  if (type === 'video') return 'مقطع فيديو قصير مخفي العنوان؛ اعتمد على الصورة والحركة.';
  if (type === 'progressive-image') return 'صورة تلميح حقيقية مقصوصة؛ يتسع المشهد تدريجيًا بلا وصف يكشف الإجابة.';
  if (type === 'mixed') return 'صورة حقيقية ترافق نص التلميح؛ لا يحتوي الوصف على اسم الإجابة.';
  return 'صورة تلميح حقيقية؛ لا يحتوي الوصف على اسم الإجابة.';
}

function revealTreatment(type: HintType, stage: number): HintMediaV3['reveal']['treatment'] {
  if (type === 'audio') return 'waveform';
  if (type === 'video') return 'clip';
  if (type === 'logo') return stage < 4 ? 'mask' : 'monochrome';
  if (type === 'progressive-image') return stage < 3 ? 'blur-crop' : 'crop';
  return 'none';
}

function mediaFor(record: ClientMediaRecord, type: HintType, order: 1 | 2 | 3 | 4 | 5): HintMediaV3 {
  const isProgressive = type === 'progressive-image';
  const stagePath = record.stages[order - 1] ?? record.stages[2] ?? record.master;
  return {
    assetId: record.id,
    assetPath: isProgressive ? stagePath : record.master,
    fallbackAsset: record.fallbackAsset,
    durationMs: record.durationMs,
    reveal: {
      treatment: revealTreatment(type, order),
      stage: isProgressive ? order : 1,
      totalStages: isProgressive ? 5 : 1,
    },
    alt: safeAlt(type),
    fallback: 'تعذر تشغيل الوسيط؛ استخدم نص التلميح المرافق، ولا تتوقف الجولة.',
    preload: 'round',
    offline: true,
  };
}

function makeHints(seed: TargetSeed): OrderedHintsV3 {
  const sources = sourceIdsFor(seed);
  const record = mediaByTarget[seed.id];
  return seed.clues.map((text, index) => {
    const order = (index + 1) as 1 | 2 | 3 | 4 | 5;
    const hasProgressiveMedia = record?.type === 'progressive-image';
    const hasSingleMedia = Boolean(record) && index === 2;
    const type: HintType = hasProgressiveMedia ? 'progressive-image' : hasSingleMedia ? record.type : 'text';
    return {
      order,
      difficultyOrder: order,
      type,
      text,
      sourceIds: sources,
      media: type === 'text' || !record ? undefined : mediaFor(record, type, order),
    };
  }) as unknown as OrderedHintsV3;
}

export const targets: readonly Target[] = allSeeds.map((seed) => ({
  ...seed,
  sources: researchedSourceByTarget[seed.id] ? [researchedSourceByTarget[seed.id]] : seed.sources,
  hints: makeHints({
    ...seed,
    sources: researchedSourceByTarget[seed.id] ? [researchedSourceByTarget[seed.id]] : seed.sources,
  }),
}));

export const contentSources: readonly SourceReferenceV2[] = targets.flatMap((target) => target.sources.map((url, index) => ({
  id: `source-${target.id}-${index + 1}`,
  url,
  title: `مرجع ${target.primaryAnswer}`,
  publisher: new URL(url).hostname,
  license: url.includes('wikipedia.org') ? 'CC BY-SA; factual reference' : 'reference-only',
  retrievedAt: '2026-08-26',
  sourceType: url.includes('wikipedia.org') ? 'reputable-secondary' : 'official',
})));

export const contentBankV3: ContentBankV3 = {
  version: 3,
  generatedAt: '2026-08-26',
  categories: categories.map((category) => ({ ...category, expectedTargetCount: 45 })),
  targets,
  sources: contentSources,
};

export function getHintText(target: Target, index: number): string {
  return target.hints[index]?.text ?? '';
}

export const targetById = new Map(targets.map((target) => [target.id, target]));
export const categoryById = new Map(categories.map((category) => [category.id, category]));
