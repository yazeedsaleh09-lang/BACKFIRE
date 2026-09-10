import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { t } from '../copy';
import { Icon } from './Brand';
import {
  aggregateStatuses, answerSafeText, clockLabel, emptyMediaStatus, getHint, hintKind, hintMediaItems, hintText,
  inferMediaKind, mediaSource, mediaStyle, normalizeHintType, sameStatus,
  type HintMedia, type HintType, type MediaStatus, type PreflightStatus, type TargetWithHints,
} from './hintModel';

interface Clock { current: number; duration: number; playing: boolean }

const idleClock: Clock = { current: 0, duration: 0, playing: false };

function PlayerControls({ clock, variant, onToggle, onSeek, onExpand }: {
  clock: Clock;
  variant: 'audio' | 'video';
  onToggle: () => void;
  onSeek: (seconds: number) => void;
  onExpand?: () => void;
}) {
  const progress = clock.duration > 0 ? Math.min(100, (clock.current / clock.duration) * 100) : 0;
  return <div className={`player ${variant}`}>
    <button type="button" className="player-button" onClick={onToggle} aria-label={clock.playing ? t.clue.pause : t.clue.play}>
      <Icon name={clock.playing ? 'pause' : 'play'} />
    </button>
    <div className="player-track">
      <input
        type="range"
        min={0}
        max={Math.max(1, Math.round(clock.duration))}
        step={1}
        value={Math.round(clock.current)}
        style={{ '--progress': `${progress}%` } as CSSProperties}
        aria-label="موضع التشغيل"
        aria-valuetext={`${clockLabel(clock.current)} من ${clockLabel(clock.duration)}`}
        onChange={(event) => onSeek(Number(event.target.value))}
      />
      <span className="player-time"><bdi dir="ltr">{clockLabel(clock.current)} / {clockLabel(clock.duration)}</bdi></span>
    </div>
    {onExpand && <button type="button" className="player-expand" onClick={onExpand} aria-label={t.host.fullscreen}>
      <Icon name="expand" />
    </button>}
  </div>;
}

/**
 * أصل وسيط واحد داخل فتحة المسرح. المكوّن يُعاد إنشاؤه عند تغيّر المصدر (key)،
 * فالحالة الابتدائية هي حالة التصفير ولا نحتاج إعادة ضبط داخل تأثير.
 */
function MediaAsset({ media, kind, target, fallback, suspended, questionMuted, showPlayer, index, onStatusChange }: {
  media: HintMedia;
  kind: HintType;
  target: TargetWithHints;
  fallback: string;
  suspended: boolean;
  questionMuted: boolean;
  showPlayer: boolean;
  index: number;
  onStatusChange: (index: number, status: MediaStatus) => void;
}) {
  const src = mediaSource(media);
  const declared = normalizeHintType(media.type ?? media.kind ?? kind);
  const resolvedKind = declared === 'text' || declared === 'mixed' ? inferMediaKind(media, kind) : declared;

  const [loading, setLoading] = useState(true);
  const [buffering, setBuffering] = useState(false);
  const [failed, setFailed] = useState(false);
  const [complete, setComplete] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [started, setStarted] = useState(false);
  const [clock, setClock] = useState<Clock>(idleClock);
  const playerRef = useRef<HTMLMediaElement | null>(null);

  const alt = answerSafeText(target, media.alt, resolvedKind === 'logo' ? 'شعار محجوب ضمن التلميح' : 'وسائط تلميح بدون كشف الإجابة');
  const safeFallback = answerSafeText(target, media.fallbackText ?? media.fallback ?? media.reducedMotionFallback, fallback);

  const emit = useCallback((status: MediaStatus) => onStatusChange(index, status), [index, onStatusChange]);

  useEffect(() => {
    emit(emptyMediaStatus(resolvedKind, src));
  }, [emit, resolvedKind, src]);

  useEffect(() => {
    if (suspended) playerRef.current?.pause();
  }, [suspended]);

  if (!src || failed) {
    return <div className="media-state" role="status">
      <Icon name="image" className="big" />
      <h2>{resolvedKind === 'audio' ? t.errors.audio : resolvedKind === 'video' ? t.errors.video : t.errors.image}</h2>
      <p>{safeFallback}</p>
    </div>;
  }

  const syncClock = (element: HTMLMediaElement) => setClock({
    current: element.currentTime,
    duration: Number.isFinite(element.duration) ? element.duration : 0,
    playing: !element.paused && !element.ended,
  });

  const mediaEvents = {
    ref: (element: HTMLMediaElement | null) => { playerRef.current = element; },
    onLoadedMetadata: (event: { currentTarget: HTMLMediaElement }) => {
      setLoading(false);
      syncClock(event.currentTarget);
      emit({ loaded: true, buffering: false, complete, failed: false, playable: true });
    },
    onCanPlay: () => { setLoading(false); setBuffering(false); emit({ loaded: true, buffering: false, complete, failed: false, playable: true }); },
    onTimeUpdate: (event: { currentTarget: HTMLMediaElement }) => syncClock(event.currentTarget),
    onDurationChange: (event: { currentTarget: HTMLMediaElement }) => syncClock(event.currentTarget),
    onPlaying: (event: { currentTarget: HTMLMediaElement }) => {
      setBuffering(false);
      setBlocked(false);
      setStarted(true);
      syncClock(event.currentTarget);
      emit({ loaded: true, buffering: false, complete, failed: false, playable: true });
    },
    onPause: (event: { currentTarget: HTMLMediaElement }) => syncClock(event.currentTarget),
    onEnded: (event: { currentTarget: HTMLMediaElement }) => {
      setComplete(true);
      syncClock(event.currentTarget);
      emit({ loaded: true, buffering: false, complete: true, failed: false, playable: true });
    },
    onWaiting: () => { setBuffering(true); emit({ loaded: false, buffering: true, complete, failed: false, playable: true }); },
    onError: () => { setLoading(false); setFailed(true); emit({ loaded: false, buffering: false, complete: false, failed: true, playable: true }); },
  };

  const togglePlayback = () => {
    const element = playerRef.current;
    if (!element) return;
    if (element.paused) void element.play().catch(() => setBlocked(true));
    else element.pause();
  };

  const seek = (seconds: number) => {
    const element = playerRef.current;
    if (element) element.currentTime = seconds;
  };

  if (resolvedKind === 'audio') {
    /* بطاقة صوت: أيقونة صوت ومشغّل حقيقي صغير على الورقة نفسها؛ لا صورة معلم ولا موجة مزيفة. */
    return <div className="media-state media-audio">
      <Icon name="sound" className="big" />
      <span className="sr-only">{safeFallback}</span>
      <audio src={src} preload="metadata" muted={questionMuted} {...mediaEvents} />
      {showPlayer && <PlayerControls clock={clock} variant="audio" onToggle={togglePlayback} onSeek={seek} />}
      {(loading || buffering) && <p role="status">{t.clue.loading}</p>}
      {blocked && <p role="status">{t.errors.autoplay}</p>}
    </div>;
  }

  if (resolvedKind === 'video') {
    return <>
      <span className="media-frame">
        <video
          className="media-fill"
          playsInline
          preload="metadata"
          muted={questionMuted}
          poster={media.posterPath ?? media.poster}
          aria-label={`فيديو تلميح: ${safeFallback}`}
          style={mediaStyle(media, resolvedKind)}
          {...mediaEvents}
        ><source src={src} />{safeFallback}</video>
      </span>
      {showPlayer && <>
        {!started && <button type="button" className="video-overlay-play" aria-label={t.clue.play} onClick={togglePlayback}>
          <Icon name="play" />
        </button>}
        <PlayerControls
          clock={clock}
          variant="video"
          onToggle={togglePlayback}
          onSeek={seek}
          onExpand={() => { void (playerRef.current as HTMLVideoElement | null)?.requestFullscreen?.().catch(() => undefined); }}
        />
      </>}
      {blocked && <p className="media-note" role="status">{t.errors.autoplay}</p>}
    </>;
  }

  /* الإطار يقصّ تكبير الصورة التدريجية داخل حدوده، فتبقى الورقة العاجية والزرقاء ظاهرتين حوله. */
  return <span className="media-frame">
    <img
      src={src}
      alt={alt}
      width="1280"
      height="720"
      loading="eager"
      decoding="async"
      style={mediaStyle(media, resolvedKind)}
      onLoad={() => { setLoading(false); setComplete(true); emit({ loaded: true, buffering: false, complete: true, failed: false, playable: false }); }}
      onError={() => { setLoading(false); setFailed(true); emit({ loaded: false, buffering: false, complete: false, failed: true, playable: false }); }}
    />
  </span>;
}

/** فتحة الوسيط في المسرح: 07 صورة، 09 صوت، 21 فيديو، مع حالة التحضير والفشل. */
export function HintMediaPanel({ target, index, suspended = false, questionMuted = false, forceFallback = false, preflight = false, showPlayer = true, chip, onStatus }: {
  target: TargetWithHints;
  index: number;
  suspended?: boolean;
  questionMuted?: boolean;
  forceFallback?: boolean;
  preflight?: boolean;
  showPlayer?: boolean;
  chip?: { title: string; note: string };
  onStatus?: (status: PreflightStatus) => void;
}) {
  const hint = getHint(target, index);
  const kind = hintKind(target, index);
  const items = useMemo(() => hintMediaItems(hint), [hint]);
  const hasMedia = items.length > 0 && kind !== 'text' && !forceFallback;
  const fallback = hintText(target, index);
  const [statuses, setStatuses] = useState<readonly MediaStatus[]>([]);
  const reported = useRef('');
  const notify = useRef(onStatus);

  useEffect(() => { notify.current = onStatus; });

  const effective = useMemo(
    () => items.map((media, itemIndex) => statuses[itemIndex] ?? emptyMediaStatus(inferMediaKind(media, kind), mediaSource(media))),
    [items, kind, statuses],
  );

  useEffect(() => {
    const status = aggregateStatuses(effective, hasMedia);
    const key = JSON.stringify(status);
    if (reported.current === key) return;
    reported.current = key;
    notify.current?.(status);
  }, [effective, hasMedia]);

  /* لا نعيد بناء المصفوفة إلا عند تغيّر فعلي، وإلا دار الرسم على نفسه. */
  const update = useCallback((itemIndex: number, status: MediaStatus) => {
    setStatuses((current) => {
      if (sameStatus(current[itemIndex], status)) return current;
      const next = [...current];
      while (next.length <= itemIndex) next.push(emptyMediaStatus('image'));
      next[itemIndex] = status;
      return next;
    });
  }, []);

  if (!hasMedia) return null;

  const contain = kind === 'logo';
  const covering = preflight && (kind === 'image' || kind === 'progressive-image' || kind === 'logo' || kind === 'mixed');

  return <div className={`stage-media ${contain ? 'contain' : ''}`}>
    <i className="paperBack" aria-hidden="true" />
    {items.map((media, itemIndex) => <MediaAsset
      key={`${mediaSource(media) ?? 'media'}-${itemIndex}`}
      media={media}
      index={itemIndex}
      kind={items.length > 1 ? inferMediaKind(media, 'image') : kind}
      target={target}
      fallback={fallback}
      suspended={suspended}
      questionMuted={questionMuted}
      showPlayer={showPlayer}
      onStatusChange={update}
    />)}
    {covering && <div className="media-state media-cover" role="status">
      <Icon name="image" className="big" />
      <h2>{t.clue.loading}</h2>
    </div>}
    {chip && <div className="media-chip"><b>{chip.title}</b><i aria-hidden="true" /><small>{chip.note}</small></div>}
  </div>;
}
