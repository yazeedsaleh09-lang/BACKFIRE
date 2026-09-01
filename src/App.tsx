import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Landing } from './ui/Landing';
import { HowTo } from './ui/HowTo';
import { CategorySetup, TeamSetup, type SetupDraft } from './ui/Setup';
import { MatchScreen } from './ui/MatchScreen';
import { createMatch, type MatchState } from './game/engine';
import { clearSavedMatch, loadRecentTargets, loadSavedMatch, persistQuestionReports, rememberTargets, saveMatch } from './game/persistence';
import { targetById } from './content';
import { activateWaitingUpdate, clearMatchAssets, syncMatchAssets } from './pwa';
import {
  AboutPage, FaqPage, InstallPage, MaintenancePage, MediaPolicyPage, NotFoundPage, OfflinePage,
  PrivacyPage, RecoveryPage, SupportPage, TermsPage,
} from './ui/SitePages';

export function App() {
  const [match, setMatch] = useState<MatchState | null>(() => loadSavedMatch());
  const [draft, setDraft] = useState<SetupDraft | null>(null);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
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

  return (
    <BrowserRouter>
      <ScrollToTop />
      {!online && <div className="offline-banner" role="status">النت ضعيف، بس تقدرون تكملون</div>}
      <Routes>
        <Route path="/" element={<Landing saved={Boolean(match)} onDiscard={() => { clearSavedMatch(); setMatch(null); }} />} />
        <Route path="/how-to-play" element={<HowTo />} />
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
        <Route path="/setup" element={<TeamSetup onContinue={setDraft} />} />
        <Route path="/categories" element={draft ? <CategorySetup draft={draft} recentCategoryIds={[...new Set(loadRecentTargets().map((id) => targetById.get(id)?.categoryId).filter((id) => id !== undefined))]} onStart={(selections, abilities) => {
          const created = createMatch({ teams: draft.teams, length: draft.length, selections, abilities, recentTargetIds: loadRecentTargets() });
          setMatch(created);
        }} /> : <Navigate to="/setup" replace />} />
        <Route path="/match" element={match ? <MatchScreen match={match} setMatch={setMatch} onExit={() => { clearSavedMatch(); setMatch(null); }} /> : <Navigate to="/" replace />} />
        <Route path="/results" element={match ? <MatchScreen match={match} setMatch={setMatch} onExit={() => { clearSavedMatch(); setMatch(null); }} /> : <Navigate to="/setup" replace />} />
        {['/hotel', '/guest', '/tv', '/join', '/room', '/modes', '/store', '/pricing', '/login', '/signup'].map((path) => <Route key={path} path={path} element={<Navigate to="/" replace />} />)}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}

export function NewMatchButton({ onReset }: { onReset: () => void }) {
  const navigate = useNavigate();
  return <button className="button secondary" onClick={() => { onReset(); navigate('/setup'); }}>نعيدها بفئات جديدة</button>;
}
