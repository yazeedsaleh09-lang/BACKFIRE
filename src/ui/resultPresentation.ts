import { arabicNumber } from '../copy';
import type { MatchState } from '../game/engine';
import type { TeamId } from '../game/schedule';

export type ResultKind = 'correct' | 'opportunity' | 'ajeebha' | 'failed-ajeebha' | 'tie' | 'wrong' | 'steal' | 'cut' | 'failed-cut';

export type ResultPresentation = {
  kind: ResultKind;
  title: string;
  teamId?: TeamId;
  delta: number;
  change: string;
  math?: string;
  previousTotal?: number;
  newTotal?: number;
  penaltyTeamId?: TeamId;
  penaltyDelta?: number;
  scoreFloorApplied?: boolean;
};

export function formatSignedDelta(delta: number): string {
  if (delta === 0) return arabicNumber(0);
  return `${delta > 0 ? '+' : '−'}${arabicNumber(Math.abs(delta))}`;
}

function scoreMath(previous: number, delta: number, current: number): string {
  const operator = delta >= 0 ? '+' : '−';
  return `${arabicNumber(previous)} ${operator} ${arabicNumber(Math.abs(delta))} = ${arabicNumber(current)}`;
}

export function createResultPresentation(match: MatchState): ResultPresentation {
  const resolution = match.round.resolution ?? 'none';
  const resolvedTeamId = resolution === 'main'
    ? match.round.attemptTeamId
    : resolution === 'opportunity' || resolution === 'steal'
      ? match.round.opponentOpportunityTeamId ?? match.round.stealTeamId
      : resolution === 'ajeebha' || resolution === 'cut'
        ? match.round.ajeebhaTeamId ?? match.round.failedCutTeamId
        : undefined;
  const negativeTeamId = (['blue', 'amber'] as const).find((id) => match.round.scoreDelta[id] < 0);
  const penaltyTeamId = negativeTeamId ?? (resolution !== 'ajeebha' && resolution !== 'cut' ? match.round.failedAjeebhaTeamId ?? match.round.failedCutTeamId : undefined);
  const penaltyDelta = penaltyTeamId ? match.round.scoreDelta[penaltyTeamId] : undefined;

  if (resolvedTeamId) {
    const delta = match.round.scoreDelta[resolvedTeamId];
    const newTotal = match.teams[resolvedTeamId].score;
    const previousTotal = newTotal - delta;
    const kind: ResultKind = resolution === 'main' ? 'correct' : resolution === 'opportunity' || resolution === 'steal' ? 'opportunity' : 'ajeebha';
    const title = resolution === 'main' ? 'جبتوها!' : resolution === 'opportunity' || resolution === 'steal' ? 'استغلوا الفرصة!' : 'أجيبها! نجحت';
    return {
      kind,
      title,
      teamId: resolvedTeamId,
      delta,
      change: formatSignedDelta(delta),
      math: scoreMath(previousTotal, delta, newTotal),
      previousTotal,
      newTotal,
      penaltyTeamId,
      penaltyDelta,
    };
  }

  if (penaltyTeamId && penaltyDelta !== undefined) {
    const newTotal = match.teams[penaltyTeamId].score;
    const previousTotal = newTotal - penaltyDelta;
    const scoreFloorApplied = penaltyDelta === 0;
    return {
      kind: 'failed-ajeebha',
      title: 'أجيبها! ما ضبطت',
      teamId: penaltyTeamId,
      delta: penaltyDelta,
      change: scoreFloorApplied ? '−١' : formatSignedDelta(penaltyDelta),
      math: scoreFloorApplied ? `${arabicNumber(previousTotal)} ← ${arabicNumber(newTotal)}` : scoreMath(previousTotal, penaltyDelta, newTotal),
      previousTotal,
      newTotal,
      penaltyTeamId,
      penaltyDelta,
      scoreFloorApplied,
    };
  }

  const tied = match.teams.blue.score === match.teams.amber.score;
  return {
    kind: tied ? 'tie' : 'wrong',
    title: tied ? 'الجولة تعادلت' : 'ما جابها أحد',
    delta: 0,
    change: formatSignedDelta(0),
  };
}
