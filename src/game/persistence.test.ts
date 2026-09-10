import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMatch, transition, type MatchState } from './engine';
import {
  clearSavedMatch, exportQuestionReports, loadQuestionReports, loadRecentTargets, loadSavedMatch,
  persistQuestionReports, rememberTargets, resetRecentTargets, saveMatch,
} from './persistence';

const input = {
  teams: [{ id: 'blue' as const, name: 'الأزرق' }, { id: 'amber' as const, name: 'الكهرماني' }] as const,
  length: 'quick' as const,
  selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] } as const,
  abilities: { blue: ['riskBonus', 'lockCut'], amber: ['extraTime', 'revealNext'] } as const,
  seed: 20,
};

function activeMatch(): MatchState {
  let match = createMatch(input);
  match = transition(match, { type: 'OPEN_AUCTION' });
  const opener = match.auction.turnTeamId;
  match = transition(match, { type: 'PLACE_BID', teamId: opener, clues: 3 });
  match = transition(match, { type: 'PASS', teamId: opener === 'blue' ? 'amber' : 'blue' });
  match = transition(match, { type: 'REQUEST_FIRST_HINT' });
  return transition(match, { type: 'HINT_READY' });
}

describe('V4 persistence and recovery', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips V4 active states paused with all new state intact', () => {
    let match = transition(activeMatch(), { type: 'REQUEST_NEXT_HINT' });
    const challenger = match.round.attemptTeamId === 'blue' ? 'amber' : 'blue';
    match = transition(match, { type: 'ACTIVATE_AJEEBHA', teamId: challenger });
    match = transition(match, { type: 'LOCK_FIRST_ANSWER' });
    saveMatch(match);
    const restored = loadSavedMatch();
    expect(restored).toMatchObject({ version: 4, phase: 'paused', phaseBeforePause: 'spokenAnswerSecond' });
    expect(restored?.round.answerFlow).toMatchObject({ path: 'ajeebha', firstLocked: true, secondLocked: false });
    expect(restored?.round.fallbackLog).toEqual([]);
  });

  it('preserves a safe round intro without adding a pause', () => {
    saveMatch(createMatch(input));
    expect(loadSavedMatch()).toMatchObject({ version: 4, phase: 'roundIntro' });
    expect(localStorage.getItem('ajeebha.match.v4')).not.toBeNull();
  });

  it('migrates an unsafe V3 mid-round save to an explicit recovery boundary', () => {
    const current = activeMatch();
    localStorage.setItem('ajeebha.match.v3', JSON.stringify({ ...current, version: 3, phase: 'mainAttempt' }));
    const restored = loadSavedMatch();
    expect(restored).toMatchObject({ version: 4, phase: 'paused', phaseBeforePause: 'roundIntro' });
    expect(restored?.recoveryNotice).toMatch(/منتصف الجولة/);
    expect(restored?.round.answerFlow).toBeUndefined();
  });

  it('removes retired ability selections and requires a visible replacement choice', () => {
    const current = createMatch(input);
    const legacy = {
      ...current,
      version: 3,
      teams: {
        ...current.teams,
        amber: {
          ...current.teams.amber,
          abilities: {
            secondChance: { id: 'secondChance', label: 'قدرة قديمة', available: true, used: false },
            revealNext: current.teams.amber.abilities.revealNext,
          },
        },
      },
    };
    localStorage.setItem('ajeebha.match.v3', JSON.stringify(legacy));
    let restored = loadSavedMatch()!;
    expect(restored.teams.amber.abilities).not.toHaveProperty('secondChance');
    expect(restored).toMatchObject({ phase: 'paused', abilityReselection: { amber: true } });
    restored = transition(restored, { type: 'SELECT_MIGRATION_ABILITY', teamId: 'amber', abilityId: 'lockCut' });
    expect(restored.teams.amber.abilities.lockCut).toMatchObject({ available: true, used: false });
  });

  it('clears only match save keys and leaves preferences intact', () => {
    localStorage.setItem('ajeebha.audio.v1', 'keep');
    saveMatch(createMatch(input));
    clearSavedMatch();
    expect(loadSavedMatch()).toBeNull();
    expect(localStorage.getItem('ajeebha.audio.v1')).toBe('keep');
  });

  it('rejects corrupt and structurally invalid saves without throwing', () => {
    localStorage.setItem('ajeebha.match.v4', '{bad');
    localStorage.setItem('ajeebha.match.v3', JSON.stringify({ version: 3, id: 'broken' }));
    expect(loadSavedMatch()).toBeNull();
  });

  it('recovers an older valid key after a corrupt current key', () => {
    const legacy = createMatch(input);
    localStorage.setItem('ajeebha.match.v4', '{bad');
    localStorage.setItem('ajeebha.match.v3', JSON.stringify({ ...legacy, version: 3 }));
    expect(loadSavedMatch()?.id).toBe(legacy.id);
    expect(localStorage.getItem('ajeebha.match.v4')).toBeNull();
  });

  it.each([
    ['matchReady', 'roundIntro'],
    ['categoryReveal', 'roundIntro'],
    ['preAuction', 'roundIntro'],
    ['firstClue', 'roundIntro'],
    ['hintReadingLock', 'paused'],
    ['clueReveal', 'paused'],
    ['cutAttempt', 'paused'],
    ['steal', 'paused'],
  ] as const)('migrates legacy %s saves to the V4 recovery boundary', (phase, expectedPhase) => {
    const current = activeMatch();
    localStorage.setItem('ajeebha.match.v3', JSON.stringify({
      ...current,
      version: 3,
      phase,
      phaseBeforePause: phase,
      hostReview: { previousPhase: phase, verdict: 'review', subject: 'main', teamId: 'blue' },
      round: {
        ...current.round,
        schedule: {
          ...current.round.schedule,
          categoryId: current.round.schedule.categoryId === 'anime' ? 'childhood' : current.round.schedule.categoryId,
        },
        revealedClues: 2,
        scoreBreakdown: { ...current.round.scoreBreakdown, cutPenalty: -1 },
      },
    }));
    const restored = loadSavedMatch();
    expect(restored?.version).toBe(4);
    expect(restored?.phase).toBe(expectedPhase);
    expect(restored?.round.pendingHintNumber).toBeUndefined();
    expect(restored?.round.mediaPaused).toBe(false);
  });

  it('migrates legacy target ids, selections, metrics, and ability history', () => {
    const current = activeMatch();
    const legacy = {
      ...current,
      version: 2,
      selections: undefined,
      excludedTargetIds: ['childhood-pokemon'],
      phase: 'cutAttempt',
      round: {
        ...current.round,
        schedule: { ...current.round.schedule, categoryId: 'childhood', targetId: 'childhood-pokemon', difficulty: undefined },
        discardedTargetIds: ['childhood-pokemon'],
        failedCutTeamId: 'amber',
        stealTeamId: 'blue',
        cutLockedForClue: 1,
        usedAbilityIds: ['lockCut'],
        scoreBreakdown: undefined,
      },
      schedule: current.schedule.map((round, index) => index === 0
        ? { ...round, categoryId: 'childhood', targetId: 'childhood-pokemon', difficulty: undefined }
        : round),
      metrics: {
        bids: { blue: [3, 'bad'], amber: [2] },
        cuts: { blue: 1, amber: 2 },
        failedCuts: { blue: 0, amber: 1 },
        steals: { blue: 4, amber: 0 },
        correct: { blue: 1, amber: Number.NaN },
        abilities: { blue: { lockCut: 1, secondChance: 9 }, amber: { revealNext: 2 } },
        hostAdjustments: [{ teamId: 'blue', delta: 1, reason: 'legacy' }],
        reports: [{ id: 'r', targetId: 'anime-pokemon' }],
      },
    };
    localStorage.setItem('ajeebha.match.v2', JSON.stringify(legacy));
    const restored = loadSavedMatch()!;
    expect(restored.round.schedule.targetId).toBe('anime-pokemon');
    expect(restored.selections.blue.length).toBeGreaterThan(0);
    expect(restored.excludedTargetIds).toContain('anime-pokemon');
    expect(restored.round.ajeebhaTeamId).toBe('amber');
    expect(restored.round.opponentOpportunityTeamId).toBe('blue');
    expect(restored.round.priorityProtectedHint).toBe(1);
    expect(restored.metrics.bids.blue).toEqual([3]);
    expect(restored.metrics.ajeebha.amber).toBe(2);
    expect(restored.metrics.opportunities.blue).toBe(4);
    expect(restored.metrics.abilities.blue).toEqual({ lockCut: 1 });
    expect(restored.metrics.hostAdjustments).toHaveLength(1);
    expect(restored.metrics.reports).toHaveLength(1);
  });

  /* الحالة P0: إعادة التحميل أثناء تحميل التلميح كانت تمسح pendingHintNumber فيرمي HINT_READY
     «ترتيب التلميحات غير صالح». كل صف أدناه يعيد التحميل عبر saveMatch/loadSavedMatch الحقيقيين. */
  describe('reload recovery keeps the round playable and idempotent', () => {
    const other = (teamId: 'blue' | 'amber') => teamId === 'blue' ? 'amber' : 'blue';
    const resume = (saved: MatchState | null): MatchState => {
      expect(saved).not.toBeNull();
      return saved!.phase === 'paused' ? transition(saved!, { type: 'RESUME' }) : saved!;
    };
    const loadingFirst = (): MatchState => {
      let match = createMatch(input);
      match = transition(match, { type: 'OPEN_AUCTION' });
      const opener = match.auction.turnTeamId;
      match = transition(match, { type: 'PLACE_BID', teamId: opener, clues: 3 });
      match = transition(match, { type: 'PASS', teamId: other(opener) });
      return transition(match, { type: 'REQUEST_FIRST_HINT' });
    };

    it('reload during the first hint loading resumes and HINT_READY reveals hint 1', () => {
      const loading = loadingFirst();
      expect(loading).toMatchObject({ phase: 'hintLoading', round: { pendingHintNumber: 1, revealedClues: 0 } });
      saveMatch(loading);
      const restored = loadSavedMatch();
      expect(restored).toMatchObject({ phase: 'paused', phaseBeforePause: 'hintLoading', round: { pendingHintNumber: 1, hintLoadStatus: 'loading' } });
      const ready = transition(resume(restored), { type: 'HINT_READY' });
      expect(ready).toMatchObject({ phase: 'mainAttempt', round: { revealedClues: 1, pendingHintNumber: undefined, timerRemaining: 30 } });
    });

    it('reload during a later hint loading keeps the pending number', () => {
      let match = transition(loadingFirst(), { type: 'HINT_READY' });
      match = transition(match, { type: 'REQUEST_NEXT_HINT' });
      expect(match.phase).toBe('ajeebhaWindow');
      match = transition(match, { type: 'ALLOW_NEXT_HINT' });
      expect(match).toMatchObject({ phase: 'hintLoading', round: { pendingHintNumber: 2, revealedClues: 1 } });
      saveMatch(match);
      const ready = transition(resume(loadSavedMatch()), { type: 'HINT_READY' });
      expect(ready).toMatchObject({ phase: 'mainAttempt', round: { revealedClues: 2 } });
    });

    it('reload during media fallback still allows the text fallback (HINT_FAILED)', () => {
      saveMatch(loadingFirst());
      const failed = transition(resume(loadSavedMatch()), { type: 'HINT_FAILED', reason: 'media-error' });
      expect(failed).toMatchObject({ phase: 'mainAttempt', round: { revealedClues: 1, hintLoadStatus: 'fallback' } });
      expect(failed.round.fallbackLog).toHaveLength(1);
      expect(failed.round.fallbackLog[0]).toMatchObject({ hintPosition: 1, reason: 'media-error' });
    });

    it('repairs a corrupt pending hint number instead of clearing it', () => {
      const loading = loadingFirst();
      saveMatch({ ...loading, round: { ...loading.round, pendingHintNumber: 4 } });
      const restored = loadSavedMatch();
      expect(restored?.round.pendingHintNumber).toBe(1);
      expect(transition(resume(restored), { type: 'HINT_READY' }).phase).toBe('mainAttempt');
    });

    it('treats a hintLoading save with five revealed clues as a corrupt boundary instead of throwing', () => {
      const loading = loadingFirst();
      saveMatch({ ...loading, round: { ...loading.round, revealedClues: 5, pendingHintNumber: 6 } });
      const restored = loadSavedMatch();
      expect(restored).toMatchObject({ phase: 'paused', phaseBeforePause: 'roundIntro', round: { pendingHintNumber: undefined } });
      expect(restored?.recoveryNotice).toMatch(/منتصف الجولة/);
    });

    it('reload during thinking keeps the remaining time and ticks once per second', () => {
      let match = transition(loadingFirst(), { type: 'HINT_READY' });
      match = transition(match, { type: 'TICK', seconds: 13 });
      expect(match.round.timerRemaining).toBe(17);
      saveMatch(match);
      const resumed = resume(loadSavedMatch());
      expect(resumed).toMatchObject({ phase: 'mainAttempt', round: { timerRemaining: 17, pendingHintNumber: undefined } });
      expect(transition(resumed, { type: 'TICK' }).round.timerRemaining).toBe(16);
    });

    it('reload during judgment scores exactly once after resume', () => {
      let match = transition(loadingFirst(), { type: 'HINT_READY' });
      match = transition(match, { type: 'START_SPOKEN_ANSWER' });
      match = transition(match, { type: 'LOCK_FIRST_ANSWER' });
      match = transition(match, { type: 'LOCK_SECOND_ANSWER' });
      saveMatch(match);
      const resumed = resume(loadSavedMatch());
      expect(resumed).toMatchObject({ phase: 'hostJudgment', round: { answerFlow: { firstLocked: true, secondLocked: true } } });
      const first = resumed.round.answerFlow!.firstTeamId;
      let judged = transition(resumed, { type: 'MARK_ANSWER', slot: 'first', correct: true });
      judged = transition(judged, { type: 'MARK_ANSWER', slot: 'second', correct: false });
      judged = transition(judged, { type: 'CONFIRM_JUDGMENT' });
      expect(judged.teams[first].score).toBe(3);
      expect(() => transition(judged, { type: 'CONFIRM_JUDGMENT' })).toThrow();
      expect(judged.teams[first].score).toBe(3);
    });

    it('reload during the result restores the same totals without re-applying them', () => {
      let match = transition(loadingFirst(), { type: 'HINT_READY' });
      match = transition(match, { type: 'START_SPOKEN_ANSWER' });
      match = transition(match, { type: 'LOCK_FIRST_ANSWER' });
      match = transition(match, { type: 'LOCK_SECOND_ANSWER' });
      const first = match.round.answerFlow!.firstTeamId;
      match = transition(match, { type: 'MARK_ANSWER', slot: 'first', correct: true });
      match = transition(match, { type: 'MARK_ANSWER', slot: 'second', correct: false });
      match = transition(match, { type: 'CONFIRM_JUDGMENT' });
      saveMatch(match);
      const restored = loadSavedMatch()!;
      expect(restored.phase).toBe('roundResult');
      expect(restored.teams[first].score).toBe(3);
      expect(restored.round.scoreDelta[first]).toBe(3);
      expect(() => transition(restored, { type: 'CONFIRM_JUDGMENT' })).toThrow();
      expect(transition(restored, { type: 'NEXT_ROUND' })).toMatchObject({ phase: 'roundIntro', roundIndex: 1 });
    });
  });

  it('drops persisted undo snapshots during recovery', () => {
    const match = transition(createMatch(input), { type: 'OPEN_AUCTION' });
    expect(match.history.past.length).toBeGreaterThan(0);
    saveMatch(match);
    expect(loadSavedMatch()?.history).toEqual({ past: [], future: [] });
  });

  it('survives denied storage', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(() => saveMatch(createMatch(input))).not.toThrow();
    expect(() => rememberTargets(['one'])).not.toThrow();
    spy.mockRestore();
  });

  it('survives denied reads, removals, and report writes', () => {
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(loadSavedMatch()).toBeNull();
    expect(loadRecentTargets()).toEqual([]);
    expect(loadQuestionReports()).toEqual([]);
    getSpy.mockRestore();

    const removeSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(() => clearSavedMatch()).not.toThrow();
    expect(() => resetRecentTargets()).not.toThrow();
    removeSpy.mockRestore();

    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    const report = transition(activeMatch(), { type: 'REPORT_QUESTION', reason: 'other' }).metrics.reports[0];
    expect(() => persistQuestionReports([report])).not.toThrow();
    setSpy.mockRestore();
  });

  it('deduplicates, bounds, and resets recent targets', () => {
    rememberTargets(['same', 'same', ...Array.from({ length: 95 }, (_, index) => `target-${index}`)]);
    expect(loadRecentTargets()).toHaveLength(90);
    expect(new Set(loadRecentTargets()).size).toBe(90);
    resetRecentTargets();
    expect(loadRecentTargets()).toEqual([]);
  });

  it('migrates legacy Childhood recent ids', () => {
    localStorage.setItem('ajeebha.recent.v1', JSON.stringify(['childhood-pokemon']));
    expect(loadRecentTargets()).toEqual(['anime-pokemon']);
  });

  it('ignores malformed recent targets and report queues', () => {
    localStorage.setItem('ajeebha.recent.v1', JSON.stringify({ nope: true }));
    expect(loadRecentTargets()).toEqual([]);
    localStorage.setItem('ajeebha.question-reports.v1', JSON.stringify([{ id: 'ok', targetId: 't' }, { id: 7 }, null]));
    expect(loadQuestionReports()).toEqual([{ id: 'ok', targetId: 't' }]);
    localStorage.setItem('ajeebha.question-reports.v1', JSON.stringify({ nope: true }));
    expect(loadQuestionReports()).toEqual([]);
  });

  it('persists and exports privacy-safe offline question reports', () => {
    const report = transition(activeMatch(), { type: 'REPORT_QUESTION', reason: 'factual-error' }).metrics.reports[0];
    persistQuestionReports([report, report]);
    expect(loadQuestionReports()).toHaveLength(1);
    const exported = JSON.parse(exportQuestionReports());
    expect(exported.reports[0]).toMatchObject({ targetId: report.targetId, reason: 'factual-error' });
    expect(JSON.stringify(exported)).not.toContain('الأزرق');
  });
});
