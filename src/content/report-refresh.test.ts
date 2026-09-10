import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { categories, contentBankV3, targets } from './index';
import { validateV3Content } from './validation';
import { buildSchedule } from '../game/schedule';

/**
 * Regenerates V4_CONTENT_REPORT.json and CONTENT_METRICS.json from the live
 * bank using the exact computations that v4-quality.test.ts verifies.
 * Run with: GENERATE_V4_REPORT=1 npx vitest run src/content/report-refresh.test.ts
 */
const selections = {
  blue: ['saudi', 'football', 'general', 'games', 'food'],
  amber: ['saudi', 'anime', 'brands', 'islamic', 'screen'],
} as const;

describe('content report generator', () => {
  it.runIf(process.env.GENERATE_V4_REPORT === '1')('writes fresh report JSONs from the live bank', () => {
    const hints = targets.flatMap((target) => target.hints);
    const counts = hints.reduce<Record<string, number>>((result, hint) => ({ ...result, [hint.type]: (result[hint.type] ?? 0) + 1 }), {});
    const percent = (count: number) => Math.round((count / hints.length) * 10000) / 100;
    const hintDistribution = Object.fromEntries(['text', 'image', 'progressive-image', 'logo', 'audio', 'video', 'mixed']
      .filter((type) => counts[type])
      .map((type) => [type, { count: counts[type], percent: percent(counts[type]) }]));

    const mediaCounts = Array.from({ length: 100 }, (_, index) => buildSchedule(selections, [], 10, index + 1))
      .flat()
      .map((round) => targets.find((target) => target.id === round.targetId)!.hints.filter((hint) => hint.type !== 'text').length);
    const richRounds = mediaCounts.filter((count) => count >= 2).length;
    const consecutiveTextOnlyPairs = mediaCounts.filter((count, index) => count === 0 && mediaCounts[index + 1] === 0).length;

    const report = {
      version: 4.1,
      generatedAt: '2026-09-03',
      scope: { categories: categories.length, targets: targets.length, hints: hints.length, simulatedSchedules: 100, simulatedRounds: mediaCounts.length },
      hintDistribution,
      simulation: {
        roundsWithAtLeastTwoNonTextHints: richRounds,
        roundsWithAtLeastTwoNonTextHintsPercent: Math.round((richRounds / mediaCounts.length) * 100),
        consecutiveTextOnlyPairs,
      },
      qualityGate: {
        withinRecommendedGlobalDistribution: false,
        selectionQualityTargetMet: richRounds / mediaCounts.length >= 0.6,
        reviewedException: 'V4_MEDIA_DISTRIBUTION_EXCEPTION',
        decision: 'V4.1 expanded the reviewed text bank to 405 targets while preserving the verified 78-target local media bank. Media-rich targets stay preferred in scheduling. New media enters only in separately sourced, licensed, editorially reviewed batches.',
        commercialApproval: 'blocked-pending-media-and-license-closure',
      },
    };
    writeFileSync(resolve(__dirname, '../../V4_CONTENT_REPORT.json'), `${JSON.stringify(report, null, 2)}\n`);

    const validation = validateV3Content(contentBankV3);
    const metrics = validation.metrics as unknown as Record<string, unknown> & { byCategory: Record<string, { targets: number; hints?: number; mediaTargets: number }> };
    const contentMetrics = {
      version: 4.1,
      generatedAt: '2026-09-03',
      validation: { ok: validation.ok },
      totals: {
        categories: categories.length,
        targets: targets.length,
        hints: hints.length,
        mediaTargets: (metrics.mediaTargets as number | undefined) ?? Object.values(metrics.byCategory).reduce((sum, entry) => sum + entry.mediaTargets, 0),
        mediaCoveragePercent: metrics.mediaCoveragePercent,
      },
      byCategory: metrics.byCategory,
      playableHintsByType: counts,
      integrity: {
        allReferencedFilesExist: (metrics.brokenMediaReferences as number) === 0,
        brokenMediaReferences: metrics.brokenMediaReferences,
        answerLeaks: metrics.answerLeaks,
      },
    };
    writeFileSync(resolve(__dirname, '../../CONTENT_METRICS.json'), `${JSON.stringify(contentMetrics, null, 2)}\n`);

    expect(validation.ok).toBe(true);
  });

  it('keeps the generator aligned with the live bank shape', () => {
    expect(targets.length).toBe(405);
    expect(categories.length).toBe(9);
  });
});
