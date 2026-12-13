import {lazy, useEffect} from 'react';
import {BrowserRouter, HashRouter, Navigate, Route, Routes} from 'react-router-dom';
import {useAppStore} from './app/stores/useAppStore';
import {AppLayout} from './layouts/AppLayout';
import './locales/i18n';
import {applyPreferencesToDOM} from './storage/preferencesStore';

import {PlayPage} from './pages/PlayPage';
const HowToPlayPage = lazy(() =>
  import('./pages/HowToPlayPage').then((m) => ({default: m.HowToPlayPage})),
);
const AILabPage = lazy(() => import('./pages/AILabPage').then((m) => ({default: m.AILabPage})));
const StatisticsPage = lazy(() =>
  import('./pages/StatisticsPage').then((m) => ({default: m.StatisticsPage})),
);
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((m) => ({default: m.HistoryPage})),
);
const ReplayPage = lazy(() => import('./pages/ReplayPage').then((m) => ({default: m.ReplayPage})));
const AchievementsPage = lazy(() =>
  import('./pages/AchievementsPage').then((m) => ({default: m.AchievementsPage})),
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({default: m.SettingsPage})),
);
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({default: m.AboutPage})));

const Router = import.meta.env.MODE === 'github-pages' ? HashRouter : BrowserRouter;

export default function App() {
  const hydrateStorage = useAppStore((s) => s.hydrateStorage);
  const preferences = useAppStore((s) => s.preferences);

  useEffect(() => {
    void hydrateStorage();
  }, [hydrateStorage]);

  useEffect(() => {
    applyPreferencesToDOM(preferences);
  }, [preferences]);

  return (
    <Router>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<PlayPage />} />
          <Route path="/play" element={<Navigate to="/" replace />} />
          <Route path="/how-to-play" element={<HowToPlayPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/statistics" element={<StatisticsPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/replay/:matchId" element={<ReplayPage />} />
          <Route path="/ai-lab" element={<AILabPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}
