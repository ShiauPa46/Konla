import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { HeadwordFontSwitcher } from '@/components/ui/HeadwordFontSwitcher';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { isMobilePhoneUserAgent } from '@/lib/device';
import { DashboardPage } from '@/pages/DashboardPage';
import { LexiconShellPage } from '@/pages/LexiconShellPage';
import { SettingsPage } from '@/pages/SettingsPage';
import {
  InMemoryLexiconRepository,
  resetLexiconRepository,
  setLexiconRepository,
} from '@/repositories';
import { useWorkspaceStore } from '@/stores/workspace-store';

function renderShellRoute(initialPath: string, repo: InMemoryLexiconRepository) {
  setLexiconRepository(repo);
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="lexicon" element={<LexiconShellPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('Phase 4 Polish, UA Chrome, Developer Settings & Safety Guards', () => {
  const originalUserAgent = navigator.userAgent;

  beforeEach(() => {
    localStorage.clear();
    useWorkspaceStore.setState({
      initialized: false,
      loading: false,
      error: null,
      projects: [],
      activeProjectId: null,
      entries: [],
      relations: [],
      activeProjectFonts: [],
      activeProjectImages: [],
      entryCountsByProject: {},
    });
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'userAgent', {
      value: originalUserAgent,
      configurable: true,
    });
    resetLexiconRepository();
  });

  it('detects phone User-Agents (excluding desktop & iPad) and hides top header toolbar when on phone UA', async () => {
    expect(isMobilePhoneUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1')).toBe(true);
    expect(isMobilePhoneUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Mobile Safari/537.36')).toBe(true);
    expect(isMobilePhoneUserAgent('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')).toBe(false);
    expect(isMobilePhoneUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36')).toBe(false);

    Object.defineProperty(navigator, 'userAgent', {
      value:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
      configurable: true,
    });

    const repo = new InMemoryLexiconRepository();
    renderShellRoute('/', repo);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
  });

  it('hides Design System from sidebar and places it inside Settings > 开发者设置', async () => {
    const user = userEvent.setup();
    const repo = new InMemoryLexiconRepository();
    renderShellRoute('/settings', repo);

    const aside = await screen.findByLabelText('桌面侧边栏');
    expect(within(aside).queryByText(/设计规范工坊/)).not.toBeInTheDocument();
    expect(within(aside).queryByText(/IndexedDB/)).not.toBeInTheDocument();

    // Collapsed by default inside 开发者设置
    expect(screen.queryByRole('link', { name: /打开设计规范工坊/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /开发者设置/ }));
    expect(screen.getByRole('link', { name: /打开设计规范工坊/ })).toHaveAttribute(
      'href',
      '/design-system'
    );
  });

  it('renders HeadwordFontSwitcher cleanly without redundant 词头 text', () => {
    render(<HeadwordFontSwitcher />);
    const group = screen.getByRole('group', { name: /词头字体/ });
    expect(within(group).queryByText('词头')).not.toBeInTheDocument();
    expect(within(group).getByRole('button', { name: 'Noto Serif' })).toBeInTheDocument();
    expect(within(group).getByRole('button', { name: 'Noto Sans' })).toBeInTheDocument();
  });

  it('supports `/` search shortcut and guards unsaved entry edits when switching entries', async () => {
    const user = userEvent.setup({ delay: null });
    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_narvean');

    renderShellRoute('/lexicon', repo);

    const searchInput = await screen.findByRole('textbox', { name: '检索词表' });
    await user.keyboard('/');
    expect(searchInput).toHaveFocus();
    await user.keyboard('{Escape}');
    searchInput.blur();

    // Open edit mode first (read-first detail view is default)
    await user.click(await screen.findByRole('button', { name: '编辑' }));
    const headwordInput = await screen.findByLabelText(/^词头/);
    await user.type(headwordInput, '-draft');

    // Attempt to click another entry card (árë vs kalar)
    const cards = within(screen.getByLabelText('词条索引工作区')).getAllByRole('button');
    const secondCard = cards.find((btn) => btn.textContent?.includes('kalar'));
    expect(secondCard).toBeDefined();
    await user.click(secondCard!);

    expect(
      await screen.findByRole('heading', { name: '当前词条有未保存的修改' })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '继续编辑' }));
    expect(screen.queryByRole('heading', { name: '当前词条有未保存的修改' })).not.toBeInTheDocument();
  }, 15000);

  it('catches unexpected render errors inside ErrorBoundary cleanly', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function BrokenChild(): null {
      throw new Error('模拟渲染崩溃');
    }

    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>
    );

    expect(screen.getByRole('heading', { name: '页面遇到意外错误' })).toBeInTheDocument();
    expect(screen.getByText('模拟渲染崩溃')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
