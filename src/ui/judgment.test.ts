import { describe, expect, it } from 'vitest';
import { createMatch, transition, type MatchState } from '../game/engine';
import type { TeamId } from '../game/schedule';
import { choiceMarks, expiredTeams, readChoice, type JudgeChoice } from './judgment';

const other = (teamId: TeamId): TeamId => teamId === 'blue' ? 'amber' : 'blue';

function readyMatch(bid: 1 | 2 | 3 | 4 | 5 = 3): MatchState {
  let state = createMatch({
    teams: [{ id: 'blue', name: 'أهل الديرة' }, { id: 'amber', name: 'نجوم التحدي' }],
    length: 'quick',
    selections: { blue: ['saudi', 'football', 'general'], amber: ['saudi', 'football', 'general'] },
    abilities: { blue: ['riskBonus', 'lockCut'], amber: ['riskBonus', 'extraTime'] },
    seed: 20260908,
  });
  state = transition(state, { type: 'OPEN_AUCTION' });
  const opener = state.auction.turnTeamId;
  state = transition(state, { type: 'PLACE_BID', teamId: opener, clues: bid });
  state = transition(state, { type: 'PASS', teamId: other(opener) });
  state = transition(state, { type: 'REQUEST_FIRST_HINT' });
  return transition(state, { type: 'HINT_READY' });
}

/** يصل إلى التحكيم بالمسار العادي: صاحب الجولة أولًا ثم الفريق الثاني. */
function normalJudgment(state: MatchState, options: { firstTimedOut?: boolean; secondTimedOut?: boolean } = {}): MatchState {
  let next = transition(state, { type: 'START_SPOKEN_ANSWER' });
  next = transition(next, { type: 'LOCK_FIRST_ANSWER', timedOut: options.firstTimedOut });
  return transition(next, { type: 'LOCK_SECOND_ANSWER', timedOut: options.secondTimedOut });
}

/** يصل إلى التحكيم عبر أجيبها: المتحدي أولًا ثم صاحب الجولة. */
function ajeebhaJudgment(state: MatchState): MatchState {
  const active = state.round.attemptTeamId!;
  let next = transition(state, { type: 'REQUEST_NEXT_HINT' });
  next = transition(next, { type: 'ACTIVATE_AJEEBHA', teamId: other(active) });
  next = transition(next, { type: 'LOCK_FIRST_ANSWER' });
  return transition(next, { type: 'LOCK_SECOND_ANSWER' });
}

/** يطبّق قرار المنظّم الواحد كما تفعل الواجهة بالضبط. */
function decide(state: MatchState, choice: JudgeChoice): MatchState {
  const flow = state.round.answerFlow!;
  const marks = choiceMarks(choice, flow);
  let next = transition(state, { type: 'MARK_ANSWER', slot: 'first', correct: marks.first });
  next = transition(next, { type: 'MARK_ANSWER', slot: 'second', correct: marks.second });
  return transition(next, { type: 'CONFIRM_JUDGMENT' });
}

describe('وصل قرار المنظّم بمصفوفة المحرك', () => {
  it('اختيار صاحب الدور الأول يضع firstCorrect وحده', () => {
    const flow = normalJudgment(readyMatch()).round.answerFlow!;
    expect(choiceMarks(flow.firstTeamId, flow)).toEqual({ first: true, second: false });
  });

  it('اختيار الفريق الثاني يضع secondCorrect وحده', () => {
    const flow = normalJudgment(readyMatch()).round.answerFlow!;
    expect(choiceMarks(flow.secondTeamId, flow)).toEqual({ first: false, second: true });
  });

  it('«محد» ينفي الاثنين، ولا يعني صفرًا للجميع بالضرورة', () => {
    const judged = normalJudgment(readyMatch());
    const flow = judged.round.answerFlow!;
    expect(choiceMarks('nobody', flow)).toEqual({ first: false, second: false });

    const result = decide(judged, 'nobody');
    /* صاحب الجولة يخسر نقطة عند العجز، والثاني لا يتأثر: «محد» ليس صفرًا للجميع. */
    expect(result.round.scoreDelta[flow.firstTeamId]).toBe(-1);
    expect(result.round.scoreDelta[flow.secondTeamId]).toBe(0);
  });

  it('يقرأ القرار المثبَّت من المحرك بلا حالة موازية', () => {
    const judged = normalJudgment(readyMatch());
    const flow = judged.round.answerFlow!;
    expect(readChoice(flow)).toBeUndefined();

    const first = transition(judged, { type: 'MARK_ANSWER', slot: 'first', correct: false });
    const marked = transition(first, { type: 'MARK_ANSWER', slot: 'second', correct: true });
    expect(readChoice(marked.round.answerFlow!)).toBe(flow.secondTeamId);
  });
});

describe('صفوف المصفوفة التي تطلبها المراجعة', () => {
  it('صاحب الجولة صح: يأخذ قيمة الجولة والثاني صفر', () => {
    const judged = normalJudgment(readyMatch(3));
    const flow = judged.round.answerFlow!;
    const result = decide(judged, flow.firstTeamId);
    expect(result.round.scoreDelta[flow.firstTeamId]).toBe(3);
    expect(result.round.scoreDelta[flow.secondTeamId]).toBe(0);
    expect(result.round.resolution).toBe('main');
  });

  it('الفريق الثاني صح: يأخذ القيمة وصاحب الجولة لا يُعاقب', () => {
    const judged = normalJudgment(readyMatch(3));
    const flow = judged.round.answerFlow!;
    const result = decide(judged, flow.secondTeamId);
    expect(result.round.scoreDelta[flow.secondTeamId]).toBe(3);
    expect(result.round.scoreDelta[flow.firstTeamId]).toBe(0);
    expect(result.round.resolution).toBe('opportunity');
  });

  it('تحدٍ خاطئ مع جواب صحيح للفريق الآخر: خصم على المتحدي وقيمة كاملة للآخر', () => {
    const judged = ajeebhaJudgment(readyMatch(3));
    const flow = judged.round.answerFlow!;
    expect(flow.path).toBe('ajeebha');
    const result = decide(judged, flow.secondTeamId);
    expect(result.round.scoreDelta[flow.firstTeamId]).toBe(-1);
    expect(result.round.scoreDelta[flow.secondTeamId]).toBe(3);
    expect(result.round.resolution).toBe('main');
  });

  it('تحدٍ ناجح: المتحدي يأخذ القيمة وصاحب الجولة صفر', () => {
    const judged = ajeebhaJudgment(readyMatch(3));
    const flow = judged.round.answerFlow!;
    const result = decide(judged, flow.firstTeamId);
    expect(result.round.scoreDelta[flow.firstTeamId]).toBe(3);
    expect(result.round.scoreDelta[flow.secondTeamId]).toBe(0);
    expect(result.round.resolution).toBe('ajeebha');
  });

  it('لا أحد صحيح في مسار أجيبها: المتحدي يخسر نقطة وحده', () => {
    const judged = ajeebhaJudgment(readyMatch(3));
    const flow = judged.round.answerFlow!;
    const result = decide(judged, 'nobody');
    expect(result.round.scoreDelta[flow.firstTeamId]).toBe(-1);
    expect(result.round.scoreDelta[flow.secondTeamId]).toBe(0);
    expect(result.round.resolution).toBe('none');
  });
});

describe('انتهاء فرصة فريق', () => {
  it('يبلّغ الواجهة بالفرق المنتهية فرصتها', () => {
    const judged = normalJudgment(readyMatch(3), { firstTimedOut: true });
    const flow = judged.round.answerFlow!;
    expect(expiredTeams(flow)).toEqual([flow.firstTeamId]);
  });

  it('المحرك يرفض احتساب فريق خلص وقته حتى لو اختاره المنظّم', () => {
    const judged = normalJudgment(readyMatch(3), { firstTimedOut: true });
    const flow = judged.round.answerFlow!;
    const result = decide(judged, flow.firstTeamId);
    expect(result.round.scoreDelta[flow.firstTeamId]).toBe(-1);
    expect(result.round.scoreDelta[flow.secondTeamId]).toBe(0);
    expect(result.round.resolution).toBe('none');
  });

  it('انتهاء وقت الفريقين يترك «محد» وحده قرارًا فعّالًا', () => {
    const judged = normalJudgment(readyMatch(3), { firstTimedOut: true, secondTimedOut: true });
    const flow = judged.round.answerFlow!;
    expect(expiredTeams(flow)).toEqual([flow.firstTeamId, flow.secondTeamId]);
    expect(readChoice(flow)).toBe('nobody');
  });
});

describe('نزيدها +٢ داخل الحكم', () => {
  it('تضاعف الربح للصحيح وتخصم عند الخطأ لصاحبها وحده', () => {
    const ready = readyMatch(3);
    const first = ready.round.attemptTeamId!;
    const spoken = transition(ready, { type: 'START_SPOKEN_ANSWER' });
    const armed = transition(spoken, { type: 'USE_ABILITY', teamId: first, abilityId: 'riskBonus' });
    const locked = transition(armed, { type: 'LOCK_FIRST_ANSWER' });
    const judged = transition(locked, { type: 'LOCK_SECOND_ANSWER' });
    const flow = judged.round.answerFlow!;
    expect(flow.riskTeamIds).toContain(first);

    const won = decide(judged, first);
    expect(won.round.scoreDelta[first]).toBe(5);

    const lost = decide(judged, 'nobody');
    expect(lost.round.scoreDelta[first]).toBe(-1);
    expect(lost.round.scoreDelta[other(first)]).toBe(0);
  });
});
