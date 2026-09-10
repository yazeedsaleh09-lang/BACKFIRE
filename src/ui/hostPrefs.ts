import { useCallback, useEffect, useState } from 'react';

const KEY = 'ajeebha.host.v1';

export interface HostPrefs {
  /** أصوات الواجهة (نقرات ولحظات) — منفصلة عن وسيط السؤال. */
  effectsMuted: boolean;
  /** صوت السؤال نفسه: مقاطع الصوت والفيديو داخل التلميح. */
  questionSoundMuted: boolean;
  /** تخفيف الحركة باختيار المنظّم، فوق إعداد النظام. */
  reducedMotion: boolean;
}

const defaults: HostPrefs = { effectsMuted: false, questionSoundMuted: false, reducedMotion: false };

function read(): HostPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<HostPrefs>;
    return {
      effectsMuted: parsed.effectsMuted === true,
      questionSoundMuted: parsed.questionSoundMuted === true,
      reducedMotion: parsed.reducedMotion === true,
    };
  } catch {
    return defaults;
  }
}

export function systemPrefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** يطبّق تخفيف الحركة على الجذر حتى تتبعه كل المتغيرات في CSS. */
export function applyMotionPreference(reduced: boolean): void {
  const root = document.documentElement;
  if (reduced) root.setAttribute('data-motion', 'reduced');
  else root.removeAttribute('data-motion');
}

export function useHostPrefs() {
  const [prefs, setPrefs] = useState<HostPrefs>(read);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {
      /* التخزين ممتلئ أو ممنوع: الخيارات تبقى فعّالة لهذه الجلسة فقط. */
    }
    applyMotionPreference(prefs.reducedMotion);
  }, [prefs]);

  const toggle = useCallback((key: keyof HostPrefs) => {
    setPrefs((current) => ({ ...current, [key]: !current[key] }));
  }, []);

  return { prefs, toggle };
}

/** الحركة المخفّفة الفعلية: إعداد النظام أو اختيار المنظّم. */
export function useReducedMotion(hostReduced: boolean): boolean {
  const [systemReduced, setSystemReduced] = useState(systemPrefersReducedMotion);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystemReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return systemReduced || hostReduced;
}
