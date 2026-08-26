import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { categories, type CategoryId } from '../content';
import type { MatchLength } from '../game/engine';
import type { CategorySelections, TeamId } from '../game/schedule';
import { arabicNumber } from '../copy';

export interface SetupDraft { teams: readonly [{ id: 'blue'; name: string }, { id: 'amber'; name: string }]; length: MatchLength }
const lengthOptions = { quick: { label: 'سريعة', rounds: 6, picks: 3 }, standard: { label: 'وسط', rounds: 8, picks: 4 }, long: { label: 'طويلة', rounds: 10, picks: 5 } } as const;

function sanitizeName(value: string): string { return value.replace(/[<>\p{Cc}]/gu, '').replace(/\s+/g, ' ').slice(0, 18); }

export function TeamSetup({ onContinue }: { onContinue: (draft: SetupDraft) => void }) {
  const navigate = useNavigate();
  const [blue, setBlue] = useState('الصقور');
  const [amber, setAmber] = useState('النشامى');
  const [length, setLength] = useState<MatchLength>('standard');
  const valid = sanitizeName(blue).length >= 2 && sanitizeName(amber).length >= 2 && sanitizeName(blue) !== sanitizeName(amber);
  return <main className="setup-shell"><header className="setup-header"><span className="brand">أجيبها</span><span>١ من ٢</span></header><section className="setup-panel">
    <div><p className="setup-kicker">جهزوا المجلس</p><h1>سمّوا فرقكم</h1><p>اسم واضح وقصير يبان من آخر الغرفة.</p></div>
    <div className="team-fields">
      <label className="team-field blue"><span>الفريق الأول · أزرق</span><input value={blue} onChange={(event) => setBlue(sanitizeName(event.target.value))} maxLength={18} autoFocus /></label>
      <label className="team-field amber"><span>الفريق الثاني · كهرماني</span><input value={amber} onChange={(event) => setAmber(sanitizeName(event.target.value))} maxLength={18} /></label>
    </div>
    <fieldset className="length-picker"><legend>كم تبون المباراة؟</legend>{Object.entries(lengthOptions).map(([id, option]) => <label key={id}><input type="radio" name="length" checked={length === id} onChange={() => setLength(id as MatchLength)} /><b>{option.label}</b><span>{arabicNumber(option.rounds)} جولات · {arabicNumber(option.picks)} فئات لكل فريق</span></label>)}</fieldset>
    {!valid && <p className="form-error" role="alert">كل فريق يحتاج اسم مختلف من حرفين على الأقل.</p>}
    <button className="button primary wide" disabled={!valid} onClick={() => { onContinue({ teams: [{ id: 'blue', name: sanitizeName(blue) }, { id: 'amber', name: sanitizeName(amber) }], length }); navigate('/categories'); }}>اختاروا فئاتكم</button>
  </section></main>;
}

export function CategorySetup({ draft, onStart }: { draft: SetupDraft; onStart: (selections: CategorySelections) => void }) {
  const navigate = useNavigate();
  const picks = lengthOptions[draft.length].picks;
  const [selections, setSelections] = useState<Record<TeamId, CategoryId[]>>({ blue: [], amber: [] });
  const totalSelected = selections.blue.length + selections.amber.length;
  const currentTeam: TeamId = totalSelected % 2 === 0 ? 'blue' : 'amber';
  const complete = selections.blue.length === picks && selections.amber.length === picks;
  const categoryCounts = useMemo(() => Object.fromEntries(categories.map((category) => [category.id, Number(selections.blue.includes(category.id)) + Number(selections.amber.includes(category.id))])), [selections]);

  const select = (categoryId: CategoryId) => {
    if (selections[currentTeam].includes(categoryId) || selections[currentTeam].length >= picks) return;
    setSelections((current) => ({ ...current, [currentTeam]: [...current[currentTeam], categoryId] }));
  };
  return <main className="setup-shell"><header className="setup-header"><button className="text-button" onClick={() => navigate('/setup')}>رجوع</button><span>٢ من ٢</span></header><section className="category-setup">
    <div className={`selection-callout ${currentTeam}`}><span>الحين دور</span><h1>{draft.teams.find((team) => team.id === currentTeam)?.name}</h1><p>اختاروا فئة {arabicNumber(selections[currentTeam].length + 1)} من {arabicNumber(picks)}</p></div>
    <div className="selection-progress"><span className="blue">{draft.teams[0].name}: {arabicNumber(selections.blue.length)}/{arabicNumber(picks)}</span><span className="amber">{draft.teams[1].name}: {arabicNumber(selections.amber.length)}/{arabicNumber(picks)}</span></div>
    <div className="category-grid">{categories.map((category) => { const owned = selections[currentTeam].includes(category.id); return <button key={category.id} className={owned ? 'owned' : ''} disabled={owned || complete} onClick={() => select(category.id)}><span>{category.glyph}</span><b>{category.name}</b><small>{categoryCounts[category.id] === 2 ? 'اختارها الفريقان' : categoryCounts[category.id] === 1 ? 'مختارة لفريق' : 'متاحة للفريقين'}</small></button>; })}</div>
    {complete && <button className="button primary start-match" onClick={() => { onStart(selections); navigate('/match'); }}>جهزتوا؟ يلا نبدأ</button>}
  </section></main>;
}
