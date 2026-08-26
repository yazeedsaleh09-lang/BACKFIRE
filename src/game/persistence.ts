import type { MatchState, Phase } from './engine';

const MATCH_KEY = 'ajeebha.match.v1';
const RECENT_KEY = 'ajeebha.recent.v1';

const pausable = new Set<Phase>(['auction', 'mainAttempt', 'cutAttempt', 'steal']);

function looksLikeMatch(value: unknown): value is MatchState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<MatchState>;
  return candidate.version === 1
    && typeof candidate.id === 'string'
    && typeof candidate.phase === 'string'
    && typeof candidate.roundIndex === 'number'
    && Array.isArray(candidate.schedule)
    && Boolean(candidate.teams?.blue && candidate.teams?.amber)
    && Boolean(candidate.round?.schedule)
    && typeof candidate.round?.timerRemaining === 'number';
}

export function saveMatch(match: MatchState): void {
  try {
    localStorage.setItem(MATCH_KEY, JSON.stringify(match));
  } catch {
    // Storage can be unavailable in private browsing; the in-memory game continues.
  }
}

export function loadSavedMatch(): MatchState | null {
  try {
    const raw = localStorage.getItem(MATCH_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!looksLikeMatch(parsed)) {
      localStorage.removeItem(MATCH_KEY);
      return null;
    }
    if (pausable.has(parsed.phase)) return { ...parsed, phaseBeforePause: parsed.phase, phase: 'paused' };
    return parsed;
  } catch {
    try { localStorage.removeItem(MATCH_KEY); } catch { /* no-op */ }
    return null;
  }
}

export function clearSavedMatch(): void {
  try { localStorage.removeItem(MATCH_KEY); } catch { /* no-op */ }
}

export function loadRecentTargets(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string').slice(-90) : [];
  } catch {
    return [];
  }
}

export function rememberTargets(targetIds: readonly string[]): void {
  try {
    const merged = [...new Set([...loadRecentTargets(), ...targetIds])].slice(-90);
    localStorage.setItem(RECENT_KEY, JSON.stringify(merged));
  } catch { /* no-op */ }
}
