import type { CategoryId } from '../content';
import type { MatchLength } from '../game/engine';
import type { SelectableAbilityId } from '../game/rules';
import type { TeamId } from '../game/schedule';
import { t } from '../copy';
import type { IconName } from './Brand';

export interface SetupDraft {
  team1: string;
  team2: string;
  length: MatchLength;
  /** الفئات مشتركة بين الفريقين؛ عددها = عدد الجولات ÷ ٢ حسب إعداد المحرك. */
  categories: CategoryId[];
  abilities: Record<TeamId, SelectableAbilityId[]>;
}

export const lengthOptions = {
  quick: { rounds: 6, picks: 3 },
  standard: { rounds: 8, picks: 4 },
  long: { rounds: 10, picks: 5 },
} as const;

export const emptyDraft: SetupDraft = {
  team1: '',
  team2: '',
  length: 'quick',
  categories: [],
  abilities: { blue: [], amber: [] },
};

/** ترتيب عرض الفئات في categories-locked.png (يمين ← يسار، صف صف)؛ لا يغيّر ترتيب بنك المحتوى. */
export const categoryDisplayOrder: readonly CategoryId[] = ['saudi', 'football', 'screen', 'games', 'anime', 'brands', 'food', 'general', 'islamic'];

/** ترتيب البطاقات في شاشة 04: الأولوية، نزيدها، وقت زيادة، تلميح زيادة. */
export const abilityOrder: readonly SelectableAbilityId[] = ['lockCut', 'riskBonus', 'extraTime', 'revealNext'];

export const abilityMeta: Record<SelectableAbilityId, { label: string; detail: string; icon: IconName }> = {
  riskBonus: { label: t.abilities.boost, detail: t.abilities.boostDetail, icon: 'plusTwo' },
  lockCut: { label: t.abilities.priority, detail: t.abilities.priorityDetail, icon: 'forward' },
  revealNext: { label: t.abilities.hint, detail: t.abilities.hintDetail, icon: 'bulb' },
  extraTime: { label: t.abilities.time, detail: t.abilities.timeDetail, icon: 'stopwatch' },
};

/** يُبقي اسم الفريق كما كتبه المستخدم مع إزالة المحارف الخطرة فقط. */
export function sanitizeName(value: string): string {
  return value.replace(/[<>\p{Cc}]/gu, '').replace(/\s+/g, ' ').slice(0, 40);
}

export function draftTeamName(draft: SetupDraft, id: TeamId): string {
  return (id === 'blue' ? draft.team1 : draft.team2).trim();
}
