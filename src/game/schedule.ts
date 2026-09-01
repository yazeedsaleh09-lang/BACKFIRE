import { targets, type CategoryId, type Target } from '../content';

export type TeamId = 'blue' | 'amber';
export interface ScheduleRound { id: string; ownerTeamId: TeamId; categoryId: CategoryId; targetId: string; difficulty: Target['difficulty']; tieBreak?: boolean }
export type CategorySelections = Readonly<Record<TeamId, readonly CategoryId[]>>;

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function pickCategory(remaining: readonly CategoryId[], previous?: CategoryId): CategoryId {
  return remaining.find((category) => category !== previous) ?? remaining[0];
}

function mediaHintCount(target: Target): number {
  return target.hints.filter((hint) => hint.type !== 'text').length;
}

export function buildSchedule(selections: CategorySelections, recentTargetIds: readonly string[], roundCount: number, seed = Date.now()): ScheduleRound[] {
  const expectedPerTeam = roundCount / 2;
  if (!Number.isInteger(expectedPerTeam) || selections.blue.length !== expectedPerTeam || selections.amber.length !== expectedPerTeam) {
    throw new Error('اختيارات الفئات لا تطابق طول المباراة.');
  }
  if (new Set(selections.blue).size !== selections.blue.length || new Set(selections.amber).size !== selections.amber.length) {
    throw new Error('الفريق ما يقدر يكرر الفئة.');
  }

  const random = mulberry32(seed);
  const remaining: Record<TeamId, CategoryId[]> = { blue: [...selections.blue], amber: [...selections.amber] };
  const usedTargets = new Set<string>();
  const recent = new Set(recentTargetIds);
  const schedule: ScheduleRound[] = [];
  const difficultyCounts: Record<Target['difficulty'], number> = { easy: 0, medium: 0, hard: 0 };
  const firstOwner: TeamId = random() < 0.5 ? 'blue' : 'amber';

  for (let index = 0; index < roundCount; index += 1) {
    const ownerTeamId: TeamId = index % 2 === 0 ? firstOwner : firstOwner === 'blue' ? 'amber' : 'blue';
    const previousCategory = schedule.at(-1)?.categoryId;
    const categoryId = pickCategory(remaining[ownerTeamId], previousCategory);
    remaining[ownerTeamId] = remaining[ownerTeamId].filter((category) => category !== categoryId);
    const pool = targets.filter((target) => target.categoryId === categoryId && !usedTargets.has(target.id));
    const unseen = pool.filter((target) => !recent.has(target.id));
    const candidates = unseen.length > 0 ? unseen : pool;
    const usingRecentFallback = unseen.length === 0;
    if (candidates.length === 0) throw new Error(`ما فيه أهداف كافية لفئة ${categoryId}.`);
    const previousDifficulties = schedule.slice(-2).map((round) => round.difficulty);
    const availableDifficulties = [...new Set(candidates.map((target) => target.difficulty))];
    const nonRepeating = previousDifficulties.length === 2 && previousDifficulties[0] === previousDifficulties[1]
      ? availableDifficulties.filter((difficulty) => difficulty !== previousDifficulties[0])
      : availableDifficulties;
    const eligibleDifficulties = nonRepeating.length > 0 ? nonRepeating : availableDifficulties;
    const previousTarget = targets.find((target) => target.id === schedule.at(-1)?.targetId);
    const previousWasTextOnly = Boolean(previousTarget && mediaHintCount(previousTarget) === 0);
    const richDifficulties = eligibleDifficulties.filter((band) => candidates.some((target) => target.difficulty === band && mediaHintCount(target) >= 2));
    const mediaDifficulties = eligibleDifficulties.filter((band) => candidates.some((target) => target.difficulty === band && mediaHintCount(target) > 0));
    const preferredDifficulties = usingRecentFallback
      ? eligibleDifficulties
      : richDifficulties.length > 0
        ? richDifficulties
        : previousWasTextOnly && mediaDifficulties.length > 0
          ? mediaDifficulties
          : eligibleDifficulties;
    const preferredOrder: readonly Target['difficulty'][] = ['medium', 'easy', 'hard'];
    const difficulty = [...preferredDifficulties].sort((left, right) => difficultyCounts[left] - difficultyCounts[right] || preferredOrder.indexOf(left) - preferredOrder.indexOf(right))[0];
    const difficultyPool = candidates.filter((target) => target.difficulty === difficulty);
    const richPool = difficultyPool.filter((target) => mediaHintCount(target) >= 2);
    const mediaPool = difficultyPool.filter((target) => mediaHintCount(target) > 0);
    const preferredPool = usingRecentFallback
      ? difficultyPool
      : richPool.length > 0
        ? richPool
        : previousWasTextOnly && mediaPool.length > 0
          ? mediaPool
          : difficultyPool;
    const target = usingRecentFallback
      ? [...preferredPool].sort((left, right) => recentTargetIds.indexOf(left.id) - recentTargetIds.indexOf(right.id))[0]
      : preferredPool[Math.floor(random() * preferredPool.length)];
    usedTargets.add(target.id);
    difficultyCounts[target.difficulty] += 1;
    schedule.push({ id: `round-${index + 1}-${target.id}`, ownerTeamId, categoryId, targetId: target.id, difficulty: target.difficulty });
  }
  return schedule;
}

export function createTieBreakRound(recentTargetIds: readonly string[], seed = Date.now()): ScheduleRound {
  const random = mulberry32(seed);
  const unseen = targets.filter((target) => !recentTargetIds.includes(target.id));
  if (unseen.length === 0) throw new Error('لا يوجد هدف جديد متاح لكسر التعادل.');
  const target = unseen[Math.floor(random() * unseen.length)];
  return { id: `tie-${seed}-${target.id}`, ownerTeamId: random() < 0.5 ? 'blue' : 'amber', categoryId: target.categoryId, targetId: target.id, difficulty: target.difficulty, tieBreak: true };
}
