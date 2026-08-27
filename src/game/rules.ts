export type AbilityId = 'riskBonus' | 'secondChance' | 'lockCut' | 'revealNext' | 'replaceTarget';

export interface AbilityRule {
  id: AbilityId;
  label: string;
  timing: string;
}

export interface RulesConfig {
  scoreByBid: Record<1 | 2 | 3 | 4 | 5, number>;
  maxAbilitiesPerTeam: number;
  hintReadingLockSeconds: number;
  ajeebhaAnswerSeconds: number;
  opportunitySeconds: number;
  ajeebhaPenalty: number;
  opportunityRewardReduction: number;
  cutUnlockSeconds: number;
  cutAnswerSeconds: number;
  mainAttemptSeconds: number;
  stealSeconds: number;
  failedCutPenalty: number;
  riskBonusCorrect: number;
  riskBonusWrong: number;
  secondChancePenalty: number;
  revealNextPenalty: number;
}

export const defaultRules: RulesConfig = {
  scoreByBid: { 1: 5, 2: 4, 3: 3, 4: 2, 5: 1 },
  maxAbilitiesPerTeam: 2,
  hintReadingLockSeconds: 2,
  ajeebhaAnswerSeconds: 10,
  opportunitySeconds: 10,
  ajeebhaPenalty: -1,
  opportunityRewardReduction: 1,
  // Compatibility aliases retained for V1/V2 snapshots and transitional UI.
  cutUnlockSeconds: 0,
  cutAnswerSeconds: 10,
  mainAttemptSeconds: 25,
  stealSeconds: 10,
  failedCutPenalty: -1,
  riskBonusCorrect: 2,
  riskBonusWrong: -1,
  secondChancePenalty: 2,
  revealNextPenalty: 1,
};

export const abilityCatalog: Record<AbilityId, AbilityRule> = {
  riskBonus: { id: 'riskBonus', label: 'دبل النقاط', timing: 'بعد ظهور التلميح وقبل إرسال الإجابة' },
  secondChance: { id: 'secondChance', label: 'راجع جوابك', timing: 'بعد أول إجابة خاطئة وقبل فرصة الفريق الآخر' },
  lockCut: { id: 'lockCut', label: 'الأولوية لنا', timing: 'بعد ظهور التلميح وقبل أجيبها!' },
  revealNext: { id: 'revealNext', label: 'تلميح زيادة', timing: 'بعد استنفاد التلميحات المشتراة وقبل الإجابة' },
  replaceTarget: { id: 'replaceTarget', label: 'غيّر الهدف', timing: 'بعد ظهور الفئة وقبل فتح المزاد' },
};

export function scoreForBid(bid: number, rules: RulesConfig = defaultRules): number {
  if (bid !== 1 && bid !== 2 && bid !== 3 && bid !== 4 && bid !== 5) throw new Error('الرهان خارج النطاق.');
  return rules.scoreByBid[bid];
}
