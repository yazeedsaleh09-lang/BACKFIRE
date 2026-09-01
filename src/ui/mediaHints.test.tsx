import { afterEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { targetById } from '../content';
import { createMatch, transition, type MatchState } from '../game/engine';
import { MatchScreen } from './MatchScreen';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const input = {
  teams: [{ id: 'blue' as const, name: 'الصقور' }, { id: 'amber' as const, name: 'النشامى' }] as const,
  length: 'quick' as const,
  selections: { blue: ['saudi', 'football', 'general'], amber: ['games', 'food', 'brands'] } as const,
  abilities: { blue: ['riskBonus', 'lockCut'], amber: ['replaceTarget', 'revealNext'] } as const,
  seed: 81,
};

const mounted: Root[] = [];

afterEach(() => {
  for (const root of mounted.splice(0)) {
    act(() => root.unmount());
  }
});

function prepareMatch(targetHint: unknown, targetPhase: 'preAuction' | 'auction' | 'hintLoading'): MatchState {
  let match = createMatch(input);
  const baseTarget = targetById.get(match.round.schedule.targetId);
  if (!baseTarget) throw new Error('missing scheduled test target');
  targetById.set(match.round.schedule.targetId, {
    ...baseTarget,
    hints: [targetHint, ...baseTarget.clues.slice(1).map((text, index) => ({ order: index + 2, type: 'text', text, sourceIds: ['test'] }))],
  } as unknown as typeof baseTarget);

  match = transition(match, { type: 'BEGIN_ROUND' });
  match = transition(match, { type: 'REVEAL_CATEGORY' });
  if (targetPhase === 'preAuction') return match;

  match = transition(match, { type: 'OPEN_AUCTION' });
  if (targetPhase === 'auction') return match;

  const bidder = match.auction.turnTeamId;
  match = transition(match, { type: 'PLACE_BID', teamId: bidder, clues: 3 });
  match = transition(match, { type: 'PASS', teamId: bidder === 'blue' ? 'amber' : 'blue' });
  return transition(match, { type: 'REQUEST_FIRST_HINT' });
}

async function renderMatch(initialMatch: MatchState) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mounted.push(root);
  function Harness() {
    const [match, setMatch] = useState<MatchState | null>(initialMatch);
    return match ? <MemoryRouter><MatchScreen match={match} setMatch={setMatch} onExit={() => undefined} /></MemoryRouter> : null;
  }
  await act(async () => {
    root.render(<Harness />);
  });
  return container;
}

function readyButton(container: ParentNode): HTMLButtonElement {
  const button = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.includes('التلميح جاهز'));
  if (!(button instanceof HTMLButtonElement)) throw new Error('missing ready button');
  return button;
}

describe('media hint loading stage', () => {
  it('does not render upcoming media src or alt before the auction is locked', async () => {
    const hint = {
      order: 1,
      type: 'image',
      text: 'تلميح صورة',
      sourceIds: ['test'],
      media: { type: 'image', assetPath: '/v3-media/secret-upcoming.webp', alt: 'وسائط تكشف الإجابة', fallback: 'بديل آمن' },
    };

    const preAuction = await renderMatch(prepareMatch(hint, 'preAuction'));
    expect(preAuction.innerHTML).not.toContain('/v3-media/secret-upcoming.webp');
    expect(preAuction.textContent).not.toContain('وسائط تكشف الإجابة');

    const auction = await renderMatch(prepareMatch(hint, 'auction'));
    expect(auction.innerHTML).not.toContain('/v3-media/secret-upcoming.webp');
    expect(auction.textContent).not.toContain('وسائط تكشف الإجابة');
  });

  it('keeps HINT_READY disabled for image hints until the upcoming image loads', async () => {
    const hint = {
      order: 1,
      type: 'image',
      text: 'وش يظهر في الصورة؟',
      sourceIds: ['test'],
      media: { type: 'image', assetPath: '/v3-media/image-preflight.webp', alt: 'صورة مقصوصة', fallback: 'بديل آمن' },
    };
    const container = await renderMatch(prepareMatch(hint, 'hintLoading'));
    const button = readyButton(container);
    const image = container.querySelector('img[src="/v3-media/image-preflight.webp"]');

    expect(button.disabled).toBe(true);
    expect(image).toBeInstanceOf(HTMLImageElement);

    await act(async () => {
      image?.dispatchEvent(new Event('load', { bubbles: true }));
    });

    expect(button.disabled).toBe(false);
  });

  it('keeps audio/video in hintLoading until playback ends or host confirms completion', async () => {
    const hint = {
      order: 1,
      type: 'audio',
      text: 'اسمعوا المقطع',
      sourceIds: ['test'],
      media: { type: 'audio', assetPath: '/v3-media/audio-preflight.mp3', fallback: 'بديل صوتي آمن' },
    };
    const container = await renderMatch(prepareMatch(hint, 'hintLoading'));
    const audio = container.querySelector('audio[src="/v3-media/audio-preflight.mp3"]');
    const button = readyButton(container);

    expect(button.disabled).toBe(true);
    expect(audio).toBeInstanceOf(HTMLAudioElement);

    await act(async () => {
      audio?.dispatchEvent(new Event('canplay', { bubbles: true }));
    });

    expect(button.disabled).toBe(true);
    const completion = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.includes('اكتمل تشغيل الوسائط')) as HTMLButtonElement | undefined;
    expect(completion?.disabled).not.toBe(true);

    await act(async () => {
      completion?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(button.disabled).toBe(false);
  });

  it('renders an Ogg Theora Commons clip as playable video during preflight', async () => {
    const hint = {
      order: 1,
      type: 'video',
      text: 'شوفوا الحركة في المقطع',
      sourceIds: ['test'],
      media: { assetPath: '/v3-media/av/commons-clip.ogv', fallback: 'وصف حركة آمن' },
    };
    const container = await renderMatch(prepareMatch(hint, 'hintLoading'));
    const video = container.querySelector('video');
    const source = video?.querySelector('source');

    expect(video, container.innerHTML).toBeInstanceOf(HTMLVideoElement);
    expect(source?.getAttribute('src')).toBe('/v3-media/av/commons-clip.ogv');
    expect(container.querySelector('img[src="/v3-media/av/commons-clip.ogv"]')).toBeNull();
    expect(readyButton(container).disabled).toBe(true);
  });

  it('replaces the whole target with a text-safe backup before the first hint', async () => {
    const hint = {
      order: 1,
      type: 'image',
      text: 'وش يظهر في الصورة؟',
      sourceIds: ['test'],
      media: { type: 'image', assetPath: '/v3-media/broken-preflight.webp', alt: 'صورة تكشف الإجابة', fallback: 'بديل آمن بدون اسم الإجابة' },
    };
    const container = await renderMatch(prepareMatch(hint, 'hintLoading'));
    const fallback = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.includes('استخدم تلميح احتياطي'));

    await act(async () => {
      fallback?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(container.textContent).not.toContain('مهلة القراءة');
    expect(container.textContent).not.toContain('وش يظهر في الصورة؟');
    expect(container.textContent).not.toContain('بديل آمن بدون اسم الإجابة');
    expect(container.querySelector('img[src="/v3-media/broken-preflight.webp"]')).toBeNull();
  });
});
