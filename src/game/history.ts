import type { MatchHistory, MatchSnapshot, MatchState } from './types';

export const HISTORY_LIMIT = 100;

function snapshot(state: MatchState): MatchSnapshot {
  return Object.fromEntries(Object.entries(state).filter(([key]) => key !== 'history')) as MatchSnapshot;
}

function restore(snapshotState: MatchSnapshot, history: MatchHistory): MatchState {
  return { ...snapshotState, history };
}

export function pushHistory(previous: MatchState, next: MatchState): MatchState {
  return {
    ...next,
    history: { past: [...previous.history.past, snapshot(previous)].slice(-HISTORY_LIMIT), future: [] },
  };
}

export function undo(state: MatchState): MatchState {
  const previous = state.history.past.at(-1);
  if (!previous) throw new Error('لا يوجد تراجع متاح.');
  return restore(previous, {
    past: state.history.past.slice(0, -1),
    future: [snapshot(state), ...state.history.future].slice(0, HISTORY_LIMIT),
  });
}

export function redo(state: MatchState): MatchState {
  const next = state.history.future[0];
  if (!next) throw new Error('لا توجد إعادة متاحة.');
  return restore(next, {
    past: [...state.history.past, snapshot(state)].slice(-HISTORY_LIMIT),
    future: state.history.future.slice(1),
  });
}
