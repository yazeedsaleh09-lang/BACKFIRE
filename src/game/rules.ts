export type SelectableAbilityId = 'riskBonus' | 'lockCut' | 'revealNext' | 'extraTime';
/** `secondChance` and `replaceTarget` are retired; they survive only for legacy-save migration. */
export type AbilityId = SelectableAbilityId | 'secondChance' | 'replaceTarget';

export interface AbilityRule {
  id: SelectableAbilityId;
  label: string;
  timing: string;
}

export interface RulesConfig {
  scoreByBid: Record<1 | 2 | 3 | 4 | 5, number>;
  maxAbilitiesPerTeam: number;
  thinkingSeconds: number;
  ajeebhaDecisionSeconds: number;
  spokenAnswerSeconds: number;
  ajeebhaPenalty: number;
  riskBonusCorrect: number;
  riskBonusWrong: number;
  revealNextPenalty: number;
  hintReadingLockSeconds: number;
  ajeebhaAnswerSeconds: number;
  opportunitySeconds: number;
  opportunityRewardReduction: number;
  cutUnlockSeconds: number;
  cutAnswerSeconds: number;
  mainAttemptSeconds: number;
  stealSeconds: number;
  failedCutPenalty: number;
  secondChancePenalty: number;
  extraTimeSeconds: number;
}

export const defaultRules: RulesConfig = {
  scoreByBid: { 1: 5, 2: 4, 3: 3, 4: 2, 5: 1 },
  maxAbilitiesPerTeam: 2,
  thinkingSeconds: 30,
  ajeebhaDecisionSeconds: 5,
  spokenAnswerSeconds: 10,
  ajeebhaPenalty: -1,
  riskBonusCorrect: 2,
  riskBonusWrong: -1,
  revealNextPenalty: 1,
  hintReadingLockSeconds: 0,
  ajeebhaAnswerSeconds: 10,
  opportunitySeconds: 10,
  opportunityRewardReduction: 0,
  cutUnlockSeconds: 30,
  cutAnswerSeconds: 10,
  mainAttemptSeconds: 30,
  stealSeconds: 10,
  failedCutPenalty: -1,
  secondChancePenalty: 0,
  extraTimeSeconds: 15,
};

export const abilityCatalog: Record<SelectableAbilityId, AbilityRule> = {
  riskBonus: { id: 'riskBonus', label: 'نزيدها +٢', timing: 'قبل تثبيت الإجابة المنطوقة' },
  lockCut: { id: 'lockCut', label: 'الأولوية لنا', timing: 'أثناء التفكير: تلغي نافذة أجيبها! القادمة' },
  revealNext: { id: 'revealNext', label: 'تلميح زيادة', timing: 'بعد انتهاء التلميحات المشتراة وبقاء تلميح آخر' },
  extraTime: { id: 'extraTime', label: 'وقت زيادة', timing: 'أثناء وقت التفكير، مرة واحدة في المباراة' },
};

export function scoreForBid(bid: number, rules: RulesConfig = defaultRules): number {
  if (bid !== 1 && bid !== 2 && bid !== 3 && bid !== 4 && bid !== 5) throw new Error('الرهان خارج النطاق.');
  return rules.scoreByBid[bid];
}
