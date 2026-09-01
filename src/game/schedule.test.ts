import { describe, expect, it } from 'vitest';
import { targets } from '../content';
import { buildSchedule, createTieBreakRound } from './schedule';

const selections = {
  blue: ['saudi', 'football', 'general', 'games', 'food'],
  amber: ['saudi', 'anime', 'brands', 'islamic', 'screen'],
} as const;

describe('schedule', () => {
  it('alternates ownership, allows shared categories and caps category use at two', () => {
    const schedule = buildSchedule(selections, [], 10, 42);
    expect(schedule).toHaveLength(10);
    expect(schedule.every((round, i) => i === 0 || round.ownerTeamId !== schedule[i - 1].ownerTeamId)).toBe(true);
    const counts = schedule.reduce<Record<string, number>>((result, round) => ({ ...result, [round.categoryId]: (result[round.categoryId] ?? 0) + 1 }), {});
    expect(Math.max(...Object.values(counts))).toBeLessThanOrEqual(2);
  });

  it('uses no repeated targets across two consecutive long matches', () => {
    const first = buildSchedule(selections, [], 10, 100);
    const second = buildSchedule(selections, first.map((round) => round.targetId), 10, 101);
    const firstIds = new Set(first.map((round) => round.targetId));
    expect(second.some((round) => firstIds.has(round.targetId))).toBe(false);
  });

  it('rejects the wrong pick count and duplicate team picks', () => {
    expect(() => buildSchedule({ blue: ['saudi'], amber: ['games'] }, [], 6, 1)).toThrow();
    expect(() => buildSchedule(
      { blue: ['saudi', 'saudi', 'general'], amber: ['games', 'food', 'brands'] },
      [],
      6,
      1,
    )).toThrow();
  });

  it('falls back to recently seen targets when a category pool is exhausted', () => {
    const recent = buildSchedule(selections, [], 10, 55).map((round) => round.targetId);
    const next = buildSchedule(selections, recent, 10, 56);
    expect(next).toHaveLength(10);
  });

  it('creates a fresh marked tie-break when unseen targets remain', () => {
    const tie = createTieBreakRound([], 99);
    expect(tie.tieBreak).toBe(true);
    expect(['blue', 'amber']).toContain(tie.ownerTeamId);
  });

  it('never reintroduces an excluded target when no tie-break target remains', () => {
    expect(() => createTieBreakRound(targets.map((target) => target.id), 99)).toThrow(/كسر التعادل/);
  });

  it('records and deliberately distributes difficulty bands', () => {
    const schedule = buildSchedule(selections, [], 10, 42);
    const difficulties = schedule.map((round) => round.difficulty);
    for (const round of schedule) {
      expect(round.difficulty).toBe(targets.find((target) => target.id === round.targetId)?.difficulty);
    }
    expect(new Set(difficulties)).toEqual(new Set(['easy', 'medium', 'hard']));
    expect(difficulties.some((difficulty, index) => difficulty === difficulties[index + 1] && difficulty === difficulties[index + 2])).toBe(false);
  });

  it('prefers media-rich targets and avoids consecutive text-only rounds when alternatives exist', () => {
    let richRounds = 0;
    let totalRounds = 0;
    for (let seed = 1; seed <= 100; seed += 1) {
      const schedule = buildSchedule(selections, [], 10, seed);
      const mediaCounts = schedule.map((round) => targets.find((target) => target.id === round.targetId)!
        .hints.filter((hint) => hint.type !== 'text').length);
      richRounds += mediaCounts.filter((count) => count >= 2).length;
      totalRounds += mediaCounts.length;
      expect(mediaCounts.some((count, index) => count === 0 && mediaCounts[index + 1] === 0)).toBe(false);
    }
    expect(richRounds / totalRounds).toBeGreaterThanOrEqual(0.7);
  });

  it('chooses the oldest valid target when a category pool is entirely recent', () => {
    const first = buildSchedule(selections, [], 10, 720);
    const category = first[0].categoryId;
    const categoryIds = targets.filter((target) => target.categoryId === category).map((target) => target.id);
    const recent = [...targets.filter((target) => target.categoryId !== category).map((target) => target.id), ...categoryIds];
    const fallback = buildSchedule(selections, recent, 10, 720).find((round) => round.categoryId === category)!;
    const oldestInDifficulty = targets.find((target) => target.categoryId === category && target.difficulty === fallback.difficulty)!;
    expect(fallback.targetId).toBe(oldestInDifficulty.id);
  });
});
