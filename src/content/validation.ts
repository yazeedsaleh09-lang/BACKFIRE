import type { CategoryId, Target } from './index';
import type {
  ClueV2,
  ContentBankV2,
  ContentCategoryV2,
  ContentValidationIssue,
  ContentValidationMetrics,
  ContentValidationResult,
  MediaAssetV2,
  SourceReferenceV2,
  TargetV2,
  ContentBankV3,
  HintType,
} from './schema';

interface LegacyContentInput {
  readonly categories: readonly { readonly id: CategoryId; readonly name: string }[];
  readonly targets: readonly Target[];
}

const validClueKinds = new Set(['text', 'image', 'audio', 'motion']);
const validMediaKinds = new Set(['image', 'audio', 'motion']);
const validLicenseKinds = new Set(['pexels', 'unsplash', 'openai-generated', 'owned', 'reference-only']);

function normalize(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase('ar')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/[ـ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function editDistanceAtMostOne(left: string, right: string): boolean {
  if (left === right) return true;
  if (Math.abs(left.length - right.length) > 1 || Math.min(left.length, right.length) < 5) return false;
  let a = 0;
  let b = 0;
  let edits = 0;
  while (a < left.length && b < right.length) {
    if (left[a] === right[b]) {
      a += 1;
      b += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (left.length > right.length) a += 1;
      else if (right.length > left.length) b += 1;
      else {
        a += 1;
        b += 1;
      }
    }
  }
  return edits + (a < left.length || b < right.length ? 1 : 0) <= 1;
}

function issue(level: 'error' | 'warning', code: string, path: string, message: string): ContentValidationIssue {
  return { level, code, path, message };
}

function hasExactFiveOrderedClues(clues: readonly ClueV2[]): boolean {
  return clues.length === 5 && clues.every((clue, index) => clue.order === index + 1);
}

function hasRequiredMetadata(target: TargetV2): boolean {
  return !target.legacyTarget
    && target.version > 0
    && target.status.length > 0
    && Array.isArray(target.ambiguityNotes)
    && target.riskFlags.length > 0
    && (target.status !== 'verified' || Boolean(target.verifiedAt));
}

function hasSourceCoverage(target: TargetV2): boolean {
  return target.sourceIds.length > 0
    && target.fact.sourceIds.length > 0
    && target.clues.every((clue) => clue.sourceIds.length > 0);
}

function percent(part: number, total: number): number {
  return total === 0 ? 100 : Math.round((part / total) * 100);
}

function validateSourceIds(ids: readonly string[], sourceIds: ReadonlySet<string>, path: string, errors: ContentValidationIssue[], code: string): void {
  if (ids.length === 0) {
    errors.push(issue('error', code, path, 'Source coverage is required.'));
    return;
  }
  ids.forEach((id, index) => {
    if (!sourceIds.has(id)) errors.push(issue('error', 'unknown-source-id', `${path}.${index}`, `Unknown source id: ${id}`));
  });
}

function validateMediaAsset(asset: MediaAssetV2, index: number, sourceIds: ReadonlySet<string>, errors: ContentValidationIssue[]): boolean {
  const before = errors.length;
  const path = `media.${index}`;
  if (!validMediaKinds.has(asset.kind)) errors.push(issue('error', 'invalid-media-kind', `${path}.kind`, 'Media kind must be image, audio, or motion.'));
  if (!asset.localPath.startsWith('/')) errors.push(issue('error', 'invalid-local-media-path', `${path}.localPath`, 'Media must use a local absolute public path.'));
  if (!asset.alt.trim()) errors.push(issue('error', 'missing-media-alt', `${path}.alt`, 'Media needs accessible alt text.'));
  if (!asset.fallbackText.trim()) errors.push(issue('error', 'missing-media-fallback', `${path}.fallbackText`, 'Media needs a text fallback.'));
  if (asset.kind === 'motion' && !asset.reducedMotionFallback?.trim()) {
    errors.push(issue('error', 'missing-reduced-motion-fallback', `${path}.reducedMotionFallback`, 'Motion media needs a reduced-motion fallback.'));
  }
  validateSourceIds(asset.sourceIds, sourceIds, `${path}.sourceIds`, errors, 'missing-media-source');
  if (!validLicenseKinds.has(asset.license.kind)) errors.push(issue('error', 'missing-media-license-source', `${path}.license.kind`, 'Media license kind must be known.'));
  if (!asset.license.creator.trim()) errors.push(issue('error', 'missing-media-license-creator', `${path}.license.creator`, 'Media needs a creator or origin.'));
  if (!asset.license.retrievedAt.trim()) errors.push(issue('error', 'missing-media-license-date', `${path}.license.retrievedAt`, 'Media license needs a retrieval or creation date.'));
  if ((asset.license.kind === 'pexels' || asset.license.kind === 'unsplash') && !asset.license.sourceUrl?.startsWith('https://')) {
    errors.push(issue('error', 'missing-media-license-source', `${path}.license.sourceUrl`, 'Licensed stock media needs a source page URL.'));
  }
  if (asset.license.kind === 'openai-generated' && !asset.license.generationPrompt?.trim()) {
    errors.push(issue('error', 'missing-generation-prompt', `${path}.license.generationPrompt`, 'Generated media needs its prompt recorded.'));
  }
  return errors.length === before;
}

function validateTarget(target: TargetV2, index: number, sourceIds: ReadonlySet<string>, mediaIds: ReadonlySet<string>, errors: ContentValidationIssue[], warnings: ContentValidationIssue[]): void {
  const path = `targets.${index}`;
  if (target.version <= 0) errors.push(issue('error', 'invalid-target-version', `${path}.version`, 'Target version must be positive.'));
  if (target.status === 'verified' && !target.verifiedAt) errors.push(issue('error', 'missing-verified-at', `${path}.verifiedAt`, 'Verified targets need a verification date.'));
  if (!Array.isArray(target.ambiguityNotes)) errors.push(issue('error', 'missing-ambiguity-notes', `${path}.ambiguityNotes`, 'Target needs ambiguity notes, even if empty.'));
  if (target.acceptedAnswers.length === 0) errors.push(issue('error', 'missing-accepted-answer', `${path}.acceptedAnswers`, 'Target needs at least one accepted alias.'));
  if (!hasExactFiveOrderedClues(target.clues)) errors.push(issue('error', 'invalid-clue-order', `${path}.clues`, 'Targets need exactly five clues ordered 1 through 5.'));
  validateSourceIds(target.sourceIds, sourceIds, `${path}.sourceIds`, errors, 'missing-target-source');
  validateSourceIds(target.fact.sourceIds, sourceIds, `${path}.fact.sourceIds`, errors, 'missing-fact-source');

  const clueTexts = new Set<string>();
  target.clues.forEach((clueItem, clueIndex) => {
    const cluePath = `${path}.clues.${clueIndex}`;
    if (!validClueKinds.has(clueItem.kind)) errors.push(issue('error', 'invalid-clue-kind', `${cluePath}.kind`, 'Clue kind must be text, image, audio, or motion.'));
    const normalizedClue = normalize(clueItem.text);
    if (clueTexts.has(normalizedClue)) errors.push(issue('error', 'duplicate-clue-text', `${cluePath}.text`, 'Clue text repeats within the target.'));
    clueTexts.add(normalizedClue);
    validateSourceIds(clueItem.sourceIds, sourceIds, `${cluePath}.sourceIds`, errors, 'missing-clue-source');
    if (clueItem.kind !== 'text' || clueItem.mediaId) {
      if (!clueItem.mediaId || !mediaIds.has(clueItem.mediaId)) errors.push(issue('error', 'unknown-media-id', `${cluePath}.mediaId`, 'Media clue references unknown media.'));
      if (!clueItem.alt?.trim()) errors.push(issue('error', 'missing-media-alt', `${cluePath}.alt`, 'Media clue needs alt text.'));
      if (!clueItem.fallbackText?.trim()) errors.push(issue('error', 'missing-media-fallback', `${cluePath}.fallbackText`, 'Media clue needs a fallback text.'));
      if (clueItem.kind === 'motion' && !clueItem.reducedMotionFallback?.trim()) {
        errors.push(issue('error', 'missing-reduced-motion-fallback', `${cluePath}.reducedMotionFallback`, 'Motion clue needs a reduced-motion fallback.'));
      }
    }
  });

  if (target.legacyTarget) {
    warnings.push(issue('warning', 'legacy-target-metadata', `${path}.legacyTarget`, 'Current target is adapted from the legacy schema and is not fully verified V2 content.'));
    warnings.push(issue('warning', 'legacy-target-level-sources', `${path}.sourceIds`, 'Legacy sources are target-level only, not clue-level evidence.'));
  }
}

export function validateContentBank(bank: ContentBankV2): ContentValidationResult {
  const errors: ContentValidationIssue[] = [];
  const warnings: ContentValidationIssue[] = [];
  const sourceIds = new Set(bank.sources.map((source) => source.id));
  const mediaIds = new Set(bank.media.map((asset) => asset.id));
  const targetIds = new Set<string>();
  const primaryAnswers = new Map<string, number>();
  const allAnswers: { answer: string; index: number }[] = [];

  bank.sources.forEach((source: SourceReferenceV2, index) => {
    if (!source.id.trim()) errors.push(issue('error', 'missing-source-id', `sources.${index}.id`, 'Source id is required.'));
    if (!source.url.startsWith('https://')) errors.push(issue('error', 'invalid-source-url', `sources.${index}.url`, 'Sources need HTTPS URLs.'));
    if (!source.publisher.trim()) errors.push(issue('error', 'missing-source-publisher', `sources.${index}.publisher`, 'Source publisher is required.'));
    if (!source.retrievedAt.trim()) errors.push(issue('error', 'missing-source-retrieved-at', `sources.${index}.retrievedAt`, 'Source retrieval date is required.'));
  });

  const mediaAssetsComplete = bank.media.filter((asset, index) => validateMediaAsset(asset, index, sourceIds, errors)).length;

  bank.targets.forEach((target, index) => {
    if (targetIds.has(target.id)) errors.push(issue('error', 'duplicate-target-id', `targets.${index}.id`, 'Target id must be unique.'));
    targetIds.add(target.id);
    const normalizedPrimary = normalize(target.primaryAnswer);
    const previousPrimary = primaryAnswers.get(normalizedPrimary);
    if (previousPrimary !== undefined) errors.push(issue('error', 'duplicate-primary-answer', `targets.${index}.primaryAnswer`, `Primary answer repeats target ${previousPrimary}.`));
    primaryAnswers.set(normalizedPrimary, index);
    allAnswers.forEach((seen) => {
      if (seen.index !== index && editDistanceAtMostOne(seen.answer, normalizedPrimary)) {
        errors.push(issue('error', 'nearby-answer-repeat', `targets.${index}.primaryAnswer`, `Primary answer is too close to target ${seen.index}.`));
      }
    });
    allAnswers.push({ answer: normalizedPrimary, index });
    target.acceptedAnswers.map(normalize).forEach((answer) => allAnswers.push({ answer, index }));
    validateTarget(target, index, sourceIds, mediaIds, errors, warnings);
  });

  bank.categories.forEach((category: ContentCategoryV2, index) => {
    if (category.expectedTargetCount === undefined) return;
    const actual = bank.targets.filter((target) => target.categoryId === category.id).length;
    if (actual !== category.expectedTargetCount) {
      errors.push(issue('error', 'broken-category-count', `categories.${index}.expectedTargetCount`, `Expected ${category.expectedTargetCount} targets for ${category.id}, found ${actual}.`));
    }
  });

  const totalTargets = bank.targets.length;
  const targetsWithExactFiveOrderedClues = bank.targets.filter((target) => hasExactFiveOrderedClues(target.clues)).length;
  const targetsWithRequiredMetadata = bank.targets.filter((target) => hasRequiredMetadata(target)).length;
  const targetsWithSourceCoverage = bank.targets.filter((target) => hasSourceCoverage(target)).length;
  const targetsWithMediaClues = bank.targets.filter((target) => target.clues.some((clue) => clue.kind !== 'text')).length;
  const mediaTargetPercent = totalTargets === 0 ? 0 : percent(targetsWithMediaClues, totalTargets);
  if (totalTargets > 0 && mediaTargetPercent < 30) {
    warnings.push(issue('warning', 'media-target-gate', 'targets', `V2 release gate requires meaningful media clues in at least 30% of targets; current coverage is ${mediaTargetPercent}%.`));
  }
  const metrics: ContentValidationMetrics = {
    totalTargets,
    totalClues: bank.targets.reduce((sum, target) => sum + target.clues.length, 0),
    targetsWithExactFiveOrderedClues,
    targetsWithRequiredMetadata,
    targetsWithSourceCoverage,
    mediaAssets: bank.media.length,
    mediaAssetsComplete,
    targetsWithMediaClues,
    mediaTargetPercent,
    contentCompletionPercent: totalTargets === 0 ? 0 : Math.round(((targetsWithExactFiveOrderedClues + targetsWithRequiredMetadata + targetsWithSourceCoverage) / (totalTargets * 3)) * 100),
    mediaCompletionPercent: percent(mediaAssetsComplete, bank.media.length),
  };

  return { ok: errors.length === 0, errors, warnings, metrics };
}

function sourceIdFor(targetId: string, sourceIndex: number): string {
  return `${targetId}-source-${sourceIndex + 1}`;
}

export function adaptLegacyContent(input: LegacyContentInput): ContentBankV2 {
  const sources: SourceReferenceV2[] = input.targets.flatMap((target) => target.sources.map((url, index) => ({
    id: sourceIdFor(target.id, index),
    url,
    publisher: new URL(url).hostname,
    license: 'reference-only',
    retrievedAt: 'unverified-legacy',
    sourceType: 'official',
  })));
  const targets: TargetV2[] = input.targets.map((target) => {
    const sourceIds = target.sources.map((_, index) => sourceIdFor(target.id, index));
    return {
      id: target.id,
      categoryId: target.categoryId,
      status: 'reviewed',
      version: 1,
      primaryAnswer: target.primaryAnswer,
      acceptedAnswers: target.acceptedAnswers,
      rejectedCommonAnswers: (target.rejectedCommonAnswers ?? []).map((value) => ({ value, reason: 'Legacy common wrong answer.' })),
      ambiguityNotes: [],
      clues: target.clues.map((text, index) => ({
        order: (index + 1) as 1 | 2 | 3 | 4 | 5,
        kind: 'text',
        text,
        sourceIds,
      })),
      fact: { text: target.fact, sourceIds },
      sourceIds,
      riskFlags: target.sensitivity === 'respectful' ? ['religious-respect'] : ['legacy-general'],
      legacyTarget: target,
    };
  });

  return {
    version: 2,
    generatedAt: new Date().toISOString().slice(0, 10),
    categories: input.categories.map((category) => ({ ...category, expectedTargetCount: input.targets.filter((target) => target.categoryId === category.id).length })),
    targets,
    sources,
    media: [],
  };
}

export interface V3CategoryMetrics {
  readonly targets: number;
  readonly hints: number;
  readonly mediaTargets: number;
}

export interface V3ContentMetrics {
  readonly totalTargets: number;
  readonly totalHints: number;
  readonly verifiedHints: number;
  readonly mediaTargets: number;
  readonly mediaCoveragePercent: number;
  readonly brokenMediaReferences: number;
  readonly answerLeaks: number;
  readonly byCategory: Readonly<Record<CategoryId, V3CategoryMetrics>>;
  readonly hintsByType: Readonly<Record<HintType, number>>;
}

export interface V3ContentValidationResult {
  readonly ok: boolean;
  readonly errors: readonly ContentValidationIssue[];
  readonly warnings: readonly ContentValidationIssue[];
  readonly metrics: V3ContentMetrics;
}

const hintTypes: readonly HintType[] = ['text', 'image', 'progressive-image', 'logo', 'audio', 'video', 'mixed'];

function normalizedLeakToken(value: string): string {
  return normalize(value).replace(/\s+/g, '');
}

function containsAnswerLeak(value: string, answer: string): boolean {
  const token = normalizedLeakToken(answer);
  return token.length >= 3 && normalizedLeakToken(value).includes(token);
}

export function validateV3Content(bank: ContentBankV3): V3ContentValidationResult {
  const errors: ContentValidationIssue[] = [];
  const warnings: ContentValidationIssue[] = [];
  const sourceIds = new Set(bank.sources.map((source) => source.id));
  const seenTargetIds = new Set<string>();
  const seenAnswers = new Set<string>();
  const seenAnswerOwners = new Map<string, { readonly targetIndex: number; readonly targetId: string }>();
  const hintsByType = Object.fromEntries(hintTypes.map((type) => [type, 0])) as Record<HintType, number>;
  let verifiedHints = 0;
  let brokenMediaReferences = 0;
  let answerLeaks = 0;

  if (bank.targets.length !== 405) {
    errors.push(issue('error', 'target-count-gate', 'targets', `V4.1 requires exactly 405 targets; found ${bank.targets.length}.`));
  }

  bank.targets.forEach((target, targetIndex) => {
    const path = `targets.${targetIndex}`;
    if (seenTargetIds.has(target.id)) errors.push(issue('error', 'duplicate-target-id', `${path}.id`, `Duplicate target id: ${target.id}`));
    seenTargetIds.add(target.id);
    const answer = normalize(target.primaryAnswer);
    if (seenAnswers.has(answer)) errors.push(issue('error', 'duplicate-primary-answer', `${path}.primaryAnswer`, 'Primary answer repeats another target.'));
    seenAnswers.add(answer);
    if (target.acceptedAnswers.length === 0) errors.push(issue('error', 'missing-accepted-answer', `${path}.acceptedAnswers`, 'At least one accepted answer is required.'));
    const targetAnswers = new Set([target.primaryAnswer, ...target.acceptedAnswers].map(normalize).filter(Boolean));
    targetAnswers.forEach((candidate) => {
      const owner = seenAnswerOwners.get(candidate);
      if (owner && owner.targetIndex !== targetIndex) {
        errors.push(issue('error', 'cross-target-answer-alias', `${path}.acceptedAnswers`, `Target ${target.id} shares an accepted answer with ${owner.targetId}.`));
      } else if (!owner) {
        seenAnswerOwners.set(candidate, { targetIndex, targetId: target.id });
      }
    });
    if (target.hints.length !== 5 || target.hints.some((hint, index) => hint.order !== index + 1 || hint.difficultyOrder !== index + 1)) {
      errors.push(issue('error', 'hint-order-gate', `${path}.hints`, 'Every target requires exactly five ordered hints from hardest to easiest.'));
    }
    const hintTexts = new Set<string>();
    target.hints.forEach((hint, hintIndex) => {
      const hintPath = `${path}.hints.${hintIndex}`;
      hintsByType[hint.type] += 1;
      const normalizedText = normalize(hint.text);
      if (!normalizedText) errors.push(issue('error', 'empty-hint', `${hintPath}.text`, 'Hint text cannot be empty.'));
      if (hintTexts.has(normalizedText)) errors.push(issue('error', 'duplicate-hint-text', `${hintPath}.text`, 'Hints cannot repeat within one target.'));
      hintTexts.add(normalizedText);
      if (hint.sourceIds.length === 0) {
        errors.push(issue('error', 'missing-hint-provenance', `${hintPath}.sourceIds`, 'Every hint requires an explicit verification record.'));
      } else if (hint.sourceIds.every((sourceId) => sourceIds.has(sourceId))) {
        verifiedHints += 1;
      }
      hint.sourceIds.forEach((sourceId) => {
        if (!sourceIds.has(sourceId)) errors.push(issue('error', 'unknown-source-id', `${hintPath}.sourceIds`, `Unknown source id: ${sourceId}`));
      });
      if (hint.type === 'text' && hint.media) errors.push(issue('error', 'text-media-mismatch', `${hintPath}.media`, 'Text hints cannot carry media.'));
      if (hint.type !== 'text' && !hint.media) errors.push(issue('error', 'missing-playable-media', `${hintPath}.media`, 'Media hint type needs a playable local asset.'));
      if (!hint.media) return;
      if (!hint.media.assetPath.startsWith('/v3-media/')) {
        brokenMediaReferences += 1;
        errors.push(issue('error', 'broken-media-reference', `${hintPath}.media.assetPath`, 'V3 media must use an answer-safe local /v3-media path.'));
      }
      if (hint.media.fallbackAsset && !hint.media.fallbackAsset.startsWith('/v3-media/')) {
        brokenMediaReferences += 1;
        errors.push(issue('error', 'broken-media-fallback', `${hintPath}.media.fallbackAsset`, 'Media fallbacks must use an answer-safe local /v3-media path.'));
      }
      if (hint.media.offline !== true) errors.push(issue('error', 'media-offline-gate', `${hintPath}.media.offline`, 'Every media hint must be explicitly available offline.'));
      if (!hint.media.alt.trim() || !hint.media.fallback.trim()) errors.push(issue('error', 'media-accessibility-gate', `${hintPath}.media`, 'Media requires an answer-safe alt and fallback.'));
      const visibleMetadata = `${hint.media.assetPath} ${hint.media.fallbackAsset ?? ''} ${hint.media.alt} ${hint.media.fallback}`;
      if (containsAnswerLeak(visibleMetadata, target.primaryAnswer)) {
        answerLeaks += 1;
        errors.push(issue('error', 'answer-leak', `${hintPath}.media`, 'Player-visible media path or accessibility metadata reveals the answer.'));
      }
    });
    if (hintTexts.has(normalize(target.fact))) {
      errors.push(issue('error', 'fact-repeats-hint', `${path}.fact`, 'Post-answer copy must add a reveal insight instead of repeating a hint verbatim.'));
    }
    if (target.hints.every((hint) => hint.type === 'progressive-image')) {
      const stages = new Set(target.hints.map((hint) => hint.media?.assetPath));
      if (stages.size !== 5) errors.push(issue('error', 'progressive-stage-gate', `${path}.hints`, 'Progressive-image targets need five distinct nondestructive reveal stages.'));
    }
  });

  const byCategory = Object.fromEntries(bank.categories.map((category) => {
    const categoryTargets = bank.targets.filter((target) => target.categoryId === category.id);
    const mediaTargets = categoryTargets.filter((target) => target.hints.some((hint) => hint.type !== 'text')).length;
    if (categoryTargets.length !== 45) errors.push(issue('error', 'category-count-gate', `categories.${category.id}`, `Category ${category.id} requires 45 targets; found ${categoryTargets.length}.`));
    if (mediaTargets < 5) errors.push(issue('error', 'category-media-gate', `categories.${category.id}`, `Category ${category.id} requires at least five functional media targets; found ${mediaTargets}.`));
    return [category.id, { targets: categoryTargets.length, hints: categoryTargets.reduce((sum, target) => sum + target.hints.length, 0), mediaTargets }];
  })) as Record<CategoryId, V3CategoryMetrics>;
  const mediaTargets = bank.targets.filter((target) => target.hints.some((hint) => hint.type !== 'text')).length;
  const mediaCoveragePercent = bank.targets.length === 0 ? 0 : Math.round((mediaTargets / bank.targets.length) * 10_000) / 100;
  // V4.1: the verified 78-target media bank is preserved while the text bank
  // grew to 405 targets. The 30% coverage target returns with the licensed
  // media closure tracked by V4_MEDIA_DISTRIBUTION_EXCEPTION; until then the
  // floor protects the existing bank from shrinking.
  if (mediaCoveragePercent < 19) errors.push(issue('error', 'media-coverage-gate', 'targets', `V4.1 requires at least 19% media targets (78-target bank floor); found ${mediaCoveragePercent}%.`));
  hintTypes.forEach((type) => {
    if (hintsByType[type] === 0) errors.push(issue('error', 'unused-hint-type', `hintsByType.${type}`, `Playable hint type ${type} has no content.`));
  });

  const metrics: V3ContentMetrics = {
    totalTargets: bank.targets.length,
    totalHints: bank.targets.reduce((sum, target) => sum + target.hints.length, 0),
    verifiedHints,
    mediaTargets,
    mediaCoveragePercent,
    brokenMediaReferences,
    answerLeaks,
    byCategory,
    hintsByType,
  };
  return { ok: errors.length === 0, errors, warnings, metrics };
}
