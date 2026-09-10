import { useCallback, useEffect, useState } from 'react';

const KEY = 'ajeebha.audio.v1';
export type Cue = 'reveal' | 'bid' | 'lock' | 'urgent' | 'correct' | 'wrong' | 'steal' | 'cut' | 'score' | 'results';
const cuePath = (cue: Cue) => `/audio/${cue}.wav`;

export function useAudio() {
  const [prefs, setPrefs] = useState<{ muted: boolean; volume: number }>(() => {
    try { return { muted: false, volume: 0.55, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { muted: false, volume: 0.55 }; }
  });
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(prefs)); }, [prefs]);

  const play = useCallback((cue: Cue, respectful = false) => {
    if (prefs.muted || prefs.volume === 0) return;
    const sound = new Audio(cuePath(respectful && (cue === 'cut' || cue === 'wrong') ? 'lock' : cue));
    sound.volume = Math.min(1, prefs.volume * (respectful ? 0.72 : 1));
    sound.preload = 'auto';
    /* بعض البيئات (jsdom ومتصفحات قديمة) تعيد undefined من play()؛ لا نفترض Promise. */
    const playing: unknown = sound.play();
    if (playing instanceof Promise) void playing.catch(() => undefined);
  }, [prefs]);

  const toggleMute = useCallback(() => {
    setPrefs((current) => ({ ...current, muted: !current.muted }));
  }, []);

  const setVolume = useCallback((volume: number) => {
    setPrefs((current) => ({ ...current, volume }));
  }, []);

  return {
    ...prefs,
    play,
    toggleMute,
    setVolume,
  };
}
