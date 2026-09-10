import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type MouseEvent, type ReactNode, type SetStateAction } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { categoryById, targetById, targets } from '../content';
import { arabicNumber, fill, hintsLabel, pointsLabel, secondsUnit, signedArabic, t } from '../copy';
import { createMatch, transition, type Action, type MatchState, type Phase } from '../game/engine';
import { loadRecentTargets } from '../game/persistence';
import type { ScheduleRound, TeamId } from '../game/schedule';
import { abilityCatalog, scoreForBid, type AbilityId, type SelectableAbilityId } from '../game/rules';
import { useAudio } from '../audio';
import { Icon, WordmarkLink, type IconName } from './Brand';
import { Dialog } from './Dialog';
import { useHostPrefs, useReducedMotion } from './hostPrefs';
import { HintMediaPanel } from './MediaStage';
import { hintHasMedia, hintKind, hintText, type PreflightStatus, type TargetWithHints } from './hintModel';
import { choiceMarks, expiredTeams, readChoice, type JudgeChoice } from './judgment';
import { createResultPresentation } from './resultPresentation';
import { abilityMeta } from './setupModel';
import './match.css';

const timerPhases = new Set<Phase>(['mainAttempt', 'ajeebhaWindow', 'spokenAnswerFirst', 'spokenAnswerSecond']);
const introPhases = new Set<Phase>(['matchReady', 'roundIntro', 'categoryReveal', 'preAuction', 'firstClue']);
const cluePhases = new Set<Phase>(['mainAttempt', 'hintReadingLock', 'clueReveal', 'ajeebhaWindow']);
const spokenPhases = new Set<Phase>(['spokenAnswerFirst', 'spokenAnswerSecond', 'ajeebhaAttempt', 'opponentOpportunity', 'cutAttempt', 'steal']);
const judgmentPhases = new Set<Phase>(['hostJudgment', 'mainResult', 'answerReview']);
const resultPhases = new Set<Phase>(['roundResult', 'finalReveal', 'scoring', 'recap']);

const emptyPreflight: PreflightStatus = { loading: true, buffering: false, complete: false, failed: false, canComplete: false, playable: false, hasMedia: false };

/** إقرار قفل الرهان: بيت قصير بلا نقرة ثم التلميح الأول تلقائيًا (أقل من ٦٥٠ms). */
const LOCK_BEAT_MS = 520;
/** تأكيد لمسي قصير لبطاقة الحكم المختارة قبل ظهور النتيجة. */
const JUDGE_BEAT_MS = 420;
/** بعد هذه المهلة يظهر خيار التلميح الاحتياطي داخل إطار الوسيط دون إيقاف أحد. */
const SLOW_MEDIA_MS = 8000;

/** التلميح النصي لا يحتاج تحضيرًا: يكتمل في التحويل نفسه فلا تظهر مرحلة انتظار أبدًا. */
function settleHint(state: MatchState): MatchState {
  let next = state;
  for (let step = 0; step < 5 && next.phase === 'hintLoading'; step += 1) {
    const pendingTarget = targetById.get(next.round.schedule.targetId) as TargetWithHints | undefined;
    const pendingIndex = Math.max(0, (next.round.pendingHintNumber ?? 1) - 1);
    if (!pendingTarget || hintHasMedia(pendingTarget, pendingIndex)) break;
    next = transition(next, { type: 'HINT_READY' });
  }
  return next;
}

/** خمس خانات ثابتة كما في المرجع: المكشوف والحالي والتالي ثم المقفل. */
const hintSlots = [1, 2, 3, 4, 5] as const;

type GameAct = (action: Action, cue?: Parameters<ReturnType<typeof useAudio>['play']>[0]) => void;
type DialogName = 'none' | 'host' | 'undo' | 'abilities';
interface HintFlags { key: string; manualComplete: boolean; failed: boolean }
type PrefKey = 'effectsMuted' | 'questionSoundMuted' | 'reducedMotion';

const abilityIcon = (id: AbilityId): IconName => (id in abilityMeta ? abilityMeta[id as SelectableAbilityId].icon : 'bulb');
const abilityLabel = (id: AbilityId): string => (id in abilityCatalog ? abilityCatalog[id as SelectableAbilityId].label : 'قدرة سابقة');

function scoreText(value: number): string {
  return value < 0 ? `−${arabicNumber(Math.abs(value))}` : arabicNumber(value);
}

function otherTeam(id: TeamId): TeamId {
  return id === 'blue' ? 'amber' : 'blue';
}

/** حلقة الوقت: النسبة تأتي من المحرك وحده، ولا يقرر CSS نهاية المهلة. */
function Clock({ remaining, total, label }: { remaining: number; total: number; label: string }) {
  const ratio = total > 0 ? Math.min(1, Math.max(0, remaining / total)) : 0;
  /* الإلحاح من ثواني المحرك وحدها ونسبيًا لطول المهلة: آخر خمس ثوانٍ من ٣٠، وآخر ثانية من نافذة الخمس. */
  const urgent = total > 0 && remaining <= Math.min(5, Math.floor(total / 3));
  return <div className={`clock ${urgent ? 'urgent' : ''}`} style={{ '--p': ratio } as CSSProperties} role="timer" aria-label={`${label}: ${arabicNumber(remaining)}`}>
    <span aria-hidden="true" key={remaining}><bdi dir="ltr">{arabicNumber(remaining)}</bdi></span>
    <small aria-hidden="true">{secondsUnit(remaining)}</small>
  </div>;
}

/** السهم الكهرماني بين ورقتي المزاد، اتجاهه من الرهان الحالي إلى صاحب الرد.
 *  مواضع الفريقين ثابتة، فالسهم وحده ينعكس حين يكون الرد للفريق الأيسر. */
function AuctionArrow({ reverse = false }: { reverse?: boolean }) {
  return <span className={`auctionArrow ${reverse ? 'reverse' : ''}`} aria-hidden="true">
    <svg viewBox="0 0 170 64" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 40C40 4 108 -2 156 34" />
      <path d="M128 12l30 24-30 20" />
    </svg>
  </span>;
}

function findReplacementRound(match: MatchState, textSafe = false): ScheduleRound | undefined {
  const current = match.round.schedule;
  const unavailable = new Set([...match.schedule.map((round) => round.targetId), ...(match.round.discardedTargetIds ?? [])]);
  const candidate = targets.find((target) => target.categoryId === current.categoryId
    && target.difficulty === current.difficulty
    && (!textSafe || target.hints.every((hint) => hint.type === 'text'))
    && !unavailable.has(target.id));
  return candidate ? { ...current, targetId: candidate.id } : undefined;
}

/** توقيت كل قدرة كما يفرضه المحرك، مع سبب واضح عند التعطيل. */
function abilityAvailability(match: MatchState, teamId: TeamId, id: AbilityId): { legal: boolean; used: boolean; reason: string } {
  const state = match.teams[teamId].abilities[id];
  if (!state) return { legal: false, used: false, reason: t.abilities.unavailable };
  if (state.used || !state.available) return { legal: false, used: true, reason: t.abilities.used };
  const round = match.round;
  const controlling = round.attemptTeamId === teamId;
  const flow = round.answerFlow;
  switch (id) {
    case 'riskBonus': {
      const speaker = match.phase === 'spokenAnswerFirst' || match.phase === 'ajeebhaAttempt'
        ? flow?.firstTeamId
        : match.phase === 'spokenAnswerSecond' || match.phase === 'opponentOpportunity' ? flow?.secondTeamId : undefined;
      const legal = Boolean(flow) && speaker === teamId && !flow?.riskTeamIds.includes(teamId);
      return { legal, used: false, reason: legal ? t.abilities.available : 'قبل تثبيت الإجابة' };
    }
    case 'lockCut': {
      const legal = match.phase === 'mainAttempt' && controlling && !round.priorityProtectedHint;
      return { legal, used: false, reason: legal ? t.abilities.available : 'أثناء وقت التفكير' };
    }
    case 'revealNext': {
      const purchased = round.bid ?? 1;
      if (round.revealedClues >= 5) return { legal: false, used: false, reason: t.abilities.noHint };
      const legal = match.phase === 'mainAttempt' && controlling && round.revealedClues >= purchased;
      return { legal, used: false, reason: legal ? t.abilities.available : 'بعد التلميحات المشتراة' };
    }
    case 'extraTime': {
      const legal = match.phase === 'mainAttempt' && controlling;
      return { legal, used: false, reason: legal ? t.abilities.available : 'أثناء وقت التفكير' };
    }
    default:
      return { legal: false, used: false, reason: t.abilities.unavailable };
  }
}

/* ————————————————————————————— الشاشة ————————————————————————————— */

export function MatchScreen({ match, setMatch, onExit, demo = false }: {
  match: MatchState;
  setMatch: Dispatch<SetStateAction<MatchState | null>>;
  onExit: () => void;
  demo?: boolean;
}) {
  const navigate = useNavigate();
  const { prefs, toggle } = useHostPrefs();
  const { play, toggleMute } = useAudio();
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState<DialogName>('none');
  const [timeoutAckRound, setTimeoutAckRound] = useState(-1);
  const [recoveryDismissed, setRecoveryDismissed] = useState(false);
  const [hintFlags, setHintFlags] = useState<HintFlags>({ key: '', manualComplete: false, failed: false });
  const [bidPick, setBidPick] = useState<{ key: string; value: number } | null>(null);
  /* حالة تحضير الوسيط مربوطة بمفتاح التلميح: اكتمال تلميح سابق أو جولة سابقة لا يكشف التلميح التالي. */
  const [preflightState, setPreflightState] = useState<{ key: string; status: PreflightStatus }>({ key: '', status: emptyPreflight });
  const readyKey = useRef('');
  const [judgeFlash, setJudgeFlash] = useState('');
  const [slowKey, setSlowKey] = useState('');
  const reducedMotion = useReducedMotion(prefs.reducedMotion);

  const target = targetById.get(match.round.schedule.targetId) as TargetWithHints | undefined;
  const category = categoryById.get(match.round.schedule.categoryId);
  const respectful = target?.sensitivity === 'respectful';

  const act = useCallback<GameAct>((action, cue) => {
    setError('');
    setMatch((current) => {
      if (!current) return current;
      try {
        return settleHint(transition(current, action));
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : t.errors.blocked;
        queueMicrotask(() => setError(message));
        return current;
      }
    });
    if (cue && !prefs.effectsMuted) play(cue, respectful);
  }, [play, prefs.effectsMuted, respectful, setMatch]);

  /* المؤقت من المحرك وحده: نبضة واحدة في الثانية، ولا نهاية يقررها CSS. */
  useEffect(() => {
    if (!timerPhases.has(match.phase) || match.round.mediaPaused) return;
    const id = window.setInterval(() => {
      setMatch((current) => {
        if (!current || !timerPhases.has(current.phase) || current.round.mediaPaused) return current;
        return transition(current, { type: 'TICK' });
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [match.phase, match.round.mediaPaused, setMatch]);

  const clueIndex = Math.max(0, match.round.revealedClues - 1);
  const purchased = match.round.bid ?? 1;
  const revealed = match.round.revealedClues;
  const pendingIndex = Math.max(0, (match.round.pendingHintNumber ?? 1) - 1);
  const pendingHasMedia = target ? hintHasMedia(target, pendingIndex) : false;
  const isFirstHint = match.round.pendingHintNumber === 1 && revealed === 0;

  /* أعلام التلميح تُشتق من مفتاحه، فتتصفّر مع كل تلميح جديد بلا تأثير جانبي. */
  const hintKey = `${match.round.schedule.targetId}#${match.round.pendingHintNumber ?? 0}#${revealed}`;
  const preflight = preflightState.key === hintKey ? preflightState.status : emptyPreflight;
  const setPreflight = (status: PreflightStatus) => setPreflightState({ key: hintKey, status });
  const flags: HintFlags = hintFlags.key === hintKey ? hintFlags : { key: hintKey, manualComplete: false, failed: false };
  const canReveal = !preflight.failed && (preflight.complete || flags.manualComplete || !pendingHasMedia);

  /* التلميح جاهز حين يكتمل تحضير وسيطه؛ لا زر ولا صفحة انتظار. */
  useEffect(() => {
    if (match.phase !== 'hintLoading') {
      readyKey.current = '';
      return;
    }
    if (!canReveal || readyKey.current === hintKey) return;
    readyKey.current = hintKey;
    act({ type: 'HINT_READY' }, 'reveal');
  }, [act, canReveal, hintKey, match.phase]);

  /* مغادرة مسرح التلميح تُلغي أي إيقاف وسيط عالق حتى لا يتجمّد مؤقّت الإجابة الشفهية. */
  useEffect(() => {
    if (cluePhases.has(match.phase) || !match.round.mediaPaused) return;
    const id = window.setTimeout(() => act({ type: 'MEDIA_PLAYABLE' }), 0);
    return () => window.clearTimeout(id);
  }, [act, match.phase, match.round.mediaPaused]);

  /* قفل الرهان بيت قصير ثم التلميح الأول تلقائيًا؛ التحويل يتحقق من المرحلة فلا يتكرر الطلب. */
  useEffect(() => {
    if (match.phase !== 'bidLocked') return;
    const id = window.setTimeout(() => {
      setMatch((current) => {
        if (!current || current.phase !== 'bidLocked') return current;
        try {
          return settleHint(transition(current, { type: 'REQUEST_FIRST_HINT' }));
        } catch (reason) {
          const message = reason instanceof Error ? reason.message : t.errors.blocked;
          queueMicrotask(() => setError(message));
          return current;
        }
      });
    }, LOCK_BEAT_MS);
    return () => window.clearTimeout(id);
  }, [match.phase, setMatch]);

  /* وسيط بطيء: بعد مهلة يظهر خيار التلميح الاحتياطي داخل الإطار. */
  useEffect(() => {
    if (match.phase !== 'hintLoading' || !pendingHasMedia) return;
    const id = window.setTimeout(() => setSlowKey(hintKey), SLOW_MEDIA_MS);
    return () => window.clearTimeout(id);
  }, [hintKey, match.phase, pendingHasMedia]);

  /* تأكيد الحكم اللمسي يزول وحده ثم تظهر النتيجة؛ نغمة النقاط تُعزف بعد أن يثبت الحكم فعلًا في المحرك. */
  useEffect(() => {
    if (!judgeFlash) return;
    if (resultPhases.has(match.phase) && !prefs.effectsMuted) play('score', respectful);
    const id = window.setTimeout(() => setJudgeFlash(''), reducedMotion ? 160 : JUDGE_BEAT_MS);
    return () => window.clearTimeout(id);
  }, [judgeFlash, match.phase, play, prefs.effectsMuted, reducedMotion, respectful]);

  useEffect(() => {
    if (match.phase === 'results') navigate('/results', { replace: true });
  }, [match.phase, navigate]);

  /* البدائل دوال نقية للحالة؛ تُحسب مرة لكل حالة لا مع كل نبضة مؤقت. */
  const replacement = useMemo(() => findReplacementRound(match), [match]);
  const backupReplacement = useMemo(() => findReplacementRound(match, true), [match]);

  if (!target || !category) {
    return <main className="fatal-state" id="main">
      <h1>هالبطاقة فيها مشكلة</h1>
      <p>نرجع للبداية ونبدلها.</p>
      <button type="button" className="btn" onClick={() => { onExit(); navigate('/'); }}>
        {t.finale.home}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
      </button>
    </main>;
  }

  const teamName = (id: TeamId) => match.teams[id].name;
  /* أثناء الإيقاف يعرض المسرح الحالة الحقيقية خلف التعتيم، لا شاشة فارغة. */
  const phase: Phase = match.phase === 'paused' ? match.phaseBeforePause ?? 'roundIntro' : match.phase;
  const attemptId = match.round.attemptTeamId;
  const flow = match.round.answerFlow;
  const isFinished = phase === 'results';
  const tiebreak = phase === 'tieBreakCoin';

  const activeTeam: TeamId | undefined = phase === 'auction'
    ? match.auction.turnTeamId
    : phase === 'spokenAnswerFirst' || phase === 'ajeebhaAttempt'
      ? flow?.firstTeamId
      : phase === 'spokenAnswerSecond' || phase === 'opponentOpportunity'
        ? flow?.secondTeamId
        : phase === 'ajeebhaWindow'
          ? attemptId && otherTeam(attemptId)
          : attemptId;

  const abilityTeam: TeamId = activeTeam ?? attemptId ?? match.auction.turnTeamId;
  const result = resultPhases.has(phase) ? createResultPresentation(match) : undefined;
  const mediaFailedNow = flags.failed || ((cluePhases.has(phase) || phase === 'hintLoading') && preflight.failed);
  const leader: TeamId | undefined = match.teams.blue.score === match.teams.amber.score
    ? undefined
    : match.teams.blue.score > match.teams.amber.score ? 'blue' : 'amber';

  /* العلامة الكهرمانية تتبع الدور أثناء اللعب، والفائز عند النتيجة، وتختفي إذا محد. */
  const markedTeam: TeamId | undefined = isFinished
    ? leader
    : resultPhases.has(phase)
      ? result?.delta && result.delta > 0 ? result.teamId : undefined
      : judgmentPhases.has(phase) ? undefined : activeTeam;

  /* حالة 23: التحكيم الذي وصل بانتهاء المهلة يُعرض حتى يقرّه المنظّم. */
  const timeoutNotice = phase === 'hostJudgment'
    && Boolean(flow?.firstTimedOut || flow?.secondTimedOut)
    && timeoutAckRound !== match.roundIndex;

  const showRecovery = Boolean(match.recoveryNotice) && !recoveryDismissed;

  const roundKey = `${match.roundIndex}#${match.round.schedule.targetId}`;
  const judgeFlashing = judgeFlash === roundKey && resultPhases.has(phase);
  const mediaSlow = match.phase === 'hintLoading' && slowKey === hintKey;
  /* استرداد الوسيط بيد المنظّم: بديل نصي في الموضع نفسه، أو بطاقة نصية بديلة قبل أول تلميح. */
  const useBackup = () => act(isFirstHint && backupReplacement
    ? { type: 'USE_BACKUP_TARGET', replacement: backupReplacement, reason: 'host-backup-target' }
    : { type: 'HINT_FAILED', reason: 'host-backup-hint' }, 'reveal');

  /* أزرار المسرح الرئيسية تتبادل المواضع بين المراحل، فنقرة مزدوجة سريعة كانت
     تتخطى شاشة كاملة. `detail > 1` يعني النقرة الثانية من النقرة المزدوجة نفسها،
     فتُتجاهل وحدها: النقرات المتتابعة المشروعة تمر (detail = 1)، وتفعيل لوحة
     المفاتيح يمر أيضًا (detail = 0). بلا مؤقّت ولا تغيير مظهر ولا مساس بزمن اللعبة. */
  const guard = (run: () => void) => (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail > 1) return;
    run();
  };

  const applyAbility = (teamId: TeamId, abilityId: AbilityId) => {
    act({ type: 'USE_ABILITY', teamId, abilityId }, 'lock');
    setDialog('none');
  };

  const advance = () => act({ type: 'NEXT_ROUND' }, match.roundIndex + 1 >= match.schedule.length ? 'results' : 'score');

  /* ————— الوسيط: وسيط السؤال وحده، ولا صورة فئة خارج سؤالها ————— */

  const mediaPhase = cluePhases.has(phase) || spokenPhases.has(phase) || phase === 'hintLoading';
  const hintIndex = phase === 'hintLoading' ? pendingIndex : clueIndex;
  const hasMediaNow = mediaPhase && hintHasMedia(target, hintIndex);

  const mediaPanel = (): ReactNode => {
    if (!mediaPhase) return null;
    if (mediaFailedNow) {
      const kind = hintKind(target, hintIndex);
      return <div className="media-state">
        <Icon name="image" className="big" />
        <h2>{kind === 'audio' ? t.errors.audio : kind === 'video' ? t.errors.video : t.errors.image}</h2>
        <p className="sub">{t.errors.mediaDetail}</p>
        <div className="media-actions">
          <button type="button" className="btn small" onClick={() => { setHintFlags({ ...flags, failed: false }); setPreflightState({ key: hintKey, status: emptyPreflight }); act({ type: 'MEDIA_PLAYABLE' }); }}>{t.errors.retry}</button>
          {match.phase === 'hintLoading'
            ? <button type="button" className="btn small outline" onClick={useBackup}>{t.clue.backup}</button>
            : <button type="button" className="btn small outline" onClick={() => setDialog('host')}>{t.errors.host}</button>}
        </div>
      </div>;
    }
    if (!hasMediaNow) return null;
    if (phase === 'hintLoading') {
      /* الوسيط يتحضّر داخل إطاره؛ الصوت والفيديو ينتظران نهاية التشغيل أو تأكيد المنظّم هنا لا في صفحة. */
      const needsCompletion = preflight.playable && preflight.canComplete && !preflight.complete && !flags.manualComplete;
      return <div className="media-column">
        <HintMediaPanel key={`preflight-${pendingIndex}`} target={target} index={pendingIndex} preflight questionMuted={prefs.questionSoundMuted} onStatus={setPreflight} />
        {(needsCompletion || mediaSlow) && <div className="media-tools">
          {needsCompletion && <button type="button" className="btn small" onClick={() => setHintFlags({ ...flags, manualComplete: true })}>{t.clue.mediaDone}</button>}
          {mediaSlow && <>
            <span className="media-note" role="status">{t.clue.slow}</span>
            <button type="button" className="btn small outline" onClick={useBackup}>{t.clue.backup}</button>
          </>}
        </div>}
      </div>;
    }
    const chip = spokenPhases.has(phase) ? { title: category.name, note: t.round.category } : undefined;
    return <HintMediaPanel
      key={`clue-${clueIndex}-${match.round.schedule.targetId}`}
      target={target}
      index={clueIndex}
      chip={chip}
      suspended={phase === 'ajeebhaWindow' || spokenPhases.has(phase)}
      questionMuted={prefs.questionSoundMuted}
      forceFallback={match.round.hintLoadStatus === 'fallback'}
      onStatus={(status) => {
        setPreflight(status);
        if (status.failed) setHintFlags({ ...flags, failed: true });
        /* وقت المحرك لا يجري ووسيط السؤال متوقف أو يُحمَّل (MOTION-PROMPT)؛ نبلّغ المحرك عند التغيّر فقط. */
        const stalled = status.hasMedia && !status.failed && (status.buffering || status.loading);
        if (stalled !== Boolean(match.round.mediaPaused)) act({ type: stalled ? 'MEDIA_BUFFERING' : 'MEDIA_PLAYABLE' });
      }}
    />;
  };

  const media = mediaPanel();

  /* ————— قطع مسرح التلميح ————— */

  const eyebrow = (text: string) => <p className="eyebrow">{text}</p>;

  const hintMeta = (current = revealed) => <div className="hintMeta">
    <span className="count">{fill(t.clue.progress, { current: arabicNumber(current), purchased: arabicNumber(Math.max(purchased, current)) })}</span>
    <span className="badge">
      <Icon name="star" />
      {fill(t.clue.roundValue, { points: pointsLabel(match.round.value) })}
    </span>
  </div>;

  const hintRow = (current = revealed) => {
    const top = Math.max(purchased, current);
    return <ol className="hintRow" aria-label={t.clue.thinking}>
      {hintSlots.map((slot) => {
        const state = slot < current ? 'revealed' : slot === current ? 'current' : slot <= top ? '' : 'locked';
        const label = state === 'revealed'
          ? t.clue.revealed
          : state === 'current'
            ? t.clue.current
            : state === 'locked' ? t.clue.locked : slot === current + 1 ? t.clue.upcoming : t.clue.purchased;
        return <li className="hintCell" key={slot}>
          <span className={`hint ${state}`} aria-hidden="true">
            {state === 'locked' ? <Icon name="lock" /> : arabicNumber(slot)}
          </span>
          <small>{label}</small>
          <span className="sr-only">{`${t.clue.thinking} ${arabicNumber(slot)}: ${label}`}</span>
        </li>;
      })}
    </ol>;
  };

  const turnLine = (teamId: TeamId) => <p className="eyebrow">{fill(t.round.turn, { team: teamName(teamId) })}</p>;

  const abilityRow = () => {
    const shortcuts = (['revealNext', 'extraTime', 'riskBonus', 'lockCut'] as const)
      .filter((id) => abilityAvailability(match, abilityTeam, id).legal)
      .slice(0, 2);
    return <div className="abilityRow">
      <button type="button" className="abilityChip" onClick={() => setDialog('abilities')}>
        <i aria-hidden="true"><Icon name="bulb" /></i>{t.abilities.open}
      </button>
      {shortcuts.map((id) => <button key={id} type="button" className="abilityChip on" onClick={() => applyAbility(abilityTeam, id)}>
        <i aria-hidden="true"><Icon name={abilityIcon(id)} /></i>{abilityLabel(id)}
      </button>)}
    </div>;
  };

  let copy: ReactNode = null;

  if (isFinished || tiebreak) {
    copy = <div className="center">
      {eyebrow(tiebreak || !leader ? fill(t.round.number, { round: arabicNumber(match.roundIndex + 1), total: arabicNumber(match.schedule.length) }) : teamName(leader))}
      <h1 className="title brush">{tiebreak || !leader ? t.finale.tie : t.finale.winner}</h1>
      <p className="sub">{tiebreak ? t.finale.tiebreak : fill(t.finale.afterRounds, { rounds: arabicNumber(match.schedule.length) })}</p>
      <div className="sides">
        <div className={leader === 'blue' ? 'lead' : ''}>
          <div className="scoreName">{teamName('blue')}</div>
          <div className="bigNumber"><bdi dir="ltr">{scoreText(match.teams.blue.score)}</bdi></div>
        </div>
        <div className="divider" />
        <div className={leader === 'amber' ? 'lead' : ''}>
          <div className="scoreName">{teamName('amber')}</div>
          <div className="bigNumber"><bdi dir="ltr">{scoreText(match.teams.amber.score)}</bdi></div>
        </div>
      </div>
      <div className="actions">
        {tiebreak
          ? <button type="button" className="btn" onClick={() => act({ type: 'COIN_TOSS_COMPLETE' }, 'reveal')}>
            {t.finale.startTiebreak}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
          </button>
          : <>
            <button type="button" className="btn" onClick={() => {
              const pick = (id: TeamId) => (Object.keys(match.teams[id].abilities) as AbilityId[])
                .filter((abilityId): abilityId is SelectableAbilityId => abilityId in abilityCatalog).slice(0, 2);
              setMatch(createMatch({
                teams: [{ id: 'blue', name: match.teams.blue.name }, { id: 'amber', name: match.teams.amber.name }],
                length: match.length,
                selections: match.selections,
                abilities: { blue: pick('blue'), amber: pick('amber') },
                recentTargetIds: loadRecentTargets(),
              }));
              navigate('/match');
            }}>
              {t.finale.replay}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
            </button>
            <button type="button" className="btn outline" onClick={() => { onExit(); navigate('/'); }}>{t.finale.home}</button>
          </>}
      </div>
      {!tiebreak && <p className="footerNote">{t.finale.goodMatch}</p>}
    </div>;
  } else if (introPhases.has(phase)) {
    copy = <div className="center introHead">
      {eyebrow(fill(t.round.number, { round: arabicNumber(match.roundIndex + 1), total: arabicNumber(match.schedule.length) }))}
      <h1 className="title brush">{category.name}</h1>
      <p className="sub">{fill(t.round.turn, { team: teamName(match.auction.turnTeamId) })}</p>
      <div className="actions">
        <button type="button" className="btn lg" onClick={guard(() => act({ type: 'OPEN_AUCTION' }, 'reveal'))}>
          {t.round.openAuction}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </button>
      </div>
    </div>;
  } else if (phase === 'auction') {
    const currentBid = match.auction.currentBid;
    const turn = match.auction.turnTeamId;
    /* الحدود من قاعدة المحرك: كل رد أقل من الحالي، وعندH=1 لا يوجد رقم أقل. */
    const top = currentBid === undefined ? 5 : currentBid - 1;
    const options: number[] = [];
    for (let value = 1; value <= top; value += 1) options.push(value);
    const auctionKey = `${match.roundIndex}#${currentBid ?? 'open'}#${turn}`;
    const picked = bidPick && bidPick.key === auctionKey && options.includes(bidPick.value) ? bidPick.value : options[options.length - 1];

    /* ورقة صاحب الرهان الحالي (زرقاء): تعرض الرقم المطروح أو «؟» قبل أول رهان. */
    const nameClass = (id: TeamId) => (teamName(id).length > 16 ? 'long' : undefined);
    const holderPaper = (id: TeamId) => <section className="bidPaper bluePaper" key={`holder-${id}`}>
      <h2 className={nameClass(id)} title={teamName(id)}>{teamName(id)}</h2>
      <p>{currentBid === undefined ? t.round.waitingBid : t.round.currentBid}</p>
      <strong className="amount" key={`bid-${currentBid ?? 'open'}`}><bdi dir="ltr">{currentBid === undefined ? '؟' : arabicNumber(currentBid)}</bdi></strong>
      <p>{currentBid === undefined ? t.round.whoOpens : t.round.hintsWord}</p>
    </section>;

    /* ورقة صاحب الرد (عاجية بحافة كهرمانية): الرقم المختار والخيارات القانونية فقط. */
    const turnPaper = (id: TeamId) => <section className="bidPaper whitePaper" key={`turn-${id}`}>
      <h2 className={nameClass(id)} title={teamName(id)}>{teamName(id)}</h2>
      <p>{currentBid === undefined ? t.round.bidQuestion : t.round.lowerIt}</p>
      {picked === undefined
        /* H=1: لا رقم أقل ولا زر بلا أثر؛ قفل ورسالة، والانسحاب هو الفعل الوحيد أسفل الورقتين. */
        ? <span className="noLower"><Icon name="lock" /><span>{t.round.noLowerBid}</span></span>
        : <>
          <strong className="amount" key={`pick-${picked}`}><bdi dir="ltr">{arabicNumber(picked)}</bdi></strong>
          <p>{t.round.hintsWord}</p>
          <p className="worth">{fill(t.round.bidWorth, { points: pointsLabel(scoreForBid(picked, match.rules)) })}</p>
        </>}
      {options.length > 0 && <div className="chips" role="radiogroup" aria-label={t.round.bidQuestion}>
        {options.map((value) => <button
          key={value}
          type="button"
          role="radio"
          aria-checked={picked === value}
          aria-label={fill(t.round.bidOption, { hints: arabicNumber(value) })}
          className="chip"
          onClick={() => setBidPick({ key: auctionKey, value })}
        >{arabicNumber(value)}</button>)}
      </div>}
    </section>;

    /* مواضع الفريقين ثابتة كما في الرأس (الأول يسارًا)؛ الورقتان تتبادلان التأكيد والسهم فقط. */
    copy = <>
      <div className="center auctionHead">
        {eyebrow(category.name)}
        <h1 className="title">{t.round.auctionTitle}</h1>
      </div>
      <div className="auctionPapers">
        {turn === 'blue' ? turnPaper('blue') : holderPaper('blue')}
        <AuctionArrow reverse={turn === 'blue'} />
        {turn === 'amber' ? turnPaper('amber') : holderPaper('amber')}
      </div>
      <div className="actions auctionActions">
        {picked !== undefined && <button type="button" className="btn lg" onClick={() => act({ type: 'PLACE_BID', teamId: turn, clues: picked }, 'bid')}>
          {currentBid === undefined ? t.round.lockOpening : fill(t.round.bidWith, { hints: arabicNumber(picked) })}
          <span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </button>}
        {currentBid !== undefined && <button
          type="button"
          className={picked === undefined ? 'btn lg outline' : 'textlink plain'}
          onClick={() => act({ type: 'PASS', teamId: turn }, 'lock')}
        >
          {t.round.withdraw}
        </button>}
      </div>
    </>;
  } else if (phase === 'bidLocked') {
    /* إقرار مختصر ثم التفكير (STATE-CONTRACT): بيت واحد بلا زر، والتلميح الأول يصل وحده. */
    copy = <div className="center lockBeat" aria-live="polite">
      {eyebrow(t.round.locked)}
      <h1 className="title brush">{fill(t.round.roundFor, { team: teamName(attemptId ?? abilityTeam) })}</h1>
      <div className="summary">
        <div>{t.round.hintsWord}<b>{hintsLabel(purchased)}</b></div>
        <div>{t.round.value}<b>{pointsLabel(match.round.value)}</b></div>
        <div>{t.round.thinkingTime}<b>{arabicNumber(match.rules.thinkingSeconds)} {secondsUnit(match.rules.thinkingSeconds)}</b></div>
      </div>
    </div>;
  } else if (phase === 'hintLoading') {
    /* لا صفحة انتظار: مسرح التلميح نفسه يظهر ووسيطه يتحضّر داخل إطاره، والمؤقت لا يبدأ قبل الجاهزية. */
    const pendingNumber = Math.min(5, match.round.pendingHintNumber ?? revealed + 1);
    copy = <div className="hintCopy loading" aria-busy="true">
      {eyebrow(category.name)}
      {hintMeta(pendingNumber)}
      <div className="clue-skeleton" role="status" aria-label={t.clue.loading}><i /><i /><i /></div>
      {hintRow(pendingNumber)}
      {turnLine(abilityTeam)}
      <div className="playRow">
        <Clock remaining={match.rules.thinkingSeconds} total={match.rules.thinkingSeconds} label={t.clue.thinking} />
        <i className="sep" aria-hidden="true" />
        <button type="button" className="btn lg" disabled>
          {t.clue.answer}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </button>
      </div>
      {abilityRow()}
    </div>;
  } else if (cluePhases.has(phase)) {
    const nextHintAvailable = revealed < purchased;
    const remaining = phase === 'ajeebhaWindow'
      ? match.round.ajeebhaWindowRemaining ?? match.rules.ajeebhaDecisionSeconds
      : match.round.timerRemaining;
    const total = phase === 'ajeebhaWindow' ? match.rules.ajeebhaDecisionSeconds : match.rules.thinkingSeconds;
    copy = <div className="hintCopy">
      {eyebrow(category.name)}
      {hintMeta()}
      {/* المفتاح يتبع رقم التلميح فيتبدّل النص بحركة crossfade عند كل قرينة جديدة. */}
      <h1 className={`clue ${hintText(target, clueIndex).length > 80 ? 'long' : ''}`} tabIndex={0} key={`clue-${clueIndex}`}>{hintText(target, clueIndex)}</h1>
      {hintRow()}
      {turnLine(abilityTeam)}
      <div className="playRow">
        {/* أثناء نافذة أجيبها تملك النافذة العدّ وحدها، فلا يظهر عدّادان. */}
        {phase !== 'ajeebhaWindow' && <>
          <Clock remaining={remaining} total={total} label={t.clue.thinking} />
          <i className="sep" aria-hidden="true" />
        </>}
        {nextHintAvailable && <>
          <button type="button" className="btn lg gold" disabled={phase !== 'mainAttempt'} onClick={() => act({ type: 'REQUEST_NEXT_HINT' }, 'reveal')}>
            <Icon name="chevron" className="btn-icon" />{t.clue.next}
          </button>
          <i className="sep" aria-hidden="true" />
        </>}
        <button type="button" className="btn lg" disabled={mediaFailedNow} onClick={guard(() => act({ type: 'START_SPOKEN_ANSWER' }, 'lock'))}>
          {mediaFailedNow ? t.errors.mediaWait : t.clue.answer}
          <span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </button>
      </div>
      {abilityRow()}
    </div>;
  } else if (spokenPhases.has(phase) && flow) {
    const slot = phase === 'spokenAnswerSecond' || phase === 'opponentOpportunity' ? 'second' : 'first';
    const speaker = slot === 'first' ? flow.firstTeamId : flow.secondTeamId;
    const nextSpeaker = slot === 'first' ? flow.secondTeamId : undefined;
    /* مهلة الإجابة الشفهية من المحرك نفسه؛ تظهر كحلقة حتى تُقرأ من بعيد ولا تُحسب هنا. */
    const spokenTimer = timerPhases.has(phase);
    copy = <div className="hintCopy">
      {eyebrow(category.name)}
      {hintMeta()}
      <h1 className={`clue ${hintText(target, clueIndex).length > 80 ? 'long' : ''}`} tabIndex={0}>{hintText(target, clueIndex)}</h1>
      <p className="spokenNotice">{fill(t.spoken.prompt, { team: teamName(speaker) })}</p>
      <div className="playRow">
        {spokenTimer && <>
          <Clock remaining={match.round.timerRemaining} total={match.rules.spokenAnswerSeconds} label={t.spoken.title} />
          <i className="sep" aria-hidden="true" />
        </>}
        <button type="button" className="btn lg" onClick={guard(() => act(slot === 'first' ? { type: 'LOCK_FIRST_ANSWER' } : { type: 'LOCK_SECOND_ANSWER' }, 'lock'))}>
          {t.spoken.commit}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </button>
        {nextSpeaker && <span className="badge">{fill(t.spoken.next, { team: teamName(nextSpeaker) })}</span>}
      </div>
      {abilityRow()}
    </div>;
  } else if ((judgmentPhases.has(phase) || judgeFlashing) && flow) {
    /* الوصل موثق ومختبر في judgment.ts؛ الواجهة لا تشتق العلاقة من اسم الزر.
       اختيار واحد يُطبَّق مرة واحدة فورًا (علامتان + تثبيت في تحديث حالة واحد)،
       ثم بيت تأكيد لمسي قصير فالنتيجة. لا تثبيت ثانٍ. */
    const judgeChoice: JudgeChoice | undefined = readChoice(flow);
    const timedOutTeams = expiredTeams(flow);
    const locked = judgeFlashing || match.phase !== 'hostJudgment';
    const choose = (choice: JudgeChoice) => {
      if (locked) return;
      const marks = choiceMarks(choice, flow);
      setError('');
      setJudgeFlash(roundKey);
      setMatch((current) => {
        if (!current || current.phase !== 'hostJudgment') return current;
        try {
          let next = transition(current, { type: 'MARK_ANSWER', slot: 'first', correct: marks.first });
          next = transition(next, { type: 'MARK_ANSWER', slot: 'second', correct: marks.second });
          return transition(next, { type: 'CONFIRM_JUDGMENT' });
        } catch (reason) {
          const message = reason instanceof Error ? reason.message : t.errors.blocked;
          queueMicrotask(() => { setError(message); setJudgeFlash(''); });
          return current;
        }
      });
    };
    const alias = target.acceptedAnswers.find((answer) => answer !== target.primaryAnswer);
    const forms = target.acceptedAnswers.filter((answer) => answer !== target.primaryAnswer);
    const judgeButton = (choice: JudgeChoice, label: ReactNode, expired = false) => <button
      key={choice}
      type="button"
      className="judge"
      aria-pressed={judgeChoice === choice}
      aria-disabled={locked || undefined}
      disabled={expired}
      onClick={guard(() => choose(choice))}
    >
      <span>{label}</span>
      {judgeChoice === choice && <span className="mark" aria-hidden="true"><Icon name="check" /></span>}
    </button>;
    copy = <div className={`center judgeHead ${judgeFlashing ? 'settled' : ''}`}>
      <h1 className="title">{t.judgment.question}</h1>
      {eyebrow(t.judgment.answer)}
      <p className="judgeAnswer">{target.primaryAnswer}</p>
      {alias && <p className="judgeAlt">{alias}</p>}
      <p className="sr-only">{t.judgment.rule} {t.judgment.duplicateCorrectAnswer}</p>
      <div className="judges" role="group" aria-label={t.judgment.rule}>
        {/* مواضع الفريقين ثابتة طوال المباراة ولا تتبدل مع ترتيب الإجابة. */}
        {(['blue', 'amber'] as const).map((id) => judgeButton(
          id,
          <>{teamName(id)}{timedOutTeams.includes(id) && <small>{t.judgment.timedOutHint}</small>}</>,
          timedOutTeams.includes(id),
        ))}
        {judgeButton('nobody', t.judgment.nobody)}
      </div>
      <details className="acceptedForms">
        <summary><Icon name="chevron" />{t.judgment.accepted}</summary>
        {forms.length > 0
          ? <div className="formsList">{forms.map((answer) => <span key={answer}>{answer}</span>)}</div>
          : <p className="footerNote">{t.judgment.noAccepted}</p>}
      </details>
    </div>;
  } else if (result) {
    const scored = result.teamId && result.delta > 0 ? result.teamId : undefined;
    const penalised = (['blue', 'amber'] as const).find((id) => match.round.scoreDelta[id] < 0);
    /* «ما ضبطت هالمرة» تخص محاولة أجيبها الخاسرة وحدها؛ غيابها العام هو «ما جت هالمرة». */
    const failedChallenge = result.kind === 'failed-ajeebha' && match.round.answerFlow?.path === 'ajeebha';
    const title = result.kind === 'correct'
      ? t.result.correct
      : result.kind === 'opportunity' || result.kind === 'ajeebha'
        ? t.result.steal
        : failedChallenge ? t.result.wrong : t.result.none;
    const line = result.kind === 'correct'
      ? t.result.correctLine
      : result.kind === 'opportunity' || result.kind === 'ajeebha'
        ? t.result.stealLine
        : failedChallenge ? t.result.penaltyOnly : t.result.noneLine;
    const shown = scored ?? (result.delta < 0 ? result.teamId : undefined);
    const alias = target.acceptedAnswers.find((answer) => answer !== target.primaryAnswer);
    const celebratory = Boolean(scored);
    /* «قبل» و«بعد» من حالة المحرك مباشرة؛ الشارة أولًا (يمين) ثم القديم ← الجديد بترتيب LTR كما في result.png. */
    const previousTotal = shown ? result.previousTotal ?? match.teams[shown].score - result.delta : 0;
    const newTotal = shown ? result.newTotal ?? match.teams[shown].score : 0;
    copy = <div className={`center resultHead ${celebratory ? '' : 'calm'}`}>
      <h1 className="title brush">{title}</h1>
      {shown
        ? <>
          <p className="resultTeam">{teamName(shown)}</p>
          <div className="resultRow">
            <span className={`badge delta ${result.delta < 0 ? 'down' : ''}`}>
              {fill(result.delta < 0 ? t.result.lost : t.result.gained, { points: pointsLabel(result.delta) })}
            </span>
            <span className="scoreShift" dir="ltr" aria-hidden="true">
              <span className="was"><b>{scoreText(previousTotal)}</b></span>
              <span className="to"><svg viewBox="0 0 96 24" focusable="false"><path d="M3 12h84" /><path d="M76 3l11 9-11 9" /></svg></span>
              <span className="now"><b>{scoreText(newTotal)}</b></span>
            </span>
          </div>
          <p className="sr-only">{result.math}</p>
        </>
        : <div className="sides resultSides">
          <div>
            <div className="scoreName">{teamName('blue')}</div>
            <div className="bigNumber"><bdi dir="ltr">{scoreText(match.teams.blue.score)}</bdi></div>
          </div>
          <div className="divider" />
          <div>
            <div className="scoreName">{teamName('amber')}</div>
            <div className="bigNumber"><bdi dir="ltr">{scoreText(match.teams.amber.score)}</bdi></div>
          </div>
        </div>}
      <p className="resultLine">{line}</p>
      {penalised && penalised !== shown && <p className="resultPenalty">
        {fill(t.result.penaltyLine, { team: teamName(penalised) })}
        {' '}
        <bdi dir="ltr">{signedArabic(match.round.scoreDelta[penalised])}</bdi>
      </p>}
      {!shown && !penalised && <p className="resultPenalty">{t.result.unchanged}</p>}
      <p className="eyebrow answerLine">{t.result.answer}: <b>{target.primaryAnswer}</b>{alias ? ` (${alias})` : ''}</p>
      <div className="actions">
        <button type="button" className="btn lg" onClick={guard(advance)}>
          {match.roundIndex + 1 < match.schedule.length ? t.result.continue : t.result.lastRound}
          <span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </button>
      </div>
      {/* سجل التراجع لا يعبر إعادة تحميل الصفحة، فلا نعرض زرًا بلا أثر. */}
      {match.history.past.length > 0
        && <button type="button" className="textlink" onClick={() => setDialog('undo')}>{t.result.undo}</button>}
    </div>;
  }

  if (timeoutNotice) {
    copy = <div className="center">
      {eyebrow(fill(t.round.turn, { team: teamName(abilityTeam) }))}
      <h1 className="title brush">{t.errors.timeoutTitle}</h1>
      <Clock remaining={0} total={match.rules.thinkingSeconds} label={t.clue.thinking} />
      <p className="sub">{t.errors.timeoutDetail}</p>
      <div className="actions">
        <button type="button" className="btn lg" onClick={() => setTimeoutAckRound(match.roundIndex)}>
          {t.errors.reviewAnswers}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </button>
      </div>
    </div>;
  }

  const togglePref = (key: PrefKey) => {
    if (key === 'effectsMuted') toggleMute();
    toggle(key);
  };

  /* الرقمان يواجهان مركز الشريط كما في المراجع، والمواضع لا تتبدل مع الدور.
     الاسم الطويل يُقصّ بصريًا بعرض محدود، ويبقى كاملًا في DOM وفي title. */
  const nameCell = (id: TeamId) => <span className={`name ${teamName(id).length > 16 ? 'long' : ''}`} title={teamName(id)}>{teamName(id)}</span>;
  const scoreCell = (id: TeamId) => <span className={`team ${markedTeam === id ? 'turn' : ''}`}>
    {markedTeam === id && <span className="sr-only">{t.round.turnMark}: </span>}
    {id === 'blue'
      ? <><b><bdi dir="ltr">{scoreText(match.teams.blue.score)}</bdi></b>{nameCell('blue')}</>
      : <>{nameCell('amber')}<b><bdi dir="ltr">{scoreText(match.teams.amber.score)}</bdi></b></>}
  </span>;

  return <div className="screen match">
    <header className="app-head">
      <WordmarkLink small />
      <div className="scorebar">
        {scoreCell('blue')}
        <span className="round">
          {demo ? t.tutorial.demoBadge : fill(t.round.number, { round: arabicNumber(match.roundIndex + 1), total: arabicNumber(match.schedule.length) })}
        </span>
        {scoreCell('amber')}
      </div>
      <button type="button" className="head-action" onClick={() => setDialog('host')}>
        <Icon name="gear" />{t.host.options}
      </button>
    </header>

    {/* منطقة حالة واحدة موجزة بدل إعلان المسرح كله عند كل تغيّر. */}
    <p className="sr-only" role="status">
      {fill(t.round.number, { round: arabicNumber(match.roundIndex + 1), total: arabicNumber(match.schedule.length) })}
      {activeTeam ? `، ${fill(t.round.turn, { team: teamName(activeTeam) })}` : ''}
    </p>

    {/* مسرح التلميح يبدأ تحت الرأس (text-hint.png) بدل التمركز العمودي. */}
    <main className={`stage ${mediaPhase ? 'top' : ''}`} id="main">
      {media ? <div className="hintStage">{copy}{media}</div> : copy}
      {error && <p className="stage-error" role="alert"><Icon name="warning" />{error}</p>}
    </main>

    {dialog === 'abilities' && <AbilityTray match={match} teamId={abilityTeam} onUse={applyAbility} onClose={() => setDialog('none')} />}

    {match.phase === 'ajeebhaWindow' && attemptId && <ChallengeDialog match={match} challengerId={otherTeam(attemptId)} act={act} />}

    {match.phase === 'paused' && !showRecovery && <Dialog titleText={t.host.pauseTitle} onClose={() => act({ type: 'RESUME' })}>
      <p className="dialog-lead">{t.host.pauseDetail}</p>
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={() => act({ type: 'RESUME' })}>{t.host.resume}</button>
        <button type="button" className="btn outline" onClick={() => { onExit(); navigate('/'); }}>{t.finale.home}</button>
      </div>
    </Dialog>}

    {showRecovery && <Dialog titleText={t.recovery.title}>
      <p className="dialog-lead">{match.recoveryNotice ?? t.recovery.lead}</p>
      <div className="recovery-summary">
        {(['blue', 'amber'] as const).map((id) => <div key={id}>
          <Icon name={id === 'blue' ? 'people' : 'star'} />
          <span>{teamName(id)}</span>
          <b><bdi dir="ltr">{scoreText(match.teams[id].score)}</bdi></b>
        </div>)}
      </div>
      <p className="footerNote">{fill(t.round.number, { round: arabicNumber(match.roundIndex + 1), total: arabicNumber(match.schedule.length) })}</p>
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={() => {
          setRecoveryDismissed(true);
          if (match.phase === 'paused') act({ type: 'RESUME' });
        }}>{t.recovery.resume}</button>
        <button type="button" className="btn outline" onClick={() => { onExit(); navigate('/setup'); }}>{t.recovery.new}</button>
      </div>
    </Dialog>}

    {dialog === 'undo' && <Dialog titleText={t.host.undoPrompt} onClose={() => setDialog('none')}>
      <p className="dialog-lead">{t.host.undoDetail}</p>
      <div className="dialog-actions">
        <button type="button" className="btn" disabled={match.history.past.length === 0} onClick={() => { act({ type: 'UNDO' }); setDialog('none'); }}>
          {t.host.confirmUndo}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </button>
        <button type="button" className="btn outline" onClick={() => setDialog('none')}>{t.host.keepAsIs}</button>
      </div>
    </Dialog>}

    {dialog === 'host' && <HostSettings
      match={match}
      prefs={prefs}
      replacement={replacement}
      onToggle={togglePref}
      onPause={() => { setDialog('none'); act({ type: 'PAUSE' }); }}
      onReport={(reason) => act({ type: 'REPORT_QUESTION', reason })}
      onSkip={(round) => act({ type: 'HOST_SKIP_TARGET', replacement: round })}
      onBackup={match.phase === 'hintLoading' ? useBackup : undefined}
      onEnd={() => { onExit(); navigate('/'); }}
      onClose={() => setDialog('none')}
    />}
  </div>;
}

/* ————————————————————————————— ورقة القدرات ————————————————————————————— */

function AbilityTray({ match, teamId, onUse, onClose }: {
  match: MatchState;
  teamId: TeamId;
  onUse: (teamId: TeamId, abilityId: AbilityId) => void;
  onClose: () => void;
}) {
  const ids = Object.keys(match.teams[teamId].abilities) as AbilityId[];
  return <Dialog titleText={fill(t.abilities.title, { team: match.teams[teamId].name })} onClose={onClose}>
    <p className="dialog-lead">{t.abilities.onceEach}</p>
    <div className="tray-list">
      {ids.map((id) => {
        const state = abilityAvailability(match, teamId, id);
        return <div className={`tray-row ${state.legal ? 'ready' : ''}`} key={id}>
          <span className="tray-name"><Icon name={abilityIcon(id)} />{abilityLabel(id)}</span>
          <button
            type="button"
            className={`btn small ${state.legal ? '' : 'outline'}`}
            disabled={!state.legal}
            onClick={() => onUse(teamId, id)}
          >{state.legal ? t.abilities.useShort : t.abilities.unavailable}</button>
          <span className="tray-status">{state.reason}</span>
        </div>;
      })}
      {ids.length === 0 && <p className="dialog-lead">{t.abilities.unavailable}</p>}
    </div>
  </Dialog>;
}

/* ————————————————————————————— نافذة أجيبها ————————————————————————————— */

function ChallengeDialog({ match, challengerId, act }: { match: MatchState; challengerId: TeamId; act: GameAct }) {
  const remaining = match.round.ajeebhaWindowRemaining ?? match.rules.ajeebhaDecisionSeconds;
  return <Dialog titleText={fill(t.challenge.title, { team: match.teams[challengerId].name })} className="challenge-dialog">
    <p className="eyebrow">{t.challenge.prompt}</p>
    <Clock remaining={remaining} total={match.rules.ajeebhaDecisionSeconds} label={t.challenge.title} />
    <p className="challenge-stakes">
      <span>{t.challenge.correct} <b><bdi dir="ltr">{pointsLabel(match.round.value)}</bdi></b></span>
      <i aria-hidden="true" />
      <span>{t.challenge.wrong}</span>
    </p>
    <div className="dialog-actions">
      <button type="button" className="btn lg" onClick={() => act({ type: 'ACTIVATE_AJEEBHA', teamId: challengerId }, 'cut')}>
        {t.challenge.accept}<span className="arrow" aria-hidden="true"><Icon name="arrow" /></span>
      </button>
      <button type="button" className="btn lg outline" onClick={() => act({ type: 'ALLOW_NEXT_HINT' }, 'reveal')}>
        {t.challenge.pass}
      </button>
    </div>
  </Dialog>;
}

/* ————————————————————————————— خيارات المنظّم ————————————————————————————— */

const reportReasons = [
  ['factual-error', 'خطأ في المعلومة'],
  ['missing-answer', 'إجابة مقبولة ناقصة'],
  ['unclear-wording', 'صياغة غير واضحة'],
  ['too-revealing', 'تلميح كاشف'],
  ['media-failure', 'مشكلة في الوسائط'],
  ['other', 'سبب آخر'],
] as const;

function HostSettings({ match, prefs, replacement, onToggle, onPause, onReport, onSkip, onBackup, onEnd, onClose }: {
  match: MatchState;
  prefs: { effectsMuted: boolean; questionSoundMuted: boolean; reducedMotion: boolean };
  replacement?: ScheduleRound;
  onToggle: (key: PrefKey) => void;
  onPause: () => void;
  onReport: (reason: (typeof reportReasons)[number][0]) => void;
  onSkip: (round: ScheduleRound) => void;
  /** أثناء تحضير الوسيط فقط: تلميح احتياطي نصي في الموضع نفسه (استرداد بيد المنظّم). */
  onBackup?: () => void;
  onEnd: () => void;
  onClose: () => void;
}) {
  const [reporting, setReporting] = useState(false);
  const canPause = match.phase !== 'results' && match.phase !== 'paused';
  return <Dialog titleText={t.host.options} onClose={onClose}>
    <div className="settingsList">
      <div className="settingsRow">
        <span><Icon name="sound" />{t.host.sound}</span>
        <button type="button" className="toggle" role="switch" aria-checked={!prefs.effectsMuted} aria-label={t.host.sound} onClick={() => onToggle('effectsMuted')}>
          {prefs.effectsMuted ? t.host.off : t.host.on}
        </button>
      </div>
      <div className="settingsRow">
        <span><Icon name="play" />{t.host.questionSound}</span>
        <button type="button" className="toggle" role="switch" aria-checked={!prefs.questionSoundMuted} aria-label={t.host.questionSound} onClick={() => onToggle('questionSoundMuted')}>
          {prefs.questionSoundMuted ? t.host.off : t.host.on}
        </button>
      </div>
      <div className="settingsRow">
        <span><Icon name="motion" />{t.host.motion}</span>
        <button type="button" className="toggle" role="switch" aria-checked={prefs.reducedMotion} aria-label={t.host.reducedMotion} onClick={() => onToggle('reducedMotion')}>
          {prefs.reducedMotion ? t.host.light : t.host.full}
        </button>
      </div>
      <div className="settingsRow">
        <span><Icon name="expand" />{t.host.fullscreen}</span>
        <button type="button" className="btn small outline" onClick={() => void toggleFullscreen()}>{t.host.open}</button>
      </div>
      <div className="settingsRow">
        <span><Icon name="pauseCircle" />{t.host.pauseMatch}</span>
        <button type="button" className="btn small outline" disabled={!canPause} onClick={onPause}>{t.host.takeBreak}</button>
      </div>
      {onBackup && <div className="settingsRow">
        <span><Icon name="image" />{t.host.mediaProblem}</span>
        <button type="button" className="btn small outline" onClick={() => { onBackup(); onClose(); }}>{t.clue.backup}</button>
      </div>}
      <div className="settingsRow">
        <span><Icon name="warning" />{t.host.questionProblem}</span>
        <button type="button" className="btn small outline" aria-expanded={reporting} onClick={() => setReporting((current) => !current)}>{t.host.report}</button>
      </div>
    </div>

    {reporting && <div className="report-list">
      {reportReasons.map(([reason, label]) => <button key={reason} type="button" className="btn small outline" onClick={() => { onReport(reason); setReporting(false); }}>{label}</button>)}
      {replacement && <button type="button" className="btn small outline" onClick={() => { onSkip(replacement); onClose(); }}>تجاوز البطاقة</button>}
    </div>}

    <div className="host-foot">
      <button type="button" className="btn" onClick={onClose}>{t.host.backToPlay}</button>
      {/* الشرح يُفتح من داخل المباراة؛ الحفظ على الجهاز يبقى والعودة تستأنف. */}
      <Link className="textlink" to="/how-to-play">{t.home.how}</Link>
      <button type="button" className="textlink" onClick={onEnd}>{t.host.endMatch}</button>
    </div>
  </Dialog>;
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
  else await document.exitFullscreen?.();
}
