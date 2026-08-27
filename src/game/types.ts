import type { AbilityId, RulesConfig } from './rules';
import type { CategorySelections, ScheduleRound, TeamId } from './schedule';

export type MatchLength = 'quick' | 'standard' | 'long';
export type Phase =
  | 'matchReady' | 'roundIntro' | 'categoryReveal' | 'preAuction' | 'auction' | 'bidLocked'
  | 'hintLoading' | 'hintReadingLock' | 'mainAttempt' | 'mainResult' | 'ajeebhaAttempt'
  | 'opponentOpportunity' | 'answerReview' | 'finalReveal' | 'scoring' | 'recap'
  | 'tieBreakCoin' | 'results' | 'paused'
  // V1/V2 phase names are accepted only while migrating old saves.
  | 'firstClue' | 'clueReveal' | 'cutAttempt' | 'steal';

export interface AbilityState { id: AbilityId; label: string; available: boolean; used: boolean }
export interface TeamState {
  id: TeamId;
  name: string;
  score: number;
  /** @deprecated V3 interruption availability is round-scoped. */
  cutAvailable: boolean;
  abilities: Partial<Record<AbilityId, AbilityState>>;
}

export interface ScoreBreakdown {
  base: number;
  abilityBonus: number;
  abilityPenalty: number;
  interruptionPenalty: number;
  /** @deprecated compatibility alias for interruptionPenalty. */
  cutPenalty: number;
  hostAdjustment: number;
  total: number;
  abilityId?: AbilityId;
  abilityIds?: AbilityId[];
  scoreFloorApplied?: boolean;
}

export interface UsedAbility { teamId: TeamId; abilityId: AbilityId }
export interface RoundState {
  schedule: ScheduleRound;
  attemptTeamId?: TeamId;
  ajeebhaTeamId?: TeamId;
  opponentOpportunityTeamId?: TeamId;
  /** @deprecated compatibility alias. */
  stealTeamId?: TeamId;
  /** @deprecated compatibility alias. */
  failedCutTeamId?: TeamId;
  failedAjeebhaTeamId?: TeamId;
  bid?: number;
  value: number;
  revealedClues: number;
  pendingHintNumber?: number;
  hintLoadStatus: 'idle' | 'loading' | 'ready' | 'fallback';
  hintLockRemaining: number;
  nextAttemptSeconds?: number;
  timerRemaining: number;
  timerElapsed: number;
  cutTimerRemaining?: number;
  scoreDelta: Record<TeamId, number>;
  scoreBreakdown: ScoreBreakdown;
  resolution?: 'main' | 'ajeebha' | 'opportunity' | 'none' | 'cut' | 'steal';
  answeredText?: string;
  activeAbilityId?: AbilityId;
  secondChanceUsed?: boolean;
  priorityProtectedHint?: number;
  /** @deprecated compatibility alias for priorityProtectedHint. */
  cutLockedForClue?: number;
  ajeebhaUsed: boolean;
  discardedTargetIds?: string[];
  usedAbilityIds: AbilityId[];
  usedAbilities: UsedAbility[];
}

export interface AuctionState { turnTeamId: TeamId; currentBid?: number; lastBidderId?: TeamId }
export type AnswerSubject = 'main' | 'ajeebha' | 'opportunity' | 'cut' | 'steal';
export interface HostReviewState {
  verdict: 'correct' | 'incorrect' | 'review';
  answer?: string;
  subject: AnswerSubject;
  teamId: TeamId;
  previousPhase: 'mainAttempt' | 'ajeebhaAttempt' | 'opponentOpportunity' | 'cutAttempt' | 'steal';
}

export type MatchSnapshot = Omit<MatchState, 'history'>;
export interface MatchHistory { past: MatchSnapshot[]; future: MatchSnapshot[] }
export interface MatchState {
  version: 1 | 2 | 3;
  id: string;
  length: MatchLength;
  teams: Record<TeamId, TeamState>;
  selections: CategorySelections;
  schedule: ScheduleRound[];
  excludedTargetIds: string[];
  roundIndex: number;
  round: RoundState;
  auction: AuctionState;
  phase: Phase;
  phaseBeforePause?: Phase;
  tieBreak: boolean;
  rules: RulesConfig;
  hostReview?: HostReviewState;
  history: MatchHistory;
  processedEventIds: string[];
  metrics: {
    bids: Record<TeamId, number[]>;
    ajeebha: Record<TeamId, number>;
    failedAjeebha: Record<TeamId, number>;
    opportunities: Record<TeamId, number>;
    /** @deprecated V2 metric retained for compatibility. */
    steals: Record<TeamId, number>;
    correct: Record<TeamId, number>;
    /** @deprecated V2 metric retained for compatibility. */
    cuts: Record<TeamId, number>;
    /** @deprecated V2 metric retained for compatibility. */
    failedCuts: Record<TeamId, number>;
    abilities: Record<TeamId, Partial<Record<AbilityId, number>>>;
    hostAdjustments: { teamId: TeamId; delta: number; reason: string }[];
  };
}

export type ActionPayload =
  | { type: 'BEGIN_ROUND' } | { type: 'REVEAL_CATEGORY' } | { type: 'OPEN_AUCTION' }
  | { type: 'REVEAL_FIRST_CLUE' }
  | { type: 'PLACE_BID'; teamId: TeamId; clues: number } | { type: 'PASS'; teamId: TeamId }
  | { type: 'REQUEST_FIRST_HINT' } | { type: 'REVEAL_EARNED_CLUES' }
  | { type: 'REQUEST_NEXT_HINT' } | { type: 'REVEAL_NEXT_CLUE' }
  | { type: 'HINT_READY' } | { type: 'HINT_FAILED' } | { type: 'START_ATTEMPT' }
  | { type: 'TICK'; seconds?: number }
  | { type: 'ACTIVATE_AJEEBHA'; teamId: TeamId } | { type: 'ACTIVATE_CUT'; teamId: TeamId }
  | { type: 'SUBMIT_AJEEBHA'; teamId: TeamId; correct: boolean; answer?: string }
  | { type: 'SUBMIT_CUT'; teamId: TeamId; correct: boolean; answer?: string }
  | { type: 'AJEEBHA_TIMEOUT' }
  | { type: 'SUBMIT_MAIN'; correct: boolean; answer?: string } | { type: 'MAIN_TIMEOUT' }
  | { type: 'BEGIN_OPPONENT_OPPORTUNITY' } | { type: 'BEGIN_STEAL' }
  | { type: 'SUBMIT_OPPONENT'; teamId: TeamId; correct: boolean; answer?: string }
  | { type: 'SUBMIT_STEAL'; correct: boolean; answer?: string }
  | { type: 'OPPONENT_TIMEOUT' } | { type: 'STEAL_TIMEOUT' }
  | { type: 'REVEAL_ANSWER' } | { type: 'COMPLETE_SCORING' } | { type: 'NEXT_ROUND' }
  | { type: 'MANUAL_CORRECT'; subject: AnswerSubject }
  | { type: 'COIN_TOSS_COMPLETE' }
  | { type: 'PAUSE' } | { type: 'RESUME' }
  | { type: 'USE_ABILITY'; teamId: TeamId; abilityId: AbilityId; replacement?: ScheduleRound }
  | { type: 'REQUEST_ANSWER_REVIEW'; subject: AnswerSubject; teamId: TeamId; answer: string }
  | { type: 'HOST_VERDICT'; verdict: 'correct' | 'incorrect' }
  | { type: 'HOST_ADJUST_SCORE'; teamId: TeamId; delta: number; reason: string }
  | { type: 'RESTART_ROUND' }
  | { type: 'HOST_REPLACE_TARGET'; replacement: ScheduleRound }
  | { type: 'HOST_SKIP_TARGET'; replacement: ScheduleRound }
  | { type: 'UNDO' } | { type: 'REDO' };

export type Action = ActionPayload & { eventId?: string };
