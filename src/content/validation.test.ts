import { describe, expect, it } from 'vitest';
import { categories, contentBankV3, targets } from './index';
import type { ContentBankV2, MediaAssetV2, TargetV2 } from './schema';
import { adaptLegacyContent, validateContentBank, validateV3Content } from './validation';

const source = {
  id: 'source-official',
  url: 'https://example.com/source',
  title: 'Official source',
  publisher: 'Example',
  license: 'reference-only',
  retrievedAt: '2026-08-26',
  sourceType: 'official',
} as const;

const media: MediaAssetV2 = {
  id: 'media-football-cover',
  kind: 'image',
  localPath: '/category-photos/football-1280.webp',
  width: 1280,
  height: 720,
  alt: 'ملعب كرة قدم مضاء ليلًا',
  fallbackText: 'غلاف فئة كرة القدم',
  sourceIds: ['source-official'],
  license: {
    kind: 'pexels',
    sourceUrl: 'https://www.pexels.com/photo/example/',
    creator: 'Example Creator',
    retrievedAt: '2026-08-26',
  },
};

function clue(order: 1 | 2 | 3 | 4 | 5, text: string, mediaId?: string) {
  return {
    order,
    kind: mediaId ? 'image' : 'text',
    text,
    sourceIds: ['source-official'],
    mediaId,
    alt: mediaId ? `وصف بديل للتلميح ${order}` : undefined,
    fallbackText: mediaId ? `بديل نصي للتلميح ${order}` : undefined,
  } as const;
}

function target(overrides: Partial<TargetV2> = {}): TargetV2 {
  return {
    id: 'football-example',
    categoryId: 'football',
    status: 'verified',
    version: 1,
    verifiedAt: '2026-08-26',
    primaryAnswer: 'الهلال',
    acceptedAnswers: ['نادي الهلال', 'الهلال السعودي'],
    rejectedCommonAnswers: [{ value: 'النصر', reason: 'منافس شائع وليس الإجابة' }],
    ambiguityNotes: ['يقبل الاسم المختصر لأن الجمهور يستخدمه طبيعيًا.'],
    clues: [
      clue(1, 'تلميح صعب موثق'),
      clue(2, 'تلميح أقل صعوبة موثق'),
      clue(3, 'تلميح متوسط موثق'),
      clue(4, 'تلميح واضح موثق', 'media-football-cover'),
      clue(5, 'تلميح مباشر موثق'),
    ],
    fact: { text: 'حقيقة موثقة عن الإجابة.', sourceIds: ['source-official'] },
    sourceIds: ['source-official'],
    mediaIds: ['media-football-cover'],
    riskFlags: ['trademark-context'],
    ...overrides,
  };
}

function bank(overrides: Partial<ContentBankV2> = {}): ContentBankV2 {
  return {
    version: 2,
    generatedAt: '2026-08-26',
    categories: [{ id: 'football', name: 'كرة القدم', expectedTargetCount: 1 }],
    targets: [target()],
    sources: [source],
    media: [media],
    ...overrides,
  };
}

describe('content V2 validator', () => {
  it('accepts complete five-clue targets with typed local media and reports exact metrics', () => {
    const result = validateContentBank(bank());

    expect(result.ok, JSON.stringify(result.errors, null, 2)).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.metrics).toMatchObject({
      totalTargets: 1,
      totalClues: 5,
      targetsWithExactFiveOrderedClues: 1,
      targetsWithRequiredMetadata: 1,
      targetsWithSourceCoverage: 1,
      mediaAssets: 1,
      mediaAssetsComplete: 1,
      targetsWithMediaClues: 1,
      mediaTargetPercent: 100,
      contentCompletionPercent: 100,
      mediaCompletionPercent: 100,
    });
  });

  it('rejects duplicate ids, duplicate answers, nearby answer repeats, repeated clues, and broken category counts', () => {
    const duplicate = target({ id: 'football-duplicate', primaryAnswer: 'الهلال ' });
    const result = validateContentBank(bank({
      categories: [{ id: 'football', name: 'كرة القدم', expectedTargetCount: 2 }],
      targets: [
        target({ clues: [clue(1, 'نفس التلميح'), clue(2, 'نفس التلميح'), clue(3, 'ثالث'), clue(4, 'رابع'), clue(5, 'خامس')] }),
        target({ id: 'football-example' }),
        duplicate,
      ],
    }));

    expect(result.ok).toBe(false);
    expect(result.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'duplicate-target-id', path: 'targets.1.id' }),
      expect.objectContaining({ code: 'duplicate-primary-answer', path: 'targets.2.primaryAnswer' }),
      expect.objectContaining({ code: 'nearby-answer-repeat', path: 'targets.2.primaryAnswer' }),
      expect.objectContaining({ code: 'duplicate-clue-text', path: 'targets.0.clues.1.text' }),
      expect.objectContaining({ code: 'broken-category-count', path: 'categories.0.expectedTargetCount' }),
    ]));
  });

  it('rejects missing metadata, aliases, source coverage, and invalid media rules', () => {
    const result = validateContentBank(bank({
      targets: [target({
        status: 'verified',
        version: 0,
        verifiedAt: undefined,
        acceptedAnswers: [],
        sourceIds: [],
        clues: [
          clue(1, 'أول'),
          clue(2, 'ثاني'),
          { ...clue(4, 'ترتيب مكسور') },
          clue(5, 'خامس', 'media-broken'),
        ],
        fact: { text: 'حقيقة بلا مصدر.', sourceIds: [] },
      })],
      media: [{
        id: 'media-broken',
        kind: 'motion',
        localPath: 'https://cdn.example.com/motion.mp4',
        alt: '',
        fallbackText: '',
        sourceIds: [],
        license: { kind: 'unknown', creator: '', retrievedAt: '' },
      }],
    }));

    expect(result.ok).toBe(false);
    expect(result.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'invalid-target-version' }),
      expect.objectContaining({ code: 'missing-verified-at' }),
      expect.objectContaining({ code: 'missing-accepted-answer' }),
      expect.objectContaining({ code: 'missing-target-source' }),
      expect.objectContaining({ code: 'invalid-clue-order' }),
      expect.objectContaining({ code: 'missing-fact-source' }),
      expect.objectContaining({ code: 'invalid-local-media-path' }),
      expect.objectContaining({ code: 'missing-media-alt' }),
      expect.objectContaining({ code: 'missing-reduced-motion-fallback' }),
      expect.objectContaining({ code: 'missing-media-license-source' }),
    ]));
  });

  it('adapts the current V3 text fallbacks without pretending they are fully verified V2 content', () => {
    const result = validateContentBank(adaptLegacyContent({ categories, targets }));

    expect(result.metrics.totalTargets).toBe(225);
    expect(result.metrics.totalClues).toBe(1125);
    expect(result.metrics.targetsWithExactFiveOrderedClues).toBe(225);
    expect(result.metrics.targetsWithMediaClues).toBe(0);
    expect(result.metrics.mediaTargetPercent).toBe(0);
    expect(result.metrics.contentCompletionPercent).toBeLessThan(100);
    expect(result.warnings).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'legacy-target-metadata' }),
      expect.objectContaining({ code: 'legacy-target-level-sources' }),
    ]));
  });
});

describe('content V3 release validator', () => {
  it('proves the full 225-target bank, 1,125 per-hint verification records, and media gates', () => {
    const result = validateV3Content(contentBankV3);

    expect(result.ok, JSON.stringify(result.errors, null, 2)).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.metrics).toMatchObject({
      totalTargets: 225,
      totalHints: 1125,
      verifiedHints: 1125,
      mediaTargets: 78,
      mediaCoveragePercent: 34.67,
      brokenMediaReferences: 0,
      answerLeaks: 0,
    });
    expect(Object.values(result.metrics.byCategory).every((entry) => entry.targets === 25 && entry.mediaTargets >= 5)).toBe(true);
  });

  it('fails closed on missing hints, provenance, offline media, media coverage, and answer-leaking metadata', () => {
    const first = targets[0];
    const broken = {
      ...contentBankV3,
      targets: [{
        ...first,
        hints: [
          { ...first.hints[0], sourceIds: [] },
          ...first.hints.slice(1, 4),
          {
            ...first.hints[4],
            type: 'image' as const,
            media: {
              assetId: 'answer-leak',
              assetPath: `/v3-media/${first.primaryAnswer}.webp`,
              alt: first.primaryAnswer,
              fallback: 'بديل',
              preload: 'round' as const,
              offline: false,
              reveal: { treatment: 'none' as const, stage: 5 as const, totalStages: 1 as const },
            },
          },
        ],
      }],
    };

    const result = validateV3Content(broken as unknown as typeof contentBankV3);
    expect(result.ok).toBe(false);
    expect(result.errors.map((error) => error.code)).toEqual(expect.arrayContaining([
      'target-count-gate',
      'category-count-gate',
      'missing-hint-provenance',
      'media-offline-gate',
      'answer-leak',
    ]));
  });

  it('fails when functional media coverage drops below thirty percent', () => {
    const textOnly = {
      ...contentBankV3,
      targets: contentBankV3.targets.map((target) => ({
        ...target,
        hints: target.hints.map((hint) => ({ ...hint, type: 'text' as const, media: undefined })),
      })),
    };
    const result = validateV3Content(textOnly as unknown as typeof contentBankV3);
    expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'media-coverage-gate' })]));
  });

  it('rejects cross-target answer aliases and result facts that merely repeat a hint', () => {
    const [first, second, ...rest] = contentBankV3.targets;
    const ambiguous = {
      ...contentBankV3,
      targets: [
        { ...first, acceptedAnswers: [...first.acceptedAnswers, second.primaryAnswer], fact: first.hints[0].text },
        second,
        ...rest,
      ],
    };

    const result = validateV3Content(ambiguous);
    expect(result.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'cross-target-answer-alias' }),
      expect.objectContaining({ code: 'fact-repeats-hint' }),
    ]));
  });
});
