import { targetById } from './content';
import type { MatchState } from './game/engine';

function collectLocalUrls(value: unknown, urls: Set<string>, seen: Set<object>): void {
  if (typeof value === 'string') {
    if (value.startsWith('/') && !value.startsWith('//')) urls.add(value);
    return;
  }
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    value.forEach((entry) => collectLocalUrls(entry, urls, seen));
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    if (['assetPath', 'fallbackAsset', 'localPath', 'src', 'poster', 'posterPath'].includes(key)) {
      collectLocalUrls(entry, urls, seen);
    } else if (['media', 'assets', 'items'].includes(key)) {
      collectLocalUrls(entry, urls, seen);
    }
  }
}

export function matchAssetUrls(match: MatchState): string[] {
  const rounds = [match.schedule[match.roundIndex], match.schedule[match.roundIndex + 1]].filter(Boolean);
  const urls = new Set<string>();
  for (const round of rounds) {
    urls.add(`/category-photos/${round.categoryId}-640.webp`);
    urls.add(`/category-photos/${round.categoryId}-1280.webp`);
    const target = targetById.get(round.targetId);
    if (target) collectLocalUrls(target.hints, urls, new Set());
  }
  return [...urls].sort((left, right) => left.localeCompare(right, 'en'));
}

async function postToWorker(message: unknown): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  const worker = navigator.serviceWorker.controller ?? (await navigator.serviceWorker.ready).active;
  worker?.postMessage(message);
}

export async function syncMatchAssets(match: MatchState): Promise<void> {
  await postToWorker({ type: 'SET_MATCH_ASSETS', urls: matchAssetUrls(match) });
}

export async function clearMatchAssets(): Promise<void> {
  await postToWorker({ type: 'MATCH_ENDED' });
}

export async function activateWaitingUpdate(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  registration?.waiting?.postMessage({ type: 'ACTIVATE_UPDATE' });
}

export async function registerServiceWorker(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  await navigator.serviceWorker.register('/sw.js');
}
