import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '@/components/layout/AppShell';
import { EntryCard } from '@/components/lexicon/EntryCard';
import { LexiconDataTable } from '@/components/lexicon/LexiconDataTable';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { createBlankEntry, createBlankProject } from '@/domain/project-factory';
import { DashboardPage } from '@/pages/DashboardPage';
import { LexiconShellPage } from '@/pages/LexiconShellPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import {
  InMemoryLexiconRepository,
  resetLexiconRepository,
  setLexiconRepository,
} from '@/repositories';
import { useWorkspaceStore } from '@/stores/workspace-store';

function renderRoute(initialPath: string, repo: InMemoryLexiconRepository) {
  setLexiconRepository(repo);
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="lexicon" element={<LexiconShellPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('v0.1.0-alpha Fixes, Layout & Release Checks', () => {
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
    resetLexiconRepository();
  });

  it('selects entry when clicking anywhere on EntryCard body while star click does not trigger onSelect', async () => {
    const user = userEvent.setup();
    const project = KONLA_EXAMPLE_DATASET.projects[0]!;
    const sample = KONLA_EXAMPLE_DATASET.entries.find((e) => e.projectId === project.id)!;
    const onSelect = vi.fn();
    const onToggleStar = vi.fn();

    render(
      <EntryCard
        entry={sample}
        posCategories={project.posCategories}
        tags={project.tags}
        writingSystems={project.writingSystems}
        onSelect={onSelect}
        onToggleStar={onToggleStar}
      />
    );

    const card = screen.getByRole('article');
    expect(card).toHaveClass('overflow-hidden');
    const primaryGlossText =
      sample.senses[0]?.glosses['zh-CN'] ?? Object.values(sample.senses[0]?.glosses ?? {})[0]!;
    await user.click(screen.getByText(primaryGlossText));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(sample);

    await user.click(screen.getByRole('button', { name: /收藏/ }));
    expect(onToggleStar).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('applies overflow-safe break/truncate classes for ultra-long headwords in cards and data table', () => {
    const project = createBlankProject({ name: '测试语', code: 'TST' });
    const longWord = 'neiiiiiiiiiiiiiiiiiiiiiiiiiiii11111111111111111111111111';
    const entry = createBlankEntry(project.id, longWord, 'neːiː1111111111111');

    const { rerender } = render(
      <EntryCard
        entry={entry}
        posCategories={project.posCategories}
        onSelect={() => {}}
      />
    );

    const headwordBtn = screen.getByRole('button', { name: longWord });
    expect(headwordBtn).toHaveClass('break-all');
    expect(screen.getByText('草稿')).toHaveClass('whitespace-nowrap');

    rerender(
      <LexiconDataTable
        entries={[entry]}
        project={project}
        selectedId=""
        onSelect={() => {}}
        onToggleStar={() => {}}
      />
    );

    const table = screen.getByRole('table');
    expect(table).toHaveClass('table-fixed');
    expect(within(table).getByText(longWord)).toHaveClass('truncate');
    expect(within(table).getByText('草稿')).toHaveClass('whitespace-nowrap');
  });

  it('simplifies IPA placeholder and opens blank draft without prefilled placeholder on 新建词条', async () => {
    const user = userEvent.setup({ delay: null });
    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_narvean');

    renderRoute('/lexicon', repo);

    await user.click((await screen.findAllByRole('button', { name: '新建词条' }))[0]!);
    const ipaInput = await screen.findByPlaceholderText('输入IPA音标');
    expect(ipaInput).toBeInTheDocument();

    const headwordInput = screen.getByLabelText(/^词头/);
    expect(headwordInput).toHaveValue('');
    expect(headwordInput).toHaveAttribute('placeholder', '输入词头…');

    await user.type(headwordInput, 'alora');
    await user.click(screen.getByRole('button', { name: '保存' }));

    await waitFor(async () => {
      const entries = await repo.listEntries('proj_narvean');
      expect(entries.some((e) => e.headword === 'alora')).toBe(true);
    });
  }, 15000);

  it('switches example action between 载入示例 and 取消示例 while preserving user projects', async () => {
    const user = userEvent.setup();
    const repo = new InMemoryLexiconRepository();
    const userProject = createBlankProject({ name: '自建语', code: 'USR' });
    await repo.saveProject(userProject);

    renderRoute('/settings', repo);

    const loadBtn = await screen.findByRole('button', { name: '载入示例' });
    await user.click(loadBtn);

    const removeBtn = await screen.findByRole('button', { name: '取消示例' });
    expect(removeBtn).toBeInTheDocument();

    await user.click(removeBtn);
    await waitFor(async () => {
      const remaining = await repo.listProjects();
      expect(remaining).toHaveLength(1);
      expect(remaining[0]?.id).toBe(userProject.id);
    });
    expect(await screen.findByRole('button', { name: '载入示例' })).toBeInTheDocument();
  });

  it('shows 最近编辑的词条 sorted by updatedAt desc on Dashboard and changelog in Settings', async () => {
    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_narvean');
    const narveanEntries = await repo.listEntries('proj_narvean');
    const target = narveanEntries.find((e) => e.headword === 'vílë')!;
    await repo.saveEntry({
      ...target,
      updatedAt: '2099-01-01T00:00:00.000Z',
    });

    const { unmount } = renderRoute('/', repo);
    const heading = await screen.findByRole('heading', { name: '最近编辑的词条' });
    const card = heading.closest('div')?.parentElement;
    expect(card).toBeTruthy();
    const links = within(card!).getAllByRole('link');
    // First link is "进入全部词条 →", second is most recently updated entry
    expect(links[1]).toHaveTextContent('vílë');

    // Sidebar Figure 5 layout renders KonlaLogo stacked + card project switcher
    const aside = screen.getByLabelText('桌面侧边栏');
    expect(within(aside).getByText('Conlang Studio')).toBeInTheDocument();
    expect(within(aside).getByRole('button', { name: '切换当前语言项目' })).toBeInTheDocument();

    unmount();
    useWorkspaceStore.setState({ initialized: false, loading: false });
    renderRoute('/settings', repo);

    expect(await screen.findByText('v0.3.0-alpha')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /更新日志 · v0\.3\.0-alpha/ })).toBeInTheDocument();
  });

  it('shows dismissible PWA install prompt when beforeinstallprompt fires', async () => {
    const user = userEvent.setup();
    const repo = new InMemoryLexiconRepository();
    renderRoute('/', repo);

    await screen.findByRole('heading', { level: 1 });

    const installEvent = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
      platforms: string[];
    };
    installEvent.platforms = ['web'];
    installEvent.prompt = vi.fn().mockResolvedValue(undefined);
    installEvent.userChoice = Promise.resolve({ outcome: 'dismissed', platform: 'web' });

    act(() => {
      window.dispatchEvent(installEvent);
    });

    const banner = await screen.findByRole('region', { name: '应用安装提示' });
    expect(within(banner).getByRole('button', { name: '安装应用' })).toBeInTheDocument();

    await user.click(within(banner).getByRole('button', { name: '关闭安装提示' }));
    expect(screen.queryByRole('region', { name: '应用安装提示' })).not.toBeInTheDocument();
  });
});
