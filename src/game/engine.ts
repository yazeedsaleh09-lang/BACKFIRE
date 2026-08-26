import { buildSchedule, createTieBreakRound, type CategorySelections, type ScheduleRound, type TeamId } from './schedule';

export type MatchLength = 'quick' | 'standard' | 'long';
export type Phase = 'matchReady' | 'roundIntro' | 'categoryReveal' | 'firstClue' | 'auction' | 'bidLocked' | 'clueReveal' | 'mainAttempt' | 'mainResult' | 'cutAttempt' | 'steal' | 'finalReveal' | 'scoring' | 'recap' | 'tieBreakCoin' | 'results' | 'paused';

export interface TeamState { id: TeamId; name: string; score: number; cutAvailable: boolean }
export interface RoundState {
  schedule: ScheduleRound;
  attemptTeamId?: TeamId;
  stealTeamId?: TeamId;
  failedCutTeamId?: TeamId;
  bid?: number;
  value: number;
  revealedClues: number;
  timerRemaining: number;
  timerElapsed: number;
  cutTimerRemaining?: number;
  scoreDelta: Record<TeamId, number>;
  resolution?: 'main' | 'steal' | 'cut' | 'none';
  answeredText?: string;
}
export interface AuctionState { turnTeamId: TeamId; currentBid?: number; lastBidderId?: TeamId }
export interface MatchState {
  version: 1;
  id: string;
  length: MatchLength;
  teams: Record<TeamId, TeamState>;
  selections: CategorySelections;
  schedule: ScheduleRound[];
  roundIndex: number;
  round: RoundState;
  auction: AuctionState;
  phase: Phase;
  phaseBeforePause?: Phase;
  tieBreak: boolean;
  metrics: { bids: Record<TeamId, number[]>; steals: Record<TeamId, number>; correct: Record<TeamId, number>; cuts: Record<TeamId, number> };
}

export type Action =
  | { type: 'BEGIN_ROUND' } | { type: 'REVEAL_CATEGORY' } | { type: 'REVEAL_FIRST_CLUE' }
  | { type: 'PLACE_BID'; teamId: TeamId; clues: number } | { type: 'PASS'; teamId: TeamId }
  | { type: 'REVEAL_EARNED_CLUES' } | { type: 'START_ATTEMPT' } | { type: 'TICK'; seconds?: number }
  | { type: 'ACTIVATE_CUT'; teamId: TeamId } | { type: 'SUBMIT_CUT'; teamId: TeamId; correct: boolean; answer?: string }
  | { type: 'SUBMIT_MAIN'; correct: boolean; answer?: string } | { type: 'MAIN_TIMEOUT' } | { type: 'BEGIN_STEAL' }
  | { type: 'SUBMIT_STEAL'; correct: boolean; answer?: string } | { type: 'STEAL_TIMEOUT' }
  | { type: 'REVEAL_ANSWER' } | { type: 'COMPLETE_SCORING' } | { type: 'NEXT_ROUND' }
  | { type: 'MANUAL_CORRECT'; subject: 'main' | 'steal' | 'cut' }
  | { type: 'COIN_TOSS_COMPLETE' }
  | { type: 'PAUSE' } | { type: 'RESUME' };

const roundCounts: Record<MatchLength, number> = { quick: 6, standard: 8, long: 10 };
const bidValue = (bid: number) => 6 - bid;
const otherTeam = (team: TeamId): TeamId => team === 'blue' ? 'amber' : 'blue';
const freshRound = (schedule: ScheduleRound): RoundState => ({ schedule, value: 0, revealedClues: 0, timerRemaining: 0, timerElapsed: 0, scoreDelta: { blue: 0, amber: 0 } });

export function createMatch(input: { teams: readonly [{ id: TeamId; name: string }, { id: TeamId; name: string }]; length: MatchLength; selections: CategorySelections; seed?: number; recentTargetIds?: readonly string[] }): MatchState {
  const schedule = buildSchedule(input.selections, input.recentTargetIds ?? [], roundCounts[input.length], input.seed);
  const teams = Object.fromEntries(input.teams.map((team) => [team.id, { ...team, score: 0, cutAvailable: true }])) as Record<TeamId, TeamState>;
  const opener = otherTeam(schedule[0].ownerTeamId);
  return {
    version: 1, id: `match-${input.seed ?? Date.now()}`, length: input.length, teams, selections: input.selections,
    schedule, roundIndex: 0, round: freshRound(schedule[0]), auction: { turnTeamId: opener }, phase: 'matchReady', tieBreak: false,
    metrics: { bids: { blue: [], amber: [] }, steals: { blue: 0, amber: 0 }, correct: { blue: 0, amber: 0 }, cuts: { blue: 0, amber: 0 } },
  };
}

function ensure(state: MatchState, phases: readonly Phase[], action: string): void {
  if (!phases.includes(state.phase)) throw new Error(`الانتقال ${action} غير مسموح من ${state.phase}.`);
}

function addRoundPoints(state: MatchState, teamId: TeamId, points: number, resolution: RoundState['resolution']): MatchState {
  const nextScore = Math.max(0, state.teams[teamId].score + points);
  const actualDelta = nextScore - state.teams[teamId].score;
  return {
    ...state,
    teams: { ...state.teams, [teamId]: { ...state.teams[teamId], score: nextScore } },
    round: { ...state.round, scoreDelta: { ...state.round.scoreDelta, [teamId]: state.round.scoreDelta[teamId] + actualDelta }, resolution },
  };
}

function clearRoundScore(state: MatchState): MatchState {
  return {
    ...state,
    teams: {
      blue: { ...state.teams.blue, score: Math.max(0, state.teams.blue.score - state.round.scoreDelta.blue) },
      amber: { ...state.teams.amber, score: Math.max(0, state.teams.amber.score - state.round.scoreDelta.amber) },
    },
    round: { ...state.round, scoreDelta: { blue: 0, amber: 0 }, resolution: 'none' },
  };
}

export function transition(state: MatchState, action: Action): MatchState {
  switch (action.type) {
    case 'BEGIN_ROUND': {
      ensure(state, ['matchReady', 'roundIntro'], action.type);
      return { ...state, phase: 'categoryReveal' };
    }
    case 'REVEAL_CATEGORY': ensure(state, ['categoryReveal'], action.type); return { ...state, phase: 'firstClue' };
    case 'REVEAL_FIRST_CLUE': ensure(state, ['firstClue'], action.type); return { ...state, phase: 'auction', round: { ...state.round, revealedClues: 1 } };
    case 'PLACE_BID': {
      ensure(state, ['auction'], action.type);
      if (action.teamId !== state.auction.turnTeamId || action.clues < 1 || action.clues > 5 || (state.auction.currentBid !== undefined && action.clues >= state.auction.currentBid)) throw new Error('المزايدة لازم تنزل وبالدور.');
      const metrics = { ...state.metrics, bids: { ...state.metrics.bids, [action.teamId]: [...state.metrics.bids[action.teamId], action.clues] } };
      return { ...state, metrics, auction: { currentBid: action.clues, lastBidderId: action.teamId, turnTeamId: otherTeam(action.teamId) } };
    }
    case 'PASS': {
      ensure(state, ['auction'], action.type);
      if (action.teamId !== state.auction.turnTeamId || state.auction.currentBid === undefined || !state.auction.lastBidderId) throw new Error('التمرير غير مسموح الآن.');
      const bid = state.auction.currentBid;
      return { ...state, phase: 'bidLocked', round: { ...state.round, bid, value: bidValue(bid), attemptTeamId: state.auction.lastBidderId } };
    }
    case 'REVEAL_EARNED_CLUES': ensure(state, ['bidLocked'], action.type); return { ...state, phase: 'clueReveal', round: { ...state.round, revealedClues: state.round.bid ?? 1 } };
    case 'START_ATTEMPT': ensure(state, ['bidLocked', 'clueReveal'], action.type); return { ...state, phase: 'mainAttempt', round: { ...state.round, revealedClues: state.round.bid ?? 1, timerRemaining: 25, timerElapsed: 0 } };
    case 'TICK': {
      ensure(state, ['mainAttempt', 'cutAttempt', 'steal'], action.type);
      const seconds = Math.max(1, action.seconds ?? 1);
      if (state.phase === 'cutAttempt') return { ...state, round: { ...state.round, cutTimerRemaining: Math.max(0, (state.round.cutTimerRemaining ?? 3) - seconds) } };
      return { ...state, round: { ...state.round, timerRemaining: Math.max(0, state.round.timerRemaining - seconds), timerElapsed: state.round.timerElapsed + seconds } };
    }
    case 'ACTIVATE_CUT': {
      ensure(state, ['mainAttempt'], action.type);
      if (state.tieBreak || state.round.timerElapsed < 12 || action.teamId === state.round.attemptTeamId || !state.teams[action.teamId].cutAvailable) throw new Error('القطع مو متاح الآن.');
      return { ...state, phase: 'cutAttempt', teams: { ...state.teams, [action.teamId]: { ...state.teams[action.teamId], cutAvailable: false } }, round: { ...state.round, cutTimerRemaining: 3, failedCutTeamId: action.teamId } };
    }
    case 'SUBMIT_CUT': {
      ensure(state, ['cutAttempt'], action.type);
      if (action.teamId !== state.round.failedCutTeamId) throw new Error('فريق القطع غير صحيح.');
      if (action.correct) {
        const scored = addRoundPoints(state, action.teamId, state.round.value, 'cut');
        return { ...scored, phase: 'finalReveal', round: { ...scored.round, answeredText: action.answer }, metrics: { ...scored.metrics, cuts: { ...scored.metrics.cuts, [action.teamId]: scored.metrics.cuts[action.teamId] + 1 }, correct: { ...scored.metrics.correct, [action.teamId]: scored.metrics.correct[action.teamId] + 1 } } };
      }
      const penalized = addRoundPoints(state, action.teamId, -2, 'none');
      return { ...penalized, phase: 'mainAttempt', round: { ...penalized.round, failedCutTeamId: action.teamId, answeredText: action.answer } };
    }
    case 'SUBMIT_MAIN': {
      ensure(state, ['mainAttempt'], action.type);
      if (!state.round.attemptTeamId) throw new Error('ما فيه فريق مجاوب.');
      if (action.correct) {
        const scored = addRoundPoints(state, state.round.attemptTeamId, state.round.value, 'main');
        return { ...scored, phase: 'finalReveal', round: { ...scored.round, answeredText: action.answer }, metrics: { ...scored.metrics, correct: { ...scored.metrics.correct, [state.round.attemptTeamId]: scored.metrics.correct[state.round.attemptTeamId] + 1 } } };
      }
      return { ...state, phase: 'mainResult', round: { ...state.round, answeredText: action.answer } };
    }
    case 'MAIN_TIMEOUT': ensure(state, ['mainAttempt'], action.type); return { ...state, phase: 'mainResult' };
    case 'BEGIN_STEAL': {
      ensure(state, ['mainResult'], action.type);
      const stealTeamId = otherTeam(state.round.attemptTeamId as TeamId);
      if (state.round.failedCutTeamId === stealTeamId) return { ...state, phase: 'finalReveal', round: { ...state.round, resolution: 'none' } };
      return { ...state, phase: 'steal', round: { ...state.round, stealTeamId, timerRemaining: 10, timerElapsed: 0, revealedClues: Math.min(5, state.round.revealedClues + 1) } };
    }
    case 'SUBMIT_STEAL': {
      ensure(state, ['steal'], action.type);
      if (!state.round.stealTeamId) throw new Error('ما فيه فريق خاطف.');
      if (!action.correct) return { ...state, phase: 'finalReveal', round: { ...state.round, resolution: 'none', answeredText: action.answer } };
      const scored = addRoundPoints(state, state.round.stealTeamId, state.round.value, 'steal');
      return { ...scored, phase: 'finalReveal', round: { ...scored.round, answeredText: action.answer }, metrics: { ...scored.metrics, steals: { ...scored.metrics.steals, [state.round.stealTeamId]: scored.metrics.steals[state.round.stealTeamId] + 1 }, correct: { ...scored.metrics.correct, [state.round.stealTeamId]: scored.metrics.correct[state.round.stealTeamId] + 1 } } };
    }
    case 'STEAL_TIMEOUT': ensure(state, ['steal'], action.type); return { ...state, phase: 'finalReveal', round: { ...state.round, resolution: 'none' } };
    case 'REVEAL_ANSWER': ensure(state, ['finalReveal'], action.type); return { ...state, phase: 'scoring' };
    case 'COMPLETE_SCORING': ensure(state, ['scoring'], action.type); return { ...state, phase: 'recap' };
    case 'MANUAL_CORRECT': {
      ensure(state, ['finalReveal', 'scoring', 'recap'], action.type);
      const reset = clearRoundScore(state);
      const teamId = action.subject === 'main' ? reset.round.attemptTeamId : action.subject === 'steal' ? reset.round.stealTeamId : reset.round.failedCutTeamId;
      if (!teamId) throw new Error('ما فيه إجابة قابلة للتصحيح.');
      const scored = addRoundPoints(reset, teamId, reset.round.value, action.subject);
      return { ...scored, phase: state.phase };
    }
    case 'COIN_TOSS_COMPLETE': ensure(state, ['tieBreakCoin'], action.type); return { ...state, phase: 'categoryReveal' };
    case 'NEXT_ROUND': {
      ensure(state, ['recap'], action.type);
      if (state.roundIndex + 1 < state.schedule.length) {
        const roundIndex = state.roundIndex + 1;
        const schedule = state.schedule[roundIndex];
        return { ...state, roundIndex, round: freshRound(schedule), auction: { turnTeamId: otherTeam(schedule.ownerTeamId) }, phase: 'roundIntro' };
      }
      if (state.teams.blue.score === state.teams.amber.score) {
        const tieRound = createTieBreakRound(state.schedule.map((round) => round.targetId));
        return { ...state, tieBreak: true, schedule: [...state.schedule, tieRound], roundIndex: state.schedule.length, round: freshRound(tieRound), auction: { turnTeamId: tieRound.ownerTeamId }, phase: 'tieBreakCoin' };
      }
      return { ...state, phase: 'results' };
    }
    case 'PAUSE': ensure(state, ['auction', 'mainAttempt', 'cutAttempt', 'steal'], action.type); return { ...state, phaseBeforePause: state.phase, phase: 'paused' };
    case 'RESUME': ensure(state, ['paused'], action.type); return { ...state, phase: state.phaseBeforePause ?? 'roundIntro', phaseBeforePause: undefined };
  }
}
