import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppShell } from '@/components/layout/AppShell';
import { ExampleEditor } from '@/components/lexicon/ExampleEditor';
import { IpaInput } from '@/components/lexicon/IpaInput';
import { MorphologyRelationPanel } from '@/components/lexicon/MorphologyRelationPanel';
import { MultilingualGlossEditor } from '@/components/lexicon/MultilingualGlossEditor';
import { CreateProjectDialog } from '@/components/workspace/CreateProjectDialog';
import { detectFestival, getGreeting, isChristmasSeason, isFestivalSeason } from '@/data/greetings';
import { getIsoLanguageLabel, searchIsoLanguages } from '@/data/iso-languages';
import { POS_TEMPLATES } from '@/data/pos-templates';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { DashboardPage } from '@/pages/DashboardPage';
import { LexiconShellPage } from '@/pages/LexiconShellPage';
import { ProjectSettingsShellPage } from '@/pages/ProjectSettingsShellPage';
import { SettingsPage } from '@/pages/SettingsPage';
import {
  InMemoryLexiconRepository,
  resetLexiconRepository,
  setLexiconRepository,
} from '@/repositories';
import { useLocaleStore } from '@/stores/locale-store';
import { useUiStore } from '@/stores/ui-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

function renderAt(path: string, repo: InMemoryLexiconRepository) {
  setLexiconRepository(repo);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="lexicon" element={<LexiconShellPage />} />
          <Route path="project-settings" element={<ProjectSettingsShellPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('Mobile UX, Full IPA 2020, Auto-resize, Sorting, i18n & Seasonal Features', () => {
  beforeEach(() => {
    localStorage.clear();
    useLocaleStore.getState().setLocale('zh-CN');
    useUiStore.setState({
      mobileDetailOpen: false,
      christmasEnabled: true,
      christmasSnowEnabled: true,
      christmasGreetingEnabled: true,
    });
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

  it('expands full IPA 2020 chart without redundant font label and inserts symbols cleanly', async () => {
    const user = userEvent.setup();
    let captured = '';
    const Controlled = () => (
      <IpaInput
        value={captured}
        onChange={(next) => {
          captured = next;
        }}
      />
    );
    render(<Controlled />);

    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '国际音标表' }));

    expect(screen.queryByText(/STIX Two Text/)).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '肺部辅音' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '元音' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '附加符号' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ʔ' }));
    expect(captured).toBe('ʔ');
  });

  it('renders auto-resizing textareas for long glosses and places example IPA above lexical words', () => {
    const langs = [
      { code: 'zh-CN', label: '简体中文', isPrimary: true },
      { code: 'en', label: 'English', isPrimary: false },
    ];
    const { container } = render(
      <div>
        <MultilingualGlossEditor
          glossLanguages={langs}
          glosses={{ 'zh-CN': '一段非常非常长需要自动换行的释义文字内容' }}
          onChange={() => {}}
        />
        <ExampleEditor
          glossLanguages={langs}
          examples={[
            {
              id: 'ex1',
              text: 'Lúmen séla-va',
              ipa: 'luː.mɛn seː.la.va',
              morphemeGloss: 'twilight lake-LOC',
              translations: { 'zh-CN': '暮光在湖湾上。' },
            },
          ]}
          onChange={() => {}}
        />
      </div>
    );

    const glossBox = screen.getByLabelText('简体中文释义');
    expect(glossBox.tagName).toBe('TEXTAREA');
    expect(glossBox).toHaveClass('konla-auto-textarea');

    const ipaEl = screen.getByText('luː.mɛn');
    const wordEl = screen.getByText('Lúmen');
    // IPA node precedes the lexical word node inside the same aligned column
    expect(ipaEl.compareDocumentPosition(wordEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelector('.font-mono-gloss')).toBeTruthy();
  });

  it('replaces 互导 with 导入/导出, sorts lexicon list, and hides mobile bottom nav in detail view', async () => {
    const user = userEvent.setup();
    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_narvean');

    renderAt('/lexicon', repo);

    await screen.findByRole('button', { name: '导入/导出' });
    expect(screen.queryByText('互导')).not.toBeInTheDocument();

    // Sort check: switch sort order to Z→A
    const sortTrigger = screen.getByRole('combobox', { name: '词表排序方式' });
    await user.click(sortTrigger);
    await user.click(await screen.findByRole('option', { name: '词头 Z→A' }));

    const listRegion = screen.getByTestId('lexicon-list-scroll');
    await waitFor(() => {
      const firstCard = within(listRegion).getAllByRole('article')[0]!;
      expect(firstCard.textContent).toContain('vílë');
    });

    // Clicking an entry card opens mobile detail mode and hides bottom Tab Bar
    const card = within(listRegion).getAllByRole('article')[0]!;
    await user.click(card);
    const mobileNav = screen.getByRole('navigation', { name: '移动端主导航' });
    expect(mobileNav).toHaveClass('hidden');

    await user.click(screen.getByRole('button', { name: '返回词表' }));
    expect(mobileNav).not.toHaveClass('hidden');
  });

  it('supports ISO 639 language search with localized major names and raw codes for others', () => {
    expect(getIsoLanguageLabel('ja', 'zh-CN')).toBe('日语');
    expect(getIsoLanguageLabel('zh-TW', 'zh-TW')).toBe('中文（臺灣繁體字）');
    expect(getIsoLanguageLabel('zu', 'zh-CN')).toBe('zu');
    expect(searchIsoLanguages('tok', 'en').some((item) => item.code === 'tok')).toBe(true);
    expect(searchIsoLanguages('日语', 'zh-CN').some((item) => item.code === 'ja')).toBe(true);
  });

  it('switches UI cleanly between zh-CN, zh-TW (strict language/script wording) and en', async () => {
    const repo = new InMemoryLexiconRepository();
    renderAt('/settings', repo);

    expect(await screen.findByRole('heading', { name: '全局设置' })).toBeInTheDocument();

    act(() => {
      useLocaleStore.getState().setLocale('zh-TW');
    });
    expect(await screen.findByRole('heading', { name: '全域設定' })).toBeInTheDocument();
    expect(screen.getByText('語言專案')).toBeInTheDocument();
    expect(screen.getByText('介面語言')).toBeInTheDocument();

    act(() => {
      useLocaleStore.getState().setLocale('en');
    });
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByText('Interface Language')).toBeInTheDocument();
  });

  it('detects New Year, Spring Festival, Halloween, and Christmas greetings accurately', () => {
    expect(detectFestival(new Date(2026, 0, 1, 10, 0))).toBe('new-year');
    expect(detectFestival(new Date(2026, 1, 17, 10, 0))).toBe('spring-festival');
    expect(detectFestival(new Date(2026, 9, 31, 20, 0))).toBe('halloween');
    expect(detectFestival(new Date(2026, 11, 25, 19, 0))).toBe('christmas');
    expect(isChristmasSeason(new Date(2026, 11, 20, 2, 0))).toBe(true);
    expect(isChristmasSeason(new Date(2026, 6, 15, 12, 0))).toBe(false);

    const xmas = getGreeting({
      locale: 'zh-CN',
      date: new Date(2026, 11, 25, 10, 0),
      seed: 0,
    });
    expect(xmas.festival).toBe('christmas');
    expect(xmas.text).toContain('圣诞');

    const muted = getGreeting({
      locale: 'zh-CN',
      date: new Date(2026, 11, 25, 10, 0),
      allowFestival: false,
      seed: 0,
    });
    expect(muted.festival).toBeNull();
  });

  it('offers quick IPA chart toggle pad in /project-settings', async () => {
    const user = userEvent.setup();
    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_narvean');

    renderAt('/project-settings', repo);

    await user.click(await screen.findByRole('button', { name: '国际音标表' }));
    expect(await screen.findByRole('tab', { name: '肺部辅音' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '其他辅音' })).toBeInTheDocument();
  });

  it('shows greeting as Dashboard h1 without refresh button and gates festival season ±7 days', async () => {
    expect(isFestivalSeason(new Date(2026, 11, 20))).toBe(true); // Christmas window
    expect(isFestivalSeason(new Date(2027, 0, 5))).toBe(true); // New Year window
    expect(isFestivalSeason(new Date(2026, 9, 25))).toBe(true); // Halloween window
    expect(isFestivalSeason(new Date(2026, 1, 12))).toBe(true); // Spring Festival window
    expect(isFestivalSeason(new Date(2026, 6, 15))).toBe(false); // Regular summer day

    const repo = new InMemoryLexiconRepository();
    renderAt('/', repo);

    const h1 = await screen.findByRole('heading', { level: 1 });
    expect(h1.textContent?.trim().length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: '换一句问候语' })).not.toBeInTheDocument();
  });

  it('renders uppercase project codes in sidebar and 主语言 in project settings', async () => {
    const user = userEvent.setup();
    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_narvean');

    renderAt('/project-settings', repo);

    const aside = await screen.findByLabelText('桌面侧边栏');
    expect(within(aside).getByText('NRV')).toBeInTheDocument();

    await user.click(await screen.findByRole('tab', { name: /文字系统与释义语言/ }));
    expect(await screen.findAllByText('主语言')).not.toHaveLength(0);
    expect(screen.queryByText('主语')).not.toBeInTheDocument();
  });

  it('supports desktop hide/show/expand editor controls in lexicon workspace', async () => {
    const user = userEvent.setup();
    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_narvean');

    renderAt('/lexicon', repo);

    expect(await screen.findByRole('separator', { name: '拖动调整词表与编辑区宽度' })).toBeInTheDocument();
    const editorPane = screen.getByTestId('lexicon-editor-scroll');

    await user.click(await screen.findByRole('button', { name: '放大编辑区' }));
    expect(screen.getByRole('button', { name: '还原分栏' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '隐藏编辑区' }));
    expect(editorPane).toHaveClass('md:hidden');
    await user.click(screen.getByRole('button', { name: '展开编辑区' }));
    expect(editorPane).not.toHaveClass('md:hidden');
  });

  it('creates a project with a selected POS template and applies POS templates in project settings', async () => {
    const user = userEvent.setup();
    const repo = new InMemoryLexiconRepository();
    setLexiconRepository(repo);

    render(
      <MemoryRouter>
        <CreateProjectDialog open onOpenChange={() => {}} />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/^语言名称/), '草原黏着语');
    await user.type(screen.getByLabelText(/^语言代码/), 'agg');
    await user.click(screen.getByRole('combobox', { name: '词性模板' }));
    await user.click(await screen.findByRole('option', { name: '黏着语模板' }));
    await user.click(screen.getByRole('button', { name: '创建语言项目' }));

    const expectedAggCount = POS_TEMPLATES.find((t) => t.id === 'agglutinative')!.items.length;
    await waitFor(async () => {
      const list = await repo.listProjects();
      expect(list).toHaveLength(1);
      expect(list[0]?.posCategories).toHaveLength(expectedAggCount);
      expect(list[0]?.posCategories.some((p) => p.abbr === 'cvb.')).toBe(true);
    });
  });

  it('renders mind-map SVG Bezier curves and clickable nodes in MorphologyRelationPanel', async () => {
    const user = userEvent.setup();
    const project = KONLA_EXAMPLE_DATASET.projects[0]!;
    const entries = KONLA_EXAMPLE_DATASET.entries.filter((e) => e.projectId === project.id);
    const relations = KONLA_EXAMPLE_DATASET.relations.filter((r) => r.projectId === project.id);
    const focus = entries.find((e) => e.headword === 'lúmen')!;
    let navigatedHeadword = '';

    const { container } = render(
      <MorphologyRelationPanel
        currentEntry={focus}
        allEntries={entries}
        relations={relations}
        relationTypes={project.relationTypes}
        onNavigateEntry={(entry) => {
          navigatedHeadword = entry.headword;
        }}
      />
    );

    expect(container.querySelectorAll('svg path').length).toBeGreaterThanOrEqual(2);
    const rootNodeBtn = screen.getByRole('button', { name: /\*luH-/ });
    await user.click(rootNodeBtn);
    expect(navigatedHeadword).toBe('*luH-');
  });
});
