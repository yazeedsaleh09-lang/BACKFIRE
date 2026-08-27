import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Landing } from './ui/Landing';
import { HowTo } from './ui/HowTo';
import { CategorySetup, TeamSetup, type SetupDraft } from './ui/Setup';
import { MatchScreen } from './ui/MatchScreen';
import { createMatch, type MatchState } from './game/engine';
import { clearSavedMatch, loadRecentTargets, loadSavedMatch, rememberTargets, saveMatch } from './game/persistence';
import { targetById } from './content';

export function App() {
  const [match, setMatch] = useState<MatchState | null>(() => loadSavedMatch());
  const [draft, setDraft] = useState<SetupDraft | null>(null);
  const [recentTargetIds] = useState<readonly string[]>(() => loadRecentTargets());
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  useEffect(() => { if (match) saveMatch(match); }, [match]);

  return (
    <BrowserRouter>
      <ScrollToTop />
      {!online && <div className="offline-banner" role="status">النت ضعيف، بس تقدرون تكملون</div>}
      <Routes>
        <Route path="/" element={<Landing saved={Boolean(match)} onDiscard={() => { clearSavedMatch(); setMatch(null); }} />} />
        <Route path="/how-to-play" element={<HowTo />} />
        <Route path="/setup" element={<TeamSetup onContinue={setDraft} />} />
        <Route path="/categories" element={draft ? <CategorySetup draft={draft} recentCategoryIds={[...new Set(recentTargetIds.map((id) => targetById.get(id)?.categoryId).filter((id) => id !== undefined))]} onStart={(selections, abilities) => {
          const created = createMatch({ teams: draft.teams, length: draft.length, selections, abilities, recentTargetIds });
          rememberTargets(created.schedule.map((round) => round.targetId));
          setMatch(created);
        }} /> : <Navigate to="/setup" replace />} />
        <Route path="/match" element={match ? <MatchScreen match={match} setMatch={setMatch} onExit={() => { clearSavedMatch(); setMatch(null); }} /> : <Navigate to="/" replace />} />
        <Route path="/results" element={match ? <MatchScreen match={match} setMatch={setMatch} onExit={() => { clearSavedMatch(); setMatch(null); }} /> : <Navigate to="/" replace />} />
        {['/hotel', '/guest', '/tv', '/join', '/room', '/modes', '/store', '/pricing', '/login', '/signup', '/about', '/faq'].map((path) => <Route key={path} path={path} element={<Navigate to="/" replace />} />)}
        <Route path="*" element={<Navigate to="/" replace />} />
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
