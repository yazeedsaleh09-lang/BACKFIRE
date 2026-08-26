import { targets, type CategoryId } from '../content';

export type TeamId = 'blue' | 'amber';
export interface ScheduleRound { id: string; ownerTeamId: TeamId; categoryId: CategoryId; targetId: string; tieBreak?: boolean }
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
  const firstOwner: TeamId = random() < 0.5 ? 'blue' : 'amber';

  for (let index = 0; index < roundCount; index += 1) {
    const ownerTeamId: TeamId = index % 2 === 0 ? firstOwner : firstOwner === 'blue' ? 'amber' : 'blue';
    const previousCategory = schedule.at(-1)?.categoryId;
    const categoryId = pickCategory(remaining[ownerTeamId], previousCategory);
    remaining[ownerTeamId] = remaining[ownerTeamId].filter((category) => category !== categoryId);
    const pool = targets.filter((target) => target.categoryId === categoryId && !usedTargets.has(target.id));
    const unseen = pool.filter((target) => !recent.has(target.id));
    const candidates = unseen.length > 0 ? unseen : pool;
    if (candidates.length === 0) throw new Error(`ما فيه أهداف كافية لفئة ${categoryId}.`);
    const target = candidates[Math.floor(random() * candidates.length)];
    usedTargets.add(target.id);
    schedule.push({ id: `round-${index + 1}-${target.id}`, ownerTeamId, categoryId, targetId: target.id });
  }
  return schedule;
}

export function createTieBreakRound(recentTargetIds: readonly string[], seed = Date.now()): ScheduleRound {
  const random = mulberry32(seed);
  const unseen = targets.filter((target) => !recentTargetIds.includes(target.id));
  const pool = unseen.length > 0 ? unseen : targets;
  const target = pool[Math.floor(random() * pool.length)];
  return { id: `tie-${seed}-${target.id}`, ownerTeamId: random() < 0.5 ? 'blue' : 'amber', categoryId: target.categoryId, targetId: target.id, tieBreak: true };
}

