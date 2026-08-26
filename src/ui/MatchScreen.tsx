import { useCallback, useEffect, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react';
import { useNavigate } from 'react-router-dom';
import { categoryById, targetById } from '../content';
import { arabicNumber } from '../copy';
import { isAcceptedAnswer } from '../game/answer';
import { createMatch, transition, type Action, type MatchState, type Phase } from '../game/engine';
import { loadRecentTargets, rememberTargets } from '../game/persistence';
import type { TeamId } from '../game/schedule';
import { useAudio } from '../audio';
import { CategoryArt } from './Brand';

const timerPhases = new Set<Phase>(['mainAttempt', 'cutAttempt', 'steal']);

export function MatchScreen({ match, setMatch, onExit }: { match: MatchState; setMatch: Dispatch<SetStateAction<MatchState | null>>; onExit: () => void }) {
  const navigate = useNavigate();
  const { play, muted, volume, toggleMute, setVolume } = useAudio();
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const target = targetById.get(match.round.schedule.targetId);
  const category = categoryById.get(match.round.schedule.categoryId);
  const respectful = target?.sensitivity === 'respectful';

  const act = useCallback((action: Action, cue?: Parameters<typeof play>[0]) => {
    try {
      if (action.type === 'START_ATTEMPT' || action.type === 'BEGIN_STEAL' || action.type === 'ACTIVATE_CUT') setAnswer('');
      setMatch((current) => current ? transition(current, action) : current);
      setError('');
      if (cue) play(cue, respectful);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'هالخطوة مو متاحة الآن.');
    }
  }, [play, respectful, setMatch]);

  useEffect(() => {
    if (!timerPhases.has(match.phase)) return;
    const timer = window.setInterval(() => {
      setMatch((current) => {
        if (!current || !timerPhases.has(current.phase)) return current;
        let next = transition(current, { type: 'TICK' });
        if (next.phase === 'mainAttempt' && next.round.timerRemaining === 0) next = transition(next, { type: 'MAIN_TIMEOUT' });
        if (next.phase === 'steal' && next.round.timerRemaining === 0) next = transition(next, { type: 'STEAL_TIMEOUT' });
        if (next.phase === 'cutAttempt' && next.round.cutTimerRemaining === 0 && next.round.failedCutTeamId) {
          next = transition(next, { type: 'SUBMIT_CUT', teamId: next.round.failedCutTeamId, correct: false });
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [match.phase, setMatch]);

  useEffect(() => {
    if (match.round.timerRemaining <= 5 && match.round.timerRemaining > 0 && (match.phase === 'mainAttempt' || match.phase === 'steal')) play('urgent', respectful);
  }, [match.phase, match.round.timerRemaining, play, respectful]);

  useEffect(() => {
    if (['mainAttempt', 'cutAttempt', 'steal'].includes(match.phase)) window.setTimeout(() => inputRef.current?.focus(), 80);
  }, [match.phase]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === ' ' && match.phase === 'paused') { event.preventDefault(); act({ type: 'RESUME' }); }
      if (event.key.toLowerCase() === 'm') toggleMute();
      if (event.key.toLowerCase() === 'f') void toggleFullscreen();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [act, match.phase, toggleMute]);

  if (!target || !category) return <main className="fatal-state"><h1>هالبطاقة فيها مشكلة</h1><p>نرجع للبداية ونبدلها.</p><button className="button primary" onClick={() => { onExit(); navigate('/'); }}>العودة للبداية</button></main>;
  if (match.phase === 'results') return <Results match={match} setMatch={setMatch} onExit={onExit} />;

  const attemptTeam = match.round.attemptTeamId ? match.teams[match.round.attemptTeamId] : undefined;
  const opponentId: TeamId | undefined = attemptTeam ? (attemptTeam.id === 'blue' ? 'amber' : 'blue') : undefined;
  const cutOpen = match.phase === 'mainAttempt' && match.round.timerElapsed >= 12 && opponentId && match.teams[opponentId].cutAvailable && !match.tieBreak;
  const submit = () => {
    if (!answer.trim()) { setError('اكتبوا نفس الإجابة اللي قالها الكابتن.'); return; }
    const correct = isAcceptedAnswer(answer, target);
    if (match.phase === 'mainAttempt') act({ type: 'SUBMIT_MAIN', correct, answer }, correct ? 'correct' : 'wrong');
    if (match.phase === 'steal') act({ type: 'SUBMIT_STEAL', correct, answer }, correct ? 'correct' : 'wrong');
    if (match.phase === 'cutAttempt' && match.round.failedCutTeamId) act({ type: 'SUBMIT_CUT', teamId: match.round.failedCutTeamId, correct, answer }, correct ? 'correct' : 'wrong');
  };

  return <main className={`match-shell phase-${match.phase} ${respectful ? 'respectful' : ''}`}>
    <Scoreboard match={match} />
    <div className="round-track" aria-label={`الجولة ${match.roundIndex + 1} من ${match.schedule.length}`}><span style={{ inlineSize: `${((match.roundIndex + 1) / match.schedule.length) * 100}%` }} /></div>
    <section className="game-stage" aria-live="polite">
      {match.tieBreak && <div className="tie-label">كسر التعادل · القطع مقفل</div>}
      <StageContent match={match} target={target} categoryName={category.name} act={act} answer={answer} setAnswer={setAnswer} submit={submit} inputRef={inputRef} cutOpen={Boolean(cutOpen)} opponentId={opponentId} />
      {error && <p className="game-error" role="alert">{error}</p>}
    </section>
    <ControlDock match={match} muted={muted} volume={volume} onMute={toggleMute} onVolume={setVolume} onPause={() => act(match.phase === 'paused' ? { type: 'RESUME' } : { type: 'PAUSE' })} onExit={() => { if (window.confirm('تطلعون من المباراة؟ تقدرون تكملونها من الصفحة الرئيسية.')) navigate('/'); }} />
  </main>;
}

function Scoreboard({ match }: { match: MatchState }) {
  return <header className="scoreboard score-ribbon">
    {(['blue', 'amber'] as const).map((id) => <section key={id} className={`score-team ${id}`}>
      <span className="team-sigil" aria-hidden="true">{id === 'blue' ? '١' : '٢'}</span>
      <div><small>الفريق {id === 'blue' ? 'الأول' : 'الثاني'}</small><strong>{match.teams[id].name}</strong></div>
      <b className="score-number">{arabicNumber(match.teams[id].score)}</b>
      <span className={`cut-status ${match.teams[id].cutAvailable && !match.tieBreak ? 'available' : 'used'}`} title={match.teams[id].cutAvailable ? 'اقطع متاحة' : 'اقطع مستخدمة'} aria-label={match.teams[id].cutAvailable ? 'اقطع متاحة' : 'اقطع مستخدمة'}>✦</span>
    </section>)}
    <div className="round-counter"><span>الجولة</span><b>{arabicNumber(match.roundIndex + 1)}</b><small>/ {arabicNumber(match.schedule.length)}</small></div>
  </header>;
}

function StageContent({ match, target, categoryName, act, answer, setAnswer, submit, inputRef, cutOpen, opponentId }: {
  match: MatchState; target: NonNullable<ReturnType<typeof targetById.get>>; categoryName: string; act: (action: Action, cue?: Parameters<ReturnType<typeof useAudio>['play']>[0]) => void;
  answer: string; setAnswer: (value: string) => void; submit: () => void; inputRef: React.RefObject<HTMLInputElement | null>; cutOpen: boolean; opponentId?: TeamId;
}) {
  const phase = match.phase;
  if (phase === 'paused') return <div className="center-message"><span>المباراة موقفة</span><h1>خذوا راحتكم</h1><p>اضغطوا مسافة أو زر التكملة.</p><button className="button primary" onClick={() => act({ type: 'RESUME' })}>نكمل</button></div>;
  if (phase === 'tieBreakCoin') return <div className="center-message"><span>تعادلتم</span><div className="coin" aria-hidden="true">◆</div><h1>قرعة عادلة للمزايدة</h1><p>{match.teams[match.auction.turnTeamId].name} يفتح المزاد</p><button className="button primary" onClick={() => act({ type: 'COIN_TOSS_COMPLETE' })}>شوفوا الفئة</button></div>;
  if (phase === 'matchReady' || phase === 'roundIntro') return <div className="center-message"><span>{phase === 'matchReady' ? 'كل شيء جاهز' : `الجولة ${arabicNumber(match.roundIndex + 1)}`}</span><h1>{phase === 'matchReady' ? 'جهزتوا؟ يلا نبدأ' : 'جولة جديدة… ونقاط جديدة'}</h1><p>الفئة يملكها {match.teams[match.round.schedule.ownerTeamId].name}، والخصم يفتح المزاد.</p><button className="button primary" onClick={() => act({ type: 'BEGIN_ROUND' })}>ابدأ الجولة</button></div>;
  if (phase === 'categoryReveal') return <div className="center-message category-reveal"><span>فئة الجولة</span><h1>{categoryName}</h1><p>يفتح المزاد: {match.teams[match.auction.turnTeamId].name}</p><button className="button primary" onClick={() => act({ type: 'REVEAL_CATEGORY' })}>شوفوا أول دليل</button></div>;
  if (phase === 'firstClue') return <div className="clue-intro"><div><span>{categoryName}</span><h1>أصعب دليل</h1></div><p>{target.clues[0]}</p><button className="button primary" onClick={() => act({ type: 'REVEAL_FIRST_CLUE' })}>ابدأوا المزايدة</button></div>;
  if (phase === 'auction') return <Auction match={match} target={target} categoryName={categoryName} act={act} />;
  if (phase === 'bidLocked') return <div className="center-message lock-message"><span>ثبتت عليكم!</span><h1>{match.teams[match.round.attemptTeamId!].name}</h1><div className="locked-bid"><small>أجيبها من</small>{arabicNumber(match.round.bid ?? 0)}</div><p>قيمة الجولة {arabicNumber(match.round.value)} نقاط</p><button className="button primary" onClick={() => act({ type: 'REVEAL_EARNED_CLUES' }, 'lock')}>اكشفوا الأدلة</button></div>;
  if (phase === 'clueReveal') return <div className="clue-reveal"><h1>{categoryName}</h1><ClueStack target={target} visible={match.round.revealedClues} /><button className="button primary" onClick={() => act({ type: 'START_ATTEMPT' })}>وقتكم بدأ</button></div>;
  if (phase === 'mainResult') return <div className="center-message wrong-message"><span>مو هي</span><h1>فرصة خطف</h1><p>{match.round.failedCutTeamId === (match.round.attemptTeamId === 'blue' ? 'amber' : 'blue') ? 'فريق الخصم قطع وخبّص، لذلك ما له خطف هالجولة.' : 'الخصم ياخذ دليل زيادة و١٠ ثواني.'}</p><button className="button primary" onClick={() => act({ type: 'BEGIN_STEAL' }, 'steal')}>ابدأ الخطف</button></div>;
  if (phase === 'finalReveal') return <div className="center-message reveal-answer"><span>{match.round.resolution === 'main' ? 'جبتوها!' : match.round.resolution === 'steal' ? 'خطفوها!' : match.round.resolution === 'cut' ? 'خطفوها منكم!' : 'ما جابها أحد'}</span><h1>{target.primaryAnswer}</h1><p>{target.fact}</p><button className="button primary" onClick={() => act({ type: 'REVEAL_ANSWER' })}>احتساب النقاط</button></div>;
  if (phase === 'scoring') return <div className="center-message"><span>حُسبت الجولة</span><h1>{match.round.resolution && match.round.resolution !== 'none' ? `+${arabicNumber(match.round.value)}` : 'بدون نقاط'}</h1><p>{match.teams.blue.name} {arabicNumber(match.teams.blue.score)} · {match.teams.amber.name} {arabicNumber(match.teams.amber.score)}</p><button className="button primary" onClick={() => act({ type: 'COMPLETE_SCORING' })}>ملخص الجولة</button></div>;
  if (phase === 'recap') return <RoundRecap match={match} target={target} act={act} />;
  if (phase === 'mainAttempt' || phase === 'cutAttempt' || phase === 'steal') return <AttemptStage match={match} target={target} categoryName={categoryName} answer={answer} setAnswer={setAnswer} submit={submit} inputRef={inputRef} cutOpen={cutOpen} opponentId={opponentId} act={act} />;
  return null;
}

function Auction({ match, target, categoryName, act }: { match: MatchState; target: NonNullable<ReturnType<typeof targetById.get>>; categoryName: string; act: (action: Action, cue?: 'bid') => void }) {
  const max = match.auction.currentBid ? match.auction.currentBid - 1 : 5;
  const risk = { 5: ['أضمن', 1], 4: ['محسوبة', 2], 3: ['جريئة', 3], 2: ['خطرة', 4], 1: ['كلّها أو لا', 5] } as const;
  return <div className="auction-stage">
    <header className="auction-heading"><div className="auction-category" data-category={match.round.schedule.categoryId}><CategoryArt id={match.round.schedule.categoryId} /><span>{categoryName}</span></div><div><span>المزاد العكسي</span><h1>كم دليل يكفيكم؟</h1></div><div className={`turn-flag ${match.auction.turnTeamId}`}><small>الدور على</small><b>{match.teams[match.auction.turnTeamId].name}</b></div></header>
    <section className="auction-clue-card"><span>الدليل المكشوف</span><b>١</b><p>{target.clues[0]}</p><div className="evidence-tabs" aria-label="أربعة أدلة ما زالت مخفية">{[2, 3, 4, 5].map((clue) => <i key={clue}>{arabicNumber(clue)}</i>)}</div></section>
    <section className="bid-arena">
      <div className="bid-controls">{[5, 4, 3, 2, 1].map((clues) => <button key={clues} data-bid={clues} disabled={clues > max} onClick={() => act({ type: 'PLACE_BID', teamId: match.auction.turnTeamId, clues }, 'bid')}><small>{risk[clues as keyof typeof risk][0]}</small><strong>{arabicNumber(clues)}</strong><span>{clues === 1 ? 'دليل واحد' : `${arabicNumber(clues)} أدلة`}</span><b>{arabicNumber(risk[clues as keyof typeof risk][1])} {risk[clues as keyof typeof risk][1] === 1 ? 'نقطة' : 'نقاط'}</b></button>)}</div>
      <div className="auction-status"><span>المزايدة الآن</span><strong>{match.auction.currentBid ? `من ${arabicNumber(match.auction.currentBid)}` : 'مفتوحة'}</strong><p>{match.auction.lastBidderId ? `${match.teams[match.auction.lastBidderId].name} رافع الرهان` : 'اختاروا أول رقم'}</p>{match.auction.currentBid && <button className="pass-button" onClick={() => act({ type: 'PASS', teamId: match.auction.turnTeamId })}>خذوها — عليكم</button>}</div>
    </section>
  </div>;
}

function ClueStack({ target, visible }: { target: NonNullable<ReturnType<typeof targetById.get>>; visible: number }) {
  return <ol className="clue-stack">{target.clues.map((clue, index) => <li key={clue} className={index < visible ? 'visible' : 'locked'}><span>{arabicNumber(index + 1)}</span><p>{index < visible ? clue : `الدليل ${arabicNumber(index + 1)}`}</p></li>)}</ol>;
}

function AttemptStage({ match, target, categoryName, answer, setAnswer, submit, inputRef, cutOpen, opponentId, act }: {
  match: MatchState; target: NonNullable<ReturnType<typeof targetById.get>>; categoryName: string; answer: string; setAnswer: (value: string) => void; submit: () => void; inputRef: React.RefObject<HTMLInputElement | null>; cutOpen: boolean; opponentId?: TeamId; act: (action: Action, cue?: 'cut') => void;
}) {
  const timer = match.phase === 'cutAttempt' ? match.round.cutTimerRemaining ?? 3 : match.round.timerRemaining;
  const title = match.phase === 'cutAttempt' ? 'وقفوا الوقت' : match.phase === 'steal' ? 'فرصة خطف' : 'وقتكم بدأ';
  const answeringTeam = match.phase === 'cutAttempt' ? match.round.failedCutTeamId : match.phase === 'steal' ? match.round.stealTeamId : match.round.attemptTeamId;
  const totalTime = match.phase === 'cutAttempt' ? 3 : match.phase === 'steal' ? 10 : 25;
  const progress = Math.max(0, Math.min(1, timer / totalTime));
  return <div className={`attempt-stage attempt-${match.phase}`}>
    <header className="attempt-heading"><span>{categoryName}</span><h1>{title}</h1><p>{match.round.revealedClues} من ٥ أدلة على الطاولة</p></header>
    <section className="evidence-hand" aria-label={`${match.round.revealedClues} أدلة مكشوفة من خمسة`}>{target.clues.map((clue, index) => <article key={clue} className={index < match.round.revealedClues ? 'revealed' : 'hidden'} style={{ '--card-index': index } as CSSProperties}><span>{arabicNumber(index + 1)}</span>{index < match.round.revealedClues ? <p>{clue}</p> : <b>دليل مخفي</b>}</article>)}</section>
    <aside className={`attempt-console ${answeringTeam ?? 'blue'}`}>
      <div className="answering-team"><small>الإجابة عند</small><b>{answeringTeam ? match.teams[answeringTeam].name : ''}</b></div>
      <div className={`timer-ring ${timer <= 5 ? 'urgent' : ''}`} style={{ '--timer-progress': `${progress * 360}deg` } as CSSProperties}><div><strong>{arabicNumber(timer)}</strong><span>ثانية</span></div></div>
      {cutOpen && opponentId && <button className="cut-button" onClick={() => act({ type: 'ACTIVATE_CUT', teamId: opponentId }, 'cut')}><span>اقطع!</span><small>{match.teams[opponentId].name} يوقف الوقت</small></button>}
      <label className="answer-field"><span>سجّلوا جواب الكابتن</span><input ref={inputRef} value={answer} onChange={(event) => setAnswer(event.target.value.slice(0, 60))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); submit(); } }} autoComplete="off" placeholder="اكتبوا الإجابة هنا" /></label>
      <button className="button primary wide answer-submit" disabled={!answer.trim()} onClick={submit}>ثبتوا الإجابة</button>
    </aside>
  </div>;
}

function RoundRecap({ match, target, act }: { match: MatchState; target: NonNullable<ReturnType<typeof targetById.get>>; act: (action: Action) => void }) {
  return <div className="recap"><div><span>ملخص الجولة</span><h1>{target.primaryAnswer}</h1><p>{target.fact}</p><details><summary>مصادر البطاقة</summary>{target.sources.map((source) => <a key={source} href={source} target="_blank" rel="noreferrer">فتح المصدر</a>)}</details></div><div className="recap-score"><span>{match.teams.blue.name}<b>{arabicNumber(match.teams.blue.score)}</b></span><span>{match.teams.amber.name}<b>{arabicNumber(match.teams.amber.score)}</b></span></div><div className="manual-correction"><span>فاتنا جواب صحيح؟</span>{match.round.attemptTeamId && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'main' })}>احتساب يدوي للفريق الأساسي</button>}{match.round.stealTeamId && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'steal' })}>احتساب يدوي للخطف</button>}{match.round.failedCutTeamId && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'cut' })}>احتساب يدوي للقطع</button>}</div><button className="button primary wide" onClick={() => act({ type: 'NEXT_ROUND' })}>{match.roundIndex + 1 < match.schedule.length ? 'الجولة اللي بعدها' : 'شوفوا النتيجة'}</button></div>;
}

function ControlDock({ match, muted, volume, onMute, onVolume, onPause, onExit }: { match: MatchState; muted: boolean; volume: number; onMute: () => void; onVolume: (value: number) => void; onPause: () => void; onExit: () => void }) {
  const canPause = ['auction', 'mainAttempt', 'cutAttempt', 'steal', 'paused'].includes(match.phase);
  return <details className="game-menu"><summary aria-label="خيارات المباراة">•••</summary><div><button onClick={() => void toggleFullscreen()} aria-label="تكبير الشاشة">⛶<span>ملء الشاشة</span></button><button onClick={onMute} aria-pressed={muted}>{muted ? '🔇' : '🔊'}<span>{muted ? 'شغّل الصوت' : 'اكتم الصوت'}</span></button><label><span>مستوى الصوت</span><input aria-label="مستوى الصوت" type="range" min="0" max="1" step="0.1" value={volume} onChange={(event) => onVolume(Number(event.target.value))} /></label><button disabled={!canPause} onClick={onPause}>{match.phase === 'paused' ? '▶' : 'Ⅱ'}<span>{match.phase === 'paused' ? 'نكمل' : 'إيقاف مؤقت'}</span></button><button onClick={onExit}>⌂<span>الرئيسية</span></button></div></details>;
}

async function toggleFullscreen() { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.(); else await document.exitFullscreen?.(); }

function Results({ match, setMatch, onExit }: { match: MatchState; setMatch: Dispatch<SetStateAction<MatchState | null>>; onExit: () => void }) {
  const navigate = useNavigate();
  const winnerId: TeamId = match.teams.blue.score > match.teams.amber.score ? 'blue' : 'amber';
  const lowestBid = (id: TeamId) => Math.min(...match.metrics.bids[id], 6);
  const boldId: TeamId = lowestBid('blue') <= lowestBid('amber') ? 'blue' : 'amber';
  const cutKing: TeamId = match.metrics.cuts.blue >= match.metrics.cuts.amber ? 'blue' : 'amber';
  const stealKing: TeamId = match.metrics.steals.blue >= match.metrics.steals.amber ? 'blue' : 'amber';
  return <main className="results-shell"><div className="result-burst" aria-hidden="true">◆</div><span>الفوز لكم</span><h1>{match.teams[winnerId].name}</h1><div className="final-score"><b>{arabicNumber(match.teams.blue.score)}</b><span>—</span><b>{arabicNumber(match.teams.amber.score)}</b></div><section className="awards"><article><span>أجرأ مزايدة</span><b>{match.teams[boldId].name}</b></article><article><span>ملك القطع</span><b>{match.teams[cutKing].name}</b></article><article><span>أكثر فريق خطفها</span><b>{match.teams[stealKing].name}</b></article></section><div className="result-actions"><button className="button primary" onClick={() => { const teams = [match.teams.blue, match.teams.amber] as const; const fresh = createMatch({ teams: [{ id: 'blue', name: teams[0].name }, { id: 'amber', name: teams[1].name }], length: match.length, selections: match.selections, recentTargetIds: loadRecentTargets() }); rememberTargets(fresh.schedule.map((round) => round.targetId)); setMatch(fresh); navigate('/match'); }}>تلعبون وحدة ثانية؟</button><button className="button secondary" onClick={() => { onExit(); navigate('/setup'); }}>نعيدها بفئات جديدة</button></div></main>;
}
