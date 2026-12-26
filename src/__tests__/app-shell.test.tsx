import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { LexiconShellPage } from '@/pages/LexiconShellPage';
import { ProjectSettingsShellPage } from '@/pages/ProjectSettingsShellPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import {
  InMemoryLexiconRepository,
  resetLexiconRepository,
  setLexiconRepository,
} from '@/repositories';
import { useThemeStore } from '@/stores/theme-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

function renderAppShellAt(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="lexicon" element={<LexiconShellPage />} />
          <Route path="project-settings" element={<ProjectSettingsShellPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('Phase 2 AppShell & Core Pages', () => {
  beforeEach(() => {
    localStorage.clear();
    document.head.innerHTML = '<meta name="color-scheme" content="light dark" />';
    useThemeStore.getState().setPreference('system');
    useThemeStore.getState().setHeadwordFont('serif');
    setLexiconRepository(new InMemoryLexiconRepository());
    useWorkspaceStore.setState({
      initialized: false,
      loading: false,
      error: null,
      projects: [],
      activeProjectId: null,
      entries: [],
      relations: [],
      activeProjectFonts: [],
      entryCountsByProject: {},
    });
  });

  afterEach(() => {
    resetLexiconRepository();
  });

  it('keeps minimal top header with Conlang Studio + single icon theme switch and loads example projects from blank state', async () => {
    const user = userEvent.setup();
    renderAppShellAt('/');

    const header = await screen.findByRole('banner');
    expect(within(header).getByText('Conlang Studio')).toBeInTheDocument();
    expect(within(header).queryByText('跟随系统')).not.toBeInTheDocument();
    expect(within(header).queryByText('Noto Serif')).not.toBeInTheDocument();
    expect(within(header).queryByText(/宽屏紧凑/)).not.toBeInTheDocument();

    const loadExampleBtn = await screen.findByRole('button', {
      name: /载入示例项目（纳尔维语 & 塔尔卡语）/,
    });
    await user.click(loadExampleBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /纳尔维语/ })).toBeInTheDocument();
    });

    // Active navigation uses semantic aria-current="page"
    const desktopNav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(desktopNav).getByRole('link', { name: '工作台' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('renders personalization switchers and project info inside /settings', async () => {
    renderAppShellAt('/settings');

    expect(await screen.findByRole('button', { name: /跟随系统 \(当前为/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Noto Serif' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Noto Sans' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ShiauPa\.top/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ShiauPa46\/Konla/ })).toHaveAttribute(
      'href',
      'https://github.com/ShiauPa46/Konla'
    );
    expect(screen.getByText(/GNU AGPL-3\.0/)).toBeInTheDocument();
  });
});
