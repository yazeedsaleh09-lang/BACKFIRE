import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { categories, type CategoryId } from '../content';
import type { AbilityId, MatchLength } from '../game/engine';
import { abilityCatalog, type SelectableAbilityId } from '../game/rules';
import type { CategorySelections, TeamId } from '../game/schedule';
import { arabicNumber } from '../copy';
import { AjeebhaWordmark, CategoryPhoto } from './Brand';
import './setup-v2.css';

type TeamDrafts = readonly [{ id: 'blue'; name: string }, { id: 'amber'; name: string }];
type AbilityPair = readonly [AbilityId, AbilityId];
type AbilitySelections = Record<TeamId, AbilityPair>;

export interface SetupDraft { teams: TeamDrafts; length: MatchLength; abilities: AbilitySelections }

const lengthOptions = {
  quick: { label: 'سريعة', rounds: 6, picks: 3, hint: 'جلسة خفيفة' },
  standard: { label: 'وسط', rounds: 8, picks: 4, hint: 'التوازن الأفضل' },
  long: { label: 'طويلة', rounds: 10, picks: 5, hint: 'سهرة كاملة' },
} as const;

const abilityIds = Object.keys(abilityCatalog) as SelectableAbilityId[];
const defaultAbilities: AbilitySelections = {
  blue: ['riskBonus', 'lockCut'],
  amber: ['revealNext', 'replaceTarget'],
};
const abilityCopy: Record<AbilityId, { short: string; detail: string }> = {
  riskBonus: { short: '+٢ إذا صح، −١ إذا غلط', detail: 'استخدموها قبل تثبيت الإجابة لما تكونون واثقين.' },
  secondChance: { short: 'قدرة سابقة', detail: 'لا تظهر ضمن اختيارات المباراة الحالية.' },
  lockCut: { short: 'الأولوية لكم مؤقتًا', detail: 'يحمي التلميح الظاهر من أجيبها! حتى تجيبوا أو تطلبوا التلميح التالي.' },
  revealNext: { short: 'بعد التلميحات المشتراة فقط', detail: 'يكشف تلميحًا واحدًا إضافيًا إن بقي تلميح، ويخفض قيمة الجولة نقطة واحدة.' },
  replaceTarget: { short: 'غيّر الهدف قبل المزاد', detail: 'يستبدل الهدف بآخر غير مستخدم من الفئة والصعوبة نفسها قبل فتح المزاد.' },
};

const abilityLabels: Record<AbilityId, string> = {
  riskBonus: 'دبل النقاط',
  secondChance: 'قدرة سابقة',
  lockCut: 'الأولوية لنا',
  revealNext: 'تلميح زيادة',
  replaceTarget: 'غيّر الهدف',
};
const abilityLabel = (id: AbilityId) => abilityLabels[id] ?? (id in abilityCatalog ? abilityCatalog[id as SelectableAbilityId].label : id);

function sanitizeName(value: string): string { return value.replace(/[<>\p{Cc}]/gu, '').replace(/\s+/g, ' ').slice(0, 18); }
function teamName(teams: TeamDrafts, id: TeamId): string { return teams.find((team) => team.id === id)?.name ?? ''; }

function AbilityChip({ id }: { id: AbilityId }) {
  return <span className={`ability-chip ability-${id}`}>{abilityLabel(id)}</span>;
}

export function TeamSetup({ onContinue }: { onContinue: (draft: SetupDraft) => void }) {
  const navigate = useNavigate();
  const [blue, setBlue] = useState('الصقور');
  const [amber, setAmber] = useState('النشامى');
  const [length, setLength] = useState<MatchLength>('standard');
  const [abilities, setAbilities] = useState<AbilitySelections>(defaultAbilities);
  const [abilityTeam, setAbilityTeam] = useState<TeamId>('blue');
  const [abilitySlot, setAbilitySlot] = useState<0 | 1>(0);
  const teams: TeamDrafts = [{ id: 'blue', name: sanitizeName(blue) }, { id: 'amber', name: sanitizeName(amber) }];
  const cleanBlue = sanitizeName(blue);
  const cleanAmber = sanitizeName(amber);
  const valid = cleanBlue.length >= 2 && cleanAmber.length >= 2 && cleanBlue !== cleanAmber && abilities.blue.length === 2 && abilities.amber.length === 2;
  const activeAbility = abilities[abilityTeam][abilitySlot];

  const chooseAbility = (id: AbilityId) => {
    const selectedIndex = abilities[abilityTeam].indexOf(id);
    if (selectedIndex >= 0) {
      setAbilitySlot(selectedIndex as 0 | 1);
      return;
    }
    setAbilities((current) => {
      const next = [...current[abilityTeam]] as [AbilityId, AbilityId];
      next[abilitySlot] = id;
      return { ...current, [abilityTeam]: next };
    });
    setAbilitySlot(abilitySlot === 0 ? 1 : 0);
  };

  return <main className="setup-shell setup-v2">
    <header className="setup-header setup-v2-header"><AjeebhaWordmark compact /><span>تجهيز سريع · أقل من دقيقة</span></header>
    <nav className="setup-progress" aria-label="خطوات تجهيز المباراة">
      <span className="active"><b>١</b> الفرق</span>
      <span><b>٢</b> المدة</span>
      <span><b>٣</b> القدرات</span>
    </nav>
    <section className="setup-v2-grid" aria-label="تجهيز المباراة">
      <div className="setup-v2-intro"><p className="setup-kicker">جهزوا المجلس</p><h1>ابدأوها بسرعة</h1><p>اسمين، مدة، وقدرتين لكل فريق. الإعدادات الثقيلة تبقى خارج الطريق.</p></div>

      <section className="setup-v2-card team-card" aria-labelledby="team-setup-title">
        <h2 id="team-setup-title">الفرق</h2>
        <div className="team-fields">
          <label className="team-field blue"><span>الفريق الأول · أزرق</span><input name="blue-team-name" autoComplete="off" value={blue} onChange={(event) => setBlue(sanitizeName(event.target.value))} maxLength={18} /></label>
          <label className="team-field amber"><span>الفريق الثاني · كهرماني</span><input name="amber-team-name" autoComplete="off" value={amber} onChange={(event) => setAmber(sanitizeName(event.target.value))} maxLength={18} /></label>
        </div>
      </section>

      <div className="setup-v2-card length-picker setup-v2-length" role="radiogroup" aria-labelledby="match-length-title">
        <h2 id="match-length-title">كم تبون المباراة؟</h2>
        {Object.entries(lengthOptions).map(([id, option]) => <label key={id} className={length === id ? 'selected' : ''}><input type="radio" name="length" checked={length === id} onChange={() => setLength(id as MatchLength)} /><b>{option.label}</b><span>{arabicNumber(option.rounds)} جولات · {arabicNumber(option.picks)} فئات لكل فريق</span><small>{option.hint}</small></label>)}
      </div>

      <section className="setup-v2-card rules-preview" aria-labelledby="rules-preview-title">
        <h2 id="rules-preview-title">الفكرة في ٢٠ ثانية</h2>
        <ol>
          <li>أصعب تلميح يظهر أولًا.</li>
          <li>الفريقان يزايدان على أقل عدد تلميحات.</li>
          <li>الأقل تلميحات يعني نقاط أكثر.</li>
          <li>أجيبها! والقدرات تغيّر القرار، مو اللعبة.</li>
        </ol>
      </section>

      <section className="setup-v2-card ability-draft" aria-labelledby="ability-draft-title">
        <div className="ability-draft-heading"><div><h2 id="ability-draft-title">قدرات تكتيكية</h2><p>اختاروا قدرتين فقط لكل فريق. تظهر داخل المباراة وقت ما تصير قانونية.</p></div><div className="ability-team-toggle" role="group" aria-label="اختيار فريق القدرات">
          {(['blue', 'amber'] as const).map((id) => <button key={id} type="button" className={abilityTeam === id ? `active ${id}` : id} onClick={() => { setAbilityTeam(id); setAbilitySlot(0); }}>{teamName(teams, id)}</button>)}
        </div></div>

        <div className="ability-slots" role="group" aria-label={`قدرات ${teamName(teams, abilityTeam)}`}>
          {abilities[abilityTeam].map((id, index) => <button key={`${abilityTeam}-${index}`} type="button" className={abilitySlot === index ? 'active' : ''} onClick={() => setAbilitySlot(index as 0 | 1)} aria-label={`الخانة ${arabicNumber(index + 1)}: ${abilityLabel(id)}`}>
            <small>الخانة {arabicNumber(index + 1)}</small><AbilityChip id={id} />
          </button>)}
        </div>

        <fieldset className="ability-picker"><legend>غيّر الخانة النشطة</legend>{abilityIds.map((id) => {
          const selected = abilities[abilityTeam].includes(id);
          return <button key={id} type="button" className={selected ? 'selected' : ''} aria-pressed={selected} onClick={() => chooseAbility(id)}>
            <b>{abilityLabel(id)}</b><span>{abilityCopy[id].short}</span>
          </button>;
        })}</fieldset>

        <details className="ability-detail">
          <summary>{abilityLabel(activeAbility)} · {activeAbility in abilityCatalog ? abilityCatalog[activeAbility as SelectableAbilityId].timing : 'غير متاحة'}</summary>
          <p>{abilityCopy[activeAbility].detail}</p>
        </details>
      </section>

      {!valid && <p className="form-error setup-v2-error" role="alert">كل فريق يحتاج اسم مختلف وقدرتين مختارتين.</p>}
      <button className="button primary setup-v2-start" disabled={!valid} onClick={() => { onContinue({ teams, length, abilities }); navigate('/categories'); }}>اختاروا فئاتكم</button>
    </section>
  </main>;
}

export function CategorySetup({ draft, onStart, recentCategoryIds = [] }: { draft: SetupDraft; onStart: (selections: CategorySelections, abilities: AbilitySelections) => void; recentCategoryIds?: readonly CategoryId[] }) {
  const navigate = useNavigate();
  const picks = lengthOptions[draft.length].picks;
  const [selections, setSelections] = useState<Record<TeamId, CategoryId[]>>({ blue: [], amber: [] });
  const [lastSelected, setLastSelected] = useState<{ categoryId: CategoryId; teamId: TeamId }>();
  const totalSelected = selections.blue.length + selections.amber.length;
  const currentTeam: TeamId = totalSelected % 2 === 0 ? 'blue' : 'amber';
  const complete = selections.blue.length === picks && selections.amber.length === picks;
  const recentSet = useMemo(() => new Set(recentCategoryIds), [recentCategoryIds]);
  const categoryCounts = useMemo(() => Object.fromEntries(categories.map((category) => [category.id, Number(selections.blue.includes(category.id)) + Number(selections.amber.includes(category.id))])), [selections]);

  const select = (categoryId: CategoryId) => {
    if (selections[currentTeam].includes(categoryId) || selections[currentTeam].length >= picks) return;
    setLastSelected({ categoryId, teamId: currentTeam });
    setSelections((current) => ({ ...current, [currentTeam]: [...current[currentTeam], categoryId] }));
  };
  return <main className="category-page category-v2">
    <header className="category-header"><AjeebhaWordmark compact /><div><span>اختيار الفئات</span><b>{arabicNumber(totalSelected)} من {arabicNumber(picks * 2)}</b></div><button className="text-button" onClick={() => navigate('/setup')}>رجوع</button></header>
    <section className="category-studio">
      <aside className={`pick-director ${currentTeam}`} data-testid="category-turn">
        <span>{complete ? 'اكتملت الاختيارات' : 'الدور الآن'}</span>
        <h1>{complete ? 'جاهزين' : teamName(draft.teams, currentTeam)}</h1>
        <p>{complete ? <><b>{arabicNumber(picks)}</b> فئات لكل فريق</> : <>الاختيار <b>{arabicNumber(selections[currentTeam].length + 1)}</b> من {arabicNumber(picks)}</>}</p>
        <div className="team-pick-score"><span className="blue"><i />{draft.teams[0].name}<b>{arabicNumber(selections.blue.length)}/{arabicNumber(picks)}</b></span><span className="amber"><i />{draft.teams[1].name}<b>{arabicNumber(selections.amber.length)}/{arabicNumber(picks)}</b></span></div>
        <div className="category-ability-rail" aria-label="قدرات الفرق المختارة">
          {(['blue', 'amber'] as const).map((id) => <section key={id} className={id}><small>{teamName(draft.teams, id)}</small><div>{draft.abilities[id].map((abilityId) => <AbilityChip key={abilityId} id={abilityId} />)}</div></section>)}
        </div>
        {complete ? <button className="button primary start-match" onClick={() => { onStart(selections, draft.abilities); navigate('/match'); }}>جهزت الفئات — ابدأوا</button> : <small>نفس الفئة مسموحة للفريقين، والتكرار القريب يظهر كتنبيه فقط.</small>}
      </aside>
      <div className="category-market"><div className="market-heading"><div><h2>اختاروا عالم الجولة</h2><span>كل غلاف يخبي ٢٥ تلميحًا متدرجًا.</span></div><p>الدور يتبدل تلقائيًا بين الفريقين.</p></div>
        <div className="category-grid">{categories.map((category) => {
          const bluePicked = selections.blue.includes(category.id);
          const amberPicked = selections.amber.includes(category.id);
          const owned = selections[currentTeam].includes(category.id);
          const recent = recentSet.has(category.id);
          const state = bluePicked && amberPicked ? 'picked-both' : bluePicked ? 'picked-blue' : amberPicked ? 'picked-amber' : '';
          const justSelected = lastSelected?.categoryId === category.id ? `just-selected just-${lastSelected.teamId}` : '';
          const availability = categoryCounts[category.id] === 2 ? 'اختارها الفريقان' : owned ? 'اختياركم' : categoryCounts[category.id] === 1 ? 'مختارة للخصم ومتاحة لكم' : 'متاحة';
          return <button key={category.id} data-category={category.id} className={`category-cover ${state} ${owned ? 'owned' : ''} ${recent ? 'recent-category' : ''} ${justSelected}`} disabled={owned || complete} onClick={() => select(category.id)} aria-label={`${category.name} — ${availability}${recent ? ' — ظهرت قريبًا' : ''}`}>
            <CategoryPhoto id={category.id} />
            <span className="cover-index">{arabicNumber(categories.indexOf(category) + 1).padStart(2, '٠')}</span>
            <b>{category.name}</b>
            <small>{recent && !owned ? 'ظهرت قريبًا · ' : ''}{availability}</small>
            {(bluePicked || amberPicked) && <span className="owner-flags" aria-label="الفرق التي اختارت الفئة">{bluePicked && <i className="blue">{draft.teams[0].name}</i>}{amberPicked && <i className="amber">{draft.teams[1].name}</i>}</span>}
          </button>;
        })}</div>
      </div>
    </section>
  </main>;
}
