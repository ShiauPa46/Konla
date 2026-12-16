import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/Overlays';
import { ToastViewport } from '@/components/ui/Feedback';
import { initThemeListeners } from '@/stores/useThemeStore';
import { useAppStore } from '@/stores/useAppStore';
import { DashboardPage } from '@/pages/DashboardPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { LexiconPage } from '@/pages/LexiconPage';
import { EntryEditorPage } from '@/pages/EntryEditorPage';
import { ProjectSettingsPage } from '@/pages/ProjectSettingsPage';
import { DesignSystemPage } from '@/pages/DesignSystemPage';

export function App() {
  const bootstrap = useAppStore((s) => s.bootstrap);

  useEffect(() => {
    const unbind = initThemeListeners();
    bootstrap();
    return unbind;
  }, [bootstrap]);

  return (
    <TooltipProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/lexicon" element={<LexiconPage />} />
          <Route path="/lexicon/new" element={<EntryEditorPage />} />
          <Route path="/lexicon/:entryId" element={<EntryEditorPage />} />
          <Route path="/settings" element={<ProjectSettingsPage />} />
          <Route path="/design-system" element={<DesignSystemPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <ToastViewport />
    </TooltipProvider>
  );
}

export default App;
