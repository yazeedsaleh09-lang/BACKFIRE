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
  abilities: { blue: ['riskBonus', 'lockCut'], amber: ['extraTime', 'revealNext'] } as const,
  seed: 81,
};

const mounted: Root[] = [];

afterEach(() => {
  for (const root of mounted.splice(0)) {
    act(() => root.unmount());
  }
});

function prepareMatch(targetHint: unknown, targetPhase: 'preAuction' | 'auction' | 'hintLoading', secondHint?: unknown): MatchState {
  let match = createMatch(input);
  const baseTarget = targetById.get(match.round.schedule.targetId);
  if (!baseTarget) throw new Error('missing scheduled test target');
  const rest = baseTarget.clues.slice(1).map((text, index) => ({ order: index + 2, type: 'text', text, sourceIds: ['test'] }));
  if (secondHint) rest[0] = secondHint as typeof rest[number];
  targetById.set(match.round.schedule.targetId, {
    ...baseTarget,
    hints: [targetHint, ...rest],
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

/** مسرح التلميح في حالة التحضير: لا صفحة انتظار، الوسيط يتحضّر داخل إطاره والنص لا يظهر بعد. */
function loadingStage(container: ParentNode): boolean {
  return container.querySelector('.hintCopy.loading') !== null && container.querySelector('.clue') === null;
}

function findButton(container: ParentNode, text: string): HTMLButtonElement | undefined {
  return Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.includes(text)) as HTMLButtonElement | undefined;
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

  it('stays in the loading stage for image hints until the upcoming image loads, then reveals by itself', async () => {
    const hint = {
      order: 1,
      type: 'image',
      text: 'وش يظهر في الصورة؟',
      sourceIds: ['test'],
      media: { type: 'image', assetPath: '/v3-media/image-preflight.webp', alt: 'صورة مقصوصة', fallback: 'بديل آمن' },
    };
    const container = await renderMatch(prepareMatch(hint, 'hintLoading'));
    const image = container.querySelector('img[src="/v3-media/image-preflight.webp"]');

    expect(loadingStage(container)).toBe(true);
    expect(findButton(container, 'التلميح جاهز')).toBeUndefined();
    expect(findButton(container, 'نبدأ التلميح')).toBeUndefined();
    expect(image).toBeInstanceOf(HTMLImageElement);

    await act(async () => {
      image?.dispatchEvent(new Event('load', { bubbles: true }));
    });

    expect(loadingStage(container)).toBe(false);
    expect(container.querySelector('.clue')?.textContent).toContain('وش يظهر في الصورة؟');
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

    expect(loadingStage(container)).toBe(true);
    expect(audio).toBeInstanceOf(HTMLAudioElement);

    await act(async () => {
      audio?.dispatchEvent(new Event('canplay', { bubbles: true }));
    });

    expect(loadingStage(container)).toBe(true);
    const completion = findButton(container, 'اكتمل تشغيل الوسائط');
    expect(completion?.disabled).not.toBe(true);

    await act(async () => {
      completion?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(loadingStage(container)).toBe(false);
    expect(container.querySelector('.clue')?.textContent).toContain('اسمعوا المقطع');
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
    expect(loadingStage(container)).toBe(true);
  });

  it('does not reveal the next media hint on the previous completed preflight', async () => {
    const image = {
      order: 1,
      type: 'image',
      text: 'وش يظهر في الصورة الأولى؟',
      sourceIds: ['test'],
      media: { type: 'image', assetPath: '/v3-media/first-image.webp', alt: 'صورة أولى', fallback: 'بديل آمن' },
    };
    const audio = {
      order: 2,
      type: 'audio',
      text: 'اسمعوا المقطع الثاني',
      sourceIds: ['test'],
      media: { type: 'audio', assetPath: '/v3-media/second-audio.mp3', fallback: 'بديل صوتي آمن' },
    };
    const container = await renderMatch(prepareMatch(image, 'hintLoading', audio));
    await act(async () => {
      container.querySelector('img[src="/v3-media/first-image.webp"]')?.dispatchEvent(new Event('load', { bubbles: true }));
    });
    expect(container.querySelector('.clue')?.textContent).toContain('وش يظهر في الصورة الأولى؟');
    /* صورة التلميح الأول تكتمل أيضًا في المسرح الحي (كما من الذاكرة المؤقتة في المتصفح) */
    await act(async () => {
      container.querySelector('img[src="/v3-media/first-image.webp"]')?.dispatchEvent(new Event('load', { bubbles: true }));
    });

    /* التلميح التالي: نافذة أجيبها ثم «كمّلوا» ⇒ تحميل التلميح الثاني (صوت) */
    await act(async () => { findButton(container, 'التلميح التالي')?.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    await act(async () => { findButton(container, 'كمّلوا')?.dispatchEvent(new MouseEvent('click', { bubbles: true })); });

    expect(loadingStage(container)).toBe(true);
    expect(container.textContent).not.toContain('اسمعوا المقطع الثاني');
    const clip = container.querySelector('audio[src="/v3-media/second-audio.mp3"]');
    expect(clip).toBeInstanceOf(HTMLAudioElement);

    await act(async () => { clip?.dispatchEvent(new Event('canplay', { bubbles: true })); });
    expect(loadingStage(container)).toBe(true);
    await act(async () => { findButton(container, 'اكتمل تشغيل الوسائط')?.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    expect(loadingStage(container)).toBe(false);
    expect(container.querySelector('.clue')?.textContent).toContain('اسمعوا المقطع الثاني');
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
    /* الاسترداد بيد المنظّم من خياراته، لا من صفحة تحضير. */
    await act(async () => {
      findButton(container, 'خيارات المنظم')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    const fallback = findButton(container, 'استخدم تلميحًا احتياطيًا');
    expect(fallback).toBeInstanceOf(HTMLButtonElement);

    await act(async () => {
      fallback?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(container.textContent).not.toContain('مهلة القراءة');
    expect(container.textContent).not.toContain('وش يظهر في الصورة؟');
    expect(container.textContent).not.toContain('بديل آمن بدون اسم الإجابة');
    expect(container.querySelector('img[src="/v3-media/broken-preflight.webp"]')).toBeNull();
  });
});
