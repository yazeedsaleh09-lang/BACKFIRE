import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react';
import { useNavigate } from 'react-router-dom';
import { categoryById, targetById, targets } from '../content';
import { arabicNumber } from '../copy';
import { classifyAnswer } from '../game/answer';
import { createMatch, transition, type Action, type MatchState, type Phase } from '../game/engine';
import { loadRecentTargets, rememberTargets } from '../game/persistence';
import type { ScheduleRound, TeamId } from '../game/schedule';
import { abilityCatalog, type AbilityId } from '../game/rules';
import { useAudio } from '../audio';
import { CategoryPhoto, WagerStamp } from './Brand';
import { createResultPresentation } from './resultPresentation';

const timerPhases = new Set<Phase>(['hintReadingLock', 'mainAttempt', 'ajeebhaAttempt', 'opponentOpportunity', 'cutAttempt', 'steal']);
type GameAct = (action: Action, cue?: Parameters<ReturnType<typeof useAudio>['play']>[0]) => void;
type HintType = 'text' | 'image' | 'progressive-image' | 'logo' | 'audio' | 'video' | 'mixed';
type HintMedia = {
  readonly type?: HintType | 'motion' | string;
  readonly kind?: HintType | 'motion' | string;
  readonly localPath?: string;
  readonly assetPath?: string;
  readonly src?: string;
  readonly url?: string;
  readonly alt?: string;
  readonly fallbackText?: string;
  readonly fallback?: string;
  readonly reducedMotionFallback?: string;
  readonly poster?: string;
  readonly posterPath?: string;
  readonly objectPosition?: string;
  readonly focusX?: number;
  readonly focusY?: number;
  readonly zoom?: number;
  readonly blur?: number | string;
  readonly crop?: { readonly x?: number; readonly y?: number; readonly width?: number; readonly height?: number };
  readonly assets?: readonly HintMedia[];
  readonly items?: readonly HintMedia[];
  readonly media?: readonly HintMedia[];
};
type HintLike = string | {
  readonly type?: HintType | 'motion' | string;
  readonly kind?: HintType | 'motion' | string;
  readonly text?: string;
  readonly media?: HintMedia | string | readonly HintMedia[];
  readonly assets?: readonly HintMedia[];
  readonly items?: readonly HintMedia[];
  readonly localPath?: string;
  readonly assetPath?: string;
  readonly src?: string;
  readonly url?: string;
  readonly alt?: string;
  readonly fallbackText?: string;
  readonly fallback?: string;
  readonly reducedMotionFallback?: string;
};
type TargetWithHints = NonNullable<ReturnType<typeof targetById.get>> & { readonly hints?: readonly HintLike[] };
type MediaStatus = {
  readonly loaded: boolean;
  readonly buffering: boolean;
  readonly complete: boolean;
  readonly failed: boolean;
  readonly playable: boolean;
};
type PreflightStatus = {
  readonly loading: boolean;
  readonly buffering: boolean;
  readonly complete: boolean;
  readonly failed: boolean;
  readonly canComplete: boolean;
  readonly playable: boolean;
};

const abilityDisplay: Record<AbilityId, { label: string; timing?: string }> = {
  riskBonus: { label: 'دبل النقاط' },
  secondChance: { label: 'راجع جوابك' },
  lockCut: { label: 'الأولوية لنا', timing: 'قبل كشف التلميح الأخير' },
  revealNext: { label: 'تلميح زيادة' },
  replaceTarget: { label: 'غيّر الهدف' },
};

function displayAbility(abilityId: AbilityId) {
  return { ...abilityCatalog[abilityId], ...abilityDisplay[abilityId] };
}

function getHint(target: TargetWithHints, index: number): HintLike {
  return target.hints?.[index] ?? target.clues[index] ?? '';
}

function hintText(target: TargetWithHints, index: number): string {
  const hint = getHint(target, index);
  return typeof hint === 'string' ? hint : hint.text ?? hint.fallbackText ?? hint.fallback ?? '';
}

function normalizeHintType(value?: string): HintType {
  if (value === 'motion') return 'video';
  if (value === 'image' || value === 'progressive-image' || value === 'logo' || value === 'audio' || value === 'video' || value === 'mixed' || value === 'text') return value;
  return 'text';
}

function isMediaList(value: HintMedia | string | readonly HintMedia[] | undefined): value is readonly HintMedia[] {
  return Array.isArray(value);
}

function isMediaObject(value: HintMedia | string | readonly HintMedia[] | undefined): value is HintMedia {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function hintKind(target: TargetWithHints, index: number): HintType {
  const hint = getHint(target, index);
  if (typeof hint === 'string') return 'text';
  const mediaValue = hint.media;
  const mediaType = isMediaList(mediaValue)
    ? 'mixed'
    : isMediaObject(mediaValue)
      ? mediaValue.type ?? mediaValue.kind
      : undefined;
  return normalizeHintType(hint.type ?? hint.kind ?? mediaType ?? (hint.assets || hint.items ? 'mixed' : 'text'));
}

function hintMediaItems(hint: HintLike): readonly HintMedia[] {
  if (typeof hint === 'string') return [];
  if (typeof hint.media === 'string') return [{ localPath: hint.media }];
  if (isMediaList(hint.media)) return hint.media;
  const mediaObject = isMediaObject(hint.media) ? hint.media : undefined;
  if (mediaObject?.assets?.length) return mediaObject.assets;
  if (mediaObject?.items?.length) return mediaObject.items;
  if (mediaObject?.media?.length) return mediaObject.media;
  if (hint.assets?.length) return hint.assets;
  if (hint.items?.length) return hint.items;
  const ownMedia = mediaObject ?? (hint.localPath || hint.assetPath || hint.src || hint.url ? {
    type: hint.type,
    kind: hint.kind,
    localPath: hint.localPath,
    assetPath: hint.assetPath,
    src: hint.src,
    url: hint.url,
    alt: hint.alt,
    fallbackText: hint.fallbackText,
    fallback: hint.fallback,
    reducedMotionFallback: hint.reducedMotionFallback,
  } satisfies HintMedia : undefined);
  return ownMedia ? [ownMedia] : [];
}

function mediaSource(media: HintMedia): string | undefined {
  return media.localPath ?? media.assetPath ?? media.src ?? media.url;
}

function inferMediaKind(media: HintMedia, fallback: HintType): HintType {
  const explicit = normalizeHintType(media.type ?? media.kind);
  if (explicit !== 'text') return explicit;
  if (fallback !== 'text' && fallback !== 'mixed') return fallback;
  const src = mediaSource(media)?.toLocaleLowerCase() ?? '';
  if (/\.(mp3|m4a|ogg|wav|aac)(\?|#|$)/.test(src)) return 'audio';
  if (/\.(mp4|ogv|webm|mov|m4v)(\?|#|$)/.test(src)) return 'video';
  return 'image';
}

function emptyMediaStatus(kind: HintType, src?: string): MediaStatus {
  const playable = kind === 'audio' || kind === 'video';
  return { loaded: false, buffering: false, complete: false, failed: !src, playable };
}

function aggregateMediaStatuses(statuses: readonly MediaStatus[], hasMedia: boolean): PreflightStatus {
  if (!hasMedia) return { loading: false, buffering: false, complete: true, failed: false, canComplete: true, playable: false };
  const failed = statuses.some((status) => status.failed);
  const buffering = statuses.some((status) => status.buffering);
  const loading = statuses.some((status) => !status.loaded && !status.failed);
  const playable = statuses.some((status) => status.playable);
  const complete = statuses.length > 0 && statuses.every((status) => status.complete);
  const canComplete = statuses.length > 0 && !failed && !buffering && statuses.every((status) => status.loaded || status.complete);
  return { loading, buffering, complete, failed, canComplete, playable };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function answerSafeText(target: TargetWithHints, value: string | undefined, fallback: string): string {
  let safe = (value ?? fallback).trim();
  for (const answer of [target.primaryAnswer, ...target.acceptedAnswers].filter((item) => item.trim().length > 1)) {
    safe = safe.replace(new RegExp(escapeRegExp(answer), 'giu'), 'الإجابة');
  }
  return safe || fallback;
}

function mediaStyle(media: HintMedia, kind: HintType): CSSProperties {
  const position = media.objectPosition ?? (media.focusX !== undefined || media.focusY !== undefined ? `${media.focusX ?? 50}% ${media.focusY ?? 50}%` : media.crop ? `${media.crop.x ?? 50}% ${media.crop.y ?? 50}%` : undefined);
  const zoom = media.zoom ?? (kind === 'progressive-image' ? 1.28 : 1);
  const blur = typeof media.blur === 'number' ? `${media.blur}px` : media.blur;
  return {
    objectPosition: position,
    transform: zoom !== 1 ? `scale(${zoom})` : undefined,
    filter: blur ? `blur(${blur})` : undefined,
  };
}

function MediaAssetView({ media, kind, target, fallback, suspendMedia, preflight = false, onStatusChange }: { media: HintMedia; kind: HintType; target: TargetWithHints; fallback: string; suspendMedia: boolean; preflight?: boolean; onStatusChange?: (status: MediaStatus) => void }) {
  const [loading, setLoading] = useState(true);
  const [buffering, setBuffering] = useState(false);
  const [failed, setFailed] = useState(false);
  const [complete, setComplete] = useState(false);
  const mediaRef = useRef<HTMLAudioElement | HTMLVideoElement | null>(null);
  const setMediaElement = (element: HTMLAudioElement | HTMLVideoElement | null) => {
    mediaRef.current = element;
  };
  const src = mediaSource(media);
  const resolvedKind = normalizeHintType(media.type ?? media.kind ?? kind);
  const isPlayable = resolvedKind === 'audio' || resolvedKind === 'video';
  const alt = answerSafeText(target, media.alt, resolvedKind === 'logo' ? 'شعار محجوب ضمن التلميح' : 'وسائط تلميح بدون كشف الإجابة');
  const safeFallback = answerSafeText(target, media.fallbackText ?? media.fallback ?? media.reducedMotionFallback, fallback);
  const descriptionId = useId();

  const emitStatus = (status: Partial<MediaStatus>) => {
    onStatusChange?.({
      loaded: status.loaded ?? !loading,
      buffering: status.buffering ?? buffering,
      complete: status.complete ?? complete,
      failed: status.failed ?? failed,
      playable: isPlayable,
    });
  };

  useEffect(() => {
    if (!suspendMedia) return;
    mediaRef.current?.pause();
  }, [suspendMedia]);

  useEffect(() => {
    emitStatus(emptyMediaStatus(resolvedKind, src));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedKind, src]);

  if (!src || failed) {
    return <div className="hint-media-fallback" role="status"><b>تعذر عرض الوسائط</b><span>{safeFallback}</span></div>;
  }

  const replay = () => {
    const player = mediaRef.current;
    if (!player || suspendMedia) return;
    player.currentTime = 0;
    void player.play().catch(() => setBuffering(false));
  };

  const completePlayback = () => {
    setComplete(true);
    emitStatus({ loaded: true, buffering: false, complete: true, failed: false });
  };

  return <div className={`hint-asset hint-asset-${resolvedKind}`} data-loading={loading || buffering || undefined}>
    {isPlayable && <p id={descriptionId} className="sr-only">{safeFallback}</p>}
    {(loading || buffering) && <span className="hint-media-status">{buffering ? 'جاري تجهيز التشغيل…' : 'جاري تحميل الوسائط…'}</span>}
    {suspendMedia && isPlayable && <span className="hint-media-status paused">متوقف أثناء أجيبها!</span>}
    {resolvedKind === 'audio' && <audio
      aria-describedby={descriptionId}
      aria-label={`صوت تلميح: ${safeFallback}`}
      ref={setMediaElement}
      controls
      preload="metadata"
      src={src}
      onLoadedMetadata={() => { setLoading(false); emitStatus({ loaded: true, buffering: false, failed: false }); }}
      onCanPlay={() => { setLoading(false); setBuffering(false); emitStatus({ loaded: true, buffering: false, failed: false }); }}
      onEnded={completePlayback}
      onWaiting={(event) => { event.currentTarget.pause(); setBuffering(true); emitStatus({ loaded: false, buffering: true }); }}
      onError={() => { setLoading(false); setFailed(true); emitStatus({ loaded: false, buffering: false, complete: false, failed: true }); }}
      onPlay={(event) => { if (suspendMedia) event.currentTarget.pause(); }}
    >{safeFallback}</audio>}
    {resolvedKind === 'video' && <video
      aria-describedby={descriptionId}
      aria-label={`فيديو تلميح: ${safeFallback}`}
      ref={setMediaElement}
      controls
      muted
      playsInline
      preload="metadata"
      width="1280"
      height="720"
      poster={media.posterPath ?? media.poster}
      style={mediaStyle(media, resolvedKind)}
      onLoadedMetadata={() => { setLoading(false); emitStatus({ loaded: true, buffering: false, failed: false }); }}
      onCanPlay={() => { setLoading(false); setBuffering(false); emitStatus({ loaded: true, buffering: false, failed: false }); }}
      onEnded={completePlayback}
      onWaiting={(event) => { event.currentTarget.pause(); setBuffering(true); emitStatus({ loaded: false, buffering: true }); }}
      onError={() => { setLoading(false); setFailed(true); emitStatus({ loaded: false, buffering: false, complete: false, failed: true }); }}
      onPlay={(event) => { if (suspendMedia) event.currentTarget.pause(); }}
    ><source src={src} />{safeFallback}</video>}
    {(resolvedKind === 'image' || resolvedKind === 'progressive-image' || resolvedKind === 'logo') && <img
      src={src}
      alt={alt}
      width="1280"
      height="720"
      loading="eager"
      decoding="async"
      style={mediaStyle(media, resolvedKind)}
      onLoad={() => { setLoading(false); setComplete(true); emitStatus({ loaded: true, complete: true, failed: false }); }}
      onError={() => { setLoading(false); setFailed(true); emitStatus({ loaded: false, complete: false, failed: true }); }}
    />}
    {preflight && isPlayable && !complete && <span className="hint-media-completion">شغّلوا المقطع كاملًا أو أكدوا اكتماله من الزر الخارجي.</span>}
    {isPlayable && <button type="button" className="hint-replay" disabled={suspendMedia || failed} onClick={replay}>إعادة تشغيل</button>}
  </div>;
}

function HintDisplay({ target, index, compact = false, suspendMedia = false, forceFallback = false, preflight = false, onPreflightChange }: { target: TargetWithHints; index: number; compact?: boolean; suspendMedia?: boolean; forceFallback?: boolean; preflight?: boolean; onPreflightChange?: (status: PreflightStatus) => void }) {
  const hint = getHint(target, index);
  const text = answerSafeText(target, hintText(target, index), 'تلميح جاهز للعرض.');
  const kind = hintKind(target, index);
  const mediaItems = useMemo(() => hintMediaItems(hint), [hint]);
  const fallback = answerSafeText(target, typeof hint === 'string' ? text : hint.fallbackText ?? hint.fallback ?? hint.reducedMotionFallback ?? text, text);
  const [mediaStatuses, setMediaStatuses] = useState<readonly MediaStatus[]>([]);
  const effectiveStatuses = useMemo(() => mediaItems.map((media, mediaIndex) => mediaStatuses[mediaIndex] ?? emptyMediaStatus(inferMediaKind(media, kind), mediaSource(media))), [kind, mediaItems, mediaStatuses]);

  useEffect(() => {
    onPreflightChange?.(aggregateMediaStatuses(effectiveStatuses, mediaItems.length > 0 && kind !== 'text' && !forceFallback));
  }, [effectiveStatuses, forceFallback, kind, mediaItems.length, onPreflightChange]);

  if (forceFallback) return <p>{fallback}</p>;
  if (!mediaItems.length || kind === 'text') return <p>{text}</p>;

  const updateMediaStatus = (mediaIndex: number, status: MediaStatus) => {
    setMediaStatuses(() => {
      const next = effectiveStatuses.map((item, indexItem) => indexItem === mediaIndex ? status : item);
      onPreflightChange?.(aggregateMediaStatuses(next, mediaItems.length > 0 && !forceFallback));
      return next;
    });
  };

  return <figure className={`hint-media hint-${kind} ${compact ? 'compact' : ''}`}>
    <div className="hint-media-frame">
      {kind === 'mixed'
        ? <div className="hint-mixed-grid">{mediaItems.map((media, mediaIndex) => <MediaAssetView key={`${mediaSource(media) ?? 'media'}-${mediaIndex}`} media={media} kind={inferMediaKind(media, 'image')} target={target} fallback={fallback} suspendMedia={suspendMedia} preflight={preflight} onStatusChange={(status) => updateMediaStatus(mediaIndex, status)} />)}</div>
        : <MediaAssetView media={mediaItems[0]} kind={kind} target={target} fallback={fallback} suspendMedia={suspendMedia} preflight={preflight} onStatusChange={(status) => updateMediaStatus(0, status)} />}
    </div>
    <figcaption>{text}</figcaption>
  </figure>;
}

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
    if (action.type === 'START_ATTEMPT' || action.type === 'BEGIN_STEAL' || action.type === 'BEGIN_OPPONENT_OPPORTUNITY' || action.type === 'ACTIVATE_CUT' || action.type === 'ACTIVATE_AJEEBHA') setAnswer('');
    setError('');
    setMatch((current) => {
      if (!current) return current;
      try {
        return transition(current, action);
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : 'هالخطوة مو متاحة الآن.';
        window.queueMicrotask(() => setError(message));
        return current;
      }
    });
    if (cue) play(cue, respectful);
  }, [play, respectful, setMatch]);

  useEffect(() => {
    if (!timerPhases.has(match.phase)) return;
    const timer = window.setInterval(() => {
      setMatch((current) => {
        if (!current || !timerPhases.has(current.phase)) return current;
        let next = transition(current, { type: 'TICK' });
        if (next.phase === 'mainAttempt' && next.round.timerRemaining === 0) next = transition(next, { type: 'MAIN_TIMEOUT' });
        if ((next.phase === 'opponentOpportunity' || next.phase === 'steal') && next.round.timerRemaining === 0) next = transition(next, { type: 'OPPONENT_TIMEOUT' });
        if ((next.phase === 'ajeebhaAttempt' || next.phase === 'cutAttempt') && next.round.cutTimerRemaining === 0) {
          next = next.round.ajeebhaTeamId ? transition(next, { type: 'AJEEBHA_TIMEOUT' }) : next.round.failedCutTeamId ? transition(next, { type: 'SUBMIT_CUT', teamId: next.round.failedCutTeamId, correct: false }) : next;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [match.phase, setMatch]);

  useEffect(() => {
    if (match.round.timerRemaining <= 5 && match.round.timerRemaining > 0 && (match.phase === 'mainAttempt' || match.phase === 'opponentOpportunity' || match.phase === 'steal')) play('urgent', respectful);
  }, [match.phase, match.round.timerRemaining, play, respectful]);

  useEffect(() => {
    if (['mainAttempt', 'ajeebhaAttempt', 'opponentOpportunity', 'cutAttempt', 'steal'].includes(match.phase)) window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80);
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
  const cutOpen = match.phase === 'mainAttempt' && match.round.timerElapsed >= match.rules.cutUnlockSeconds && opponentId && !match.round.ajeebhaUsed && !match.tieBreak;
  const submit = () => {
    if (!answer.trim()) { setError('اكتبوا نفس الإجابة اللي قالها الكابتن.'); return; }
    const verdict = classifyAnswer(answer, target);
    const correct = verdict === 'accepted';
    if (verdict === 'review') {
      const subject = match.phase === 'mainAttempt' ? 'main' : match.phase === 'opponentOpportunity' || match.phase === 'steal' ? 'opportunity' : 'ajeebha';
      const teamId = subject === 'main' ? match.round.attemptTeamId : subject === 'opportunity' ? match.round.opponentOpportunityTeamId ?? match.round.stealTeamId : match.round.ajeebhaTeamId ?? match.round.failedCutTeamId;
      if (teamId) act({ type: 'REQUEST_ANSWER_REVIEW', subject, teamId, answer });
      return;
    }
    if (match.phase === 'mainAttempt') act({ type: 'SUBMIT_MAIN', correct, answer }, correct ? 'correct' : 'wrong');
    if ((match.phase === 'opponentOpportunity' || match.phase === 'steal') && (match.round.opponentOpportunityTeamId || match.round.stealTeamId)) act({ type: 'SUBMIT_OPPONENT', teamId: (match.round.opponentOpportunityTeamId ?? match.round.stealTeamId)!, correct, answer }, correct ? 'correct' : 'wrong');
    if ((match.phase === 'ajeebhaAttempt' || match.phase === 'cutAttempt') && (match.round.ajeebhaTeamId || match.round.failedCutTeamId)) act({ type: 'SUBMIT_AJEEBHA', teamId: (match.round.ajeebhaTeamId ?? match.round.failedCutTeamId)!, correct, answer }, correct ? 'correct' : 'wrong');
  };
  const advanceResult = () => act({ type: 'NEXT_ROUND' }, match.roundIndex + 1 >= match.schedule.length ? 'results' : 'score');
  const replacement = findReplacementRound(match);

  return <main className={`match-shell phase-${match.phase} ${respectful ? 'respectful' : ''}`}>
    <Scoreboard match={match} />
    <div className="round-track" role="progressbar" aria-label={`الجولة ${match.roundIndex + 1} من ${match.schedule.length}`} aria-valuemin={1} aria-valuemax={match.schedule.length} aria-valuenow={match.roundIndex + 1}><span style={{ transform: `scaleX(${(match.roundIndex + 1) / match.schedule.length})` }} /></div>
    <section className="game-stage" aria-live="polite">
      {match.tieBreak && <div className="tie-label">كسر التعادل · أجيبها! مقفلة</div>}
      <StageContent match={match} target={target} categoryName={category.name} act={act} advanceResult={advanceResult} answer={answer} setAnswer={setAnswer} submit={submit} inputRef={inputRef} cutOpen={Boolean(cutOpen)} opponentId={opponentId} />
      {error && <p className="game-error" role="alert">{error}</p>}
    </section>
    <ControlDock match={match} replacement={replacement} muted={muted} volume={volume} onMute={toggleMute} onVolume={setVolume} act={act} onPause={() => act(match.phase === 'paused' ? { type: 'RESUME' } : { type: 'PAUSE' })} onExit={() => { if (window.confirm('تطلعون من المباراة؟ تقدرون تكملونها من الصفحة الرئيسية.')) navigate('/'); }} />
  </main>;
}

function Scoreboard({ match }: { match: MatchState }) {
  const activeTeamId = match.phase === 'auction'
    ? match.auction.turnTeamId
    : match.phase === 'ajeebhaAttempt' || match.phase === 'cutAttempt'
      ? match.round.ajeebhaTeamId ?? match.round.failedCutTeamId
      : match.phase === 'opponentOpportunity' || match.phase === 'steal'
        ? match.round.opponentOpportunityTeamId ?? match.round.stealTeamId
        : match.round.attemptTeamId;
  return <header className="scoreboard score-ribbon">
    {(['blue', 'amber'] as const).map((id) => {
      const cutState = match.tieBreak ? 'locked' : match.round.ajeebhaUsed || match.round.ajeebhaTeamId === id || match.round.failedAjeebhaTeamId === id || !match.teams[id].cutAvailable ? 'used' : 'available';
      const cutLabel = cutState === 'locked' ? 'أجيبها! مقفلة' : cutState === 'available' ? 'أجيبها! جاهزة' : 'أجيبها! استُخدمت';
      const cutToken = cutState === 'available' ? 'أجيبها!' : cutState === 'used' ? 'استُخدمت' : 'مقفلة';
      const availableAbilities = Object.values(match.teams[id].abilities).filter((ability) => ability?.available).length;
      return <section key={id} className={`score-team ${id} ${activeTeamId === id ? 'active' : ''}`}>
      <span className="team-sigil" aria-hidden="true">{id === 'blue' ? 'أ' : 'ب'}</span>
      <div><small>{activeTeamId === id ? 'الدور عندهم الآن' : `الفريق ${id === 'blue' ? 'الأول' : 'الثاني'}`}</small><strong>{match.teams[id].name}</strong></div>
      <b className="score-number">{arabicNumber(match.teams[id].score)}</b>
      <div className="team-readiness" aria-label={`حالة ${match.teams[id].name}`}>
        <span className={`cut-status ${cutState}`} aria-label={cutLabel}>{cutToken}</span>
        <span className="ability-count" aria-label={`${availableAbilities} قدرات متبقية`}>قدرات {arabicNumber(availableAbilities)}</span>
      </div>
    </section>; })}
    <div className="round-counter"><span>الجولة</span><b>{arabicNumber(match.roundIndex + 1)}</b><small>من {arabicNumber(match.schedule.length)}</small></div>
  </header>;
}

function StageContent({ match, target, categoryName, act, advanceResult, answer, setAnswer, submit, inputRef, cutOpen, opponentId }: {
  match: MatchState; target: NonNullable<ReturnType<typeof targetById.get>>; categoryName: string; act: (action: Action, cue?: Parameters<ReturnType<typeof useAudio>['play']>[0]) => void;
  advanceResult: () => void; answer: string; setAnswer: (value: string) => void; submit: () => void; inputRef: React.RefObject<HTMLInputElement | null>; cutOpen: boolean; opponentId?: TeamId;
}) {
  const phase = match.phase;
  const replacement = findReplacementRound(match);
  const ownerId = match.round.schedule.ownerTeamId;
  const canReplace = Boolean(replacement && abilityAvailable(match, ownerId, 'replaceTarget'));
  if (phase === 'paused') return <div className="center-message paused-stage"><span>المباراة موقفة</span><h1>خذوا راحتكم</h1>{match.round.revealedClues > 0 && <HintDisplay target={target} index={Math.max(0, match.round.revealedClues - 1)} />}<p>المؤقت ثابت. تقدرون تعيدون تشغيل الوسيط من الخيارات، ثم تكملون.</p><button className="button primary" onClick={() => act({ type: 'RESUME' })}>نكمل</button></div>;
  if (phase === 'tieBreakCoin') return <div className="center-message"><span>تعادلتم</span><div className="coin" aria-hidden="true"><i /><i /></div><h1>قرعة عادلة للمزايدة</h1><p>{match.teams[match.auction.turnTeamId].name} يفتح المزاد</p><button className="button primary" onClick={() => act({ type: 'COIN_TOSS_COMPLETE' })}>شوفوا الفئة</button></div>;
  if (phase === 'matchReady' || phase === 'roundIntro') return <div className="center-message"><span>{phase === 'matchReady' ? 'كل شيء جاهز' : `الجولة ${arabicNumber(match.roundIndex + 1)}`}</span><h1>{phase === 'matchReady' ? 'جهزتوا؟ يلا نبدأ' : 'جولة جديدة… ونقاط جديدة'}</h1><p>الفئة يملكها {match.teams[ownerId].name}، والخصم يفتح المزاد.</p><button className="button primary" onClick={() => act({ type: 'BEGIN_ROUND' })}>ابدأ الجولة</button></div>;
  if (phase === 'categoryReveal') return <div className="center-message category-reveal"><span>فئة الجولة</span><h1>{categoryName}</h1><p>الفئة ظهرت فقط، والتلميحات تبقى مقفلة حتى يثبت الرهان.</p><button className="button primary" onClick={() => act({ type: 'REVEAL_CATEGORY' }, 'reveal')}>جهّزوا المزاد</button></div>;
  if (phase === 'preAuction') return <div className="center-message category-reveal"><span>قبل المزاد</span><h1>{categoryName}</h1><p>يفتح المزاد: {match.teams[match.auction.turnTeamId].name}. لا يظهر أي تلميح قبل تثبيت الرهان.</p>{canReplace && <AbilityButton abilityId="replaceTarget" teamName={match.teams[ownerId].name} onClick={() => act({ type: 'USE_ABILITY', teamId: ownerId, abilityId: 'replaceTarget', replacement: replacement! })} />}<button className="button primary" onClick={() => act({ type: 'OPEN_AUCTION' }, 'reveal')}>افتحوا المزاد</button></div>;
  if (phase === 'firstClue') return <div className="center-message category-reveal"><span>استعادة آمنة</span><h1>{categoryName}</h1><p>أخفينا التلميح القديم حتى يثبت المزاد وفق قواعد V3.</p><button className="button primary" onClick={() => act({ type: 'OPEN_AUCTION' })}>افتحوا المزاد</button></div>;
  if (phase === 'auction') return <Auction match={match} categoryName={categoryName} act={act} />;
  if (phase === 'bidLocked') return <div className="center-message lock-message"><span>ثبتت عليكم!</span><h1>{match.teams[match.round.attemptTeamId!].name}</h1><div className="locked-bid"><small>أجيبها من</small>{arabicNumber(match.round.bid ?? 0)}</div><p>قيمة الجولة {arabicNumber(match.round.value)} نقاط</p><button className="button primary" onClick={() => act({ type: 'REQUEST_FIRST_HINT' }, 'lock')}>حمّلوا أول تلميح</button></div>;
  if (phase === 'hintLoading') return <HintLoadingStage match={match} target={target} categoryName={categoryName} act={act} />;
  if (phase === 'hintReadingLock') return <HintReadingStage match={match} target={target} categoryName={categoryName} act={act} />;
  if (phase === 'clueReveal') return <ProgressiveClueReveal match={match} target={target} categoryName={categoryName} act={act} />;
  if (phase === 'mainResult') {
    const teamId = match.round.attemptTeamId!;
    const canSecondChance = abilityAvailable(match, teamId, 'secondChance') && !match.round.secondChanceUsed;
    const opponentSpentOpportunity = match.round.failedAjeebhaTeamId === (teamId === 'blue' ? 'amber' : 'blue');
    return <div className="result-scene result-scene-wrong"><span>الإجابة ما ضبطت</span><h1>{canSecondChance ? 'تبون راجع جوابك؟' : opponentSpentOpportunity ? 'انتهت محاولات الجولة' : 'الفرصة للفريق الآخر'}</h1><div className="result-rule">{canSecondChance ? 'راجع جوابك · تلميح زيادة · ناقص نقطتين من قيمة الجولة' : opponentSpentOpportunity ? 'الفريق الآخر استهلك محاولته بعد أجيبها! الفاشلة.' : 'تلميح زيادة · ١٠ ثوانٍ · محاولة واحدة'}</div>{canSecondChance && <AbilityButton abilityId="secondChance" teamName={match.teams[teamId].name} onClick={() => act({ type: 'USE_ABILITY', teamId, abilityId: 'secondChance' })} />}<button className="button primary" onClick={() => act({ type: 'BEGIN_OPPONENT_OPPORTUNITY' }, opponentSpentOpportunity ? 'wrong' : 'steal')}>{opponentSpentOpportunity ? 'اكشفوا الإجابة' : 'أعطوا الفرصة للفريق الآخر'}</button></div>;
  }
  if (phase === 'answerReview') return <AnswerReview match={match} target={target} act={act} />;
  if (phase === 'finalReveal') return <RoundResult match={match} target={target} act={act} onAdvance={advanceResult} />;
  if (phase === 'scoring') return <div className={`score-scene ${match.round.resolution === 'none' ? 'score-none' : 'score-gain'}`}><span>ثبتت النتيجة</span><h1>{match.round.resolution && match.round.resolution !== 'none' ? `+${arabicNumber(match.round.value)}` : 'بدون نقاط'}</h1><div><b>{match.teams.blue.name}<strong>{arabicNumber(match.teams.blue.score)}</strong></b><i /><b>{match.teams.amber.name}<strong>{arabicNumber(match.teams.amber.score)}</strong></b></div><button className="button primary" onClick={() => act({ type: 'COMPLETE_SCORING' })}>ملخص الجولة</button></div>;
  if (phase === 'recap') return <RoundRecap match={match} target={target} act={act} />;
  if (phase === 'mainAttempt' || phase === 'ajeebhaAttempt' || phase === 'opponentOpportunity' || phase === 'cutAttempt' || phase === 'steal') return <AttemptStage match={match} target={target} categoryName={categoryName} answer={answer} setAnswer={setAnswer} submit={submit} inputRef={inputRef} cutOpen={cutOpen} opponentId={opponentId} act={act} />;
  return null;
}

function ProgressiveClueReveal({ match, target, categoryName, act }: {
  match: MatchState;
  target: NonNullable<ReturnType<typeof targetById.get>>;
  categoryName: string;
  act: GameAct;
}) {
  const teamId = match.round.attemptTeamId!;
  const bid = match.round.bid ?? 1;
  const canReveal = match.round.revealedClues < bid;
  const nextIsFinal = match.round.revealedClues + 1 === bid;
  return <div className="clue-reveal progressive-reveal">
    <header><div><span>{categoryName}</span><h1>التلميحات تنفتح وحدة وحدة</h1></div><div className="clue-count"><b>{arabicNumber(match.round.revealedClues)}</b><span>من {arabicNumber(bid)}</span></div></header>
    <ClueStack target={target} visible={match.round.revealedClues} />
    <aside className="tactical-actions" aria-label="قدرات الفريق المسيطر">
      {canReveal && abilityAvailable(match, teamId, 'riskBonus') && <AbilityButton abilityId="riskBonus" teamName={match.teams[teamId].name} onClick={() => act({ type: 'USE_ABILITY', teamId, abilityId: 'riskBonus' })} />}
      {canReveal && nextIsFinal && abilityAvailable(match, teamId, 'lockCut') && <AbilityButton abilityId="lockCut" teamName={match.teams[teamId].name} onClick={() => act({ type: 'USE_ABILITY', teamId, abilityId: 'lockCut' })} />}
      {match.round.activeAbilityId === 'riskBonus' && <p role="status">دبل النقاط مسلّح: صح +٢ · خطأ −١</p>}
      {match.round.cutLockedForClue && <p role="status">الأولوية لنا فعّالة عند التلميح القادم</p>}
    </aside>
    <button className="button primary" onClick={() => act(canReveal ? { type: 'REVEAL_NEXT_CLUE' } : { type: 'START_ATTEMPT' }, canReveal ? 'reveal' : undefined)}>{canReveal ? `اكشفوا التلميح ${arabicNumber(match.round.revealedClues + 1)}` : 'ابدأوا وقت الإجابة'}</button>
  </div>;
}

function HintLoadingStage({ match, target, categoryName, act }: { match: MatchState; target: TargetWithHints; categoryName: string; act: GameAct }) {
  const hintNumber = match.round.pendingHintNumber ?? Math.min(5, match.round.revealedClues + 1);
  const upcomingIndex = Math.max(0, hintNumber - 1);
  const upcomingHint = getHint(target, upcomingIndex);
  const hasMedia = hintKind(target, upcomingIndex) !== 'text' && hintMediaItems(upcomingHint).length > 0;
  const [preflight, setPreflight] = useState<PreflightStatus>(() => aggregateMediaStatuses([], hasMedia));
  const [manualComplete, setManualComplete] = useState(false);
  const canReveal = !preflight.failed && (preflight.complete || manualComplete || !hasMedia);
  const canConfirmPlayback = hasMedia && preflight.playable && preflight.canComplete && !preflight.complete;

  return <div className="hint-loading-stage">
    <span>{categoryName}</span>
    <h1>التلميح {arabicNumber(hintNumber)} يتحضّر</h1>
    <div className="hint-loader" aria-hidden="true"><i /><i /><i /></div>
    <div className="hint-preflight-card">
      <HintDisplay target={target} index={upcomingIndex} compact preflight onPreflightChange={setPreflight} />
    </div>
    <p>{hasMedia ? 'يبقى التلميح في التحضير حتى تجهز الوسائط. لا يبدأ عدّاد القراءة إلا بعد اكتمال التحميل أو التشغيل.' : 'هذا تلميح نصي جاهز. افتحوه ثم تبدأ مهلة القراءة القصيرة.'}</p>
    {preflight.failed && <p className="hint-fallback-note" role="status">تعذر تشغيل الوسائط. استخدموا النص البديل الآمن وكملوا الجولة.</p>}
    {canConfirmPlayback && <button type="button" className="button secondary on-dark" onClick={() => setManualComplete(true)}>اكتمل تشغيل الوسائط</button>}
    <div className="hint-loading-actions">
      <button className="button primary" disabled={!canReveal} onClick={() => act({ type: 'HINT_READY' }, 'reveal')}>{preflight.buffering ? 'انتظروا انتهاء التحضير' : 'التلميح جاهز'}</button>
      <button className="button secondary on-dark" onClick={() => act({ type: 'HINT_FAILED' })}>استخدم النص البديل</button>
    </div>
  </div>;
}

function HintReadingStage({ match, target, categoryName, act }: { match: MatchState; target: TargetWithHints; categoryName: string; act: GameAct }) {
  const currentIndex = Math.max(0, match.round.revealedClues - 1);
  const remaining = match.round.hintLockRemaining;
  return <div className="hint-reading-stage">
    <header><div><span>{categoryName}</span><h1>اقرأوا التلميح قبل القرار</h1></div><div className="clue-count"><b>{arabicNumber(match.round.revealedClues)}</b><span>من {arabicNumber(match.round.bid ?? 1)}</span></div></header>
    <article className="current-clue reading-lock"><WagerStamp value={arabicNumber(currentIndex + 1)} label="التلميح الحالي" /><HintDisplay target={target} index={currentIndex} forceFallback={match.round.hintLoadStatus === 'fallback'} /></article>
    {match.round.hintLoadStatus === 'fallback' && <p className="hint-fallback-note" role="status">ملف الوسائط تعطل، والنص البديل ظاهر للجولة.</p>}
    <footer>
      <div className="reading-countdown"><small>مهلة القراءة</small><b>{arabicNumber(remaining)}</b></div>
      <button className="button primary" disabled={remaining > 0} onClick={() => act({ type: 'START_ATTEMPT' })}>{remaining > 0 ? 'انتظروا لحظة' : 'ابدأوا القرار'}</button>
    </footer>
  </div>;
}

function AnswerReview({ match, target, act }: { match: MatchState; target: NonNullable<ReturnType<typeof targetById.get>>; act: GameAct }) {
  const review = match.hostReview;
  if (!review) return null;
  return <div className="answer-review-stage">
    <span>مراجعة سريعة للمنظّم</span>
    <h1>هل نحسبها؟</h1>
    <div className="submitted-answer"><small>الإجابة المكتوبة</small><b>{review.answer}</b></div>
    <p>المطابقة الآلية ما لقتها ضمن الصيغ المقبولة أو المرفوضة. القرار عند المنظّم.</p>
    <details><summary>راجع الصيغ المقبولة</summary><p>{[target.primaryAnswer, ...target.acceptedAnswers].join(' · ')}</p></details>
    <div className="review-actions"><button className="button success" onClick={() => act({ type: 'HOST_VERDICT', verdict: 'correct' }, 'correct')}>نحسبها صحيحة</button><button className="button danger" onClick={() => act({ type: 'HOST_VERDICT', verdict: 'incorrect' }, 'wrong')}>نحسبها خاطئة</button></div>
  </div>;
}

function AbilityButton({ abilityId, teamName, onClick }: { abilityId: AbilityId; teamName: string; onClick: () => void }) {
  const ability = displayAbility(abilityId);
  return <button className={`ability-action ability-${abilityId}`} onClick={onClick}><span>{ability.label}</span><small>{teamName} · استخدام واحد</small></button>;
}

function abilityAvailable(match: MatchState, teamId: TeamId, abilityId: AbilityId): boolean {
  return Boolean(match.teams[teamId].abilities[abilityId]?.available);
}

function findReplacementRound(match: MatchState): ScheduleRound | undefined {
  const current = match.round.schedule;
  const unavailable = new Set([...match.schedule.map((round) => round.targetId), ...(match.round.discardedTargetIds ?? [])]);
  const candidate = targets.find((target) => target.categoryId === current.categoryId && target.difficulty === current.difficulty && !unavailable.has(target.id));
  return candidate ? { ...current, targetId: candidate.id } : undefined;
}

function Auction({ match, categoryName, act }: { match: MatchState; categoryName: string; act: (action: Action, cue?: 'bid') => void }) {
  const max = match.auction.currentBid ? match.auction.currentBid - 1 : 5;
  const points = { 5: 1, 4: 2, 3: 3, 2: 4, 1: 5 } as const;
  return <div className="auction-stage">
    <header className="auction-heading"><div className="auction-category" data-category={match.round.schedule.categoryId}><CategoryPhoto id={match.round.schedule.categoryId} /><span>{categoryName}</span></div><div><h1>كم تلميح يكفيكم؟</h1><span>الأقل أصعب… لكنه يسوى نقاط أكثر</span></div><div className={`turn-flag ${match.auction.turnTeamId}`}><small>القرار عند</small><b>{match.teams[match.auction.turnTeamId].name}</b></div></header>
    <section className="auction-clue-card auction-blind-card"><WagerStamp value="؟" label="مقفل" /><div><span>التلميحات مقفلة</span><p>ثبّتوا الرهان أولًا، بعدها يبدأ كشف التلميحات واحدة واحدة.</p></div><div className="evidence-tabs" aria-label="خمسة تلميحات ما زالت مخفية">{[1, 2, 3, 4, 5].map((clue) => <i key={clue}>{arabicNumber(clue)}</i>)}</div></section>
    <section className="bid-arena">
      <div className="bid-controls">{[5, 4, 3, 2, 1].map((clues) => {
        const pointValue = points[clues as keyof typeof points];
        const isCurrent = match.auction.currentBid === clues;
        const cluesLabel = clues === 1 ? 'تلميح واحد' : clues === 2 ? 'تلميحان' : `${arabicNumber(clues)} تلميحات`;
        const pointsLabel = pointValue === 1 ? 'نقطة' : pointValue === 2 ? 'نقطتان' : `${arabicNumber(pointValue)} نقاط`;
        return <button key={clues} data-bid={clues} className={isCurrent ? `current-bid ${match.auction.lastBidderId ?? ''}` : ''} disabled={clues > max} onClick={() => act({ type: 'PLACE_BID', teamId: match.auction.turnTeamId, clues }, 'bid')} aria-label={`أجيبها من ${cluesLabel}، ${pointsLabel}`}><small>قيمة الرهان</small><strong>{arabicNumber(clues)}</strong><span>{cluesLabel}</span><b>{pointsLabel}</b></button>;
      })}</div>
      <div className="auction-status"><span>{match.auction.currentBid ? 'قراركم الآن' : 'المزاد مفتوح'}</span><strong>{match.auction.currentBid ? 'تنزلون أو تمررون؟' : 'اختاروا أول رهان'}</strong><p>{match.auction.lastBidderId ? `الرهان الأخير عند ${match.teams[match.auction.lastBidderId].name}` : 'الفريق الحالي يبدأ'}</p>{match.auction.currentBid && <button className="pass-button" onClick={() => act({ type: 'PASS', teamId: match.auction.turnTeamId })}>خذوها — عليكم</button>}</div>
    </section>
  </div>;
}

function RoundResult({ match, target, act, onAdvance }: {
  match: MatchState;
  target: NonNullable<ReturnType<typeof targetById.get>>;
  act: (action: Action) => void;
  onAdvance: () => void;
}) {
  const result = createResultPresentation(match);
  const team = result.teamId ? match.teams[result.teamId] : undefined;
  const nextLabel = match.roundIndex + 1 < match.schedule.length ? 'الجولة التالية' : 'شوفوا النتيجة';
  const usedAbilities = [...new Set(match.round.usedAbilityIds)];
  return <div className={`result-stage result-${result.kind} ${result.teamId ?? 'neutral'}`} data-testid="round-result">
    <article className="result-answer">
      <span>الإجابة الصحيحة</span>
      <h1>{target.primaryAnswer}</h1>
      <div className="result-submitted"><small>الإجابة المسجّلة</small><b>{match.round.answeredText?.trim() || 'انتهى الوقت بلا إجابة'}</b></div>
      <p>{target.fact}</p>
      <details className="result-sources"><summary>المصدر ومراجعة الإجابة</summary><div>{target.sources.map((source, index) => <a key={source} href={source} target="_blank" rel="noreferrer">المصدر {arabicNumber(index + 1)}</a>)}</div><p>الصيغ المقبولة: {[target.primaryAnswer, ...target.acceptedAnswers].join(' · ')}</p></details>
    </article>
    <section className="result-payoff" aria-live="assertive">
      <small>{team ? team.name : 'نهاية الجولة'}</small>
      <h2>{result.title}</h2>
      <b className="result-change" dir="ltr">{result.change}</b>
      <RoundScoreEquation match={match} />
      {result.math && result.previousTotal !== undefined && result.newTotal !== undefined && <ScoreEquation previous={result.previousTotal} delta={result.delta} current={result.newTotal} floor={result.scoreFloorApplied} />}
      {result.newTotal !== undefined && <small className="updated-total">المجموع الجديد · {arabicNumber(result.newTotal)}</small>}
      {usedAbilities.length > 0 && <p className="result-abilities">القدرة المستخدمة: {usedAbilities.map((id) => displayAbility(id).label).join(' · ')}</p>}
      {result.scoreFloorApplied && <p className="result-score-floor">العقوبة ثابتة، والنتيجة ما تنزل تحت الصفر</p>}
      {!result.math && <p className="result-no-score">ما تغيّرت النتيجة</p>}
      {result.penaltyTeamId && result.kind !== 'failed-ajeebha' && result.kind !== 'failed-cut' && <p className="result-penalty">مع خصم <bdi dir="ltr">{formatPenalty(result.penaltyDelta)}</bdi> من {match.teams[result.penaltyTeamId].name}</p>}
    </section>
    <footer className="result-controls">
      <details className="result-correction">
        <summary>تصحيح يدوي للمنظّم</summary>
        <div>
          {match.round.attemptTeamId && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'main' })}>صحح للفريق الأساسي</button>}
          {(match.round.opponentOpportunityTeamId || match.round.stealTeamId) && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'opportunity' })}>صحح لفرصة الفريق الآخر</button>}
          {(match.round.ajeebhaTeamId || match.round.failedCutTeamId) && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'ajeebha' })}>صحح لأجيبها!</button>}
        </div>
      </details>
      <button className="button primary result-next" onClick={onAdvance}>{nextLabel}</button>
    </footer>
  </div>;
}

function RoundScoreEquation({ match }: { match: MatchState }) {
  const breakdown = match.round.scoreBreakdown;
  const scoredBase = match.round.resolution && match.round.resolution !== 'none' ? breakdown.base : 0;
  const parts = [
    { key: 'base', value: scoredBase },
    { key: 'bonus', value: breakdown.abilityBonus },
    { key: 'ability-penalty', value: breakdown.abilityPenalty },
    { key: 'cut-penalty', value: breakdown.cutPenalty },
    { key: 'host', value: breakdown.hostAdjustment },
  ].filter((part, index) => index === 0 || part.value !== 0);
  if (parts.length === 1 && parts[0].value === 0) return null;
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  return <div className="round-score-equation" dir="ltr" aria-label="تفصيل نقاط الجولة">
    {parts.map((part, index) => <span key={part.key}>{index > 0 && <i aria-hidden="true">{part.value >= 0 ? '+' : '−'}</i>}<bdi dir="ltr">{arabicNumber(Math.abs(part.value))}</bdi></span>)}
    <i aria-hidden="true">=</i><strong>{arabicNumber(Math.max(0, total))}</strong>
  </div>;
}

function formatPenalty(delta?: number): string {
  return delta && delta < 0 ? `−${arabicNumber(Math.abs(delta))}` : '−١';
}

function ScoreEquation({ previous, delta, current, floor = false }: { previous: number; delta: number; current: number; floor?: boolean }) {
  return <div className="result-score-math" dir="ltr" data-testid="result-score-math" aria-label={floor ? `${arabicNumber(previous)} إلى ${arabicNumber(current)}` : `${arabicNumber(previous)} ${delta >= 0 ? 'زائد' : 'ناقص'} ${arabicNumber(Math.abs(delta))} يساوي ${arabicNumber(current)}`}>
    <bdi dir="ltr">{arabicNumber(previous)}</bdi>
    <span aria-hidden="true">{floor ? ' ← ' : delta >= 0 ? ' + ' : ' − '}</span>
    {!floor && <bdi dir="ltr">{arabicNumber(Math.abs(delta))}</bdi>}
    {!floor && <span aria-hidden="true"> = </span>}
    <bdi dir="ltr">{arabicNumber(current)}</bdi>
  </div>;
}

function ClueStack({ target, visible }: { target: TargetWithHints; visible: number }) {
  const current = Math.max(0, visible - 1);
  return <div className="clue-table"><article className="current-clue"><WagerStamp value={arabicNumber(current + 1)} label="التلميح الحالي" /><HintDisplay target={target} index={current} /></article><ol className="clue-history" aria-label="سجل التلميحات">{[0, 1, 2, 3, 4].map((index) => <li key={`${target.id}-hint-${index}`} className={index < current ? 'past' : index === current ? 'current' : 'locked'}><span>{arabicNumber(index + 1)}</span><p>{index < current ? hintText(target, index) : index === current ? hintKind(target, index) === 'text' ? 'على الطاولة الآن' : 'وسائط على الطاولة الآن' : 'مقفل'}</p></li>)}</ol></div>;
}

function AttemptStage({ match, target, categoryName, answer, setAnswer, submit, inputRef, cutOpen, opponentId, act }: {
  match: MatchState; target: TargetWithHints; categoryName: string; answer: string; setAnswer: (value: string) => void; submit: () => void; inputRef: React.RefObject<HTMLInputElement | null>; cutOpen: boolean; opponentId?: TeamId; act: GameAct;
}) {
  const isAjeebha = match.phase === 'ajeebhaAttempt' || match.phase === 'cutAttempt';
  const isOpportunity = match.phase === 'opponentOpportunity' || match.phase === 'steal';
  const timer = isAjeebha ? match.round.cutTimerRemaining ?? match.rules.ajeebhaAnswerSeconds : match.round.timerRemaining;
  const title = isAjeebha ? 'أجيبها!' : isOpportunity ? 'الفرصة للفريق الآخر' : 'وقتكم بدأ';
  const answeringTeam = isAjeebha ? match.round.ajeebhaTeamId ?? match.round.failedCutTeamId : isOpportunity ? match.round.opponentOpportunityTeamId ?? match.round.stealTeamId : match.round.attemptTeamId;
  const totalTime = isAjeebha ? match.rules.ajeebhaAnswerSeconds : isOpportunity ? match.rules.opportunitySeconds : match.rules.mainAttemptSeconds;
  const progress = Math.max(0, Math.min(1, timer / totalTime));
  const currentIndex = Math.max(0, match.round.revealedClues - 1);
  const timerState = match.phase === 'mainAttempt' && match.tieBreak ? 'closed' : match.phase === 'mainAttempt' && match.round.timerElapsed < match.rules.cutUnlockSeconds ? 'protected' : timer <= 5 ? 'danger' : cutOpen ? 'open' : 'closed';
  const timerLabel = isAjeebha ? 'إجابة أجيبها!' : isOpportunity ? 'وقت الفريق الآخر' : timerState === 'protected' ? `الحماية · ${arabicNumber(Math.max(0, match.rules.cutUnlockSeconds - match.round.timerElapsed))}` : timerState === 'danger' ? 'الثواني الأخيرة' : timerState === 'open' ? 'أجيبها! متاحة' : 'أجيبها! مقفلة';
  const canRequestPurchasedHint = match.phase === 'mainAttempt' && match.round.revealedClues < (match.round.bid ?? 1);
  const canUsePriority = match.phase === 'mainAttempt' && Boolean(answeringTeam) && abilityAvailable(match, answeringTeam!, 'lockCut') && !match.round.priorityProtectedHint;
  const canUseRisk = match.phase === 'mainAttempt' && Boolean(answeringTeam) && abilityAvailable(match, answeringTeam!, 'riskBonus') && match.round.activeAbilityId !== 'riskBonus';
  const canRevealNext = match.phase === 'mainAttempt' && Boolean(answeringTeam) && match.round.revealedClues >= (match.round.bid ?? 1) && match.round.revealedClues < 5 && abilityAvailable(match, answeringTeam!, 'revealNext');
  return <div className={`attempt-stage attempt-${match.phase}`}>
    <header className="attempt-heading"><span>{categoryName}</span><h1>{title}</h1><p>{arabicNumber(match.round.revealedClues)} من ٥ تلميحات مكشوفة</p></header>
    {match.phase === 'mainAttempt' && match.round.failedCutTeamId && <div className="failed-cut-notice" role="status"><b>أجيبها! ما ضبطت</b><span>{formatPenalty(match.round.scoreBreakdown.interruptionPenalty)} على {match.teams[match.round.failedCutTeamId].name} · رجع الوقت للفريق الأساسي</span></div>}
    <section className="evidence-hand" aria-label={`${match.round.revealedClues} تلميحات مكشوفة من خمسة`}>
      <article className="current-evidence" data-testid="current-clue"><WagerStamp value={arabicNumber(currentIndex + 1)} label="التلميح الحالي" /><HintDisplay target={target} index={currentIndex} suspendMedia={match.phase === 'ajeebhaAttempt' || match.phase === 'cutAttempt'} /></article>
      <ol className="evidence-history" aria-label="تدرج التلميحات من ١ إلى ٥">{[0, 1, 2, 3, 4].map((index) => <li key={`${target.id}-attempt-hint-${index}`} className={index < currentIndex ? 'past' : index === currentIndex ? 'current' : 'locked'} style={{ '--card-index': index } as CSSProperties}><span>{arabicNumber(index + 1)}</span><b>{index < currentIndex ? hintText(target, index) : index === currentIndex ? hintKind(target, index) === 'text' ? 'الحالي' : 'وسائط' : 'مقفل'}</b></li>)}</ol>
    </section>
    <aside className={`attempt-console ${answeringTeam ?? 'blue'}`}>
      <div className="answering-team"><small>الإجابة عند</small><b>{answeringTeam ? match.teams[answeringTeam].name : ''}</b></div>
      <div className={`timer-ring timer-${timerState}`} style={{ '--timer-progress': `${progress * 360}deg` } as CSSProperties} data-testid="game-timer"><small>{timerLabel}</small><div><strong>{arabicNumber(timer)}</strong><span>ثانية</span></div></div>
      {canRequestPurchasedHint && <button className="ability-action request-hint-action" onClick={() => act({ type: 'REQUEST_NEXT_HINT' }, 'reveal')}><span>اكشفوا التلميح التالي</span><small>ضمن الرهان المثبت: {arabicNumber(match.round.bid ?? 1)} تلميحات</small></button>}
      {canUseRisk && answeringTeam && <AbilityButton abilityId="riskBonus" teamName={match.teams[answeringTeam].name} onClick={() => act({ type: 'USE_ABILITY', teamId: answeringTeam, abilityId: 'riskBonus' })} />}
      {canUsePriority && answeringTeam && <AbilityButton abilityId="lockCut" teamName={match.teams[answeringTeam].name} onClick={() => act({ type: 'USE_ABILITY', teamId: answeringTeam, abilityId: 'lockCut' })} />}
      {cutOpen && opponentId && <button className="cut-button" onClick={() => act({ type: 'ACTIVATE_AJEEBHA', teamId: opponentId }, 'cut')}><span>أجيبها!</span><small>{match.teams[opponentId].name} يوقف الوقت</small></button>}
      {canRevealNext && answeringTeam && <AbilityButton abilityId="revealNext" teamName={match.teams[answeringTeam].name} onClick={() => act({ type: 'USE_ABILITY', teamId: answeringTeam, abilityId: 'revealNext' })} />}
      <label className="answer-field"><span>اكتبوا نفس اللي قاله الكابتن</span><input ref={inputRef} name="captain-answer" value={answer} onChange={(event) => setAnswer(event.target.value.slice(0, 60))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); submit(); } }} autoComplete="off" placeholder="الإجابة هنا…" /></label>
      <button className="button primary wide answer-submit" disabled={!answer.trim()} onClick={submit}>ثبتوا إجابتكم</button>
    </aside>
  </div>;
}

function RoundRecap({ match, target, act }: { match: MatchState; target: NonNullable<ReturnType<typeof targetById.get>>; act: (action: Action) => void }) {
  return <div className="recap"><div><span>ملخص الجولة</span><h1>{target.primaryAnswer}</h1><p>{target.fact}</p><details><summary>مصادر البطاقة</summary>{target.sources.map((source) => <a key={source} href={source} target="_blank" rel="noreferrer">فتح المصدر</a>)}</details></div><div className="recap-score"><span>{match.teams.blue.name}<b>{arabicNumber(match.teams.blue.score)}</b></span><span>{match.teams.amber.name}<b>{arabicNumber(match.teams.amber.score)}</b></span></div><div className="manual-correction"><span>فاتنا جواب صحيح؟</span>{match.round.attemptTeamId && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'main' })}>احتساب يدوي للفريق الأساسي</button>}{(match.round.opponentOpportunityTeamId || match.round.stealTeamId) && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'opportunity' })}>احتساب يدوي لفرصة الفريق الآخر</button>}{(match.round.ajeebhaTeamId || match.round.failedCutTeamId) && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'ajeebha' })}>احتساب يدوي لأجيبها!</button>}</div><button className="button primary wide" onClick={() => act({ type: 'NEXT_ROUND' })}>{match.roundIndex + 1 < match.schedule.length ? 'الجولة اللي بعدها' : 'شوفوا النتيجة'}</button></div>;
}

function ControlDock({ match, replacement, muted, volume, onMute, onVolume, act, onPause, onExit }: { match: MatchState; replacement?: ScheduleRound; muted: boolean; volume: number; onMute: () => void; onVolume: (value: number) => void; act: GameAct; onPause: () => void; onExit: () => void }) {
  const canPause = ['preAuction', 'auction', 'bidLocked', 'hintLoading', 'hintReadingLock', 'clueReveal', 'mainAttempt', 'mainResult', 'ajeebhaAttempt', 'opponentOpportunity', 'cutAttempt', 'steal', 'answerReview', 'paused'].includes(match.phase);
  const canReplaceBeforeReveal = ['preAuction'].includes(match.phase);
  const canSkip = !['finalReveal', 'scoring', 'recap', 'results'].includes(match.phase);
  return <details className="game-menu" onToggle={(event) => { if (event.currentTarget.open && canPause && match.phase !== 'paused') onPause(); }}><summary aria-label="خيارات المباراة">خيارات</summary><div className="host-controls">
    <section><b>استعادة آمنة</b><button disabled={match.history.past.length === 0} onClick={() => act({ type: 'UNDO' })}>تراجع</button><button disabled={match.history.future.length === 0} onClick={() => act({ type: 'REDO' })}>إعادة</button><button disabled={!canPause} onClick={onPause}>{match.phase === 'paused' ? 'نكمل' : 'إيقاف مؤقت'}</button></section>
    <section><b>الجولة</b>{replacement && canReplaceBeforeReveal && <button onClick={() => act({ type: 'HOST_REPLACE_TARGET', replacement })}>غيّر الهدف قبل المزاد</button>}{replacement && canSkip && <button onClick={() => { if (window.confirm('نتجاوز البطاقة ونبدأ بديلة من نفس الفئة والصعوبة؟')) act({ type: 'HOST_SKIP_TARGET', replacement }); }}>تجاوز بطاقة معطوبة</button>}<button onClick={() => { if (window.confirm('نعيد الجولة الحالية من البداية؟')) act({ type: 'RESTART_ROUND' }); }}>إعادة الجولة</button></section>
    <section><b>تصحيح النقاط</b>{(['blue', 'amber'] as const).map((teamId) => <div className={`score-adjust ${teamId}`} key={teamId}><span>{match.teams[teamId].name}</span><button aria-label={`إنقاص نقطة من ${match.teams[teamId].name}`} onClick={() => act({ type: 'HOST_ADJUST_SCORE', teamId, delta: -1, reason: 'تصحيح المنظّم' })}>−١</button><button aria-label={`إضافة نقطة إلى ${match.teams[teamId].name}`} onClick={() => act({ type: 'HOST_ADJUST_SCORE', teamId, delta: 1, reason: 'تصحيح المنظّم' })}>+١</button></div>)}</section>
    <section><b>العرض والصوت</b><button onClick={() => void toggleFullscreen()} aria-label="تكبير الشاشة">ملء الشاشة</button><button onClick={onMute} aria-pressed={muted}>{muted ? 'شغّل الصوت' : 'اكتم الصوت'}</button><label><span>مستوى الصوت</span><input name="game-volume" aria-label="مستوى الصوت" type="range" min="0" max="1" step="0.1" value={volume} onChange={(event) => onVolume(Number(event.target.value))} /></label><button onClick={onExit}>الرئيسية</button></section>
  </div></details>;
}

async function toggleFullscreen() { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.(); else await document.exitFullscreen?.(); }

function Results({ match, setMatch, onExit }: { match: MatchState; setMatch: Dispatch<SetStateAction<MatchState | null>>; onExit: () => void }) {
  const navigate = useNavigate();
  const winnerId: TeamId = match.teams.blue.score > match.teams.amber.score ? 'blue' : 'amber';
  const lowestBid = (id: TeamId) => Math.min(...match.metrics.bids[id], 6);
  const boldId: TeamId = lowestBid('blue') <= lowestBid('amber') ? 'blue' : 'amber';
  const ajeebhaMetrics = match.metrics.ajeebha ?? match.metrics.cuts;
  const failedAjeebhaMetrics = match.metrics.failedAjeebha ?? match.metrics.failedCuts;
  const opportunityMetrics = match.metrics.opportunities ?? match.metrics.steals;
  const cutKing: TeamId = ajeebhaMetrics.blue >= ajeebhaMetrics.amber ? 'blue' : 'amber';
  const stealKing: TeamId = opportunityMetrics.blue >= opportunityMetrics.amber ? 'blue' : 'amber';
  const abilityUses = (id: TeamId) => Object.values(match.metrics.abilities[id]).reduce((sum, count) => sum + (count ?? 0), 0);
  const gap = Math.abs(match.teams.blue.score - match.teams.amber.score);
  const story = gap <= 2 ? `مباراة على آخر نقطة — الفارق ${arabicNumber(gap)}` : `${match.teams[winnerId].name} حسموها بفارق ${arabicNumber(gap)} نقاط`;
  return <main className={`results-shell winner-${winnerId}`} data-testid="final-winner"><div className="winner-crown" aria-hidden="true"><i /><i /><i /></div><span>أبطال أجيبها الليلة</span><h1>{match.teams[winnerId].name}</h1><p className="match-story-line">{story}</p><div className="podium"><article className={winnerId === 'blue' ? 'winner' : ''}><small>{match.teams.blue.name}</small><b>{arabicNumber(match.teams.blue.score)}</b><span>{arabicNumber(match.metrics.correct.blue)} جولات محسومة</span></article><div className="winner-stamp"><WagerStamp value="١" label="المركز" /></div><article className={winnerId === 'amber' ? 'winner' : ''}><small>{match.teams.amber.name}</small><b>{arabicNumber(match.teams.amber.score)}</b><span>{arabicNumber(match.metrics.correct.amber)} جولات محسومة</span></article></div><section className="match-story"><article><span>أجرأ مزايدة</span><b>{match.teams[boldId].name}</b><small>من {arabicNumber(lowestBid(boldId))} تلميحات</small></article><article><span>أجيبها! الناجحة / الفاشلة</span><b>{arabicNumber(ajeebhaMetrics.blue + ajeebhaMetrics.amber)} / {arabicNumber(failedAjeebhaMetrics.blue + failedAjeebhaMetrics.amber)}</b></article><article><span>فرص الفريق الآخر الناجحة</span><b>{arabicNumber(opportunityMetrics.blue + opportunityMetrics.amber)}</b><small>{match.teams[stealKing].name}</small></article><article><span>القدرات المستخدمة</span><b>{arabicNumber(abilityUses('blue') + abilityUses('amber'))}</b></article></section><section className="awards"><article><span>أدق أجيبها!</span><b>{match.teams[cutKing].name}</b></article><article><span>أكفأ إجابة</span><b>{match.teams[boldId].name}</b></article><article><span>أفضل استغلال للفرصة</span><b>{match.teams[stealKing].name}</b></article></section><div className="result-actions"><button className="button primary" onClick={() => { const teams = [match.teams.blue, match.teams.amber] as const; const abilities = { blue: Object.keys(teams[0].abilities) as AbilityId[], amber: Object.keys(teams[1].abilities) as AbilityId[] }; const fresh = createMatch({ teams: [{ id: 'blue', name: teams[0].name }, { id: 'amber', name: teams[1].name }], length: match.length, selections: match.selections, abilities, recentTargetIds: loadRecentTargets() }); rememberTargets(fresh.schedule.map((round) => round.targetId)); setMatch(fresh); navigate('/match'); }}>إعادة بنفس الإعداد</button><button className="button secondary" onClick={() => { onExit(); navigate('/setup'); }}>مباراة جديدة</button></div></main>;
}
