import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Landing } from './ui/Landing';
import { HowTo } from './ui/HowTo';
import { AbilitySetup, CategorySetup, ReadySetup, TeamSetup } from './ui/Setup';
import { emptyDraft, lengthOptions, type SetupDraft } from './ui/setupModel';
import { MatchScreen } from './ui/MatchScreen';
import { createMatch, type MatchState } from './game/engine';
import { clearSavedMatch, loadRecentTargets, loadSavedMatch, persistQuestionReports, rememberTargets, saveMatch } from './game/persistence';
import { activateWaitingUpdate, clearMatchAssets, syncMatchAssets } from './pwa';
import { applyMotionPreference, systemPrefersReducedMotion } from './ui/hostPrefs';
import { t } from './copy';
import {
  AboutPage, CategoriesPage, FaqPage, InstallPage, MaintenancePage, MediaPolicyPage, NotFoundPage, OfflinePage,
  PrivacyPage, RecoveryPage, SupportPage, TermsPage,
} from './ui/SitePages';

const DRAFT_KEY = 'ajeebha.setup-draft.v1';
const DEMO_KEY = 'ajeebha.demo.v1';
const HOST_KEY = 'ajeebha.host.v1';

function loadDraft(): SetupDraft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return emptyDraft;
    const parsed = JSON.parse(raw) as Partial<SetupDraft>;
    return {
      ...emptyDraft,
      ...parsed,
      abilities: { blue: parsed.abilities?.blue ?? [], amber: parsed.abilities?.amber ?? [] },
      categories: parsed.categories ?? [],
    };
  } catch {
    return emptyDraft;
  }
}

function loadDemo(): MatchState | null {
  try {
    const raw = sessionStorage.getItem(DEMO_KEY);
    return raw ? JSON.parse(raw) as MatchState : null;
  } catch {
    return null;
  }
}

function hostWantsReducedMotion(): boolean {
  try {
    const raw = localStorage.getItem(HOST_KEY);
    return raw ? (JSON.parse(raw) as { reducedMotion?: boolean }).reducedMotion === true : false;
  } catch {
    return false;
  }
}

export function App() {
  const [demoMatch, setDemoMatch] = useState<MatchState | null>(loadDemo);
  const [match, setMatch] = useState<MatchState | null>(() => loadSavedMatch());
  const [draft, setDraft] = useState<SetupDraft>(loadDraft);
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    applyMotionPreference(hostWantsReducedMotion() || systemPrefersReducedMotion());
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);

  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* التخزين ممتلئ: التجهيز يكمل في هذه الجلسة. */ }
  }, [draft]);

  /* الجولة التجريبية تُحفظ في تخزين الجلسة وحده ولا تمس المباراة الحقيقية. */
  useEffect(() => {
    try {
      if (demoMatch) sessionStorage.setItem(DEMO_KEY, JSON.stringify(demoMatch));
      else sessionStorage.removeItem(DEMO_KEY);
    } catch { /* بدون حفظ للجولة التجريبية على هذا الجهاز. */ }
  }, [demoMatch]);

  useEffect(() => {
    if (!match) {
      void clearMatchAssets();
      void activateWaitingUpdate();
      return;
    }
    saveMatch(match);
    persistQuestionReports(match.metrics.reports);
    rememberTargets([match.round.schedule.targetId]);
    if (match.phase === 'results') {
      void clearMatchAssets();
      void activateWaitingUpdate();
    } else {
      void syncMatchAssets(match);
    }
  }, [match]);

  const startMatch = useCallback(() => {
    setDemoMatch(null);
    setMatch(createMatch({
      teams: [{ id: 'blue', name: draft.team1.trim() }, { id: 'amber', name: draft.team2.trim() }],
      length: draft.length,
      selections: { blue: draft.categories, amber: draft.categories },
      abilities: draft.abilities,
      recentTargetIds: loadRecentTargets(),
    }));
  }, [draft]);

  const startDemo = useCallback(() => {
    setDemoMatch(createMatch({
      teams: [{ id: 'blue', name: t.setup.team1 }, { id: 'amber', name: t.setup.team2 }],
      length: 'quick',
      selections: { blue: ['saudi', 'general', 'food'], amber: ['saudi', 'general', 'food'] },
      abilities: { blue: ['revealNext', 'extraTime'], amber: ['riskBonus', 'lockCut'] },
      seed: 20260907,
    }));
  }, []);

  const setupReady = draft.team1.trim().length > 0
    && draft.team2.trim().length > 0
    && draft.team1.trim() !== draft.team2.trim()
    && draft.categories.length === lengthOptions[draft.length].picks
    && draft.abilities.blue.length === 2
    && draft.abilities.amber.length === 2;

  const activeMatch = demoMatch ?? match;
  const exitMatch = () => {
    if (demoMatch) setDemoMatch(null);
    else { clearSavedMatch(); setMatch(null); }
  };

  return <BrowserRouter>
    <ScrollToTop />
    <a className="skip-link" href="#main">تخطي إلى المحتوى</a>
    {!online && <div className="offline-banner" role="status">{t.errors.offline}</div>}
    <Routes>
      <Route path="/" element={<Landing saved={Boolean(match)} onDiscard={() => { clearSavedMatch(); setMatch(null); }} onStartDemo={startDemo} />} />
      <Route path="/how-to-play" element={<HowTo onStartDemo={startDemo} />} />
      <Route path="/categories-guide" element={<CategoriesPage />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/support" element={<SupportPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/media-policy" element={<MediaPolicyPage />} />
      <Route path="/install" element={<InstallPage />} />
      <Route path="/offline" element={<OfflinePage />} />
      <Route path="/maintenance" element={<MaintenancePage />} />
      <Route path="/recovery" element={<RecoveryPage />} />

      <Route path="/setup" element={<TeamSetup draft={draft} onChange={setDraft} />} />
      <Route path="/categories" element={<CategorySetup draft={draft} onChange={setDraft} />} />
      <Route path="/abilities" element={<AbilitySetup draft={draft} onChange={setDraft} />} />
      <Route path="/ready" element={setupReady ? <ReadySetup draft={draft} onStart={startMatch} /> : <Navigate to="/setup" replace />} />

      <Route path="/match" element={activeMatch
        ? <MatchScreen match={activeMatch} demo={Boolean(demoMatch)} setMatch={demoMatch ? setDemoMatch : setMatch} onExit={exitMatch} />
        : <Navigate to="/" replace />} />
      <Route path="/results" element={activeMatch
        ? <MatchScreen match={activeMatch} demo={Boolean(demoMatch)} setMatch={demoMatch ? setDemoMatch : setMatch} onExit={exitMatch} />
        : <Navigate to="/setup" replace />} />

      {['/hotel', '/guest', '/tv', '/join', '/room', '/modes', '/store', '/pricing', '/login', '/signup'].map((path) => <Route key={path} path={path} element={<Navigate to="/" replace />} />)}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </BrowserRouter>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}
