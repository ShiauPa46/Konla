import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { DashboardPage } from '@/pages/DashboardPage';
import { DesignSystemPage } from '@/pages/DesignSystemPage';
import { LexiconShellPage } from '@/pages/LexiconShellPage';
import { ProjectSettingsShellPage } from '@/pages/ProjectSettingsShellPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { bindThemeEnvironmentListeners } from '@/stores/theme-store';

export function App() {
  useEffect(() => bindThemeEnvironmentListeners(), []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="lexicon" element={<LexiconShellPage />} />
            <Route path="project-settings" element={<ProjectSettingsShellPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="/design-system" element={<DesignSystemPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
