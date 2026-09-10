import { describe, expect, it } from 'vitest';
import report from '../../V4_CONTENT_REPORT.json';
import { targets } from './index';
import { buildSchedule } from '../game/schedule';

const selections = {
  blue: ['saudi', 'football', 'general', 'games', 'food'],
  amber: ['saudi', 'anime', 'brands', 'islamic', 'screen'],
} as const;

describe('V4 hint-level distribution and simulated selection report', () => {
  it('matches the live 2,025-hint bank exactly', () => {
    const counts = targets.flatMap((target) => target.hints).reduce<Record<string, number>>(
      (result, hint) => ({ ...result, [hint.type]: (result[hint.type] ?? 0) + 1 }),
      {},
    );
    expect(counts).toEqual(Object.fromEntries(
      Object.entries(report.hintDistribution).map(([type, metric]) => [type, metric.count]),
    ));
  });

  it('reproduces the deterministic 100-schedule quality simulation', () => {
    const mediaCounts = Array.from({ length: 100 }, (_, index) => buildSchedule(selections, [], 10, index + 1))
      .flat()
      .map((round) => targets.find((target) => target.id === round.targetId)!
        .hints.filter((hint) => hint.type !== 'text').length);
    const richRounds = mediaCounts.filter((count) => count >= 2).length;
    const consecutiveTextOnlyPairs = mediaCounts.filter((count, index) => count === 0 && mediaCounts[index + 1] === 0).length;

    expect(mediaCounts).toHaveLength(report.scope.simulatedRounds);
    expect(richRounds).toBe(report.simulation.roundsWithAtLeastTwoNonTextHints);
    expect(consecutiveTextOnlyPairs).toBe(report.simulation.consecutiveTextOnlyPairs);
  });

  it('keeps the distribution exception explicit instead of silently weakening the gate', () => {
    expect(report.qualityGate.withinRecommendedGlobalDistribution).toBe(false);
    expect(report.qualityGate.reviewedException).toBe('V4_MEDIA_DISTRIBUTION_EXCEPTION');
    expect(report.qualityGate.commercialApproval).toBe('blocked-pending-media-and-license-closure');
  });
});
