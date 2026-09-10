import type { CSSProperties } from 'react';
import type { targetById } from '../content';
import { arabicNumber } from '../copy';

export type HintType = 'text' | 'image' | 'progressive-image' | 'logo' | 'audio' | 'video' | 'mixed';

export type HintMedia = {
  readonly type?: string;
  readonly kind?: string;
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
  readonly assets?: readonly HintMedia[];
  readonly items?: readonly HintMedia[];
  readonly media?: readonly HintMedia[];
};

export type HintLike = string | {
  readonly type?: string;
  readonly kind?: string;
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

export type TargetWithHints = NonNullable<ReturnType<typeof targetById.get>> & { readonly hints?: readonly HintLike[] };

export interface MediaStatus {
  readonly loaded: boolean;
  readonly buffering: boolean;
  readonly complete: boolean;
  readonly failed: boolean;
  readonly playable: boolean;
}

export interface PreflightStatus {
  readonly loading: boolean;
  readonly buffering: boolean;
  readonly complete: boolean;
  readonly failed: boolean;
  readonly canComplete: boolean;
  readonly playable: boolean;
  readonly hasMedia: boolean;
}

export function getHint(target: TargetWithHints, index: number): HintLike {
  return target.hints?.[index] ?? target.clues[index] ?? '';
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** يمنع تسرّب الإجابة عبر alt أو النص البديل أو نص التلميح. */
export function answerSafeText(target: TargetWithHints, value: string | undefined, fallback: string): string {
  let safe = (value ?? fallback).trim();
  for (const answer of [target.primaryAnswer, ...target.acceptedAnswers].filter((item) => item.trim().length > 1)) {
    safe = safe.replace(new RegExp(escapeRegExp(answer), 'giu'), 'الإجابة');
  }
  return safe || fallback;
}

/**
 * توحيد الأرقام المعروضة: الأعداد المستقلة فقط تتحول إلى الأرقام العربية.
 * الأرقام الملتصقة بحروف مثل PS5 تبقى كما كتبها محرر المحتوى.
 */
export function localizeDigits(text: string): string {
  return text.replace(/(^|[^0-9A-Za-zء-ي])(\d+)(?![0-9A-Za-zء-ي])/gu,
    (_match, prefix: string, digits: string) => prefix + arabicNumber(Number(digits)));
}

export function hintText(target: TargetWithHints, index: number): string {
  const hint = getHint(target, index);
  const raw = typeof hint === 'string' ? hint : hint.text ?? hint.fallbackText ?? hint.fallback ?? '';
  return localizeDigits(answerSafeText(target, raw, 'تلميح جاهز للعرض.'));
}

export function normalizeHintType(value?: string): HintType {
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

export function hintKind(target: TargetWithHints, index: number): HintType {
  const hint = getHint(target, index);
  if (typeof hint === 'string') return 'text';
  const mediaValue = hint.media;
  const mediaType = isMediaList(mediaValue) ? 'mixed' : isMediaObject(mediaValue) ? mediaValue.type ?? mediaValue.kind : undefined;
  return normalizeHintType(hint.type ?? hint.kind ?? mediaType ?? (hint.assets || hint.items ? 'mixed' : 'text'));
}

export function hintMediaItems(hint: HintLike): readonly HintMedia[] {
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

export function hintHasMedia(target: TargetWithHints, index: number): boolean {
  return hintKind(target, index) !== 'text' && hintMediaItems(getHint(target, index)).length > 0;
}

export function mediaSource(media: HintMedia): string | undefined {
  return media.localPath ?? media.assetPath ?? media.src ?? media.url;
}

export function inferMediaKind(media: HintMedia, fallback: HintType): HintType {
  const explicit = normalizeHintType(media.type ?? media.kind);
  if (explicit !== 'text') return explicit;
  if (fallback !== 'text' && fallback !== 'mixed') return fallback;
  const src = mediaSource(media)?.toLocaleLowerCase() ?? '';
  if (/\.(mp3|m4a|ogg|wav|aac)(\?|#|$)/.test(src)) return 'audio';
  if (/\.(mp4|ogv|webm|mov|m4v)(\?|#|$)/.test(src)) return 'video';
  return 'image';
}

export function emptyMediaStatus(kind: HintType, src?: string): MediaStatus {
  const playable = kind === 'audio' || kind === 'video';
  return { loaded: false, buffering: false, complete: false, failed: !src, playable };
}

export function sameStatus(left: MediaStatus | undefined, right: MediaStatus): boolean {
  if (!left) return false;
  return left.loaded === right.loaded
    && left.buffering === right.buffering
    && left.complete === right.complete
    && left.failed === right.failed
    && left.playable === right.playable;
}

export function aggregateStatuses(statuses: readonly MediaStatus[], hasMedia: boolean): PreflightStatus {
  if (!hasMedia) return { loading: false, buffering: false, complete: true, failed: false, canComplete: true, playable: false, hasMedia: false };
  const failed = statuses.some((status) => status.failed);
  const buffering = statuses.some((status) => status.buffering);
  const loading = statuses.some((status) => !status.loaded && !status.failed);
  const playable = statuses.some((status) => status.playable);
  const complete = statuses.length > 0 && statuses.every((status) => status.complete);
  const canComplete = statuses.length > 0 && !failed && !buffering && statuses.every((status) => status.loaded || status.complete);
  return { loading, buffering, complete, failed, canComplete, playable, hasMedia: true };
}

export function mediaStyle(media: HintMedia, kind: HintType): CSSProperties {
  const position = media.objectPosition
    ?? (media.focusX !== undefined || media.focusY !== undefined ? `${media.focusX ?? 50}% ${media.focusY ?? 50}%` : undefined);
  const zoom = media.zoom ?? (kind === 'progressive-image' ? 1.28 : 1);
  const blur = typeof media.blur === 'number' ? `${media.blur}px` : media.blur;
  return {
    objectPosition: position,
    transform: zoom !== 1 ? `scale(${zoom})` : undefined,
    filter: blur ? `blur(${blur})` : undefined,
  };
}

export function clockLabel(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const minutes = Math.floor(safe / 60);
  const rest = Math.floor(safe % 60);
  return `${arabicNumber(minutes).padStart(2, '٠')}:${arabicNumber(rest).padStart(2, '٠')}`;
}
