import { contentBankV3, targetById } from '../content';
import { buildSchedule, createTieBreakRound, type CategorySelections, type ScheduleRound, type TeamId } from './schedule';
import { abilityCatalog, defaultRules, scoreForBid, type AbilityId, type RulesConfig, type SelectableAbilityId } from './rules';
import { HISTORY_LIMIT, pushHistory, redo, undo } from './history';
import type {
  AbilityState, Action, ActionPayload, AnswerFlowState, AnswerSubject, MatchLength, MatchState, Phase, QuestionReport,
  RoundState, ScoreBreakdown, TeamState,
} from './types';

export type { AbilityId } from './rules';
export type {
  AbilityState, Action, AnswerFlowState, AnswerSubject, AuctionState, HostReviewState, MatchHistory, MatchLength,
  MatchState, Phase, QuestionReport, RoundState, ScoreBreakdown, TeamState,
} from './types';

const roundCounts: Record<MatchLength, number> = { quick: 6, standard: 8, long: 10 };
const otherTeam = (team: TeamId): TeamId => team === 'blue' ? 'amber' : 'blue';
const timerPhases = new Set<Phase>(['mainAttempt', 'ajeebhaWindow', 'spokenAnswerFirst', 'spokenAnswerSecond', 'ajeebhaAttempt', 'opponentOpportunity']);
const isSelectableAbility = (abilityId: AbilityId): abilityId is SelectableAbilityId => abilityId in abilityCatalog;

const freshBreakdown = (value = 0): ScoreBreakdown => ({
  base: value,
  abilityBonus: 0,
  abilityPenalty: 0,
  interruptionPenalty: 0,
  cutPenalty: 0,
  hostAdjustment: 0,
  total: value,
});

const freshRound = (schedule: ScheduleRound): RoundState => ({
  schedule,
  value: 0,
  revealedClues: 0,
  hintLoadStatus: 'idle',
  hintLockRemaining: 0,
  timerRemaining: 0,
  timerElapsed: 0,
  scoreDelta: { blue: 0, amber: 0 },
  scoreBreakdown: freshBreakdown(),
  ajeebhaUsed: false,
  usedAbilityIds: [],
  usedAbilities: [],
  fallbackLog: [],
  questionReports: [],
});

export function createMatch(input: {
  teams: readonly [{ id: TeamId; name: string }, { id: TeamId; name: string }];
  length: MatchLength;
  selections: CategorySelections;
  abilities?: Partial<Record<TeamId, readonly AbilityId[]>>;
  seed?: number;
  recentTargetIds?: readonly string[];
  rules?: RulesConfig;
}): MatchState {
  const rules = input.rules ?? defaultRules;
  for (const id of ['blue', 'amber'] as const) {
    const selected = input.abilities?.[id] ?? [];
    if (selected.length !== rules.maxAbilitiesPerTeam) throw new Error('كل فريق يختار قدرتين بالضبط.');
    if (new Set(selected).size !== selected.length) throw new Error('قدرتا الفريق يجب أن تكونا مختلفتين.');
    for (const abilityId of selected) {
      if (!isSelectableAbility(abilityId)) throw new Error('قدرة غير متاحة في V4.');
    }
  }
  const schedule = buildSchedule(input.selections, input.recentTargetIds ?? [], roundCounts[input.length], input.seed);
  const teams = Object.fromEntries(input.teams.map((team) => {
    const selected = input.abilities?.[team.id] ?? [];
    const abilities = Object.fromEntries(selected.filter(isSelectableAbility).map((id) => [id, {
      id, label: abilityCatalog[id].label, available: true, used: false,
    }])) as Partial<Record<AbilityId, AbilityState>>;
    return [team.id, { ...team, score: 0, cutAvailable: true, abilities }];
  })) as Record<TeamId, TeamState>;
  return {
    version: 4,
    id: `match-${input.seed ?? Date.now()}`,
    length: input.length,
    teams,
    selections: input.selections,
    schedule,
    excludedTargetIds: [],
    roundIndex: 0,
    round: freshRound(schedule[0]),
    auction: { turnTeamId: otherTeam(schedule[0].ownerTeamId) },
    phase: 'roundIntro',
    tieBreak: false,
    rules,
    history: { past: [], future: [] },
    processedEventIds: [],
    metrics: {
      bids: { blue: [], amber: [] },
      ajeebha: { blue: 0, amber: 0 },
      failedAjeebha: { blue: 0, amber: 0 },
      opportunities: { blue: 0, amber: 0 },
      steals: { blue: 0, amber: 0 },
      correct: { blue: 0, amber: 0 },
      cuts: { blue: 0, amber: 0 },
      failedCuts: { blue: 0, amber: 0 },
      abilities: { blue: {}, amber: {} },
      hostAdjustments: [],
      reports: [],
    },
  };
}

function ensure(state: MatchState, phases: readonly Phase[], action: string): void {
  if (!phases.includes(state.phase)) throw new Error(`الانتقال ${action} غير مسموح من ${state.phase}.`);
}

function updateRound(state: MatchState, round: Partial<RoundState>): MatchState {
  return { ...state, round: { ...state.round, ...round } };
}

function addRoundPoints(state: MatchState, teamId: TeamId, points: number, resolution: RoundState['resolution']): MatchState {
  return {
    ...state,
    teams: { ...state.teams, [teamId]: { ...state.teams[teamId], score: state.teams[teamId].score + points } },
    round: {
      ...state.round,
      scoreDelta: { ...state.round.scoreDelta, [teamId]: state.round.scoreDelta[teamId] + points },
      resolution,
    },
  };
}

function bumpTeamMetric(metric: Record<TeamId, number>, teamId: TeamId, delta = 1): Record<TeamId, number> {
  return { ...metric, [teamId]: Math.max(0, metric[teamId] + delta) };
}

function beginHintLoading(state: MatchState, pendingHintNumber: number): MatchState {
  if (pendingHintNumber < 1 || pendingHintNumber > 5) throw new Error('لا يوجد تلميح متاح.');
  return updateRound({ ...state, phase: 'hintLoading' }, {
    pendingHintNumber,
    nextHintNumber: undefined,
    hintLoadStatus: 'loading',
    hintLockRemaining: 0,
    timerRemaining: 0,
    timerElapsed: 0,
    ajeebhaWindowRemaining: undefined,
    priorityProtectedHint: undefined,
    cutLockedForClue: undefined,
  });
}

function completeHintLoading(state: MatchState, status: 'ready' | 'fallback', reason = 'manual'): MatchState {
  ensure(state, ['hintLoading'], status === 'ready' ? 'HINT_READY' : 'HINT_FAILED');
  const hint = state.round.pendingHintNumber;
  if (!hint || hint !== state.round.revealedClues + 1) throw new Error('ترتيب التلميحات غير صالح.');
  const fallbackLog = status === 'fallback'
    ? [...state.round.fallbackLog, {
      targetId: state.round.schedule.targetId,
      categoryId: state.round.schedule.categoryId,
      hintPosition: hint,
      reason,
      contentVersion: String(contentBankV3.version),
    }]
    : state.round.fallbackLog;
  return updateRound({ ...state, phase: 'mainAttempt' }, {
    revealedClues: hint,
    pendingHintNumber: undefined,
    hintLoadStatus: status,
    timerRemaining: state.rules.thinkingSeconds,
    timerElapsed: 0,
    fallbackLog,
  });
}

export function transition(state: MatchState, action: Action): MatchState {
  if (action.eventId && state.processedEventIds.includes(action.eventId)) return state;
  if (action.type === 'UNDO') return undo(state);
  if (action.type === 'REDO') return redo(state);
  let next = reduceCore(state, action);
  if (action.eventId) next = { ...next, processedEventIds: [...next.processedEventIds, action.eventId].slice(-HISTORY_LIMIT) };
  if ((action.type === 'TICK' && state.phase === next.phase) || action.type === 'MEDIA_BUFFERING' || action.type === 'MEDIA_PLAYABLE') return next;
  return pushHistory(state, next);
}

function reduceCore(state: MatchState, action: Action): MatchState {
  switch (action.type) {
    case 'BEGIN_ROUND':
    case 'REVEAL_CATEGORY':
      ensure(state, ['matchReady', 'roundIntro', 'categoryReveal'], action.type);
      return { ...state, phase: 'roundIntro', round: { ...state.round, revealedClues: 0, pendingHintNumber: undefined } };
    case 'OPEN_AUCTION':
    case 'REVEAL_FIRST_CLUE':
      ensure(state, ['roundIntro', 'preAuction', 'categoryReveal', 'firstClue'], action.type);
      return { ...state, phase: 'auction', round: { ...state.round, revealedClues: 0, pendingHintNumber: undefined } };
    case 'PLACE_BID': {
      ensure(state, ['auction'], action.type);
      if (action.teamId !== state.auction.turnTeamId
        || action.clues < 1 || action.clues > 5
        || (state.auction.currentBid !== undefined && action.clues >= state.auction.currentBid)) {
        throw new Error('المزايدة يجب أن تنخفض وأن تتم بالدور.');
      }
      return {
        ...state,
        metrics: { ...state.metrics, bids: { ...state.metrics.bids, [action.teamId]: [...state.metrics.bids[action.teamId], action.clues] } },
        auction: { currentBid: action.clues, lastBidderId: action.teamId, turnTeamId: otherTeam(action.teamId) },
      };
    }
    case 'PASS': {
      ensure(state, ['auction'], action.type);
      if (action.teamId !== state.auction.turnTeamId || state.auction.currentBid === undefined || !state.auction.lastBidderId) {
        throw new Error('التمرير غير مسموح الآن.');
      }
      const bid = state.auction.currentBid;
      const value = scoreForBid(bid, state.rules);
      return updateRound({ ...state, phase: 'bidLocked' }, {
        bid,
        value,
        attemptTeamId: state.auction.lastBidderId,
        scoreBreakdown: freshBreakdown(value),
      });
    }
    case 'REQUEST_FIRST_HINT':
    case 'REVEAL_EARNED_CLUES':
      ensure(state, ['bidLocked'], action.type);
      return beginHintLoading(state, 1);
    case 'HINT_READY':
      return completeHintLoading(state, 'ready');
    case 'HINT_FAILED':
      return completeHintLoading(state, 'fallback', action.reason);
    case 'USE_BACKUP_TARGET':
      return replaceWithBackupTarget(state, action.replacement, action.reason);
    case 'MEDIA_BUFFERING':
      return updateRound(state, { mediaPaused: true });
    case 'MEDIA_PLAYABLE':
      return updateRound(state, { mediaPaused: false });
    case 'REQUEST_NEXT_HINT':
    case 'REVEAL_NEXT_CLUE':
      ensure(state, ['mainAttempt'], action.type);
      return requestNextHint(state);
    case 'ALLOW_NEXT_HINT':
      ensure(state, ['ajeebhaWindow'], action.type);
      return beginHintLoading(state, state.round.nextHintNumber ?? state.round.revealedClues + 1);
    case 'START_ATTEMPT':
    case 'START_SPOKEN_ANSWER':
      return startSpokenAnswer(state);
    case 'LOCK_FIRST_ANSWER':
      return lockAnswer(state, 'first', action.timedOut);
    case 'LOCK_SECOND_ANSWER':
      return lockAnswer(state, 'second', action.timedOut);
    case 'MARK_ANSWER':
      return markAnswer(state, action.slot, action.correct);
    case 'CONFIRM_JUDGMENT':
      return confirmJudgment(state);
    case 'TICK': {
      const seconds = action.seconds ?? 1;
      if (!Number.isInteger(seconds) || seconds <= 0) throw new Error('نبضة المؤقت يجب أن تكون عدد ثوانٍ صحيحًا وموجبًا.');
      return tick(state, seconds);
    }
    case 'ACTIVATE_AJEEBHA':
    case 'ACTIVATE_CUT':
      return activateAjeebha(state, action.teamId);
    case 'SUBMIT_AJEEBHA':
    case 'SUBMIT_CUT':
      return legacySubmitAjeebha(state, action.teamId, action.correct);
    case 'AJEEBHA_TIMEOUT':
      ensure(state, ['ajeebhaAttempt'], action.type);
      return lockAnswer(state, 'first', true);
    case 'SUBMIT_MAIN':
      return legacySubmitMain(state, action.correct);
    case 'MAIN_TIMEOUT':
      ensure(state, ['mainAttempt'], action.type);
      if (state.round.timerRemaining > 0) throw new Error('وقت التفكير ما زال قائمًا.');
      return startSpokenAnswer(state);
    case 'BEGIN_OPPONENT_OPPORTUNITY':
    case 'BEGIN_STEAL':
      return startSpokenAnswer(state);
    case 'SUBMIT_OPPONENT':
      return legacySubmitOpponent(state, action.teamId, action.correct);
    case 'SUBMIT_STEAL': {
      const teamId = state.round.opponentOpportunityTeamId ?? state.round.stealTeamId;
      if (!teamId) throw new Error('لا توجد فرصة نشطة للفريق الآخر.');
      return legacySubmitOpponent(state, teamId, action.correct);
    }
    case 'OPPONENT_TIMEOUT':
    case 'STEAL_TIMEOUT':
      ensure(state, ['opponentOpportunity', 'spokenAnswerSecond'], action.type);
      return lockAnswer(state, 'second', true);
    case 'REVEAL_ANSWER':
    case 'COMPLETE_SCORING':
      ensure(state, ['roundResult', 'finalReveal', 'scoring'], action.type);
      return { ...state, phase: 'roundResult' };
    case 'MANUAL_CORRECT':
      return manualCorrect(state, action.subject);
    case 'COIN_TOSS_COMPLETE':
      ensure(state, ['tieBreakCoin'], action.type);
      return { ...state, phase: 'roundIntro' };
    case 'NEXT_ROUND':
      return nextRound(state);
    case 'PAUSE':
      ensure(state, ['roundIntro', 'auction', 'bidLocked', 'hintLoading', 'mainAttempt', 'ajeebhaWindow', 'spokenAnswerFirst', 'spokenAnswerSecond', 'hostJudgment', 'roundResult', 'paused'], action.type);
      return { ...state, phaseBeforePause: state.phase, phase: 'paused' };
    case 'RESUME':
      ensure(state, ['paused'], action.type);
      return { ...state, phase: state.phaseBeforePause ?? 'roundIntro', phaseBeforePause: undefined };
    case 'USE_ABILITY':
      return executeAbility(state, action);
    case 'REQUEST_ANSWER_REVIEW':
      return startSpokenAnswer(state);
    case 'HOST_VERDICT':
      ensure(state, ['hostJudgment'], action.type);
      return markAnswer(state, 'first', action.verdict === 'correct');
    case 'HOST_ADJUST_SCORE':
      return hostAdjustScore(state, action.teamId, action.delta, action.reason);
    case 'RESTART_ROUND':
      return restartRound(state);
    case 'HOST_REPLACE_TARGET':
      ensure(state, ['matchReady', 'roundIntro', 'categoryReveal', 'preAuction'], action.type);
      return replaceRoundTarget(state, action.replacement);
    case 'HOST_SKIP_TARGET': {
      const abandoned = abandonRound(state);
      return { ...replaceRoundTarget(abandoned, action.replacement), phase: 'roundIntro', hostReview: undefined };
    }
    case 'REPORT_QUESTION':
      return reportQuestion(state, action.reason);
    case 'SELECT_MIGRATION_ABILITY':
      return selectMigrationAbility(state, action.teamId, action.abilityId);
    case 'UNDO':
    case 'REDO':
      return state;
  }
}

function requestNextHint(state: MatchState): MatchState {
  if (!state.round.attemptTeamId) throw new Error('لا يوجد فريق مسيطر.');
  const purchased = state.round.bid ?? 1;
  const nextHint = state.round.revealedClues + 1;
  if (nextHint > purchased) return startSpokenAnswer(state);
  return openNextHintDecision(state, nextHint);
}

function openNextHintDecision(state: MatchState, nextHint: number): MatchState {
  if (state.round.priorityProtectedHint === state.round.revealedClues) return beginHintLoading(state, nextHint);
  if (state.round.ajeebhaUsed) return beginHintLoading(state, nextHint);
  return updateRound({ ...state, phase: 'ajeebhaWindow' }, {
    nextHintNumber: nextHint,
    timerRemaining: state.rules.ajeebhaDecisionSeconds,
    timerElapsed: 0,
    ajeebhaWindowRemaining: state.rules.ajeebhaDecisionSeconds,
  });
}

function tick(state: MatchState, seconds: number): MatchState {
  if (!timerPhases.has(state.phase)) throw new Error(`المؤقت غير نشط في ${state.phase}.`);
  if (state.round.mediaPaused) return state;
  if (state.phase === 'mainAttempt') {
    const elapsed = Math.min(seconds, state.round.timerRemaining);
    const next = updateRound(state, { timerRemaining: state.round.timerRemaining - elapsed, timerElapsed: state.round.timerElapsed + elapsed });
    return next.round.timerRemaining === 0 ? requestNextHint(next) : next;
  }
  if (state.phase === 'ajeebhaWindow') {
    const remaining = Math.max(0, (state.round.ajeebhaWindowRemaining ?? state.rules.ajeebhaDecisionSeconds) - seconds);
    const next = updateRound(state, { timerRemaining: remaining, ajeebhaWindowRemaining: remaining, timerElapsed: state.round.timerElapsed + seconds });
    return remaining === 0 ? beginHintLoading(next, next.round.nextHintNumber ?? next.round.revealedClues + 1) : next;
  }
  if (state.phase === 'ajeebhaAttempt' || state.phase === 'spokenAnswerFirst') {
    const remaining = Math.max(0, (state.round.spokenTimerRemaining ?? state.rules.spokenAnswerSeconds) - seconds);
    const next = updateRound(state, { timerRemaining: remaining, spokenTimerRemaining: remaining, timerElapsed: state.round.timerElapsed + seconds });
    return remaining === 0 ? lockAnswer(next, 'first', true) : next;
  }
  const remaining = Math.max(0, (state.round.spokenTimerRemaining ?? state.rules.spokenAnswerSeconds) - seconds);
  const next = updateRound(state, { timerRemaining: remaining, spokenTimerRemaining: remaining, timerElapsed: state.round.timerElapsed + seconds });
  return remaining === 0 ? lockAnswer(next, 'second', true) : next;
}

function startSpokenAnswer(state: MatchState): MatchState {
  ensure(state, ['mainAttempt', 'mainResult'], 'START_SPOKEN_ANSWER');
  if (!state.round.attemptTeamId) throw new Error('لا يوجد فريق يملك الإجابة الأولى.');
  const firstTeamId = state.round.attemptTeamId;
  const secondTeamId = otherTeam(firstTeamId);
  return updateRound({ ...state, phase: 'spokenAnswerFirst' }, {
    answerFlow: { path: 'normal', firstTeamId, secondTeamId, firstLocked: false, secondLocked: false, riskTeamIds: state.round.activeAbilityId === 'riskBonus' ? [firstTeamId] : [] },
    timerRemaining: state.rules.spokenAnswerSeconds,
    spokenTimerRemaining: state.rules.spokenAnswerSeconds,
    timerElapsed: 0,
  });
}

function activateAjeebha(state: MatchState, teamId: TeamId): MatchState {
  if (state.phase === 'mainAttempt') throw new Error('أجيبها! غير متاحة إلا في نافذة القرار.');
  ensure(state, ['ajeebhaWindow'], 'ACTIVATE_AJEEBHA');
  if (!state.round.attemptTeamId || teamId === state.round.attemptTeamId) throw new Error('أجيبها! للفريق الآخر فقط.');
  if (state.round.ajeebhaUsed) throw new Error('استخدمت أجيبها! في هذه الجولة.');
  const firstTeamId = teamId;
  const secondTeamId = state.round.attemptTeamId;
  return updateRound({ ...state, phase: 'spokenAnswerFirst' }, {
    ajeebhaUsed: true,
    ajeebhaTeamId: teamId,
    failedCutTeamId: teamId,
    answerFlow: { path: 'ajeebha', firstTeamId, secondTeamId, firstLocked: false, secondLocked: false, riskTeamIds: [] },
    timerRemaining: state.rules.spokenAnswerSeconds,
    spokenTimerRemaining: state.rules.spokenAnswerSeconds,
    ajeebhaWindowRemaining: undefined,
  });
}

function lockAnswer(state: MatchState, slot: 'first' | 'second', timedOut = false): MatchState {
  const flow = state.round.answerFlow;
  if (!flow) throw new Error('لا توجد إجابات منطوقة قيد التسجيل.');
  if (slot === 'first') {
    ensure(state, ['spokenAnswerFirst', 'ajeebhaAttempt'], 'LOCK_FIRST_ANSWER');
    return updateRound({ ...state, phase: 'spokenAnswerSecond' }, {
      answerFlow: { ...flow, firstLocked: true, firstTimedOut: timedOut, firstCorrect: timedOut ? false : flow.firstCorrect },
      opponentOpportunityTeamId: flow.secondTeamId,
      stealTeamId: flow.secondTeamId,
      timerRemaining: state.rules.spokenAnswerSeconds,
      spokenTimerRemaining: state.rules.spokenAnswerSeconds,
      timerElapsed: 0,
    });
  }
  ensure(state, ['spokenAnswerSecond', 'opponentOpportunity'], 'LOCK_SECOND_ANSWER');
  return updateRound({ ...state, phase: 'hostJudgment' }, {
    answerFlow: { ...flow, secondLocked: true, secondTimedOut: timedOut, secondCorrect: timedOut ? false : flow.secondCorrect },
    timerRemaining: 0,
    spokenTimerRemaining: undefined,
    activeAbilityId: undefined,
  });
}

function markAnswer(state: MatchState, slot: 'first' | 'second', correct: boolean): MatchState {
  ensure(state, ['hostJudgment'], 'MARK_ANSWER');
  const flow = state.round.answerFlow;
  if (!flow || !flow.firstLocked || !flow.secondLocked) throw new Error('ثبّتوا إجابات الفريقين قبل الحكم.');
  const timedOut = slot === 'first' ? flow.firstTimedOut : flow.secondTimedOut;
  return updateRound(state, { answerFlow: { ...flow, [slot === 'first' ? 'firstCorrect' : 'secondCorrect']: timedOut ? false : correct } });
}

function confirmJudgment(state: MatchState): MatchState {
  ensure(state, ['hostJudgment'], 'CONFIRM_JUDGMENT');
  const flow = state.round.answerFlow;
  if (!flow || flow.firstCorrect === undefined || flow.secondCorrect === undefined) throw new Error('حددوا صحة إجابة الفريقين.');
  const risk = new Set(flow.riskTeamIds);
  const firstDelta = scoreFirstAnswer(state, flow, risk);
  const secondDelta = scoreSecondAnswer(state, flow, risk);
  let next = state;
  if (firstDelta !== 0) next = addRoundPoints(next, flow.firstTeamId, firstDelta, flow.path === 'ajeebha' ? 'ajeebha' : 'main');
  if (secondDelta !== 0) next = addRoundPoints(next, flow.secondTeamId, secondDelta, flow.path === 'ajeebha' ? 'main' : 'opportunity');
  const winner = firstDelta > 0 ? flow.firstTeamId : secondDelta > 0 ? flow.secondTeamId : undefined;
  const resolution = winner === flow.firstTeamId
    ? flow.path === 'ajeebha' ? 'ajeebha' : 'main'
    : winner === flow.secondTeamId
      ? flow.path === 'ajeebha' ? 'main' : 'opportunity'
      : 'none';
  return {
    ...next,
    phase: 'roundResult',
    round: {
      ...next.round,
      resolution,
      scoreBreakdown: {
        ...freshBreakdown(state.round.value),
        base: firstDelta > 0 || secondDelta > 0 ? state.round.value : 0,
        abilityBonus: [...risk].some((teamId) => (teamId === flow.firstTeamId ? firstDelta : secondDelta) > state.round.value) ? state.rules.riskBonusCorrect : 0,
        abilityPenalty: firstDelta < 0 && risk.has(flow.firstTeamId) ? state.rules.riskBonusWrong : secondDelta < 0 && risk.has(flow.secondTeamId) ? state.rules.riskBonusWrong : 0,
        interruptionPenalty: flow.path === 'ajeebha' && firstDelta < 0 ? state.rules.ajeebhaPenalty : 0,
        cutPenalty: flow.path === 'ajeebha' && firstDelta < 0 ? state.rules.ajeebhaPenalty : 0,
        total: firstDelta + secondDelta,
        abilityIds: [...state.round.usedAbilityIds],
      },
    },
    metrics: {
      ...next.metrics,
      correct: winner ? bumpTeamMetric(next.metrics.correct, winner) : next.metrics.correct,
      ajeebha: resolution === 'ajeebha' ? bumpTeamMetric(next.metrics.ajeebha, flow.firstTeamId) : next.metrics.ajeebha,
      opportunities: resolution === 'opportunity' ? bumpTeamMetric(next.metrics.opportunities, flow.secondTeamId) : next.metrics.opportunities,
      failedAjeebha: flow.path === 'ajeebha' && firstDelta < 0 ? bumpTeamMetric(next.metrics.failedAjeebha, flow.firstTeamId) : next.metrics.failedAjeebha,
    },
  };
}

function scoreFirstAnswer(state: MatchState, flow: AnswerFlowState, risk: Set<TeamId>): number {
  if (flow.path === 'normal') {
    if (flow.firstCorrect) return state.round.value + (risk.has(flow.firstTeamId) ? state.rules.riskBonusCorrect : 0);
    if (risk.has(flow.firstTeamId)) return state.rules.riskBonusWrong;
    return flow.secondCorrect ? 0 : -1;
  }
  if (flow.firstCorrect) return state.round.value + (risk.has(flow.firstTeamId) ? state.rules.riskBonusCorrect : 0);
  return state.rules.ajeebhaPenalty;
}

function scoreSecondAnswer(state: MatchState, flow: AnswerFlowState, risk: Set<TeamId>): number {
  if (!flow.secondCorrect && risk.has(flow.secondTeamId)) return state.rules.riskBonusWrong;
  if (flow.firstCorrect) return 0;
  if (!flow.secondCorrect) return 0;
  return state.round.value + (risk.has(flow.secondTeamId) ? state.rules.riskBonusCorrect : 0);
}

function executeAbility(state: MatchState, action: Extract<ActionPayload, { type: 'USE_ABILITY' }>): MatchState {
  const ability = state.teams[action.teamId].abilities[action.abilityId];
  if (!ability?.available || ability.used) throw new Error('القدرة غير متاحة.');
  switch (action.abilityId) {
    case 'riskBonus':
      return armRiskBonus(state, action.teamId, action.abilityId);
    case 'lockCut':
      ensure(state, ['mainAttempt'], action.type);
      ensureControllingTeam(state, action.teamId);
      return consumeAbility(updateRound(state, {
        priorityProtectedHint: state.round.revealedClues,
        cutLockedForClue: state.round.revealedClues,
      }), action.teamId, action.abilityId);
    case 'revealNext': {
      ensure(state, ['mainAttempt'], action.type);
      ensureControllingTeam(state, action.teamId);
      if (state.round.revealedClues < (state.round.bid ?? 1)) throw new Error('اكشفوا التلميحات المشتراة أولًا.');
      if (state.round.revealedClues >= 5) throw new Error('لا يوجد تلميح زيادة متاح.');
      const value = Math.max(1, state.round.value - state.rules.revealNextPenalty);
      const consumed = consumeAbility(updateRound(state, { value }), action.teamId, action.abilityId);
      return openNextHintDecision(consumed, state.round.revealedClues + 1);
    }
    case 'extraTime': {
      ensure(state, ['mainAttempt'], action.type);
      ensureControllingTeam(state, action.teamId);
      const extended = updateRound(state, { timerRemaining: state.round.timerRemaining + state.rules.extraTimeSeconds });
      return consumeAbility(extended, action.teamId, action.abilityId);
    }
    case 'replaceTarget':
      throw new Error('غيّر الهدف صارت من أدوات المنظّم في V4.1؛ استخدموا خيارات الجولة.');
    case 'secondChance':
      throw new Error('راجع جوابك غير متاحة في V4.');
  }
}

function armRiskBonus(state: MatchState, teamId: TeamId, abilityId: AbilityId): MatchState {
  const flow = state.round.answerFlow;
  if (flow) {
    const speaker = state.phase === 'spokenAnswerFirst' || state.phase === 'ajeebhaAttempt' ? flow.firstTeamId : state.phase === 'spokenAnswerSecond' ? flow.secondTeamId : undefined;
    if (speaker !== teamId) throw new Error('نزيدها +٢ للفريق الذي يثبت إجابته الآن.');
    return consumeAbility(updateRound(state, { answerFlow: { ...flow, riskTeamIds: [...new Set([...flow.riskTeamIds, teamId])] } }), teamId, abilityId);
  }
  throw new Error('نزيدها +٢ تستخدم قبل تثبيت الإجابة المنطوقة مباشرة.');
}

function replaceWithBackupTarget(state: MatchState, replacement: ScheduleRound, reason = 'host-backup-target'): MatchState {
  ensure(state, ['hintLoading'], 'USE_BACKUP_TARGET');
  if (state.round.revealedClues !== 0 || state.round.pendingHintNumber !== 1) throw new Error('بعد كشف أول تلميح استخدموا البديل في الموضع نفسه.');
  const replaced = replaceRoundTarget(state, replacement);
  return {
    ...replaced,
    phase: 'hintLoading',
    round: {
      ...replaced.round,
      bid: state.round.bid,
      value: state.round.value,
      attemptTeamId: state.round.attemptTeamId,
      pendingHintNumber: 1,
      hintLoadStatus: 'loading',
      fallbackLog: [...state.round.fallbackLog, {
        targetId: state.round.schedule.targetId,
        categoryId: state.round.schedule.categoryId,
        hintPosition: 1,
        reason,
        contentVersion: String(contentBankV3.version),
      }],
    },
  };
}

function consumeAbility(state: MatchState, teamId: TeamId, abilityId: AbilityId): MatchState {
  return {
    ...state,
    teams: {
      ...state.teams,
      [teamId]: {
        ...state.teams[teamId],
        abilities: {
          ...state.teams[teamId].abilities,
          [abilityId]: { ...state.teams[teamId].abilities[abilityId]!, available: false, used: true },
        },
      },
    },
    round: {
      ...state.round,
      usedAbilityIds: [...state.round.usedAbilityIds, abilityId],
      usedAbilities: [...state.round.usedAbilities, { teamId, abilityId }],
    },
    metrics: {
      ...state.metrics,
      abilities: {
        ...state.metrics.abilities,
        [teamId]: { ...state.metrics.abilities[teamId], [abilityId]: (state.metrics.abilities[teamId][abilityId] ?? 0) + 1 },
      },
    },
  };
}

function ensureControllingTeam(state: MatchState, teamId: TeamId): void {
  if (!state.round.attemptTeamId || teamId !== state.round.attemptTeamId) throw new Error('هذه القدرة للفريق المسيطر فقط.');
}

function legacySubmitMain(state: MatchState, correct: boolean): MatchState {
  let next = state.phase === 'mainAttempt' ? startSpokenAnswer(state) : state;
  next = lockAnswer(next, 'first');
  next = lockAnswer(next, 'second', true);
  next = markAnswer(next, 'first', correct);
  next = markAnswer(next, 'second', false);
  return confirmJudgment(next);
}

function legacySubmitAjeebha(state: MatchState, teamId: TeamId, correct: boolean): MatchState {
  let next = state.phase === 'ajeebhaWindow' ? activateAjeebha(state, teamId) : state;
  next = lockAnswer(next, 'first');
  next = lockAnswer(next, 'second', true);
  next = markAnswer(next, 'first', correct);
  next = markAnswer(next, 'second', false);
  return confirmJudgment(next);
}

function legacySubmitOpponent(state: MatchState, teamId: TeamId, correct: boolean): MatchState {
  const flow = state.round.answerFlow;
  if (!flow || flow.secondTeamId !== teamId) throw new Error('هذه الفرصة مخصصة للفريق الآخر.');
  let next = state.phase === 'spokenAnswerSecond' ? lockAnswer(state, 'second') : state;
  next = markAnswer(next, 'second', correct);
  if (next.round.answerFlow?.firstCorrect === undefined) next = markAnswer(next, 'first', false);
  return confirmJudgment(next);
}

function manualCorrect(state: MatchState, rawSubject: AnswerSubject): MatchState {
  ensure(state, ['roundResult', 'finalReveal', 'scoring', 'recap'], 'MANUAL_CORRECT');
  const subject = rawSubject === 'cut' ? 'ajeebha' : rawSubject === 'steal' ? 'opportunity' : rawSubject;
  const reset = clearRoundScoreAndMetrics(state);
  const flow = reset.round.answerFlow;
  if (!flow) throw new Error('لا توجد إجابة قابلة للتصحيح.');
  const slot = subject === 'main' ? (flow.path === 'normal' ? 'first' : 'second') : subject === 'ajeebha' ? 'first' : 'second';
  let next: MatchState = { ...reset, phase: 'hostJudgment' };
  next = markAnswer(next, 'first', slot === 'first');
  next = markAnswer(next, 'second', slot === 'second');
  return { ...confirmJudgment(next), phase: state.phase };
}

function nextRound(state: MatchState): MatchState {
  ensure(state, ['roundResult', 'recap', 'finalReveal'], 'NEXT_ROUND');
  if (state.roundIndex + 1 < state.schedule.length) {
    const roundIndex = state.roundIndex + 1;
    const schedule = state.schedule[roundIndex];
    return {
      ...state,
      roundIndex,
      round: freshRound(schedule),
      auction: { turnTeamId: otherTeam(schedule.ownerTeamId) },
      phase: 'roundIntro',
    };
  }
  if (state.teams.blue.score === state.teams.amber.score) {
    const tieRound = createTieBreakRound([...state.schedule.map((round) => round.targetId), ...state.excludedTargetIds]);
    return {
      ...state,
      tieBreak: true,
      schedule: [...state.schedule, tieRound],
      roundIndex: state.schedule.length,
      round: freshRound(tieRound),
      auction: { turnTeamId: otherTeam(tieRound.ownerTeamId) },
      phase: 'roundIntro',
    };
  }
  return { ...state, phase: 'results' };
}

function clearRoundScoreAndMetrics(state: MatchState): MatchState {
  const flow = state.round.answerFlow;
  const resolution = state.round.resolution;
  const winner = resolution === 'ajeebha' || resolution === 'cut'
    ? flow?.firstTeamId ?? state.round.ajeebhaTeamId
    : resolution === 'opportunity' || resolution === 'steal'
      ? flow?.secondTeamId ?? state.round.stealTeamId
      : resolution === 'main'
        ? flow?.path === 'ajeebha' ? flow.secondTeamId : flow?.firstTeamId ?? state.round.attemptTeamId
        : undefined;
  let metrics = state.metrics;
  if (winner) metrics = { ...metrics, correct: bumpTeamMetric(metrics.correct, winner, -1) };
  if ((resolution === 'ajeebha' || resolution === 'cut') && winner) {
    metrics = {
      ...metrics,
      ajeebha: bumpTeamMetric(metrics.ajeebha, winner, -1),
      cuts: resolution === 'cut' ? bumpTeamMetric(metrics.cuts, winner, -1) : metrics.cuts,
    };
  }
  if ((resolution === 'opportunity' || resolution === 'steal') && winner) {
    metrics = {
      ...metrics,
      opportunities: bumpTeamMetric(metrics.opportunities, winner, -1),
      steals: resolution === 'steal' ? bumpTeamMetric(metrics.steals, winner, -1) : metrics.steals,
    };
  }
  const legacyFailedAjeebhaTeamId = !flow && state.round.failedAjeebhaTeamId
    && state.round.scoreDelta[state.round.failedAjeebhaTeamId] < 0
    ? state.round.failedAjeebhaTeamId
    : undefined;
  const failedAjeebhaTeamId = flow?.path === 'ajeebha' && state.round.scoreDelta[flow.firstTeamId] < 0
    ? flow.firstTeamId
    : legacyFailedAjeebhaTeamId;
  if (failedAjeebhaTeamId) {
    metrics = {
      ...metrics,
      failedAjeebha: bumpTeamMetric(metrics.failedAjeebha, failedAjeebhaTeamId, -1),
    };
  }
  const failedCutTeamId = !flow && state.round.failedCutTeamId
    && state.round.scoreDelta[state.round.failedCutTeamId] < 0
    ? state.round.failedCutTeamId
    : undefined;
  if (failedCutTeamId) metrics = { ...metrics, failedCuts: bumpTeamMetric(metrics.failedCuts, failedCutTeamId, -1) };
  return {
    ...state,
    teams: {
      blue: { ...state.teams.blue, score: state.teams.blue.score - state.round.scoreDelta.blue },
      amber: { ...state.teams.amber, score: state.teams.amber.score - state.round.scoreDelta.amber },
    },
    round: { ...state.round, scoreDelta: { blue: 0, amber: 0 }, resolution: 'none' },
    metrics,
  };
}

function abandonRound(state: MatchState): MatchState {
  const cleared = clearRoundScoreAndMetrics(state);
  let teams = cleared.teams;
  let abilities = cleared.metrics.abilities;
  for (const use of state.round.usedAbilities) {
    const ability = teams[use.teamId].abilities[use.abilityId];
    if (ability) {
      teams = {
        ...teams,
        [use.teamId]: {
          ...teams[use.teamId],
          abilities: { ...teams[use.teamId].abilities, [use.abilityId]: { ...ability, available: true, used: false } },
        },
      };
    }
    abilities = {
      ...abilities,
      [use.teamId]: { ...abilities[use.teamId], [use.abilityId]: Math.max(0, (abilities[use.teamId][use.abilityId] ?? 0) - 1) },
    };
  }
  return {
    ...cleared,
    teams,
    metrics: { ...cleared.metrics, abilities },
    hostReview: undefined,
  };
}

function restartRound(state: MatchState): MatchState {
  const abandoned = abandonRound(state);
  const schedule = abandoned.schedule[abandoned.roundIndex];
  return { ...abandoned, phase: 'roundIntro', round: freshRound(schedule), auction: { turnTeamId: otherTeam(schedule.ownerTeamId) } };
}

function replaceRoundTarget(state: MatchState, replacement: ScheduleRound): MatchState {
  const current = state.round.schedule;
  const target = targetById.get(replacement.targetId);
  if (replacement.categoryId !== current.categoryId || target?.categoryId !== current.categoryId) throw new Error('الهدف البديل يجب أن يكون من الفئة نفسها.');
  if (replacement.difficulty !== current.difficulty || target.difficulty !== current.difficulty) throw new Error('الهدف البديل يجب أن يطابق مستوى الصعوبة.');
  if (replacement.ownerTeamId !== current.ownerTeamId) throw new Error('ملكية الجولة لا تتغير عند التبديل.');
  const unavailable = new Set([
    ...state.schedule.filter((_, index) => index !== state.roundIndex).map((round) => round.targetId),
    ...(state.round.discardedTargetIds ?? []),
    ...state.excludedTargetIds,
    current.targetId,
  ]);
  if (unavailable.has(replacement.targetId)) throw new Error('الهدف البديل مستخدم أو مستبعد من قبل.');
  const safe = { ...replacement, id: current.id, ownerTeamId: current.ownerTeamId, categoryId: current.categoryId, difficulty: current.difficulty };
  const schedule = state.schedule.map((round, index) => index === state.roundIndex ? safe : round);
  return {
    ...state,
    schedule,
    excludedTargetIds: [...new Set([...state.excludedTargetIds, current.targetId])],
    round: { ...freshRound(safe), discardedTargetIds: [...(state.round.discardedTargetIds ?? []), current.targetId] },
    auction: { turnTeamId: otherTeam(safe.ownerTeamId) },
  };
}

function hostAdjustScore(state: MatchState, teamId: TeamId, delta: number, reason: string): MatchState {
  if (!Number.isInteger(delta) || Math.abs(delta) > 20 || delta === 0) throw new Error('تعديل النقاط يجب أن يكون عددًا صحيحًا بين −٢٠ و٢٠.');
  if (!reason.trim()) throw new Error('سبب تعديل النقاط مطلوب.');
  return {
    ...state,
    teams: { ...state.teams, [teamId]: { ...state.teams[teamId], score: state.teams[teamId].score + delta } },
    metrics: { ...state.metrics, hostAdjustments: [...state.metrics.hostAdjustments, { teamId, delta, reason: reason.trim().slice(0, 80) }] },
  };
}

function reportQuestion(state: MatchState, reason: QuestionReport['reason']): MatchState {
  const target = targetById.get(state.round.schedule.targetId);
  const hintPosition = Math.max(1, state.round.revealedClues || state.round.pendingHintNumber || 1);
  const mediaType = target?.hints?.[hintPosition - 1]?.type ?? 'text';
  const report: QuestionReport = {
    id: `${state.id}-${state.round.schedule.targetId}-${state.round.revealedClues}-${state.round.questionReports.length + 1}`,
    targetId: state.round.schedule.targetId,
    categoryId: state.round.schedule.categoryId,
    hintPosition,
    mediaType,
    contentVersion: String(contentBankV3.version),
    reason,
    createdAt: new Date().toISOString(),
    queued: true,
  };
  return {
    ...state,
    round: { ...state.round, questionReports: [...state.round.questionReports, report] },
    metrics: { ...state.metrics, reports: [...state.metrics.reports, report] },
  };
}

function selectMigrationAbility(state: MatchState, teamId: TeamId, abilityId: AbilityId): MatchState {
  ensure(state, ['paused', 'roundIntro'], 'SELECT_MIGRATION_ABILITY');
  if (!state.abilityReselection?.[teamId]) throw new Error('لا يحتاج هذا الفريق قدرة بديلة.');
  if (!isSelectableAbility(abilityId) || state.teams[teamId].abilities[abilityId]) throw new Error('اختاروا قدرة قانونية غير مستخدمة.');
  const abilityReselection = { ...state.abilityReselection, [teamId]: false };
  const pending = Object.values(abilityReselection).some(Boolean);
  return {
    ...state,
    recoveryNotice: pending ? state.recoveryNotice : undefined,
    abilityReselection,
    teams: {
      ...state.teams,
      [teamId]: {
        ...state.teams[teamId],
        abilities: {
          ...state.teams[teamId].abilities,
          [abilityId]: { id: abilityId, label: abilityCatalog[abilityId].label, available: true, used: false },
        },
      },
    },
  };
}
