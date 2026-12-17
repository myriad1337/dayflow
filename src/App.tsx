import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { getSettings } from './db/db';
import { useTheme } from './hooks/useTheme';
import { ensureRoutineTasks } from './lib/routines';
import { todayISO } from './lib/date';
import { AppShell } from './components/layout/AppShell';
import { Onboarding } from './components/Onboarding';
import { TodayPage } from './pages/TodayPage';
import { PlannerPage } from './pages/PlannerPage';
import { FocusPage } from './pages/FocusPage';
import { StatsPage } from './pages/StatsPage';
import { SettingsPage } from './pages/SettingsPage';
import { DiaryPage } from './pages/DiaryPage';
import { WeeklyPage } from './pages/WeeklyPage';
import { RecordsPage } from './pages/RecordsPage';
import { EntPage } from './pages/EntPage';
import { MorePage } from './pages/MorePage';

export default function App() {
  const settings = useLiveQuery(() => getSettings(), []);
  useTheme(settings?.theme);

  useEffect(() => {
    ensureRoutineTasks(todayISO()).catch((e) => console.error('routines', e));
  }, []);

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<TodayPage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/focus" element={<FocusPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/diary" element={<DiaryPage />} />
        <Route path="/weekly" element={<WeeklyPage />} />
        <Route path="/records" element={<RecordsPage />} />
        <Route path="/ent" element={<EntPage />} />
        <Route path="/more" element={<MorePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Onboarding />
    </AppShell>
  );
}
