import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppShell } from '@/components/layout/AppShell';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { LexiconShellPage } from '@/pages/LexiconShellPage';
import { ProjectSettingsShellPage } from '@/pages/ProjectSettingsShellPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import {
  InMemoryLexiconRepository,
  resetLexiconRepository,
  setLexiconRepository,
} from '@/repositories';
import { useWorkspaceStore } from '@/stores/workspace-store';

function renderAt(path: string, repo: InMemoryLexiconRepository) {
  setLexiconRepository(repo);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="lexicon" element={<LexiconShellPage />} />
          <Route path="project-settings" element={<ProjectSettingsShellPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('Phase 3 Core Screens & Full Editors', () => {
  let repo: InMemoryLexiconRepository;

  beforeEach(async () => {
    localStorage.clear();
    repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_narvean');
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

  it('supports List <-> Sortable Table view switching, sorting accessibility, and extraFields display', async () => {
    const user = userEvent.setup({ delay: null });
    // Attach extraFields to an existing entry to verify preservation panel
    const narveanEntries = await repo.listEntries('proj_narvean');
    const sample =
      narveanEntries.find((e) => e.headword === 'myosótë') ?? narveanEntries[0]!;
    await repo.saveEntry({
      ...sample,
      extraFields: { externalSourceId: 'FLEX-7781' },
    });

    renderAt(`/lexicon?entry=${encodeURIComponent(sample.id)}`, repo);

    // Read-first detail view shows preserved extraFields and edit button
    expect(await screen.findByText('附加导入字段')).toBeInTheDocument();
    expect(screen.getByText(/词形与文字系统/)).toBeInTheDocument();

    // Switch to Database Table view (desktop sub-toolbar or mobile compact icon switcher)
    await user.click(screen.getAllByRole('button', { name: '数据表' })[0]!);
    const table = await screen.findByRole('table');
    const headwordHeader = within(table).getByRole('columnheader', { name: /词头 \/ IPA/ });
    expect(headwordHeader).toHaveAttribute('aria-sort', 'ascending');

    // Click sort button to toggle descending
    await user.click(within(headwordHeader).getByRole('button'));
    expect(headwordHeader).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getByRole('status')).toHaveTextContent(/降序排列/);

    // Click Edit button to enter edit mode before modifying headword
    await user.click(screen.getByRole('button', { name: '编辑' }));
    const headwordInput = await screen.findByLabelText(/^词头/);
    await user.clear(headwordInput);
    await user.type(headwordInput, 'myosótë-updated');
    await user.click(screen.getByRole('button', { name: '保存' }));

    await waitFor(async () => {
      const persisted = await repo.getEntry(sample.id);
      expect(persisted?.headword).toBe('myosótë-updated');
    });
  }, 15000);

  it('adds writing systems and custom fields in /project-settings and persists to repository', async () => {
    const user = userEvent.setup();
    renderAt('/project-settings', repo);

    await user.click(await screen.findByRole('tab', { name: /文字系统与释义语言/ }));
    await user.click(screen.getByRole('button', { name: '新增文字系统' }));
    await user.click(screen.getByRole('button', { name: '保存设置' }));

    await waitFor(async () => {
      const updated = await repo.getProject('proj_narvean');
      expect(updated?.writingSystems.length).toBe(3);
    });
  });

  it('duplicates a project with remapped entries and relations from /projects', async () => {
    const user = userEvent.setup();
    renderAt('/projects', repo);

    const dupBtn = await screen.findByRole('button', { name: /复制 纳尔维语/ });
    await user.click(dupBtn);

    await waitFor(async () => {
      const allProjects = await repo.listProjects();
      expect(allProjects).toHaveLength(3);
      const copied = allProjects.find((p) => p.name.includes('（副本）'));
      expect(copied).toBeDefined();
      const copiedEntries = await repo.listEntries(copied!.id);
      const copiedRelations = await repo.listRelations(copied!.id);
      expect(copiedEntries).toHaveLength(15);
      expect(copiedRelations).toHaveLength(7);
    });
  });
});
