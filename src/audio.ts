import { useCallback, useEffect, useState } from 'react';

const KEY = 'ajeebha.audio.v1';
type Cue = 'bid' | 'lock' | 'urgent' | 'correct' | 'wrong' | 'steal' | 'cut' | 'results';

export function useAudio() {
  const [prefs, setPrefs] = useState<{ muted: boolean; volume: number }>(() => {
    try { return { muted: false, volume: 0.55, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { muted: false, volume: 0.55 }; }
  });
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(prefs)); }, [prefs]);

  const play = useCallback((cue: Cue, respectful = false) => {
    if (prefs.muted || prefs.volume === 0) return;
    const AudioContextClass = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const frequencies: Record<Cue, number> = { bid: 180, lock: 130, urgent: 520, correct: 660, wrong: 150, steal: 320, cut: 95, results: 440 };
    oscillator.frequency.setValueAtTime(respectful && (cue === 'wrong' || cue === 'cut') ? 220 : frequencies[cue], context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(cue === 'correct' ? 990 : Math.max(60, frequencies[cue] * 0.75), context.currentTime + 0.16);
    gain.gain.setValueAtTime(Math.min(0.14, prefs.volume * 0.14), context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + (respectful ? 0.12 : 0.22));
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + (respectful ? 0.13 : 0.23));
    oscillator.addEventListener('ended', () => void context.close());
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
