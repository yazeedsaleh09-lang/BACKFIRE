import { targetById } from '../content';
import type { AbilityId, MatchState, Phase, QuestionReport, RoundState, ScoreBreakdown } from './engine';
import { abilityCatalog, defaultRules } from './rules';
import type { CategorySelections, ScheduleRound, TeamId } from './schedule';

const MATCH_KEY = 'ajeebha.match.v4';
const V3_MATCH_KEY = 'ajeebha.match.v3';
const V2_MATCH_KEY = 'ajeebha.match.v2';
const V1_MATCH_KEY = 'ajeebha.match.v1';
const RECENT_KEY = 'ajeebha.recent.v1';
const REPORTS_KEY = 'ajeebha.question-reports.v1';

const pausable = new Set<Phase>([
  'auction', 'bidLocked', 'hintLoading', 'mainAttempt', 'ajeebhaWindow', 'spokenAnswerFirst',
  'spokenAnswerSecond', 'hostJudgment', 'ajeebhaAttempt',
]);
const unsafeLegacyPhases = new Set<Phase>([
  'hintReadingLock', 'mainAttempt', 'mainResult', 'ajeebhaAttempt', 'opponentOpportunity',
  'answerReview', 'finalReveal', 'scoring', 'recap', 'clueReveal', 'cutAttempt', 'steal',
]);

function migrateCategoryId(categoryId: string): string {
  return categoryId === 'childhood' ? 'anime' : categoryId;
}

function migrateTargetId(targetId: string): string {
  return targetId.startsWith('childhood-') ? `anime-${targetId.slice('childhood-'.length)}` : targetId;
}

function migrateRoundSchedule(round: ScheduleRound): ScheduleRound {
  const targetId = migrateTargetId(round.targetId);
  const target = targetById.get(targetId);
  return {
    ...round,
    categoryId: migrateCategoryId(round.categoryId) as ScheduleRound['categoryId'],
    targetId,
    difficulty: round.difficulty ?? target?.difficulty ?? 'medium',
  };
}

function freshBreakdown(value = 0): ScoreBreakdown {
  return {
    base: value,
    abilityBonus: 0,
    abilityPenalty: 0,
    interruptionPenalty: 0,
    cutPenalty: 0,
    hostAdjustment: 0,
    total: value,
  };
}

function migratePhase(phase: Phase): Phase {
  if (phase === 'matchReady' || phase === 'categoryReveal' || phase === 'preAuction' || phase === 'firstClue') return 'roundIntro';
  if (phase === 'hintReadingLock') return 'mainAttempt';
  if (phase === 'clueReveal') return 'mainAttempt';
  if (phase === 'cutAttempt') return 'ajeebhaAttempt';
  if (phase === 'steal') return 'opponentOpportunity';
  return phase;
}

function inferUsedAbilities(round: Partial<RoundState>): { teamId: TeamId; abilityId: AbilityId }[] {
  return (round.usedAbilityIds ?? []).flatMap((abilityId) => {
    const teamId = abilityId === 'replaceTarget' ? round.schedule?.ownerTeamId : round.attemptTeamId;
    return teamId ? [{ teamId, abilityId }] : [];
  });
}

function migrateTeamNumbers(source: unknown): Record<TeamId, number> {
  const record = source && typeof source === 'object' ? source as Partial<Record<TeamId, unknown>> : {};
  return {
    blue: typeof record.blue === 'number' && Number.isFinite(record.blue) ? record.blue : 0,
    amber: typeof record.amber === 'number' && Number.isFinite(record.amber) ? record.amber : 0,
  };
}

function migrateTeamArrays(source: unknown): Record<TeamId, number[]> {
  const record = source && typeof source === 'object' ? source as Partial<Record<TeamId, unknown>> : {};
  const numbers = (value: unknown) => Array.isArray(value)
    ? value.filter((item): item is number => typeof item === 'number' && Number.isFinite(item))
    : [];
  return { blue: numbers(record.blue), amber: numbers(record.amber) };
}

function migrateAbilityMetrics(source: unknown): MatchState['metrics']['abilities'] {
  const record = source && typeof source === 'object' ? source as Partial<Record<TeamId, unknown>> : {};
  const validIds = new Set(Object.keys(abilityCatalog));
  const teamMetrics = (value: unknown) => value && typeof value === 'object'
    ? Object.fromEntries(Object.entries(value).filter(([id, count]) => (
      validIds.has(id) && typeof count === 'number' && Number.isFinite(count)
    ))) as Partial<Record<AbilityId, number>>
    : {};
  return { blue: teamMetrics(record.blue), amber: teamMetrics(record.amber) };
}

function migrateToV4(match: MatchState): MatchState {
  const legacy = match as MatchState & {
    selections?: Partial<CategorySelections>;
    excludedTargetIds?: string[];
    metrics?: Partial<MatchState['metrics']>;
  };
  const sourceMetrics = (legacy.metrics ?? {}) as Partial<Record<keyof MatchState['metrics'], unknown>>;
  const sourceVersion = match.version;
  const schedule = match.schedule.map(migrateRoundSchedule);
  const roundSchedule = migrateRoundSchedule(match.round.schedule);
  const failedAjeebhaTeamId = match.round.failedAjeebhaTeamId ?? match.round.failedCutTeamId;
  const oldBreakdown = match.round.scoreBreakdown ?? freshBreakdown(match.round.value);
  const migratedPhase = migratePhase(match.phase);
  const migratedPhaseBeforePause = match.phaseBeforePause ? migratePhase(match.phaseBeforePause) : undefined;
  const migratedReviewPhase = match.hostReview?.previousPhase ? migratePhase(match.hostReview.previousPhase) : undefined;
  const rules = { ...defaultRules, ...(match.rules ?? {}) };
  const interruptionActive = [migratedPhase, migratedPhaseBeforePause, migratedReviewPhase].includes('ajeebhaAttempt');
  const preAuctionSafetyReset = sourceVersion < 4 && ['matchReady', 'categoryReveal', 'preAuction', 'firstClue'].includes(match.phase);
  const migrateTeam = (teamId: TeamId) => ({
    ...match.teams[teamId],
    cutAvailable: true,
    abilities: Object.fromEntries(Object.entries(match.teams[teamId].abilities ?? {})
      .filter(([id]) => id in abilityCatalog)
      .map(([id, ability]) => [id, {
        ...ability,
        label: abilityCatalog[id as keyof typeof abilityCatalog].label,
      }])),
  });
  const recoverSelections = (teamId: TeamId): CategorySelections[TeamId] => {
    const selected = legacy.selections?.[teamId];
    const source = Array.isArray(selected)
      ? selected
      : schedule.filter((round) => round.ownerTeamId === teamId && !round.tieBreak).map((round) => round.categoryId);
    return source.map((id) => migrateCategoryId(id) as typeof id);
  };
  const teams = { blue: migrateTeam('blue'), amber: migrateTeam('amber') };
  // Retired abilities (secondChance in V4, replaceTarget in V4.1) are filtered by
  // migrateTeam; any resulting shortage requires reselection regardless of the
  // snapshot version, so V4 saves holding replaceTarget migrate safely too.
  const abilityReselection = {
    blue: Object.keys(teams.blue.abilities).length < rules.maxAbilitiesPerTeam || Boolean(match.abilityReselection?.blue),
    amber: Object.keys(teams.amber.abilities).length < rules.maxAbilitiesPerTeam || Boolean(match.abilityReselection?.amber),
  };
  const needsAbilityReselection = Boolean(abilityReselection && Object.values(abilityReselection).some(Boolean));
  const revealedClues = preAuctionSafetyReset ? 0 : match.round.revealedClues ?? 0;
  const hintLoadingPhase = [migratedPhase, migratedPhaseBeforePause].includes('hintLoading');
  /* تحميل تلميح سادس مستحيل: حفظ كهذا تالف ويُستعاد من مقدمة الجولة بدل رمي «ترتيب التلميحات غير صالح». */
  const corruptHintLoading = hintLoadingPhase && revealedClues >= 5;
  const unsafeRecovery = (sourceVersion < 4 && unsafeLegacyPhases.has(match.phase)) || corruptHintLoading;
  const safeRestore = !unsafeRecovery && !needsAbilityReselection;
  /* تحميل التلميح حالة قانونية قابلة للاستعادة: رقم التلميح المعلّق هو دائمًا المكشوف + ١ (القيمة المحفوظة
     تُهمل إن خالفت ذلك) حتى لا يرمي HINT_READY/HINT_FAILED بعد إعادة التحميل. */
  const hintLoadingRestore = safeRestore && hintLoadingPhase;
  const pendingHintNumber = hintLoadingRestore ? revealedClues + 1 : undefined;
  return {
    ...match,
    version: 4,
    teams,
    selections: { blue: recoverSelections('blue'), amber: recoverSelections('amber') },
    schedule,
    excludedTargetIds: [...new Set([
      ...(legacy.excludedTargetIds ?? []),
      ...(match.round.discardedTargetIds ?? []),
    ].map(migrateTargetId))],
    phase: unsafeRecovery || needsAbilityReselection ? 'paused' : migratedPhase,
    phaseBeforePause: unsafeRecovery || needsAbilityReselection ? 'roundIntro' : migratedPhaseBeforePause,
    recoveryNotice: unsafeRecovery
      ? 'تعذرت استعادة منتصف الجولة بأمان. النقاط محفوظة، وتبدأ الجولة من مقدمتها.'
      : needsAbilityReselection
        ? 'أزيلت قدرة سابقة في V4. اختاروا قدرة قانونية بديلة قبل المتابعة.'
        : match.recoveryNotice,
    abilityReselection,
    round: {
      ...match.round,
      schedule: roundSchedule,
      revealedClues,
      pendingHintNumber,
      hintLoadStatus: hintLoadingRestore ? 'loading' : match.round.hintLoadStatus ?? 'idle',
      hintLockRemaining: match.round.hintLockRemaining ?? 0,
      cutTimerRemaining: match.round.cutTimerRemaining ?? (interruptionActive ? rules.ajeebhaAnswerSeconds : undefined),
      ajeebhaUsed: match.round.ajeebhaUsed ?? Boolean(failedAjeebhaTeamId),
      ajeebhaTeamId: match.round.ajeebhaTeamId ?? match.round.failedCutTeamId,
      failedAjeebhaTeamId,
      opponentOpportunityTeamId: match.round.opponentOpportunityTeamId ?? match.round.stealTeamId,
      priorityProtectedHint: match.round.priorityProtectedHint ?? match.round.cutLockedForClue,
      scoreBreakdown: {
        ...freshBreakdown(match.round.value),
        ...oldBreakdown,
        interruptionPenalty: oldBreakdown.interruptionPenalty ?? oldBreakdown.cutPenalty ?? 0,
      },
      usedAbilityIds: match.round.usedAbilityIds ?? [],
      usedAbilities: match.round.usedAbilities ?? inferUsedAbilities(match.round),
      answerFlow: sourceVersion === 4 ? match.round.answerFlow : undefined,
      fallbackLog: match.round.fallbackLog ?? [],
      questionReports: match.round.questionReports ?? [],
      mediaPaused: false,
    },
    rules,
    // History snapshots are session-only; old snapshots may contain retired
    // phases, target ids, or scoring semantics and must not be replayed.
    history: { past: [], future: [] },
    processedEventIds: match.processedEventIds ?? [],
    metrics: {
      bids: migrateTeamArrays(sourceMetrics.bids),
      ajeebha: migrateTeamNumbers(sourceMetrics.ajeebha ?? sourceMetrics.cuts),
      failedAjeebha: migrateTeamNumbers(sourceMetrics.failedAjeebha ?? sourceMetrics.failedCuts),
      opportunities: migrateTeamNumbers(sourceMetrics.opportunities ?? sourceMetrics.steals),
      steals: migrateTeamNumbers(sourceMetrics.steals),
      correct: migrateTeamNumbers(sourceMetrics.correct),
      cuts: migrateTeamNumbers(sourceMetrics.cuts),
      failedCuts: migrateTeamNumbers(sourceMetrics.failedCuts),
      abilities: migrateAbilityMetrics(sourceMetrics.abilities),
      hostAdjustments: Array.isArray(sourceMetrics.hostAdjustments) ? sourceMetrics.hostAdjustments : [],
      reports: Array.isArray(sourceMetrics.reports) ? sourceMetrics.reports as MatchState['metrics']['reports'] : [],
    },
  };
}

function looksLikeBasicMatch(value: unknown): value is MatchState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<MatchState>;
  return (candidate.version === 1 || candidate.version === 2 || candidate.version === 3 || candidate.version === 4)
    && typeof candidate.id === 'string'
    && typeof candidate.phase === 'string'
    && typeof candidate.roundIndex === 'number'
    && Array.isArray(candidate.schedule)
    && Boolean(candidate.teams?.blue && candidate.teams?.amber)
    && Boolean(candidate.round?.schedule)
    && typeof candidate.round?.timerRemaining === 'number';
}

function hasResolvableTargets(match: MatchState): boolean {
  return match.schedule.every((round) => targetById.has(round.targetId)) && targetById.has(match.round.schedule.targetId);
}

export function saveMatch(match: MatchState): void {
  try {
    localStorage.setItem(MATCH_KEY, JSON.stringify(match));
  } catch {
    // Storage can be unavailable; the deterministic in-memory match continues.
  }
}

export function loadSavedMatch(): MatchState | null {
  try {
    for (const sourceKey of [MATCH_KEY, V3_MATCH_KEY, V2_MATCH_KEY, V1_MATCH_KEY]) {
      const raw = localStorage.getItem(sourceKey);
      if (!raw) continue;
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!looksLikeBasicMatch(parsed)) throw new Error('بنية الحفظ غير صالحة.');
        const migrated = migrateToV4(parsed);
        if (!hasResolvableTargets(migrated)) throw new Error('هدف الحفظ غير متاح.');
        if (pausable.has(migrated.phase)) return { ...migrated, phaseBeforePause: migrated.phase, phase: 'paused' };
        return migrated;
      } catch {
        try { localStorage.removeItem(sourceKey); } catch { /* no-op */ }
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function clearSavedMatch(): void {
  try {
    localStorage.removeItem(MATCH_KEY);
    localStorage.removeItem(V3_MATCH_KEY);
    localStorage.removeItem(V2_MATCH_KEY);
    localStorage.removeItem(V1_MATCH_KEY);
  } catch { /* no-op */ }
}

export function loadRecentTargets(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string').map(migrateTargetId).slice(-90)
      : [];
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

export function resetRecentTargets(): void {
  try { localStorage.removeItem(RECENT_KEY); } catch { /* no-op */ }
}

export function persistQuestionReports(reports: readonly QuestionReport[]): void {
  try {
    const existing = loadQuestionReports();
    const merged = [...existing, ...reports]
      .filter((report, index, all) => all.findIndex((candidate) => candidate.id === report.id) === index)
      .slice(-250);
    localStorage.setItem(REPORTS_KEY, JSON.stringify(merged));
  } catch { /* no-op */ }
}

export function loadQuestionReports(): QuestionReport[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(REPORTS_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((report): report is QuestionReport => Boolean(
      report && typeof report === 'object' && typeof (report as QuestionReport).id === 'string'
      && typeof (report as QuestionReport).targetId === 'string',
    )) : [];
  } catch {
    return [];
  }
}

export function exportQuestionReports(): string {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), reports: loadQuestionReports() }, null, 2);
}
