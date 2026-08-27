import { targetById } from '../content';
import { buildSchedule, createTieBreakRound, type CategorySelections, type ScheduleRound, type TeamId } from './schedule';
import { abilityCatalog, defaultRules, scoreForBid, type AbilityId, type RulesConfig } from './rules';
import { HISTORY_LIMIT, pushHistory, redo, undo } from './history';
import type {
  AbilityState, Action, ActionPayload, AnswerSubject, MatchLength, MatchState, Phase, RoundState,
  ScoreBreakdown, TeamState,
} from './types';

export type { AbilityId } from './rules';
export type {
  AbilityState, Action, AnswerSubject, AuctionState, HostReviewState, MatchHistory, MatchLength,
  MatchState, Phase, RoundState, ScoreBreakdown, TeamState,
} from './types';

const roundCounts: Record<MatchLength, number> = { quick: 6, standard: 8, long: 10 };
const otherTeam = (team: TeamId): TeamId => team === 'blue' ? 'amber' : 'blue';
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
  }
  const schedule = buildSchedule(input.selections, input.recentTargetIds ?? [], roundCounts[input.length], input.seed);
  const teams = Object.fromEntries(input.teams.map((team) => {
    const selected = input.abilities?.[team.id] ?? [];
    const abilities = Object.fromEntries(selected.map((id) => [id, {
      id, label: abilityCatalog[id].label, available: true, used: false,
    }])) as Partial<Record<AbilityId, AbilityState>>;
    return [team.id, { ...team, score: 0, cutAvailable: true, abilities }];
  })) as Record<TeamId, TeamState>;
  const opener = otherTeam(schedule[0].ownerTeamId);
  return {
    version: 3,
    id: `match-${input.seed ?? Date.now()}`,
    length: input.length,
    teams,
    selections: input.selections,
    schedule,
    excludedTargetIds: [],
    roundIndex: 0,
    round: freshRound(schedule[0]),
    auction: { turnTeamId: opener },
    phase: 'matchReady',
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
    },
  };
}

function ensure(state: MatchState, phases: readonly Phase[], action: string): void {
  if (!phases.includes(state.phase)) throw new Error(`الانتقال ${action} غير مسموح من ${state.phase}.`);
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

function applyScoredResolution(
  state: MatchState,
  teamId: TeamId,
  reward: number,
  resolution: 'main' | 'ajeebha' | 'opportunity',
  answer?: string,
  preserveUsedRisk = false,
): MatchState {
  const riskIsArmed = state.round.activeAbilityId === 'riskBonus'
    || (preserveUsedRisk && state.round.usedAbilities.some((use) => use.teamId === teamId && use.abilityId === 'riskBonus'));
  const abilityBonus = resolution === 'main' && riskIsArmed
    ? state.rules.riskBonusCorrect
    : 0;
  const total = reward + abilityBonus;
  const scored = addRoundPoints(state, teamId, total, resolution);
  return {
    ...scored,
    phase: 'finalReveal',
    round: {
      ...scored.round,
      answeredText: answer,
      activeAbilityId: undefined,
      priorityProtectedHint: undefined,
      cutLockedForClue: undefined,
      scoreBreakdown: {
        ...state.round.scoreBreakdown,
        base: reward,
        abilityBonus,
        total,
        abilityId: state.round.activeAbilityId ?? state.round.usedAbilityIds.at(-1),
        abilityIds: [...state.round.usedAbilityIds],
      },
    },
    metrics: {
      ...scored.metrics,
      correct: bumpTeamMetric(scored.metrics.correct, teamId),
      ajeebha: resolution === 'ajeebha' ? bumpTeamMetric(scored.metrics.ajeebha, teamId) : scored.metrics.ajeebha,
      opportunities: resolution === 'opportunity' ? bumpTeamMetric(scored.metrics.opportunities, teamId) : scored.metrics.opportunities,
      cuts: resolution === 'ajeebha' ? bumpTeamMetric(scored.metrics.cuts, teamId) : scored.metrics.cuts,
      steals: resolution === 'opportunity' ? bumpTeamMetric(scored.metrics.steals, teamId) : scored.metrics.steals,
    },
  };
}

function applyMainFailure(state: MatchState, answer?: string): MatchState {
  if (!state.round.attemptTeamId) throw new Error('لا يوجد فريق يملك محاولة الإجابة.');
  const active = state.round.attemptTeamId;
  if (state.round.activeAbilityId !== 'riskBonus') {
    return {
      ...state,
      phase: 'mainResult',
      round: { ...state.round, answeredText: answer, priorityProtectedHint: undefined, cutLockedForClue: undefined },
    };
  }
  const penalty = state.rules.riskBonusWrong;
  const penalized = addRoundPoints(state, active, penalty, 'none');
  return {
    ...penalized,
    phase: 'mainResult',
    round: {
      ...penalized.round,
      answeredText: answer,
      activeAbilityId: undefined,
      priorityProtectedHint: undefined,
      cutLockedForClue: undefined,
      scoreBreakdown: {
        ...state.round.scoreBreakdown,
        base: 0,
        abilityPenalty: penalty,
        total: penalty,
        abilityId: 'riskBonus',
        abilityIds: [...state.round.usedAbilityIds],
      },
    },
  };
}

function beginHintLoading(state: MatchState, pendingHintNumber: number, nextAttemptSeconds?: number): MatchState {
  if (pendingHintNumber < 1 || pendingHintNumber > 5) throw new Error('لا يوجد تلميح زيادة متاح.');
  return {
    ...state,
    phase: 'hintLoading',
    round: {
      ...state.round,
      pendingHintNumber,
      hintLoadStatus: 'loading',
      hintLockRemaining: 0,
      nextAttemptSeconds,
      priorityProtectedHint: undefined,
      cutLockedForClue: undefined,
    },
  };
}

function completeHintLoading(state: MatchState, status: 'ready' | 'fallback'): MatchState {
  ensure(state, ['hintLoading'], status === 'ready' ? 'HINT_READY' : 'HINT_FAILED');
  const hint = state.round.pendingHintNumber;
  if (!hint || hint !== state.round.revealedClues + 1) throw new Error('ترتيب التلميحات غير صالح.');
  return {
    ...state,
    phase: 'hintReadingLock',
    round: {
      ...state.round,
      revealedClues: hint,
      pendingHintNumber: undefined,
      hintLoadStatus: status,
      hintLockRemaining: state.rules.hintReadingLockSeconds,
    },
  };
}

export function transition(state: MatchState, action: Action): MatchState {
  if (action.eventId && state.processedEventIds.includes(action.eventId)) return state;
  if (action.type === 'UNDO') return undo(state);
  if (action.type === 'REDO') return redo(state);
  let next = reduceCore(state, action);
  if (action.eventId) next = { ...next, processedEventIds: [...next.processedEventIds, action.eventId].slice(-HISTORY_LIMIT) };
  const resolvedTimeout = action.type === 'TICK'
    && ((state.phase === 'mainAttempt' && next.phase === 'mainResult')
      || ((state.phase === 'ajeebhaAttempt' || state.phase === 'cutAttempt') && next.phase === 'mainAttempt')
      || ((state.phase === 'opponentOpportunity' || state.phase === 'steal') && next.phase === 'finalReveal'));
  return action.type === 'TICK' && !resolvedTimeout ? next : pushHistory(state, next);
}

function reduceCore(state: MatchState, action: Action): MatchState {
  switch (action.type) {
    case 'BEGIN_ROUND':
      ensure(state, ['matchReady', 'roundIntro'], action.type);
      return { ...state, phase: 'categoryReveal' };
    case 'REVEAL_CATEGORY':
      ensure(state, ['categoryReveal'], action.type);
      return { ...state, phase: 'preAuction', round: { ...state.round, revealedClues: 0, pendingHintNumber: undefined } };
    case 'OPEN_AUCTION':
    case 'REVEAL_FIRST_CLUE':
      ensure(state, ['preAuction', 'firstClue'], action.type);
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
      return {
        ...state,
        phase: 'bidLocked',
        round: { ...state.round, bid, value, attemptTeamId: state.auction.lastBidderId, scoreBreakdown: freshBreakdown(value) },
      };
    }
    case 'REQUEST_FIRST_HINT':
    case 'REVEAL_EARNED_CLUES':
      ensure(state, ['bidLocked'], action.type);
      return beginHintLoading(state, 1);
    case 'REQUEST_NEXT_HINT':
    case 'REVEAL_NEXT_CLUE': {
      ensure(state, ['mainAttempt'], action.type);
      ensureTimerActive(state, 'main');
      const purchased = state.round.bid ?? 1;
      if (state.round.revealedClues >= purchased) throw new Error('استُنفدت التلميحات المشتراة.');
      return beginHintLoading(state, state.round.revealedClues + 1);
    }
    case 'HINT_READY': return completeHintLoading(state, 'ready');
    case 'HINT_FAILED': return completeHintLoading(state, 'fallback');
    case 'START_ATTEMPT': {
      ensure(state, ['hintReadingLock'], action.type);
      if (state.round.hintLockRemaining > 0) throw new Error('انتظروا حتى تنتهي مهلة قراءة التلميح.');
      return { ...state, phase: 'mainAttempt', round: { ...state.round, timerRemaining: state.rules.mainAttemptSeconds, timerElapsed: 0 } };
    }
    case 'TICK': {
      const seconds = action.seconds ?? 1;
      if (!Number.isInteger(seconds) || seconds <= 0) throw new Error('نبضة المؤقت يجب أن تكون عدد ثوانٍ صحيحًا وموجبًا.');
      return tick(state, seconds);
    }
    case 'ACTIVATE_AJEEBHA':
    case 'ACTIVATE_CUT': return activateAjeebha(state, action.teamId);
    case 'SUBMIT_AJEEBHA':
    case 'SUBMIT_CUT': return submitAjeebha(state, action.teamId, action.correct, action.answer);
    case 'AJEEBHA_TIMEOUT': {
      ensure(state, ['ajeebhaAttempt', 'cutAttempt'], action.type);
      if (!state.round.ajeebhaTeamId) throw new Error('لا توجد محاولة أجيبها! نشطة.');
      if ((state.round.cutTimerRemaining ?? state.rules.ajeebhaAnswerSeconds) > 0) throw new Error('وقت أجيبها! ما زال قائمًا.');
      return resolveFailedAjeebha(state, state.round.ajeebhaTeamId);
    }
    case 'SUBMIT_MAIN': {
      ensure(state, ['mainAttempt'], action.type);
      ensureTimerActive(state, 'main');
      if (!state.round.attemptTeamId) throw new Error('لا يوجد فريق يملك محاولة الإجابة.');
      if (action.correct) return applyScoredResolution(state, state.round.attemptTeamId, state.round.value, 'main', action.answer);
      return applyMainFailure(state, action.answer);
    }
    case 'MAIN_TIMEOUT':
      ensure(state, ['mainAttempt'], action.type);
      if (state.round.timerRemaining > 0) throw new Error('وقت الإجابة ما زال قائمًا.');
      return applyMainFailure(state);
    case 'BEGIN_OPPONENT_OPPORTUNITY':
    case 'BEGIN_STEAL': return beginOpponentOpportunity(state);
    case 'SUBMIT_OPPONENT': return submitOpponent(state, action.teamId, action.correct, action.answer);
    case 'SUBMIT_STEAL': {
      const teamId = state.round.opponentOpportunityTeamId ?? state.round.stealTeamId;
      if (!teamId) throw new Error('لا توجد فرصة نشطة للفريق الآخر.');
      return submitOpponent(state, teamId, action.correct, action.answer);
    }
    case 'OPPONENT_TIMEOUT':
    case 'STEAL_TIMEOUT':
      ensure(state, ['opponentOpportunity', 'steal'], action.type);
      if (state.round.timerRemaining > 0) throw new Error('وقت الفريق الآخر ما زال قائمًا.');
      return { ...state, phase: 'finalReveal', round: { ...state.round, resolution: 'none' } };
    case 'REVEAL_ANSWER':
      ensure(state, ['finalReveal'], action.type);
      return { ...state, phase: 'scoring' };
    case 'COMPLETE_SCORING':
      ensure(state, ['scoring'], action.type);
      return { ...state, phase: 'recap' };
    case 'MANUAL_CORRECT': return manualCorrect(state, action.subject);
    case 'COIN_TOSS_COMPLETE':
      ensure(state, ['tieBreakCoin'], action.type);
      return { ...state, phase: 'categoryReveal' };
    case 'NEXT_ROUND': return nextRound(state);
    case 'PAUSE': {
      ensure(state, ['preAuction', 'auction', 'bidLocked', 'hintLoading', 'hintReadingLock', 'mainAttempt', 'mainResult', 'ajeebhaAttempt', 'opponentOpportunity', 'answerReview', 'cutAttempt', 'steal'], action.type);
      return { ...state, phaseBeforePause: state.phase, phase: 'paused' };
    }
    case 'RESUME':
      ensure(state, ['paused'], action.type);
      return { ...state, phase: state.phaseBeforePause ?? 'roundIntro', phaseBeforePause: undefined };
    case 'USE_ABILITY': return executeAbility(state, action);
    case 'REQUEST_ANSWER_REVIEW': return requestAnswerReview(state, action);
    case 'HOST_VERDICT': return resolveHostVerdict(state, action.verdict);
    case 'HOST_ADJUST_SCORE': return hostAdjustScore(state, action.teamId, action.delta, action.reason);
    case 'RESTART_ROUND': return restartRound(state);
    case 'HOST_REPLACE_TARGET':
      ensure(state, ['matchReady', 'roundIntro', 'categoryReveal', 'preAuction'], action.type);
      return replaceRoundTarget(state, action.replacement);
    case 'HOST_SKIP_TARGET': {
      const abandoned = abandonRound(state);
      return { ...replaceRoundTarget(abandoned, action.replacement), phase: 'roundIntro', hostReview: undefined };
    }
    case 'UNDO':
    case 'REDO':
      return state;
  }
}

function tick(state: MatchState, seconds: number): MatchState {
  if (state.phase === 'hintReadingLock') {
    const remaining = Math.max(0, state.round.hintLockRemaining - seconds);
    if (remaining > 0) return { ...state, round: { ...state.round, hintLockRemaining: remaining } };
    const attemptSeconds = state.round.nextAttemptSeconds ?? state.rules.mainAttemptSeconds;
    return {
      ...state,
      phase: 'mainAttempt',
      round: { ...state.round, hintLockRemaining: 0, timerRemaining: attemptSeconds, timerElapsed: 0, nextAttemptSeconds: undefined },
    };
  }
  if (state.phase === 'mainAttempt') {
    const elapsed = Math.min(seconds, state.round.timerRemaining);
    const next = {
      ...state,
      round: { ...state.round, timerRemaining: state.round.timerRemaining - elapsed, timerElapsed: state.round.timerElapsed + elapsed },
    };
    return next.round.timerRemaining === 0 ? applyMainFailure(next) : next;
  }
  if (state.phase === 'opponentOpportunity' || state.phase === 'steal') {
    const elapsed = Math.min(seconds, state.round.timerRemaining);
    const next = {
      ...state,
      round: { ...state.round, timerRemaining: state.round.timerRemaining - elapsed, timerElapsed: state.round.timerElapsed + elapsed },
    };
    return next.round.timerRemaining === 0
      ? { ...next, phase: 'finalReveal', round: { ...next.round, resolution: 'none' as const } }
      : next;
  }
  if (state.phase === 'ajeebhaAttempt' || state.phase === 'cutAttempt') {
    const next = { ...state, round: { ...state.round, cutTimerRemaining: Math.max(0, (state.round.cutTimerRemaining ?? state.rules.ajeebhaAnswerSeconds) - seconds) } };
    if (next.round.cutTimerRemaining !== 0) return next;
    const teamId = next.round.ajeebhaTeamId ?? next.round.failedCutTeamId;
    if (!teamId) throw new Error('لا توجد محاولة أجيبها! نشطة.');
    return resolveFailedAjeebha(next, teamId);
  }
  throw new Error(`المؤقت غير نشط في ${state.phase}.`);
}

function activateAjeebha(state: MatchState, teamId: TeamId): MatchState {
  ensure(state, ['mainAttempt'], 'ACTIVATE_AJEEBHA');
  ensureTimerActive(state, 'main');
  if (!state.round.attemptTeamId || teamId === state.round.attemptTeamId) throw new Error('أجيبها! متاحة للفريق الآخر فقط.');
  if (state.round.ajeebhaUsed) throw new Error('استخدمت أجيبها! في هذه الجولة.');
  if (state.round.priorityProtectedHint === state.round.revealedClues) throw new Error('الأولوية لنا تحمي هذا التلميح.');
  return {
    ...state,
    phase: 'ajeebhaAttempt',
    round: {
      ...state.round,
      ajeebhaTeamId: teamId,
      failedCutTeamId: teamId,
      cutTimerRemaining: state.rules.ajeebhaAnswerSeconds,
    },
  };
}

function submitAjeebha(state: MatchState, teamId: TeamId, correct: boolean, answer?: string): MatchState {
  ensure(state, ['ajeebhaAttempt', 'cutAttempt'], 'SUBMIT_AJEEBHA');
  ensureTimerActive(state, 'ajeebha');
  if (teamId !== state.round.ajeebhaTeamId && teamId !== state.round.failedCutTeamId) throw new Error('فريق أجيبها! غير صحيح.');
  if (correct) {
    return applyScoredResolution(state, teamId, Math.max(1, state.round.value - state.rules.opportunityRewardReduction), 'ajeebha', answer);
  }
  return resolveFailedAjeebha(state, teamId, answer);
}

function resolveFailedAjeebha(state: MatchState, teamId: TeamId, answer?: string): MatchState {
  const penalty = state.rules.ajeebhaPenalty;
  const penalized = addRoundPoints(state, teamId, penalty, 'none');
  return {
    ...penalized,
    phase: 'mainAttempt',
    round: {
      ...penalized.round,
      ajeebhaUsed: true,
      failedAjeebhaTeamId: teamId,
      answeredText: answer,
      cutTimerRemaining: undefined,
      scoreBreakdown: {
        ...state.round.scoreBreakdown,
        interruptionPenalty: penalty,
        cutPenalty: penalty,
        total: penalty,
      },
    },
    metrics: {
      ...penalized.metrics,
      failedAjeebha: bumpTeamMetric(penalized.metrics.failedAjeebha, teamId),
      failedCuts: bumpTeamMetric(penalized.metrics.failedCuts, teamId),
    },
  };
}

function beginOpponentOpportunity(state: MatchState): MatchState {
  ensure(state, ['mainResult'], 'BEGIN_OPPONENT_OPPORTUNITY');
  if (!state.round.attemptTeamId) throw new Error('لا يوجد فريق أساسي في الجولة.');
  const teamId = otherTeam(state.round.attemptTeamId);
  if (state.round.failedAjeebhaTeamId === teamId) {
    return { ...state, phase: 'finalReveal', round: { ...state.round, resolution: 'none' } };
  }
  return {
    ...state,
    phase: 'opponentOpportunity',
    round: {
      ...state.round,
      opponentOpportunityTeamId: teamId,
      stealTeamId: teamId,
      timerRemaining: state.rules.opportunitySeconds,
      timerElapsed: 0,
    },
  };
}

function submitOpponent(state: MatchState, teamId: TeamId, correct: boolean, answer?: string): MatchState {
  ensure(state, ['opponentOpportunity', 'steal'], 'SUBMIT_OPPONENT');
  ensureTimerActive(state, 'opportunity');
  const expected = state.round.opponentOpportunityTeamId ?? state.round.stealTeamId;
  if (!expected || teamId !== expected) throw new Error('هذه الفرصة مخصصة للفريق الآخر.');
  if (!correct) return { ...state, phase: 'finalReveal', round: { ...state.round, resolution: 'none', answeredText: answer } };
  const reward = Math.max(1, state.round.value - state.rules.opportunityRewardReduction);
  return applyScoredResolution(state, teamId, reward, 'opportunity', answer);
}

function executeAbility(state: MatchState, action: Extract<ActionPayload, { type: 'USE_ABILITY' }>): MatchState {
  const ability = state.teams[action.teamId].abilities[action.abilityId];
  if (!ability?.available || ability.used) throw new Error('القدرة غير متاحة.');
  switch (action.abilityId) {
    case 'riskBonus':
      ensure(state, ['mainAttempt'], action.type);
      ensureTimerActive(state, 'main');
      ensureControllingTeam(state, action.teamId);
      return consumeAbility({ ...state, round: { ...state.round, activeAbilityId: 'riskBonus' } }, action.teamId, action.abilityId);
    case 'secondChance': {
      ensure(state, ['mainResult'], action.type);
      ensureControllingTeam(state, action.teamId);
      if (state.round.secondChanceUsed) throw new Error('راجع جوابك استُخدمت من قبل.');
      if (state.round.revealedClues >= 5) throw new Error('لا يوجد تلميح زيادة لمراجعة الإجابة.');
      const value = Math.max(1, state.round.value - state.rules.secondChancePenalty);
      const actualPenalty = value - state.round.value;
      const prepared = beginHintLoading({
        ...state,
        round: {
          ...state.round,
          value,
          secondChanceUsed: true,
          answeredText: undefined,
          scoreBreakdown: {
            ...state.round.scoreBreakdown,
            abilityPenalty: state.round.scoreBreakdown.abilityPenalty + actualPenalty,
            total: value,
          },
        },
      }, state.round.revealedClues + 1, state.rules.opportunitySeconds);
      return consumeAbility(prepared, action.teamId, action.abilityId);
    }
    case 'lockCut':
      ensure(state, ['mainAttempt'], action.type);
      ensureTimerActive(state, 'main');
      ensureControllingTeam(state, action.teamId);
      return consumeAbility({
        ...state,
        round: { ...state.round, priorityProtectedHint: state.round.revealedClues, cutLockedForClue: state.round.revealedClues },
      }, action.teamId, action.abilityId);
    case 'revealNext': {
      ensure(state, ['mainAttempt'], action.type);
      ensureTimerActive(state, 'main');
      ensureControllingTeam(state, action.teamId);
      if (state.round.revealedClues < (state.round.bid ?? 1)) throw new Error('اكشفوا التلميحات المشتراة أولًا.');
      if (state.round.revealedClues >= 5) throw new Error('لا يوجد تلميح زيادة متاح.');
      const value = Math.max(1, state.round.value - state.rules.revealNextPenalty);
      const actualPenalty = value - state.round.value;
      const prepared = beginHintLoading({
        ...state,
        round: {
          ...state.round,
          value,
          scoreBreakdown: {
            ...state.round.scoreBreakdown,
            abilityPenalty: state.round.scoreBreakdown.abilityPenalty + actualPenalty,
            total: value,
          },
        },
      }, state.round.revealedClues + 1);
      return consumeAbility(prepared, action.teamId, action.abilityId);
    }
    case 'replaceTarget':
      ensure(state, ['preAuction'], action.type);
      if (action.teamId !== state.round.schedule.ownerTeamId) throw new Error('غيّر الهدف متاحة لمالك الفئة فقط.');
      if (!action.replacement) throw new Error('لا يوجد هدف بديل.');
      return consumeAbility(replaceRoundTarget(state, action.replacement), action.teamId, action.abilityId);
  }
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

function ensureTimerActive(state: MatchState, subject: 'main' | 'ajeebha' | 'opportunity'): void {
  const remaining = subject === 'ajeebha'
    ? state.round.cutTimerRemaining ?? state.rules.ajeebhaAnswerSeconds
    : state.round.timerRemaining;
  if (remaining <= 0) throw new Error('انتهى وقت هذه المحاولة.');
}

function requestAnswerReview(state: MatchState, action: Extract<ActionPayload, { type: 'REQUEST_ANSWER_REVIEW' }>): MatchState {
  const subject = normalizeSubject(action.subject);
  const expectedPhase = subject === 'main' ? 'mainAttempt' : subject === 'ajeebha' ? 'ajeebhaAttempt' : 'opponentOpportunity';
  const allowedPhases: readonly Phase[] = subject === 'main'
    ? [expectedPhase]
    : subject === 'ajeebha'
      ? [expectedPhase, 'cutAttempt']
      : [expectedPhase, 'steal'];
  ensure(state, allowedPhases, action.type);
  ensureTimerActive(state, subject);
  const expectedTeam = subject === 'main'
    ? state.round.attemptTeamId
    : subject === 'ajeebha'
      ? state.round.ajeebhaTeamId ?? state.round.failedCutTeamId
      : state.round.opponentOpportunityTeamId ?? state.round.stealTeamId;
  if (!expectedTeam || action.teamId !== expectedTeam) throw new Error('ملكية الإجابة غير صحيحة.');
  return {
    ...state,
    phase: 'answerReview',
    hostReview: { verdict: 'review', answer: action.answer, subject, teamId: action.teamId, previousPhase: expectedPhase },
  };
}

function resolveHostVerdict(state: MatchState, verdict: 'correct' | 'incorrect'): MatchState {
  ensure(state, ['answerReview'], 'HOST_VERDICT');
  if (!state.hostReview) throw new Error('لا توجد إجابة للمراجعة.');
  const review = state.hostReview;
  const restored = { ...state, phase: review.previousPhase, hostReview: undefined } as MatchState;
  const subject = normalizeSubject(review.subject);
  if (subject === 'main') return reduceCore(restored, { type: 'SUBMIT_MAIN', correct: verdict === 'correct', answer: review.answer });
  if (subject === 'ajeebha') return submitAjeebha(restored, review.teamId, verdict === 'correct', review.answer);
  return submitOpponent(restored, review.teamId, verdict === 'correct', review.answer);
}

function normalizeSubject(subject: AnswerSubject): 'main' | 'ajeebha' | 'opportunity' {
  if (subject === 'cut') return 'ajeebha';
  if (subject === 'steal') return 'opportunity';
  return subject;
}

function manualCorrect(state: MatchState, rawSubject: AnswerSubject): MatchState {
  ensure(state, ['finalReveal', 'scoring', 'recap'], 'MANUAL_CORRECT');
  const subject = normalizeSubject(rawSubject);
  const reset = clearRoundScoreAndMetrics(state);
  const teamId = subject === 'main'
    ? reset.round.attemptTeamId
    : subject === 'ajeebha'
      ? reset.round.ajeebhaTeamId ?? reset.round.failedCutTeamId
      : reset.round.opponentOpportunityTeamId ?? reset.round.stealTeamId;
  if (!teamId) throw new Error('لا توجد إجابة قابلة للتصحيح.');
  const reward = subject === 'main' ? reset.round.value : Math.max(1, reset.round.value - reset.rules.opportunityRewardReduction);
  return { ...applyScoredResolution(reset, teamId, reward, subject, reset.round.answeredText, subject === 'main'), phase: state.phase };
}

function nextRound(state: MatchState): MatchState {
  ensure(state, ['recap', 'finalReveal'], 'NEXT_ROUND');
  if (state.roundIndex + 1 < state.schedule.length) {
    const roundIndex = state.roundIndex + 1;
    const schedule = state.schedule[roundIndex];
    return {
      ...state,
      roundIndex,
      round: freshRound(schedule),
      auction: { turnTeamId: otherTeam(schedule.ownerTeamId) },
      phase: 'roundIntro',
      teams: {
        blue: { ...state.teams.blue, cutAvailable: true },
        amber: { ...state.teams.amber, cutAvailable: true },
      },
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
      auction: { turnTeamId: tieRound.ownerTeamId },
      phase: 'tieBreakCoin',
    };
  }
  return { ...state, phase: 'results' };
}

function clearRoundScoreAndMetrics(state: MatchState): MatchState {
  const resolutionTeam = state.round.resolution === 'main'
    ? state.round.attemptTeamId
    : state.round.resolution === 'ajeebha' || state.round.resolution === 'cut'
      ? state.round.ajeebhaTeamId ?? state.round.failedCutTeamId
      : state.round.resolution === 'opportunity' || state.round.resolution === 'steal'
        ? state.round.opponentOpportunityTeamId ?? state.round.stealTeamId
        : undefined;
  let metrics = state.metrics;
  if (resolutionTeam) {
    metrics = {
      ...metrics,
      correct: bumpTeamMetric(metrics.correct, resolutionTeam, -1),
      ajeebha: state.round.resolution === 'ajeebha' || state.round.resolution === 'cut' ? bumpTeamMetric(metrics.ajeebha, resolutionTeam, -1) : metrics.ajeebha,
      cuts: state.round.resolution === 'ajeebha' || state.round.resolution === 'cut' ? bumpTeamMetric(metrics.cuts, resolutionTeam, -1) : metrics.cuts,
      opportunities: state.round.resolution === 'opportunity' || state.round.resolution === 'steal' ? bumpTeamMetric(metrics.opportunities, resolutionTeam, -1) : metrics.opportunities,
      steals: state.round.resolution === 'opportunity' || state.round.resolution === 'steal' ? bumpTeamMetric(metrics.steals, resolutionTeam, -1) : metrics.steals,
    };
  }
  if (state.round.failedAjeebhaTeamId) {
    metrics = {
      ...metrics,
      failedAjeebha: bumpTeamMetric(metrics.failedAjeebha, state.round.failedAjeebhaTeamId, -1),
      failedCuts: bumpTeamMetric(metrics.failedCuts, state.round.failedAjeebhaTeamId, -1),
    };
  }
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
    teams: { blue: { ...teams.blue, cutAvailable: true }, amber: { ...teams.amber, cutAvailable: true } },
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
