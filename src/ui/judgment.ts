import type { MatchState } from '../game/engine';
import type { TeamId } from '../game/schedule';

export type JudgeChoice = TeamId | 'nobody';

type AnswerFlow = NonNullable<MatchState['round']['answerFlow']>;

/**
 * الوصل بين قرار المنظّم الواحد ومصفوفة المحرك.
 *
 * المنظّم يختار **أول فريق قال الإجابة الصحيحة** أو «محد»، وليس صحة إجابة كل فريق.
 * المحرك يحتاج علمين مستقلين: `firstCorrect` لصاحب الدور الأول في تسلسل الإجابة،
 * و`secondCorrect` للثاني. التحويل أدناه هو التعريف الوحيد لهذه العلاقة في الواجهة،
 * ويغطيه `judgment.test.ts` صفًا صفًا. لا تُعِد اشتقاقه من اسم الزر.
 */
export function choiceMarks(choice: JudgeChoice, flow: AnswerFlow): { first: boolean; second: boolean } {
  return { first: choice === flow.firstTeamId, second: choice === flow.secondTeamId };
}

/** يقرأ القرار الحالي من المحرك مباشرة، بلا حالة موازية في الواجهة. */
export function readChoice(flow: AnswerFlow): JudgeChoice | undefined {
  if (flow.firstCorrect === true) return flow.firstTeamId;
  if (flow.secondCorrect === true) return flow.secondTeamId;
  if (flow.firstCorrect === false && flow.secondCorrect === false) return 'nobody';
  return undefined;
}

/**
 * الفرق التي انتهت فرصتها. المحرك يفرض `correct=false` عليها في `MARK_ANSWER`،
 * فاختيارها لا يمنح نقاطًا؛ نعطّل الزر بدل ترك ضغطة بلا أثر.
 */
export function expiredTeams(flow: AnswerFlow): TeamId[] {
  return [
    ...(flow.firstTimedOut ? [flow.firstTeamId] : []),
    ...(flow.secondTimedOut ? [flow.secondTeamId] : []),
  ];
}
