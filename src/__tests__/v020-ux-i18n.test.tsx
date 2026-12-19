import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppShell } from '@/components/layout/AppShell';
import { ExampleEditor } from '@/components/lexicon/ExampleEditor';
import { IpaInput } from '@/components/lexicon/IpaInput';
import { MultilingualGlossEditor } from '@/components/lexicon/MultilingualGlossEditor';
import { detectFestival, getGreeting, isChristmasSeason } from '@/data/greetings';
import { getIsoLanguageLabel, searchIsoLanguages } from '@/data/iso-languages';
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
  });
});
