import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react';
import { useNavigate } from 'react-router-dom';
import { categoryById, targetById, targets } from '../content';
import { arabicNumber } from '../copy';
import { createMatch, transition, type Action, type MatchState, type Phase } from '../game/engine';
import { exportQuestionReports, loadQuestionReports, loadRecentTargets, resetRecentTargets } from '../game/persistence';
import type { ScheduleRound, TeamId } from '../game/schedule';
import { abilityCatalog, type AbilityId, type SelectableAbilityId } from '../game/rules';
import { useAudio } from '../audio';
import { CategoryPhoto, WagerStamp } from './Brand';
import { createResultPresentation } from './resultPresentation';
import { terminology } from '../terminology';

const timerPhases = new Set<Phase>(['mainAttempt', 'ajeebhaWindow', 'spokenAnswerFirst', 'spokenAnswerSecond']);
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
  secondChance: { label: 'قدرة سابقة' },
  lockCut: { label: 'الأولوية لنا', timing: 'قبل كشف التلميح الأخير' },
  revealNext: { label: 'تلميح زيادة' },
  replaceTarget: { label: 'غيّر الهدف' },
};

function displayAbility(abilityId: AbilityId) {
  const catalog = abilityId in abilityCatalog ? abilityCatalog[abilityId as SelectableAbilityId] : undefined;
  return { ...catalog, ...abilityDisplay[abilityId] };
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

function HintDisplay({ target, index, compact = false, suspendMedia = false, forceFallback = false, preflight = false, onPreflightChange, onRuntimeStatus }: { target: TargetWithHints; index: number; compact?: boolean; suspendMedia?: boolean; forceFallback?: boolean; preflight?: boolean; onPreflightChange?: (status: PreflightStatus) => void; onRuntimeStatus?: (status: PreflightStatus) => void }) {
  const hint = getHint(target, index);
  const text = answerSafeText(target, hintText(target, index), 'تلميح جاهز للعرض.');
  const kind = hintKind(target, index);
  const mediaItems = useMemo(() => hintMediaItems(hint), [hint]);
  const fallback = answerSafeText(target, typeof hint === 'string' ? text : hint.fallbackText ?? hint.fallback ?? hint.reducedMotionFallback ?? text, text);
  const [mediaStatuses, setMediaStatuses] = useState<readonly MediaStatus[]>([]);
  const effectiveStatuses = useMemo(() => mediaItems.map((media, mediaIndex) => mediaStatuses[mediaIndex] ?? emptyMediaStatus(inferMediaKind(media, kind), mediaSource(media))), [kind, mediaItems, mediaStatuses]);

  useEffect(() => {
    const status = aggregateMediaStatuses(effectiveStatuses, mediaItems.length > 0 && kind !== 'text' && !forceFallback);
    onPreflightChange?.(status);
    onRuntimeStatus?.(status);
  }, [effectiveStatuses, forceFallback, kind, mediaItems.length, onPreflightChange, onRuntimeStatus]);

  if (forceFallback) return <p>{fallback}</p>;
  if (!mediaItems.length || kind === 'text') return <p>{text}</p>;

  const updateMediaStatus = (mediaIndex: number, status: MediaStatus) => {
    setMediaStatuses(() => {
      const next = effectiveStatuses.map((item, indexItem) => indexItem === mediaIndex ? status : item);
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
  const [error, setError] = useState('');
  const target = targetById.get(match.round.schedule.targetId);
  const category = categoryById.get(match.round.schedule.categoryId);
  const respectful = target?.sensitivity === 'respectful';

  const act = useCallback((action: Action, cue?: Parameters<typeof play>[0]) => {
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
        return transition(current, { type: 'TICK' });
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [match.phase, setMatch]);

  useEffect(() => {
    const remaining = match.phase === 'spokenAnswerFirst' || match.phase === 'spokenAnswerSecond'
      ? match.round.spokenTimerRemaining
      : match.phase === 'ajeebhaWindow'
        ? match.round.ajeebhaWindowRemaining
        : match.round.timerRemaining;
    if ((remaining ?? 0) <= 5 && (remaining ?? 0) > 0 && timerPhases.has(match.phase)) play('urgent', respectful);
  }, [match.phase, match.round.ajeebhaWindowRemaining, match.round.spokenTimerRemaining, match.round.timerRemaining, play, respectful]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === ' ' && match.phase === 'paused') { event.preventDefault(); act({ type: 'RESUME' }); }
      if (event.key.toLowerCase() === 'm') toggleMute();
      if (event.key.toLowerCase() === 'f') void toggleFullscreen();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [act, match.phase, toggleMute]);

  useEffect(() => {
    if (match.phase === 'results') navigate('/results', { replace: true });
  }, [match.phase, navigate]);

  if (!target || !category) return <main className="fatal-state"><h1>هالبطاقة فيها مشكلة</h1><p>نرجع للبداية ونبدلها.</p><button className="button primary" onClick={() => { onExit(); navigate('/'); }}>العودة للبداية</button></main>;
  if (match.phase === 'results') return <Results match={match} setMatch={setMatch} onExit={onExit} />;

  const attemptTeam = match.round.attemptTeamId ? match.teams[match.round.attemptTeamId] : undefined;
  const opponentId: TeamId | undefined = attemptTeam ? (attemptTeam.id === 'blue' ? 'amber' : 'blue') : undefined;
  const advanceResult = () => act({ type: 'NEXT_ROUND' }, match.roundIndex + 1 >= match.schedule.length ? 'results' : 'score');
  const replacement = findReplacementRound(match);

  return <main className={`match-shell phase-${match.phase} ${respectful ? 'respectful' : ''}`}>
    <Scoreboard match={match} />
    <div className="round-track" role="progressbar" aria-label={`الجولة ${match.roundIndex + 1} من ${match.schedule.length}`} aria-valuemin={1} aria-valuemax={match.schedule.length} aria-valuenow={match.roundIndex + 1}><span style={{ transform: `scaleX(${(match.roundIndex + 1) / match.schedule.length})` }} /></div>
    <section className="game-stage" aria-live="polite">
      {match.tieBreak && <div className="tie-label">جولة كسر التعادل</div>}
      <StageContent match={match} target={target} categoryName={category.name} act={act} advanceResult={advanceResult} opponentId={opponentId} />
      {error && <p className="game-error" role="alert">{error}</p>}
    </section>
    <ControlDock match={match} replacement={replacement} muted={muted} volume={volume} onMute={toggleMute} onVolume={setVolume} act={act} onPause={() => act(match.phase === 'paused' ? { type: 'RESUME' } : { type: 'PAUSE' })} onExit={() => { if (window.confirm('تطلعون من المباراة؟ تقدرون تكملونها من الصفحة الرئيسية.')) navigate('/'); }} />
  </main>;
}

function Scoreboard({ match }: { match: MatchState }) {
  const activeTeamId = match.phase === 'auction'
    ? match.auction.turnTeamId
    : match.phase === 'spokenAnswerFirst'
      ? match.round.answerFlow?.firstTeamId
      : match.phase === 'spokenAnswerSecond'
        ? match.round.answerFlow?.secondTeamId
        : match.phase === 'ajeebhaWindow'
          ? match.round.attemptTeamId ? (match.round.attemptTeamId === 'blue' ? 'amber' : 'blue') : undefined
          : match.round.attemptTeamId;
  return <header className="scoreboard score-ribbon">
    {(['blue', 'amber'] as const).map((id) => {
      const cutState = match.round.ajeebhaUsed || match.round.ajeebhaTeamId === id || match.round.failedAjeebhaTeamId === id || !match.teams[id].cutAvailable ? 'used' : 'available';
      const cutLabel = cutState === 'available' ? 'أجيبها! جاهزة' : 'أجيبها! استُخدمت';
      const cutToken = cutState === 'available' ? 'أجيبها!' : 'استُخدمت';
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

function StageContent({ match, target, categoryName, act, advanceResult, opponentId }: {
  match: MatchState; target: NonNullable<ReturnType<typeof targetById.get>>; categoryName: string; act: (action: Action, cue?: Parameters<ReturnType<typeof useAudio>['play']>[0]) => void;
  advanceResult: () => void; opponentId?: TeamId;
}) {
  const phase = match.phase;
  const replacement = findReplacementRound(match);
  const ownerId = match.round.schedule.ownerTeamId;
  const canReplace = Boolean(replacement && abilityAvailable(match, ownerId, 'replaceTarget'));
  if (phase === 'paused') return <PausedStage match={match} target={target} act={act} />;
  if (phase === 'tieBreakCoin') return <div className="center-message"><span>تعادلتم</span><div className="coin" aria-hidden="true"><i /><i /></div><h1>قرعة عادلة للمزايدة</h1><p>{match.teams[match.auction.turnTeamId].name} يفتح المزاد</p><button className="button primary" onClick={() => act({ type: 'COIN_TOSS_COMPLETE' })}>شوفوا الفئة</button></div>;
  if (phase === 'matchReady' || phase === 'roundIntro' || phase === 'categoryReveal' || phase === 'preAuction') return <RoundIntroStage match={match} categoryName={categoryName} canReplace={canReplace} replacement={replacement} act={act} />;
  if (phase === 'firstClue') return <div className="center-message category-reveal"><span>استعادة آمنة</span><h1>{categoryName}</h1><p>التلميح مخفي حتى يثبت المزاد.</p><button className="button primary" onClick={() => act({ type: 'OPEN_AUCTION' })}>افتحوا المزاد</button></div>;
  if (phase === 'auction') return <Auction match={match} categoryName={categoryName} act={act} />;
  if (phase === 'bidLocked') return <div className="center-message lock-message"><span>ثبتت عليكم!</span><h1>{match.teams[match.round.attemptTeamId!].name}</h1><div className="locked-bid"><small>أجيبها من</small>{arabicNumber(match.round.bid ?? 0)}</div><p>قيمة الجولة {arabicNumber(match.round.value)} نقاط</p><button className="button primary" onClick={() => act({ type: 'REQUEST_FIRST_HINT' }, 'lock')}>حمّلوا أول تلميح</button></div>;
  if (phase === 'hintLoading') return <HintLoadingStage match={match} target={target} categoryName={categoryName} backupReplacement={findReplacementRound(match, true)} act={act} />;
  if (phase === 'hintReadingLock') return <HintReadingStage match={match} target={target} categoryName={categoryName} act={act} />;
  if (phase === 'clueReveal') return <ProgressiveClueReveal match={match} target={target} categoryName={categoryName} act={act} />;
  if (phase === 'ajeebhaWindow') return <AjeebhaWindowStage match={match} act={act} opponentId={opponentId} />;
  if (phase === 'spokenAnswerFirst' || phase === 'spokenAnswerSecond') return <SpokenAnswerStage match={match} target={target} act={act} />;
  if (phase === 'hostJudgment') return <HostJudgmentStage match={match} target={target} act={act} />;
  if (phase === 'mainResult') return <HostJudgmentStage match={match} target={target} act={act} />;
  if (phase === 'answerReview') return <AnswerReview match={match} target={target} act={act} />;
  if (phase === 'roundResult' || phase === 'finalReveal') return <RoundResult match={match} target={target} act={act} onAdvance={advanceResult} />;
  if (phase === 'scoring') return <div className={`score-scene ${match.round.resolution === 'none' ? 'score-none' : 'score-gain'}`}><span>ثبتت النتيجة</span><h1>{match.round.resolution && match.round.resolution !== 'none' ? `+${arabicNumber(match.round.value)}` : 'بدون نقاط'}</h1><div><b>{match.teams.blue.name}<strong>{arabicNumber(match.teams.blue.score)}</strong></b><i /><b>{match.teams.amber.name}<strong>{arabicNumber(match.teams.amber.score)}</strong></b></div><button className="button primary" onClick={() => act({ type: 'COMPLETE_SCORING' })}>ملخص الجولة</button></div>;
  if (phase === 'recap') return <RoundRecap match={match} target={target} act={act} />;
  if (phase === 'mainAttempt' || phase === 'ajeebhaAttempt' || phase === 'opponentOpportunity' || phase === 'cutAttempt' || phase === 'steal') return <AttemptStage match={match} target={target} categoryName={categoryName} opponentId={opponentId} act={act} />;
  return null;
}

function PausedStage({ match, target, act }: { match: MatchState; target: TargetWithHints; act: GameAct }) {
  const pendingTeams = (['blue', 'amber'] as const).filter((teamId) => match.abilityReselection?.[teamId]);
  return <div className="center-message paused-stage">
    <span>{match.recoveryNotice ? 'استعادة المباراة' : 'المباراة موقفة'}</span>
    <h1>{match.recoveryNotice ? 'نكملها بأمان' : 'خذوا راحتكم'}</h1>
    {match.round.revealedClues > 0 && !match.recoveryNotice && <HintDisplay target={target} index={Math.max(0, match.round.revealedClues - 1)} />}
    <p>{match.recoveryNotice ?? 'المؤقت ثابت. تقدرون تعيدون تشغيل الوسيط من الخيارات، ثم تكملون.'}</p>
    {pendingTeams.map((teamId) => <section className="migration-ability-picker" key={teamId}>
      <b>اختيار قدرة بديلة لـ {match.teams[teamId].name}</b>
      <div>{(Object.keys(abilityCatalog) as SelectableAbilityId[])
        .filter((abilityId) => !match.teams[teamId].abilities[abilityId])
        .map((abilityId) => <button key={abilityId} onClick={() => act({ type: 'SELECT_MIGRATION_ABILITY', teamId, abilityId })}>{abilityCatalog[abilityId].label}</button>)}</div>
    </section>)}
    <button className="button primary" disabled={pendingTeams.length > 0} onClick={() => act({ type: 'RESUME' })}>نكمل</button>
  </div>;
}

function RoundIntroStage({ match, categoryName, canReplace, replacement, act }: {
  match: MatchState;
  categoryName: string;
  canReplace: boolean;
  replacement?: ScheduleRound;
  act: GameAct;
}) {
  const ownerId = match.round.schedule.ownerTeamId;
  return <div className="round-intro-stage">
    <div className="round-intro-photo" data-category={match.round.schedule.categoryId}><CategoryPhoto id={match.round.schedule.categoryId} /></div>
    <section className="round-intro-copy">
      <span>الجولة {arabicNumber(match.roundIndex + 1)}</span>
      <h1>{categoryName}</h1>
      <dl>
        <div><dt>الفئة عند</dt><dd>{match.teams[ownerId].name}</dd></div>
        <div><dt>يفتح المزاد</dt><dd>{match.teams[match.auction.turnTeamId].name}</dd></div>
      </dl>
      <div className="round-intro-actions">
        {canReplace && replacement && <AbilityButton abilityId="replaceTarget" teamName={match.teams[ownerId].name} onClick={() => act({ type: 'USE_ABILITY', teamId: ownerId, abilityId: 'replaceTarget', replacement })} />}
        <button className="button primary" onClick={() => act({ type: 'OPEN_AUCTION' }, 'reveal')}>افتحوا المزاد</button>
      </div>
    </section>
  </div>;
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

function HintLoadingStage({ match, target, categoryName, backupReplacement, act }: { match: MatchState; target: TargetWithHints; categoryName: string; backupReplacement?: ScheduleRound; act: GameAct }) {
  const hintNumber = match.round.pendingHintNumber ?? Math.min(5, match.round.revealedClues + 1);
  const isFirstHint = hintNumber === 1 && match.round.revealedClues === 0;
  const upcomingIndex = Math.max(0, hintNumber - 1);
  const upcomingHint = getHint(target, upcomingIndex);
  const hasMedia = hintKind(target, upcomingIndex) !== 'text' && hintMediaItems(upcomingHint).length > 0;
  const [preflight, setPreflight] = useState<PreflightStatus>(() => aggregateMediaStatuses([], hasMedia));
  const [manualComplete, setManualComplete] = useState(false);
  const autoReadySent = useRef(false);
  const canReveal = !preflight.failed && (preflight.complete || manualComplete || !hasMedia);
  const canConfirmPlayback = hasMedia && preflight.playable && preflight.canComplete && !preflight.complete;

  useEffect(() => {
    if (!isFirstHint && canReveal && !autoReadySent.current) {
      autoReadySent.current = true;
      act({ type: 'HINT_READY' }, 'reveal');
    }
  }, [act, canReveal, isFirstHint]);

  return <div className={`hint-loading-stage ${isFirstHint ? 'question-preflight' : 'next-hint-preload'}`}>
    <span>{categoryName}</span>
    <h1>{isFirstHint ? 'التلميح يتحضّر' : `التلميح ${arabicNumber(hintNumber)} يتحضّر`}</h1>
    <div className="hint-loader" aria-hidden="true"><i /><i /><i /></div>
    <div className="hint-preflight-card">
      <HintDisplay target={target} index={upcomingIndex} compact preflight onPreflightChange={setPreflight} />
    </div>
    {hasMedia && <p>يبقى التلميح في التحضير حتى تجهز الوسائط.</p>}
    {preflight.failed && <p className="hint-fallback-note" role="status">تعذر تشغيل الوسائط. استخدموا التلميح الاحتياطي وكملوا الجولة.</p>}
    {canConfirmPlayback && <button type="button" className="button secondary on-dark" onClick={() => setManualComplete(true)}>اكتمل تشغيل الوسائط</button>}
    <div className="hint-loading-actions">
      {isFirstHint && <button className="button primary" disabled={!canReveal} onClick={() => act({ type: 'HINT_READY' }, 'reveal')}>{preflight.buffering ? 'انتظروا انتهاء التحضير' : 'التلميح جاهز'}</button>}
      <button className="button secondary on-dark" onClick={() => act(hintNumber === 1 && match.round.revealedClues === 0 && backupReplacement
        ? { type: 'USE_BACKUP_TARGET', replacement: backupReplacement, reason: 'host-backup-target' }
        : { type: 'HINT_FAILED', reason: 'host-backup-hint' })}>استخدم تلميح احتياطي</button>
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
    <div className="submitted-answer"><small>إجابة من حفظ سابق</small><b>{review.answer}</b></div>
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

function findReplacementRound(match: MatchState, textSafe = false): ScheduleRound | undefined {
  const current = match.round.schedule;
  const unavailable = new Set([...match.schedule.map((round) => round.targetId), ...(match.round.discardedTargetIds ?? [])]);
  const candidate = targets.find((target) => target.categoryId === current.categoryId
    && target.difficulty === current.difficulty
    && (!textSafe || target.hints.every((hint) => hint.type === 'text'))
    && !unavailable.has(target.id));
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
        return <button key={clues} data-bid={clues} className={isCurrent ? `current-bid ${match.auction.lastBidderId ?? ''}` : ''} disabled={clues > max} onClick={() => act({ type: 'PLACE_BID', teamId: match.auction.turnTeamId, clues }, 'bid')} aria-label={`ننزل إلى ${cluesLabel}، ${pointsLabel}`}><small>قيمة الرهان</small><strong>{arabicNumber(clues)}</strong><span>ننزل إلى {arabicNumber(clues)}</span><b>{pointsLabel}</b></button>;
      })}</div>
      <div className="auction-status"><span>{match.auction.currentBid ? 'قراركم الآن' : 'المزاد مفتوح'}</span><strong>{match.auction.currentBid ? terminology.auctionQuestion : 'اختاروا أول رهان'}</strong><p>{match.auction.lastBidderId ? `الرهان الأخير عند ${match.teams[match.auction.lastBidderId].name}` : 'الفريق الحالي يبدأ'}</p>{match.auction.currentBid && <button className="pass-button" onClick={() => act({ type: 'PASS', teamId: match.auction.turnTeamId })}>{terminology.withdraw}</button>}</div>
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
      <p>{target.fact}</p>
      <details className="result-sources"><summary>المصدر ومراجعة الإجابة</summary><div>{target.sources.map((source, index) => <a key={source} href={source} target="_blank" rel="noreferrer">المصدر {arabicNumber(index + 1)}</a>)}</div><p>الصيغ المقبولة: {[target.primaryAnswer, ...target.acceptedAnswers].join(' · ')}</p></details>
    </article>
    <section className="result-payoff" aria-live="assertive">
      <small>{team ? team.name : 'نهاية الجولة'}</small>
      <h2>{result.title}</h2>
      <b className="result-change" dir="ltr">{result.change}</b>
      <RoundScoreEquation match={match} />
      {result.math && result.previousTotal !== undefined && result.newTotal !== undefined && <ScoreEquation previous={result.previousTotal} delta={result.delta} current={result.newTotal} />}
      {result.newTotal !== undefined && <small className="updated-total">المجموع الجديد · {arabicNumber(result.newTotal)}</small>}
      {usedAbilities.length > 0 && <p className="result-abilities">القدرة المستخدمة: {usedAbilities.map((id) => displayAbility(id).label).join(' · ')}</p>}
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
    <i aria-hidden="true">=</i><strong>{arabicNumber(total)}</strong>
  </div>;
}

function formatPenalty(delta?: number): string {
  return delta && delta < 0 ? `−${arabicNumber(Math.abs(delta))}` : '−١';
}

function ScoreEquation({ previous, delta, current }: { previous: number; delta: number; current: number }) {
  return <div className="result-score-math" dir="ltr" data-testid="result-score-math" aria-label={`${arabicNumber(previous)} ${delta >= 0 ? 'زائد' : 'ناقص'} ${arabicNumber(Math.abs(delta))} يساوي ${arabicNumber(current)}`}>
    <bdi dir="ltr">{arabicNumber(previous)}</bdi>
    <span aria-hidden="true">{delta >= 0 ? ' + ' : ' − '}</span>
    <bdi dir="ltr">{arabicNumber(Math.abs(delta))}</bdi>
    <span aria-hidden="true"> = </span>
    <bdi dir="ltr">{arabicNumber(current)}</bdi>
  </div>;
}

function ClueStack({ target, visible }: { target: TargetWithHints; visible: number }) {
  const current = Math.max(0, visible - 1);
  return <div className="clue-table"><article className="current-clue"><WagerStamp value={arabicNumber(current + 1)} label="التلميح الحالي" /><HintDisplay target={target} index={current} /></article><ol className="clue-history" aria-label="سجل التلميحات">{[0, 1, 2, 3, 4].map((index) => <li key={`${target.id}-hint-${index}`} className={index < current ? 'past' : index === current ? 'current' : 'locked'}><span>{arabicNumber(index + 1)}</span><p>{index < current ? hintText(target, index) : index === current ? hintKind(target, index) === 'text' ? 'على الطاولة الآن' : 'وسائط على الطاولة الآن' : 'مقفل'}</p></li>)}</ol></div>;
}

function AttemptStage({ match, target, categoryName, opponentId, act }: {
  match: MatchState; target: TargetWithHints; categoryName: string; opponentId?: TeamId; act: GameAct;
}) {
  const isAjeebha = match.phase === 'ajeebhaAttempt' || match.phase === 'cutAttempt';
  const isOpportunity = match.phase === 'opponentOpportunity' || match.phase === 'steal';
  const timer = isAjeebha ? match.round.cutTimerRemaining ?? match.rules.ajeebhaAnswerSeconds : match.round.timerRemaining;
  const title = isAjeebha ? 'أجيبها!' : isOpportunity ? 'الفرصة للفريق الآخر' : 'وقت التفكير';
  const answeringTeam = isAjeebha ? match.round.ajeebhaTeamId ?? match.round.failedCutTeamId : isOpportunity ? match.round.opponentOpportunityTeamId ?? match.round.stealTeamId : match.round.attemptTeamId;
  const totalTime = isAjeebha ? match.rules.ajeebhaAnswerSeconds : isOpportunity ? match.rules.opportunitySeconds : match.rules.mainAttemptSeconds;
  const progress = Math.max(0, Math.min(1, timer / totalTime));
  const currentIndex = Math.max(0, match.round.revealedClues - 1);
  const timerState = timer <= 5 ? 'danger' : 'protected';
  const timerLabel = isAjeebha ? 'إجابة أجيبها!' : isOpportunity ? 'وقت الفريق الآخر' : 'وقت خاص للفريق';
  const canRequestPurchasedHint = match.phase === 'mainAttempt' && match.round.revealedClues < (match.round.bid ?? 1);
  const canUsePriority = match.phase === 'mainAttempt' && Boolean(answeringTeam) && abilityAvailable(match, answeringTeam!, 'lockCut') && !match.round.priorityProtectedHint;
  const canRevealNext = match.phase === 'mainAttempt' && Boolean(answeringTeam) && match.round.revealedClues >= (match.round.bid ?? 1) && match.round.revealedClues < 5 && abilityAvailable(match, answeringTeam!, 'revealNext');
  const handleRuntimeStatus = useCallback((status: PreflightStatus) => {
    act({ type: status.buffering || status.loading ? 'MEDIA_BUFFERING' : 'MEDIA_PLAYABLE' });
  }, [act]);
  return <div className={`attempt-stage attempt-${match.phase}`}>
    <header className="attempt-heading"><span>{categoryName}</span><h1>{title}</h1><p>{arabicNumber(match.round.revealedClues)} من ٥ تلميحات مكشوفة</p></header>
    {match.phase === 'mainAttempt' && match.round.failedCutTeamId && <div className="failed-cut-notice" role="status"><b>أجيبها! ما ضبطت</b><span>{formatPenalty(match.round.scoreBreakdown.interruptionPenalty)} على {match.teams[match.round.failedCutTeamId].name} · رجع الوقت للفريق الأساسي</span></div>}
    <section className="evidence-hand" aria-label={`${match.round.revealedClues} تلميحات مكشوفة من خمسة`}>
      <article className="current-evidence" data-testid="current-clue"><WagerStamp value={arabicNumber(currentIndex + 1)} label="التلميح الحالي" /><HintDisplay target={target} index={currentIndex} forceFallback={match.round.hintLoadStatus === 'fallback'} suspendMedia={match.phase === 'ajeebhaAttempt' || match.phase === 'cutAttempt'} onRuntimeStatus={handleRuntimeStatus} /></article>
      <ol className="evidence-history" aria-label="تدرج التلميحات من ١ إلى ٥">{[0, 1, 2, 3, 4].map((index) => <li key={`${target.id}-attempt-hint-${index}`} className={index < currentIndex ? 'past' : index === currentIndex ? 'current' : 'locked'} style={{ '--card-index': index } as CSSProperties}><span>{arabicNumber(index + 1)}</span><b>{index < currentIndex ? hintText(target, index) : index === currentIndex ? hintKind(target, index) === 'text' ? 'الحالي' : 'وسائط' : 'مقفل'}</b></li>)}</ol>
    </section>
    <aside className={`attempt-console ${answeringTeam ?? 'blue'}`}>
      <div className="answering-team"><small>الإجابة عند</small><b>{answeringTeam ? match.teams[answeringTeam].name : ''}</b></div>
      <div className={`timer-ring timer-${timerState}`} style={{ '--timer-progress': `${progress * 360}deg` } as CSSProperties} data-testid="game-timer"><small>{timerLabel}</small><div><strong>{arabicNumber(timer)}</strong><span>ثانية</span></div></div>
      <button className="ability-action answer-now-action" onClick={() => act({ type: 'START_SPOKEN_ANSWER' }, 'lock')}><span>{terminology.answerNow}</span><small>ثبّت إجابة الفريقين شفهيًا</small></button>
      {canRequestPurchasedHint && <button className="ability-action request-hint-action" onClick={() => act({ type: 'REQUEST_NEXT_HINT' }, 'reveal')}><span>{terminology.nextHint}</span><small>قبل الكشف تظهر نافذة أجيبها!</small></button>}
      {canUsePriority && answeringTeam && <AbilityButton abilityId="lockCut" teamName={match.teams[answeringTeam].name} onClick={() => act({ type: 'USE_ABILITY', teamId: answeringTeam, abilityId: 'lockCut' })} />}
      {opponentId && !match.round.ajeebhaUsed && <div className="ajeebha-locked-note">أجيبها! تظهر للخصم بعد انتهاء الوقت أو طلب التلميح التالي.</div>}
      {canRevealNext && answeringTeam && <AbilityButton abilityId="revealNext" teamName={match.teams[answeringTeam].name} onClick={() => act({ type: 'USE_ABILITY', teamId: answeringTeam, abilityId: 'revealNext' })} />}
    </aside>
  </div>;
}

function AjeebhaWindowStage({ match, act, opponentId }: { match: MatchState; act: GameAct; opponentId?: TeamId }) {
  const remaining = match.round.ajeebhaWindowRemaining ?? match.rules.ajeebhaDecisionSeconds;
  const nextHint = match.round.nextHintNumber ?? match.round.revealedClues + 1;
  const progress = Math.max(0, Math.min(1, remaining / match.rules.ajeebhaDecisionSeconds));
  return <div className="ajeebha-window-stage">
    <section>
      <span>نافذة أجيبها!</span>
      <h1>{opponentId ? match.teams[opponentId].name : 'الفريق الآخر'}</h1>
      <p>تستخدمون أجيبها! أو نفتح التلميح {arabicNumber(nextHint)}.</p>
    </section>
    <div className={`timer-ring ${remaining <= 2 ? 'timer-danger' : 'timer-open'}`} style={{ '--timer-progress': `${progress * 360}deg` } as CSSProperties}>
      <small>قرار سريع</small><div><strong>{arabicNumber(remaining)}</strong><span>ثواني</span></div>
    </div>
    <div className="ajeebha-window-actions">
      {opponentId && <button className="cut-button" onClick={() => act({ type: 'ACTIVATE_AJEEBHA', teamId: opponentId }, 'cut')}><span>أجيبها!</span><small>{match.teams[opponentId].name} يجاوب أولًا</small></button>}
      <button className="button primary" onClick={() => act({ type: 'ALLOW_NEXT_HINT' }, 'reveal')}>افتحوا التلميح التالي</button>
    </div>
  </div>;
}

function SpokenAnswerStage({ match, target, act }: { match: MatchState; target: TargetWithHints; act: GameAct }) {
  const flow = match.round.answerFlow;
  if (!flow) return null;
  const slot = match.phase === 'spokenAnswerFirst' ? 'first' : 'second';
  const speakerId = slot === 'first' ? flow.firstTeamId : flow.secondTeamId;
  const remaining = match.round.spokenTimerRemaining ?? match.rules.spokenAnswerSeconds;
  const progress = Math.max(0, Math.min(1, remaining / match.rules.spokenAnswerSeconds));
  const canUseRisk = abilityAvailable(match, speakerId, 'riskBonus') && !flow.riskTeamIds.includes(speakerId);
  return <div className={`spoken-stage speaker-${speakerId}`}>
    <section className="spoken-copy">
      <span>{flow.path === 'ajeebha' && slot === 'first' ? 'أجيبها!' : slot === 'first' ? 'الإجابة الأولى' : 'إجابة مضادة'}</span>
      <h1>{match.teams[speakerId].name}</h1>
      <p>{slot === 'first' ? 'خلّوا الفريق يقول إجابته بصوت واضح، ثم ثبّتها.' : 'الفريق الآخر له جواب واحد. لا تكشف الإجابة الرسمية الآن.'}</p>
    </section>
    <article className="spoken-hint-card"><WagerStamp value={arabicNumber(match.round.revealedClues)} label="آخر تلميح" /><HintDisplay target={target} index={Math.max(0, match.round.revealedClues - 1)} suspendMedia /></article>
    <aside className="spoken-console">
      <div className={`timer-ring ${remaining <= 5 ? 'timer-danger' : 'timer-open'}`} style={{ '--timer-progress': `${progress * 360}deg` } as CSSProperties}>
        <small>وقت الإجابة</small><div><strong>{arabicNumber(remaining)}</strong><span>ثانية</span></div>
      </div>
      {canUseRisk && <AbilityButton abilityId="riskBonus" teamName={match.teams[speakerId].name} onClick={() => act({ type: 'USE_ABILITY', teamId: speakerId, abilityId: 'riskBonus' })} />}
      {flow.riskTeamIds.includes(speakerId) && <p className="risk-armed" role="status">دبل النقاط مفعّل: الصحيح +٢، والخطأ −١.</p>}
      <button className="button primary wide" onClick={() => act(slot === 'first' ? { type: 'LOCK_FIRST_ANSWER' } : { type: 'LOCK_SECOND_ANSWER' }, 'lock')}>{slot === 'first' ? 'ثبّت إجابة الفريق الأول' : 'ثبّت إجابة الفريق الثاني'}</button>
    </aside>
  </div>;
}

function HostJudgmentStage({ match, target, act }: { match: MatchState; target: NonNullable<ReturnType<typeof targetById.get>>; act: GameAct }) {
  const flow = match.round.answerFlow;
  if (!flow) return null;
  const preview = previewJudgment(match);
  const firstMarked = flow.firstCorrect !== undefined;
  const secondMarked = flow.secondCorrect !== undefined;
  return <div className="host-judgment-stage">
    <section className="judgment-answer">
      <span>الحكم عند المنظّم</span>
      <h1>{target.primaryAnswer}</h1>
      <p>{[target.primaryAnswer, ...target.acceptedAnswers].join(' · ')}</p>
    </section>
    <section className="judgment-teams" aria-label="حكم إجابات الفريقين">
      {(['first', 'second'] as const).map((slot) => {
        const teamId = slot === 'first' ? flow.firstTeamId : flow.secondTeamId;
        const marked = slot === 'first' ? flow.firstCorrect : flow.secondCorrect;
        return <article key={slot} className={`${teamId} ${marked === true ? 'correct' : marked === false ? 'incorrect' : ''}`}>
          <small>{slot === 'first' ? 'جاوب أولًا' : 'الجواب المضاد'}</small>
          <h2>{match.teams[teamId].name}</h2>
          <div className="judgment-buttons">
            <button className="button success" aria-pressed={marked === true} onClick={() => act({ type: 'MARK_ANSWER', slot, correct: true }, 'correct')}>صحيح</button>
            <button className="button danger" aria-pressed={marked === false} onClick={() => act({ type: 'MARK_ANSWER', slot, correct: false }, 'wrong')}>خطأ</button>
          </div>
        </article>;
      })}
    </section>
    <section className="judgment-preview" aria-live="polite">
      <b className="blue" dir="ltr">{preview.blue}</b>
      <b className="amber" dir="ltr">{preview.amber}</b>
    </section>
    <button className="button primary judgment-confirm" disabled={!firstMarked || !secondMarked} onClick={() => act({ type: 'CONFIRM_JUDGMENT' }, 'score')}>ثبّت الحكم واعرض النتيجة</button>
  </div>;
}

function previewJudgment(match: MatchState): Record<TeamId, string> {
  const flow = match.round.answerFlow;
  if (!flow || flow.firstCorrect === undefined || flow.secondCorrect === undefined) return { blue: '٠', amber: '٠' };
  const risk = (teamId: TeamId) => flow.riskTeamIds.includes(teamId);
  const reward = (teamId: TeamId) => match.round.value + (risk(teamId) ? match.rules.riskBonusCorrect : 0);
  const deltas: Record<TeamId, number> = { blue: 0, amber: 0 };
  if (flow.path === 'normal') {
    if (flow.firstCorrect) deltas[flow.firstTeamId] = reward(flow.firstTeamId);
    else if (flow.secondCorrect) deltas[flow.secondTeamId] = reward(flow.secondTeamId);
    else deltas[flow.firstTeamId] = -1;
  } else if (flow.firstCorrect) deltas[flow.firstTeamId] = reward(flow.firstTeamId);
  else {
    deltas[flow.firstTeamId] = -1;
    if (flow.secondCorrect) deltas[flow.secondTeamId] = reward(flow.secondTeamId);
  }
  if (!flow.firstCorrect && risk(flow.firstTeamId)) deltas[flow.firstTeamId] = -1;
  if (!flow.secondCorrect && risk(flow.secondTeamId)) deltas[flow.secondTeamId] = -1;
  return { blue: formatSignedPreview(deltas.blue), amber: formatSignedPreview(deltas.amber) };
}

function formatSignedPreview(value: number): string {
  if (value === 0) return '٠';
  return `${value > 0 ? '+' : '−'}${arabicNumber(Math.abs(value))}`;
}

function RoundRecap({ match, target, act }: { match: MatchState; target: NonNullable<ReturnType<typeof targetById.get>>; act: (action: Action) => void }) {
  return <div className="recap"><div><span>ملخص الجولة</span><h1>{target.primaryAnswer}</h1><p>{target.fact}</p><details><summary>مصادر البطاقة</summary>{target.sources.map((source) => <a key={source} href={source} target="_blank" rel="noreferrer">فتح المصدر</a>)}</details></div><div className="recap-score"><span>{match.teams.blue.name}<b>{arabicNumber(match.teams.blue.score)}</b></span><span>{match.teams.amber.name}<b>{arabicNumber(match.teams.amber.score)}</b></span></div><div className="manual-correction"><span>فاتنا جواب صحيح؟</span>{match.round.attemptTeamId && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'main' })}>احتساب يدوي للفريق الأساسي</button>}{(match.round.opponentOpportunityTeamId || match.round.stealTeamId) && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'opportunity' })}>احتساب يدوي لفرصة الفريق الآخر</button>}{(match.round.ajeebhaTeamId || match.round.failedCutTeamId) && <button onClick={() => act({ type: 'MANUAL_CORRECT', subject: 'ajeebha' })}>احتساب يدوي لأجيبها!</button>}</div><button className="button primary wide" onClick={() => act({ type: 'NEXT_ROUND' })}>{match.roundIndex + 1 < match.schedule.length ? 'الجولة اللي بعدها' : 'شوفوا النتيجة'}</button></div>;
}

function ControlDock({ match, replacement, muted, volume, onMute, onVolume, act, onPause, onExit }: { match: MatchState; replacement?: ScheduleRound; muted: boolean; volume: number; onMute: () => void; onVolume: (value: number) => void; act: GameAct; onPause: () => void; onExit: () => void }) {
  const canPause = ['roundIntro', 'preAuction', 'auction', 'bidLocked', 'hintLoading', 'hintReadingLock', 'clueReveal', 'mainAttempt', 'ajeebhaWindow', 'spokenAnswerFirst', 'spokenAnswerSecond', 'hostJudgment', 'mainResult', 'ajeebhaAttempt', 'opponentOpportunity', 'cutAttempt', 'steal', 'answerReview', 'paused'].includes(match.phase);
  const canReplaceBeforeReveal = ['roundIntro', 'preAuction'].includes(match.phase);
  const canSkip = !['finalReveal', 'scoring', 'recap', 'results'].includes(match.phase);
  return <details className="game-menu" onToggle={(event) => { if (event.currentTarget.open && canPause && match.phase !== 'paused') onPause(); }}><summary aria-label="خيارات المباراة">خيارات</summary><div className="host-controls">
    <section><b>استعادة آمنة</b><button disabled={match.history.past.length === 0} onClick={() => act({ type: 'UNDO' })}>تراجع</button><button disabled={match.history.future.length === 0} onClick={() => act({ type: 'REDO' })}>إعادة</button><button disabled={!canPause} onClick={onPause}>{match.phase === 'paused' ? 'نكمل' : 'إيقاف مؤقت'}</button></section>
    <section><b>الجولة</b>{replacement && canReplaceBeforeReveal && <button onClick={() => act({ type: 'HOST_REPLACE_TARGET', replacement })}>غيّر الهدف قبل المزاد</button>}{replacement && canSkip && <button onClick={() => { if (window.confirm('نتجاوز البطاقة ونبدأ بديلة من نفس الفئة والصعوبة؟')) act({ type: 'HOST_SKIP_TARGET', replacement }); }}>تجاوز بطاقة معطوبة</button>}<button onClick={() => { if (window.confirm('نعيد الجولة الحالية من البداية؟')) act({ type: 'RESTART_ROUND' }); }}>إعادة الجولة</button></section>
    <section><b>{terminology.reportQuestion}</b><div className="report-reasons">{([
      ['factual-error', 'خطأ في المعلومة'], ['missing-answer', 'إجابة مقبولة ناقصة'], ['unclear-wording', 'صياغة غير واضحة'],
      ['too-revealing', 'تلميح كاشف'], ['media-failure', 'مشكلة في الوسائط'], ['other', 'سبب آخر'],
    ] as const).map(([reason, label]) => <button key={reason} onClick={() => act({ type: 'REPORT_QUESTION', reason })}>{label}</button>)}</div><button onClick={downloadQuestionReports}>تصدير البلاغات ({arabicNumber(loadQuestionReports().length)})</button></section>
    <section><b>تصحيح النقاط</b>{(['blue', 'amber'] as const).map((teamId) => <div className={`score-adjust ${teamId}`} key={teamId}><span>{match.teams[teamId].name}</span><button aria-label={`إنقاص نقطة من ${match.teams[teamId].name}`} onClick={() => act({ type: 'HOST_ADJUST_SCORE', teamId, delta: -1, reason: 'تصحيح المنظّم' })}>−١</button><button aria-label={`إضافة نقطة إلى ${match.teams[teamId].name}`} onClick={() => act({ type: 'HOST_ADJUST_SCORE', teamId, delta: 1, reason: 'تصحيح المنظّم' })}>+١</button></div>)}</section>
    <section><b>العرض والصوت</b><button onClick={() => void toggleFullscreen()} aria-label="تكبير الشاشة">ملء الشاشة</button><button onClick={onMute} aria-pressed={muted}>{muted ? 'شغّل الصوت' : 'اكتم الصوت'}</button><label><span>مستوى الصوت</span><input name="game-volume" aria-label="مستوى الصوت" type="range" min="0" max="1" step="0.1" value={volume} onChange={(event) => onVolume(Number(event.target.value))} /></label><button onClick={() => { if (window.confirm('نمسح سجل الأهداف الأخيرة؟')) resetRecentTargets(); }}>مسح سجل الأهداف الأخيرة</button><button onClick={onExit}>الرئيسية</button></section>
  </div></details>;
}

async function toggleFullscreen() { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.(); else await document.exitFullscreen?.(); }

function downloadQuestionReports() {
  const blob = new Blob([exportQuestionReports()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'ajeebha-question-reports.json';
  anchor.click();
  URL.revokeObjectURL(url);
}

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
  return <main className={`results-shell winner-${winnerId}`} data-testid="final-winner"><div className="winner-crown" aria-hidden="true"><i /><i /><i /></div><span>أبطال أجيبها الليلة</span><h1>{match.teams[winnerId].name}</h1><p className="match-story-line">{story}</p><div className="podium"><article className={winnerId === 'blue' ? 'winner' : ''}><small>{match.teams.blue.name}</small><b>{arabicNumber(match.teams.blue.score)}</b><span>{arabicNumber(match.metrics.correct.blue)} جولات محسومة</span></article><div className="winner-stamp"><WagerStamp value="١" label="المركز" /></div><article className={winnerId === 'amber' ? 'winner' : ''}><small>{match.teams.amber.name}</small><b>{arabicNumber(match.teams.amber.score)}</b><span>{arabicNumber(match.metrics.correct.amber)} جولات محسومة</span></article></div><section className="match-story"><article><span>أجرأ مزايدة</span><b>{match.teams[boldId].name}</b><small>من {arabicNumber(lowestBid(boldId))} تلميحات</small></article><article><span>أجيبها! الناجحة / الفاشلة</span><b>{arabicNumber(ajeebhaMetrics.blue + ajeebhaMetrics.amber)} / {arabicNumber(failedAjeebhaMetrics.blue + failedAjeebhaMetrics.amber)}</b></article><article><span>فرص الفريق الآخر الناجحة</span><b>{arabicNumber(opportunityMetrics.blue + opportunityMetrics.amber)}</b><small>{match.teams[stealKing].name}</small></article><article><span>القدرات المستخدمة</span><b>{arabicNumber(abilityUses('blue') + abilityUses('amber'))}</b></article></section><section className="awards"><article><span>أدق أجيبها!</span><b>{match.teams[cutKing].name}</b></article><article><span>أكفأ إجابة</span><b>{match.teams[boldId].name}</b></article><article><span>أفضل استغلال للفرصة</span><b>{match.teams[stealKing].name}</b></article></section><div className="result-actions"><button className="button primary" onClick={() => { const teams = [match.teams.blue, match.teams.amber] as const; const selectable = (teamId: TeamId) => (Object.keys(match.teams[teamId].abilities) as AbilityId[]).filter((id): id is SelectableAbilityId => id in abilityCatalog).slice(0, 2) as [SelectableAbilityId, SelectableAbilityId]; const abilities = { blue: selectable('blue'), amber: selectable('amber') }; const fresh = createMatch({ teams: [{ id: 'blue', name: teams[0].name }, { id: 'amber', name: teams[1].name }], length: match.length, selections: match.selections, abilities, recentTargetIds: loadRecentTargets() }); setMatch(fresh); navigate('/match'); }}>إعادة بنفس الإعداد</button><button className="button secondary" onClick={onExit}>مباراة جديدة</button></div></main>;
}
