import type { CategoryId, Target } from './index';

/** Player-visible hint technologies supported by the V3 stage. */
export type HintType = 'text' | 'image' | 'progressive-image' | 'logo' | 'audio' | 'video' | 'mixed';
export type HintPreloadPolicy = 'match' | 'round' | 'on-demand';
export type RevealTreatment = 'none' | 'crop' | 'blur-crop' | 'mask' | 'monochrome' | 'waveform' | 'clip';

export interface HintMediaV3 {
  readonly assetId: string;
  readonly assetPath: string;
  readonly fallbackAsset?: string;
  readonly durationMs?: number;
  readonly reveal: {
    readonly treatment: RevealTreatment;
    readonly stage: 1 | 2 | 3 | 4 | 5;
    readonly totalStages: 1 | 5;
  };
  /** Describes only what is safely visible; never names the answer. */
  readonly alt: string;
  readonly fallback: string;
  readonly preload: HintPreloadPolicy;
  readonly offline: true;
}

export interface HintV3 {
  readonly order: 1 | 2 | 3 | 4 | 5;
  readonly difficultyOrder: 1 | 2 | 3 | 4 | 5;
  readonly type: HintType;
  readonly text: string;
  /** Explicit per-hint verification references, even when one source verifies multiple hints. */
  readonly sourceIds: readonly string[];
  readonly media?: HintMediaV3;
}

export type OrderedHintsV3 = readonly [HintV3, HintV3, HintV3, HintV3, HintV3];

export type ContentStatusV2 = 'draft' | 'reviewed' | 'verified' | 'live' | 'deprecated';
export type SourceTypeV2 = 'official' | 'primary' | 'reputable-secondary' | 'licensed-media' | 'generated-origin';
export type MediaKindV2 = 'image' | 'audio' | 'motion' | 'video';
export type ClueKindV2 = HintType | 'motion';
export type MediaLicenseKindV2 = 'pexels' | 'unsplash' | 'openai-generated' | 'owned' | 'reference-only' | 'unknown';

export interface ContentCategoryV2 {
  readonly id: CategoryId;
  readonly name: string;
  readonly expectedTargetCount?: number;
}

export interface SourceReferenceV2 {
  readonly id: string;
  readonly url: string;
  readonly title?: string;
  readonly publisher: string;
  readonly license: string;
  readonly retrievedAt: string;
  readonly sourceType: SourceTypeV2;
}

export interface MediaLicenseV2 {
  readonly kind: MediaLicenseKindV2;
  readonly sourceUrl?: string;
  readonly creator: string;
  readonly retrievedAt: string;
  readonly generationPrompt?: string;
}

export interface MediaAssetV2 {
  readonly id: string;
  readonly kind: MediaKindV2;
  readonly localPath: string;
  readonly width?: number;
  readonly height?: number;
  readonly durationMs?: number;
  readonly alt: string;
  readonly fallbackText: string;
  readonly reducedMotionFallback?: string;
  readonly sourceIds: readonly string[];
  readonly license: MediaLicenseV2;
}

export interface ClueV2 {
  readonly order: 1 | 2 | 3 | 4 | 5;
  readonly kind: ClueKindV2;
  readonly text: string;
  readonly sourceIds: readonly string[];
  readonly mediaId?: string;
  readonly alt?: string;
  readonly fallbackText?: string;
  readonly reducedMotionFallback?: string;
}

export interface FactV2 {
  readonly text: string;
  readonly sourceIds: readonly string[];
}

export interface RejectedAnswerV2 {
  readonly value: string;
  readonly reason: string;
}

export interface TargetV2 {
  readonly id: string;
  readonly categoryId: CategoryId;
  readonly status: ContentStatusV2;
  readonly version: number;
  readonly verifiedAt?: string;
  readonly primaryAnswer: string;
  readonly acceptedAnswers: readonly string[];
  readonly rejectedCommonAnswers?: readonly RejectedAnswerV2[];
  readonly ambiguityNotes: readonly string[];
  readonly clues: readonly ClueV2[];
  readonly fact: FactV2;
  readonly sourceIds: readonly string[];
  readonly mediaIds?: readonly string[];
  readonly riskFlags: readonly string[];
  readonly legacyTarget?: Target;
}

export interface ContentBankV2 {
  readonly version: 2;
  readonly generatedAt: string;
  readonly categories: readonly ContentCategoryV2[];
  readonly targets: readonly TargetV2[];
  readonly sources: readonly SourceReferenceV2[];
  readonly media: readonly MediaAssetV2[];
}

export interface ContentBankV3 {
  readonly version: 3;
  readonly generatedAt: string;
  readonly categories: readonly ContentCategoryV2[];
  readonly targets: readonly Target[];
  readonly sources: readonly SourceReferenceV2[];
}

export interface ContentValidationIssue {
  readonly level: 'error' | 'warning';
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export interface ContentValidationMetrics {
  readonly totalTargets: number;
  readonly totalClues: number;
  readonly targetsWithExactFiveOrderedClues: number;
  readonly targetsWithRequiredMetadata: number;
  readonly targetsWithSourceCoverage: number;
  readonly mediaAssets: number;
  readonly mediaAssetsComplete: number;
  readonly targetsWithMediaClues: number;
  readonly mediaTargetPercent: number;
  readonly contentCompletionPercent: number;
  readonly mediaCompletionPercent: number;
}

export interface ContentValidationResult {
  readonly ok: boolean;
  readonly errors: readonly ContentValidationIssue[];
  readonly warnings: readonly ContentValidationIssue[];
  readonly metrics: ContentValidationMetrics;
}
