import { useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { categoryById, type CategoryId } from '../content';
import type { MatchLength } from '../game/engine';
import { abilityCatalog } from '../game/rules';
import type { TeamId } from '../game/schedule';
import { arabicNumber, fill, t } from '../copy';
import { CategoryCover, HeroCollage, Icon, WordmarkLink } from './Brand';
import { abilityMeta, abilityOrder, categoryDisplayOrder, draftTeamName, lengthOptions, sanitizeName, type SetupDraft } from './setupModel';
import './setup.css';

type Step = 'teams' | 'categories' | 'abilities';

const order: Step[] = ['teams', 'categories', 'abilities'];
const labels: Record<Step, string> = { teams: 'الفرق', categories: 'الفئات', abilities: 'القدرات' };

function SetupShell({ step, children }: { step?: Step; children: ReactNode }) {
  const index = step ? order.indexOf(step) : -1;
  /* مؤشر الخطوات يظهر في رأس شاشة الفرق وحدها (setup-teams.png)؛ شاشتا الفئات والقدرات
     ترأسهما روابط التنقل كما في مرجعيهما، مع إعلان الخطوة لقارئ الشاشة. */
  return <div className={`screen setup step-${step ?? 'ready'}`}>
    <header className="app-head">
      <WordmarkLink />
      {step === 'teams'
        ? <ol className="stepper" aria-label="خطوات تجهيز المباراة">
          {order.map((item, itemIndex) => <li
            key={item}
            className={itemIndex === index ? 'active' : itemIndex < index ? 'done' : ''}
            aria-current={itemIndex === index ? 'step' : undefined}
          >
            <span>{labels[item]}</span>
            <i className="dot" aria-hidden="true" />
          </li>)}
        </ol>
        : <span aria-hidden="true" />}
      <nav className="head-nav" aria-label="تنقّل التجهيز">
        {step && step !== 'teams' && <span className="sr-only">{`الخطوة ${arabicNumber(index + 1)} من ${arabicNumber(order.length)}: ${labels[step]}`}</span>}
        <Link to="/categories-guide">{t.home.categories}</Link>
        <Link to="/how-to-play">{t.home.how}</Link>
      </nav>
    </header>
    <main className="stage" id="main">{children}</main>
  </div>;
}

/* ————————————————————————————— الفرق وعدد الجولات ————————————————————————————— */

export function TeamSetup({ draft, onChange }: { draft: SetupDraft; onChange: (draft: SetupDraft) => void }) {
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);
  const firstRef = useRef<HTMLInputElement | null>(null);
  const secondRef = useRef<HTMLInputElement | null>(null);

  const team1 = draft.team1.trim();
  const team2 = draft.team2.trim();
  const missing1 = submitted && team1.length === 0;
  const missing2 = submitted && team2.length === 0;
  /* اسمان مختلفان: اسم واحد للفريقين يجعل شريط النتائج وبطاقات الحكم غير مميّزين. */
  const sameName = submitted && team1.length > 0 && team1 === team2;
  const valid = team1.length > 0 && team2.length > 0 && team1 !== team2;

  const submit = () => {
    setSubmitted(true);
    if (!valid) {
      (team1.length === 0 ? firstRef : secondRef).current?.focus();
      return;
    }
    navigate('/categories');
  };

  const setLength = (length: MatchLength) => {
    const picks = lengthOptions[length].picks;
    onChange({ ...draft, length, categories: draft.categories.slice(0, picks) });
  };

  return <SetupShell step="teams">
    <div className="setupSplit">
      <div>
        <h1 className="title brush">جهّزوا الفريقين</h1>
        <div className="form">
          <div className="grid">
            <div>
              <label htmlFor="team-one">{t.setup.team1}</label>
              <input
                id="team-one"
                ref={firstRef}
                name="team-one"
                autoComplete="off"
                maxLength={40}
                value={draft.team1}
                placeholder={t.setup.teamPrompt}
                aria-invalid={missing1 || undefined}
                aria-describedby={missing1 ? 'team-one-error' : undefined}
                onChange={(event) => onChange({ ...draft, team1: sanitizeName(event.target.value) })}
              />
              {missing1 && <p className="error" id="team-one-error"><Icon name="warning" />{t.setup.emptyName}</p>}
            </div>
            <div>
              <label htmlFor="team-two">{t.setup.team2}</label>
              <input
                id="team-two"
                ref={secondRef}
                name="team-two"
                autoComplete="off"
                maxLength={40}
                value={draft.team2}
                placeholder={t.setup.teamPrompt}
                aria-invalid={missing2 || sameName || undefined}
                aria-describedby={missing2 || sameName ? 'team-two-error' : undefined}
                onChange={(event) => onChange({ ...draft, team2: sanitizeName(event.target.value) })}
              />
              {(missing2 || sameName) && <p className="error" id="team-two-error"><Icon name="warning" />{missing2 ? t.setup.emptyName : t.setup.sameName}</p>}
            </div>
          </div>

          <div className="roundsBlock" role="radiogroup" aria-label={t.setup.rounds}>
            <span>{t.setup.rounds}</span>
            <div className="chips">
              {(Object.keys(lengthOptions) as MatchLength[]).map((id) => <button
                key={id}
                type="button"
                className="chip"
                role="radio"
                aria-checked={draft.length === id}
                aria-label={fill(t.setup.roundsOption, { count: arabicNumber(lengthOptions[id].rounds) })}
                onClick={() => setLength(id)}
              >{arabicNumber(lengthOptions[id].rounds)}</button>)}
            </div>
          </div>

          <div className="actions">
            <button type="button" className="btn lg" onClick={submit}>
              {t.setup.next}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
            </button>
          </div>
        </div>
      </div>

      <div className="setupAside" aria-hidden="true"><HeroCollage labels={false} /></div>
    </div>
  </SetupShell>;
}

/* ————————————————————————————— الفئات ————————————————————————————— */

export function CategorySetup({ draft, onChange }: { draft: SetupDraft; onChange: (draft: SetupDraft) => void }) {
  const navigate = useNavigate();
  const required = lengthOptions[draft.length].picks;
  const complete = draft.categories.length === required;
  const remaining = required - draft.categories.length;

  const toggle = (id: CategoryId) => {
    const chosen = draft.categories.includes(id);
    if (chosen) onChange({ ...draft, categories: draft.categories.filter((item) => item !== id) });
    else if (draft.categories.length < required) onChange({ ...draft, categories: [...draft.categories, id] });
  };

  return <SetupShell step="categories">
    <div className="center">
      <h1 className="title brush center">{t.setup.chooseCategories}</h1>
    </div>

    <div className="categories">
      {categoryDisplayOrder.flatMap((id) => categoryById.get(id) ?? []).map((category) => {
        const selected = draft.categories.includes(category.id);
        const blocked = !selected && draft.categories.length >= required;
        return <button
          key={category.id}
          type="button"
          className="category"
          aria-pressed={selected}
          disabled={blocked}
          onClick={() => toggle(category.id)}
        >
          <span className="categoryArt"><CategoryCover id={category.id} decorative /></span>
          <span className="categoryLabel">
            <span className="marker" aria-hidden="true"><Icon name="check" /></span>
            {category.name}
          </span>
        </button>;
      })}
    </div>

    {/* ترتيب المرجع: زر المتابعة يمينًا، فاصل، ثم عدّاد الفئات المختارة (categories-locked.png). */}
    <div className="selectionBar">
      <button type="button" className="btn" disabled={!complete} onClick={() => navigate('/abilities')}>
        {t.setup.next}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
      </button>
      <span className="count" aria-live="polite">
        <b>{fill(t.setup.selectionCount, { count: arabicNumber(draft.categories.length) })}</b>
        {!complete && <small>{fill(t.setup.selectionRemaining, { count: arabicNumber(remaining) })}</small>}
      </span>
      <button type="button" className="textlink" onClick={() => navigate('/setup')}>{t.setup.back}</button>
    </div>
  </SetupShell>;
}

/* ————————————————————————————— القدرات ————————————————————————————— */

export function AbilitySetup({ draft, onChange }: { draft: SetupDraft; onChange: (draft: SetupDraft) => void }) {
  const navigate = useNavigate();
  const [team, setTeam] = useState<TeamId>('blue');
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const chosen = draft.abilities[team];
  const complete = chosen.length === 2;
  const teamName = draftTeamName(draft, team);

  /* تبديل الفريق ينقل التركيز للعنوان كما تفرضه حركة التجهيز. */
  const switchTeam = (next: TeamId) => {
    setTeam(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const toggle = (id: typeof abilityOrder[number]) => {
    const selected = chosen.includes(id);
    const next = selected ? chosen.filter((item) => item !== id) : chosen.length < 2 ? [...chosen, id] : chosen;
    onChange({ ...draft, abilities: { ...draft.abilities, [team]: next } });
  };

  const confirm = () => {
    if (team === 'blue') {
      switchTeam('amber');
      return;
    }
    navigate('/ready');
  };

  return <SetupShell step="abilities">
    <div className="center">
      <h1 className="title brush center" tabIndex={-1} ref={headingRef}>{t.setup.chooseAbilities}</h1>
      <p className="sub"><b>{fill(t.setup.currentTeam, { team: teamName })}</b><br />{t.abilities.onceEach}</p>
    </div>

    <div className="abilities">
      {abilityOrder.map((id) => {
        const meta = abilityMeta[id];
        const selected = chosen.includes(id);
        const blocked = !selected && chosen.length >= 2;
        return <button
          key={id}
          type="button"
          className="ability"
          aria-pressed={selected}
          disabled={blocked}
          onClick={() => toggle(id)}
        >
          <span className="marker" aria-hidden="true"><Icon name="check" /></span>
          <span>
            <b className="abilityTitle">{meta.label}</b>
            <span className="abilityDetail">{meta.detail}</span>
          </span>
          <span className="tile" aria-hidden="true"><Icon name={meta.icon} /></span>
        </button>;
      })}
    </div>

    <div className="actions">
      <button type="button" className="btn lg" disabled={!complete} onClick={confirm}>
        {t.abilities.lockSelection}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
      </button>
      <button type="button" className="textlink" onClick={() => team === 'amber' ? switchTeam('blue') : navigate('/categories')}>{t.setup.back}</button>
    </div>
  </SetupShell>;
}

/* ————————————————————————————— مراجعة التجهيز ————————————————————————————— */

export function ReadySetup({ draft, onStart }: { draft: SetupDraft; onStart: () => void }) {
  const navigate = useNavigate();
  const rounds = lengthOptions[draft.length].rounds;
  const categoryName = (id: CategoryId) => categoryById.get(id)?.name ?? id;

  return <SetupShell>
    <div className="center">
      <h1 className="title brush center">{t.setup.ready}</h1>
      <div className="readyTeams">
        <div className="readyTeam">
          <span>{t.setup.team1}</span>
          <b>{draftTeamName(draft, 'blue')}</b>
        </div>
        <span className="versus" aria-hidden="true">{t.setup.versus}</span>
        <div className="readyTeam">
          <span>{t.setup.team2}</span>
          <b>{draftTeamName(draft, 'amber')}</b>
        </div>
      </div>

      <div className="summary">
        <div>{t.setup.rounds}<b>{fill(t.setup.roundsUnit, { count: arabicNumber(rounds) })}</b></div>
        <div>{t.home.categories}<b>{draft.categories.map(categoryName).join('، ')}</b></div>
        <div>{labels.abilities}<b>{t.abilities.onceEach}</b></div>
      </div>

      <div className="readyAbilities">
        {(['blue', 'amber'] as const).map((id) => <div className="readyAbilityBox" key={id}>
          <span>{draftTeamName(draft, id)}</span>
          <ul>
            {draft.abilities[id].map((abilityId) => <li key={abilityId}>
              <Icon name={abilityMeta[abilityId].icon} />{abilityCatalog[abilityId].label}
            </li>)}
          </ul>
        </div>)}
      </div>

      <div className="actions">
        <button type="button" className="btn lg" onClick={() => { onStart(); navigate('/match'); }}>
          {t.setup.startMatch}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </button>
        <button type="button" className="btn outline" onClick={() => navigate('/setup')}>{t.setup.edit}</button>
      </div>
    </div>
  </SetupShell>;
}
