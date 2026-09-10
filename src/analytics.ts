import type { Action, MatchState } from './game/engine';

/**
 * V4.1 privacy-respecting product events (§20): ids, enums, and numbers only —
 * never team names, answers, hint text, or any personal data. Events land in a
 * local ring buffer; the host can export or reset them. Wiring an external
 * provider means implementing one more ProductAnalyticsAdapter — the schema and
 * transport below stay unchanged.
 */
export type ProductEventType =
  | 'setup_started' | 'setup_completed' | 'setup_abandoned'
  | 'phase_duration' | 'hints_revealed'
  | 'ajeebha_shown' | 'ajeebha_used' | 'ajeebha_successful'
  | 'ability_selected' | 'ability_used' | 'ability_unavailable'
  | 'media_failure' | 'fallback_used'
  | 'host_correction' | 'undo' | 'restart'
  | 'round_duration' | 'match_completed';

export interface ProductEvent {
  readonly type: ProductEventType;
  readonly at: string;
  readonly data?: Readonly<Record<string, string | number | boolean>>;
}

export interface ProductAnalyticsAdapter {
  record(event: ProductEvent): void;
  export(): ProductEvent[];
  reset(): void;
}

const STORAGE_KEY = 'ajeebha.analytics.v1';
const BUFFER_LIMIT = 500;

export function createLocalAdapter(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage): ProductAnalyticsAdapter {
  const read = (): ProductEvent[] => {
    try {
      const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter((event): event is ProductEvent => Boolean(
        event && typeof event === 'object' && typeof (event as ProductEvent).type === 'string',
      )) : [];
    } catch {
      return [];
    }
  };
  return {
    record(event) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify([...read(), event].slice(-BUFFER_LIMIT)));
      } catch { /* storage may be unavailable; gameplay never depends on analytics */ }
    },
    export: read,
    reset() {
      try { storage.removeItem(STORAGE_KEY); } catch { /* no-op */ }
    },
  };
}

let adapter: ProductAnalyticsAdapter | null = null;

function activeAdapter(): ProductAnalyticsAdapter {
  if (!adapter) adapter = createLocalAdapter();
  return adapter;
}

/** Test/integration seam; pass null to restore the default local adapter. */
export function setAnalyticsAdapter(next: ProductAnalyticsAdapter | null): void {
  adapter = next;
}

export function track(type: ProductEventType, data?: ProductEvent['data']): void {
  try {
    activeAdapter().record({ type, at: new Date().toISOString(), ...(data ? { data } : {}) });
  } catch { /* analytics must never break play */ }
}

export function exportAnalytics(): string {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), events: activeAdapter().export() }, null, 2);
}

export function resetAnalytics(): void {
  activeAdapter().reset();
}

interface TransitionClock { phaseChangedAt: number; roundStartedAt: number; matchStartedAt: number }
const clocks = new Map<string, TransitionClock>();

function clockFor(match: MatchState, now: number): TransitionClock {
  let clock = clocks.get(match.id);
  if (!clock) {
    clock = { phaseChangedAt: now, roundStartedAt: now, matchStartedAt: now };
    clocks.set(match.id, clock);
  }
  return clock;
}

const seconds = (from: number, to: number) => Math.max(0, Math.round((to - from) / 1000));

/**
 * Maps one successful engine transition to product events. Pure with respect
 * to match state; wall-clock marks live per match id so refresh recovery
 * simply restarts the timers without corrupting durations.
 */
export function trackTransition(previous: MatchState, next: MatchState, action: Action, now = Date.now()): void {
  const clock = clockFor(previous, now);
  if (action.type === 'USE_ABILITY') track('ability_used', { abilityId: action.abilityId });
  if (action.type === 'ACTIVATE_AJEEBHA' || action.type === 'ACTIVATE_CUT') track('ajeebha_used');
  if (previous.phase !== 'ajeebhaWindow' && next.phase === 'ajeebhaWindow') track('ajeebha_shown');
  if (action.type === 'CONFIRM_JUDGMENT') {
    const flow = next.round.answerFlow;
    if (flow?.path === 'ajeebha' && flow.firstCorrect) track('ajeebha_successful');
  }
  if (action.type === 'HINT_FAILED' || action.type === 'USE_BACKUP_TARGET') {
    track('media_failure');
    track('fallback_used', { position: previous.round.pendingHintNumber ?? previous.round.revealedClues + 1 });
  }
  if (action.type === 'MANUAL_CORRECT' || action.type === 'HOST_ADJUST_SCORE' || action.type === 'HOST_VERDICT') track('host_correction');
  if (action.type === 'UNDO') track('undo');
  if (action.type === 'RESTART_ROUND') track('restart');
  if (previous.phase !== next.phase) {
    track('phase_duration', { phase: previous.phase, seconds: seconds(clock.phaseChangedAt, now) });
    clock.phaseChangedAt = now;
  }
  if (action.type === 'NEXT_ROUND') {
    track('hints_revealed', { count: previous.round.revealedClues });
    track('round_duration', { seconds: seconds(clock.roundStartedAt, now) });
    clock.roundStartedAt = now;
  }
  if (previous.phase !== 'results' && next.phase === 'results') {
    track('match_completed', {
      rounds: next.schedule.length,
      length: next.length,
      durationSeconds: seconds(clock.matchStartedAt, now),
    });
    clocks.delete(previous.id);
  }
}
