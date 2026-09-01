import type { AbilityId, RulesConfig } from './rules';
import type { CategorySelections, ScheduleRound, TeamId } from './schedule';

export type MatchLength = 'quick' | 'standard' | 'long';
export type Phase =
  | 'matchReady' | 'roundIntro' | 'categoryReveal' | 'preAuction' | 'auction' | 'bidLocked'
  | 'hintLoading' | 'hintReadingLock' | 'mainAttempt' | 'ajeebhaWindow'
  | 'spokenAnswerFirst' | 'spokenAnswerSecond' | 'hostJudgment'
  | 'roundResult' | 'mainResult' | 'ajeebhaAttempt' | 'opponentOpportunity' | 'answerReview'
  | 'finalReveal' | 'scoring' | 'recap' | 'tieBreakCoin' | 'results' | 'paused'
  | 'firstClue' | 'clueReveal' | 'cutAttempt' | 'steal';

export interface AbilityState { id: AbilityId; label: string; available: boolean; used: boolean }
export interface TeamState {
  id: TeamId;
  name: string;
  score: number;
  cutAvailable: boolean;
  abilities: Partial<Record<AbilityId, AbilityState>>;
}

export interface ScoreBreakdown {
  base: number;
  abilityBonus: number;
  abilityPenalty: number;
  interruptionPenalty: number;
  cutPenalty: number;
  hostAdjustment: number;
  total: number;
  abilityId?: AbilityId;
  abilityIds?: AbilityId[];
  scoreFloorApplied?: boolean;
}

export interface UsedAbility { teamId: TeamId; abilityId: AbilityId }
export type AnswerFlowPath = 'normal' | 'ajeebha';
export type AnswerSlot = 'first' | 'second';

export interface AnswerFlowState {
  path: AnswerFlowPath;
  firstTeamId: TeamId;
  secondTeamId: TeamId;
  firstLocked: boolean;
  secondLocked: boolean;
  firstTimedOut?: boolean;
  secondTimedOut?: boolean;
  firstCorrect?: boolean;
  secondCorrect?: boolean;
  riskTeamIds: TeamId[];
}

export interface FallbackLogEntry {
  targetId: string;
  categoryId: string;
  hintPosition: number;
  reason: string;
  contentVersion?: string;
}

export interface QuestionReport {
  id: string;
  targetId: string;
  categoryId: string;
  hintPosition: number;
  mediaType: string;
  contentVersion?: string;
  reason: 'factual-error' | 'missing-answer' | 'unclear-wording' | 'too-revealing' | 'media-failure' | 'other';
  createdAt: string;
  queued: boolean;
}

export interface RoundState {
  schedule: ScheduleRound;
  attemptTeamId?: TeamId;
  ajeebhaTeamId?: TeamId;
  opponentOpportunityTeamId?: TeamId;
  stealTeamId?: TeamId;
  failedCutTeamId?: TeamId;
  failedAjeebhaTeamId?: TeamId;
  bid?: number;
  value: number;
  revealedClues: number;
  pendingHintNumber?: number;
  nextHintNumber?: number;
  hintLoadStatus: 'idle' | 'loading' | 'ready' | 'fallback';
  hintLockRemaining: number;
  nextAttemptSeconds?: number;
  timerRemaining: number;
  timerElapsed: number;
  ajeebhaWindowRemaining?: number;
  cutTimerRemaining?: number;
  spokenTimerRemaining?: number;
  scoreDelta: Record<TeamId, number>;
  scoreBreakdown: ScoreBreakdown;
  resolution?: 'main' | 'ajeebha' | 'opportunity' | 'none' | 'cut' | 'steal';
  answeredText?: string;
  activeAbilityId?: AbilityId;
  secondChanceUsed?: boolean;
  priorityProtectedHint?: number;
  cutLockedForClue?: number;
  ajeebhaUsed: boolean;
  discardedTargetIds?: string[];
  usedAbilityIds: AbilityId[];
  usedAbilities: UsedAbility[];
  answerFlow?: AnswerFlowState;
  fallbackLog: FallbackLogEntry[];
  questionReports: QuestionReport[];
  mediaPaused?: boolean;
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
  version: 1 | 2 | 3 | 4;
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
  recoveryNotice?: string;
  abilityReselection?: Partial<Record<TeamId, boolean>>;
  metrics: {
    bids: Record<TeamId, number[]>;
    ajeebha: Record<TeamId, number>;
    failedAjeebha: Record<TeamId, number>;
    opportunities: Record<TeamId, number>;
    steals: Record<TeamId, number>;
    correct: Record<TeamId, number>;
    cuts: Record<TeamId, number>;
    failedCuts: Record<TeamId, number>;
    abilities: Record<TeamId, Partial<Record<AbilityId, number>>>;
    hostAdjustments: { teamId: TeamId; delta: number; reason: string }[];
    reports: QuestionReport[];
  };
}

export type ActionPayload =
  | { type: 'BEGIN_ROUND' } | { type: 'REVEAL_CATEGORY' } | { type: 'OPEN_AUCTION' }
  | { type: 'REVEAL_FIRST_CLUE' }
  | { type: 'PLACE_BID'; teamId: TeamId; clues: number } | { type: 'PASS'; teamId: TeamId }
  | { type: 'REQUEST_FIRST_HINT' } | { type: 'REVEAL_EARNED_CLUES' }
  | { type: 'REQUEST_NEXT_HINT' } | { type: 'REVEAL_NEXT_CLUE' } | { type: 'ALLOW_NEXT_HINT' }
  | { type: 'HINT_READY' } | { type: 'HINT_FAILED'; reason?: string } | { type: 'START_ATTEMPT' }
  | { type: 'USE_BACKUP_TARGET'; replacement: ScheduleRound; reason?: string }
  | { type: 'MEDIA_BUFFERING' } | { type: 'MEDIA_PLAYABLE' }
  | { type: 'TICK'; seconds?: number }
  | { type: 'START_SPOKEN_ANSWER' }
  | { type: 'LOCK_FIRST_ANSWER'; timedOut?: boolean }
  | { type: 'LOCK_SECOND_ANSWER'; timedOut?: boolean }
  | { type: 'MARK_ANSWER'; slot: AnswerSlot; correct: boolean }
  | { type: 'CONFIRM_JUDGMENT' }
  | { type: 'REPORT_QUESTION'; reason: QuestionReport['reason'] }
  | { type: 'SELECT_MIGRATION_ABILITY'; teamId: TeamId; abilityId: AbilityId }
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
