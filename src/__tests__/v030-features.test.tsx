import { zipSync } from 'fflate';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppShell } from '@/components/layout/AppShell';
import { MorphologyRelationPanel } from '@/components/lexicon/MorphologyRelationPanel';
import { ImportExportDialog } from '@/components/workspace/ImportExportDialog';
import { getChangelogEntries } from '@/data/changelog';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { inferFontMimeType } from '@/lib/custom-font-loader';
import { compareSemverTags, GITHUB_LATEST_RELEASE_URL } from '@/lib/pwa-update';
import { dispatchBackPress, registerBackHandler } from '@/platform/back-handler';
import { LexiconShellPage } from '@/pages/LexiconShellPage';
import { SettingsPage } from '@/pages/SettingsPage';
import {
  InMemoryLexiconRepository,
  resetLexiconRepository,
  setLexiconRepository,
} from '@/repositories';
import {
  detectImportFormat,
  exportFromRepository,
  extractTextAndMediaFromAnkiHtml,
  importIntoRepository,
  inspectAnkiPackage,
  parseAnkiPackage,
} from '@/services/import-export';
import {
  applyIpaRules,
  suggestIpaRulesFromPhonology,
  validateIpaRule,
} from '@/services/phonology/ipa-generator';
import { useLocaleStore } from '@/stores/locale-store';
import { useThemeStore } from '@/stores/theme-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

function renderAt(path: string, repo: InMemoryLexiconRepository) {
  setLexiconRepository(repo);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="lexicon" element={<LexiconShellPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('v0.3.0-alpha Core Features & Fixes', () => {
  beforeEach(() => {
    localStorage.clear();
    useLocaleStore.getState().setLocale('zh-CN');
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

  it('defaults headword font to Noto Sans and supports UI scale + localized changelogs', async () => {
    useThemeStore.getState().syncFromEnvironment();
    expect(useThemeStore.getState().headwordFont).toBe('sans');
    expect(document.documentElement.dataset.headwordFont).toBe('sans');

    useThemeStore.getState().setUiScale(1.15);
    expect(document.documentElement.style.getPropertyValue('--konla-ui-scale')).toBe('1.15');
    useThemeStore.getState().setUiScaleSystem();
    expect(document.documentElement.style.getPropertyValue('--konla-ui-scale')).toBe('1');
    expect(document.documentElement.dataset.uiScaleMode).toBe('system');

    expect(getChangelogEntries('zh-TW')[0]?.summary).toContain('詞條詳情');
    expect(getChangelogEntries('zh-TW')[0]?.summary).toContain('三語介面');
    expect(getChangelogEntries('en')[0]?.summary).toContain('Capacitor 9 Android');

    const repo = new InMemoryLexiconRepository();
    renderAt('/settings', repo);
    expect(await screen.findByText('界面尺寸 / 缩放')).toBeInTheDocument();
  });

  it('infers accurate font MIME types and auto-binds uploaded custom font to primary writing system', async () => {
    expect(inferFontMimeType('MyScript.ttf')).toBe('font/ttf');
    expect(inferFontMimeType('MyScript.otf')).toBe('font/otf');
    expect(inferFontMimeType('MyScript.woff2')).toBe('font/woff2');
    expect(inferFontMimeType('MyScript.woff')).toBe('font/woff');

    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_narvean');
    setLexiconRepository(repo);
    await useWorkspaceStore.getState().bootstrap(true);

    const fontFile = new File([new Uint8Array([0, 1, 0, 0])], 'LXGWZhiSongMN.ttf', {
      type: '',
    });
    const record = await useWorkspaceStore
      .getState()
      .registerProjectCustomFont('proj_narvean', fontFile);
    expect(record.mimeType).toBe('font/ttf');

    const updatedProject = await repo.getProject('proj_narvean');
    const primaryWs = updatedProject?.writingSystems.find((w) => w.isPrimary);
    expect(primaryWs?.fontFamily).toBe('LXGWZhiSongMN');
  });

  it('opens read-first detail view, switches to edit mode, and returns to detail view on save', async () => {
    const user = userEvent.setup({ delay: null });
    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_narvean');

    renderAt('/lexicon?entry=ent_nrv_myosote', repo);

    // Read-first detail view shows Edit button, not raw headword input
    expect(await screen.findByRole('button', { name: '编辑' })).toBeInTheDocument();
    expect(screen.queryByLabelText(/^词头/)).not.toBeInTheDocument();

    // Click Edit -> enters editor
    await user.click(screen.getByRole('button', { name: '编辑' }));
    const headwordInput = await screen.findByLabelText(/^词头/);
    expect(headwordInput).toHaveValue('myosótë');

    await user.clear(headwordInput);
    await user.type(headwordInput, 'myosótë-rev');
    await user.click(screen.getByRole('button', { name: '保存' }));

    // Returns to read-first detail view after save
    await waitFor(() => {
      expect(screen.queryByLabelText(/^词头/)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: '编辑' })).toBeInTheDocument();
    });
    const persisted = await repo.getEntry('ent_nrv_myosote');
    expect(persisted?.headword).toBe('myosótë-rev');
  }, 15000);

  it('dispatches hierarchical back handlers in priority LIFO order', async () => {
    const order: string[] = [];
    const u1 = registerBackHandler(10, () => {
      order.push('tab');
      return true;
    });
    const u2 = registerBackHandler(30, () => {
      order.push('edit');
      return true;
    });
    const consumed = await dispatchBackPress();
    expect(consumed).toBe(true);
    expect(order).toEqual(['edit']);
    u2();
    await dispatchBackPress();
    expect(order).toEqual(['edit', 'tab']);
    u1();
  });

  it('opens enlarged fullscreen mind-map modal with depth and fit controls', async () => {
    const user = userEvent.setup();
    const project = KONLA_EXAMPLE_DATASET.projects[0]!;
    const entries = KONLA_EXAMPLE_DATASET.entries.filter((e) => e.projectId === project.id);
    const relations = KONLA_EXAMPLE_DATASET.relations.filter((r) => r.projectId === project.id);
    const focus = entries.find((e) => e.headword === 'lúmen')!;

    render(
      <MorphologyRelationPanel
        currentEntry={focus}
        allEntries={entries}
        relations={relations}
        relationTypes={project.relationTypes}
      />
    );

    await user.click(screen.getByRole('button', { name: '放大查看' }));
    expect(await screen.findByRole('button', { name: '适应窗口' })).toBeInTheDocument();
  });

  it('runs auto-IPA regex pipeline safely and matches example project rules', () => {
    const narvean = KONLA_EXAMPLE_DATASET.projects.find((p) => p.id === 'proj_narvean')!;
    const tarkha = KONLA_EXAMPLE_DATASET.projects.find((p) => p.id === 'proj_tarkha')!;

    expect(narvean.ipaRules.length).toBeGreaterThan(5);
    expect(applyIpaRules('thálos', narvean.ipaRules).ipa).toBe('θaːlos');
    expect(applyIpaRules('myosótë', narvean.ipaRules).ipa).toBe('mjosoːtɛ');
    expect(applyIpaRules('қалма', tarkha.ipaRules).ipa).toBe('qɑlmɑ');

    expect(validateIpaRule({ pattern: '[unclosed', flags: 'g' })).toBeTruthy();
    const safe = applyIpaRules('abc', [
      { id: 'bad', pattern: '[unclosed', replacement: 'x', flags: 'g', enabled: true },
    ]);
    expect(safe.errors).toHaveLength(1);
    expect(safe.ipa).toBe('abc');

    const suggested = suggestIpaRulesFromPhonology('清齿擦音 /θ/，长元音 á/é');
    expect(suggested.some((r) => r.replacement === 'θ')).toBe(true);
    expect(suggested.some((r) => r.replacement === 'aː')).toBe(true);
  });

  it('supports standard .zip export, .konla import compatibility, and Anki .apkg round-trip', async () => {
    expect(detectImportFormat('backup.zip')).toBe('zip');
    expect(detectImportFormat('legacy.konla')).toBe('konla');
    expect(detectImportFormat('words.xlsx')).toBe('xlsx');
    expect(detectImportFormat('deck.apkg')).toBe('apkg');

    const htmlRes = extractTextAndMediaFromAnkiHtml(
      'adj.好<br><div><img src="sample.png" />[sound:a.mp3]</div>'
    );
    expect(htmlRes.text).toContain('adj.好');
    expect(htmlRes.images).toEqual(['sample.png']);

    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');

    const zipExport = await exportFromRepository(repo, 'zip', 'proj_tarkha');
    expect(zipExport.filename.endsWith('.zip')).toBe(true);

    const apkgExport = await exportFromRepository(repo, 'apkg', 'proj_tarkha');
    expect(apkgExport.filename.endsWith('.apkg')).toBe(true);
    const apkgBytes = await new Promise<Uint8Array>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
      reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'));
      reader.readAsArrayBuffer(apkgExport.blob);
    });
    const info = await inspectAnkiPackage(apkgBytes);
    expect(info.totalNotes).toBe(4);

    const targetRepo = new InMemoryLexiconRepository();
    const targetProject = KONLA_EXAMPLE_DATASET.projects.find((p) => p.id === 'proj_tarkha')!;
    await targetRepo.saveProject(targetProject);
    const parsed = await parseAnkiPackage(apkgBytes, targetProject);
    expect(parsed.entries).toHaveLength(4);

    const summary = await importIntoRepository(
      targetRepo,
      { filename: 'tarkha.apkg', bytes: apkgBytes },
      { mode: 'merge', targetProjectId: targetProject.id }
    );
    expect(summary.entriesImported).toBe(4);
  });

  it('sniffs extensionless ZIP archives (xlsx/apkg/zip) and renders inline CSV/TSV export buttons', async () => {
    const fakeXlsx = zipSync({ 'xl/workbook.xml': new Uint8Array([60, 63, 120, 109, 108]) });
    const fakeApkg = zipSync({ 'collection.anki2': new Uint8Array([83, 81, 76, 105, 116, 101]) });
    const fakeKonlaZip = zipSync({ 'project.json': new Uint8Array([123, 125]) });

    expect(detectImportFormat('document', fakeXlsx)).toBe('xlsx');
    expect(detectImportFormat('deck_content_uri', fakeApkg)).toBe('apkg');
    expect(detectImportFormat('backup_no_ext', fakeKonlaZip)).toBe('zip');

    const repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    await repo.setSetting('workspace.activeProjectId', 'proj_tarkha');
    setLexiconRepository(repo);
    await useWorkspaceStore.getState().bootstrap(true);

    render(<ImportExportDialog open onOpenChange={() => {}} defaultTab="export" />);
    expect(await screen.findByRole('button', { name: 'CSV (.csv)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'TSV (.tsv)' })).toBeInTheDocument();
    expect(screen.queryByText(/改以制表符分隔/)).not.toBeInTheDocument();
  });

  it('compares semver tags accurately and recommends APK download on Android web browsers', async () => {
    expect(compareSemverTags('v0.3.0', 'v0.3.0-alpha')).toBeGreaterThan(0);
    expect(compareSemverTags('v0.3.1-alpha', 'v0.3.0-alpha')).toBeGreaterThan(0);
    expect(compareSemverTags('v0.4.0', 'v0.3.9')).toBeGreaterThan(0);
    expect(compareSemverTags('v0.3.0-alpha', '0.3.0-alpha')).toBe(0);
    expect(compareSemverTags('v0.2.0-alpha', 'v0.3.0-alpha')).toBeLessThan(0);

    const originalUa = navigator.userAgent;
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (Linux; Android 14; KB2000) AppleWebKit/537.36 Mobile Safari/537.36',
      configurable: true,
    });
    try {
      const repo = new InMemoryLexiconRepository();
      renderAt('/settings', repo);
      const banner = await screen.findByRole('region', { name: 'Android APK 下载推荐' });
      expect(banner).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '下载 APK' })).toHaveAttribute(
        'href',
        GITHUB_LATEST_RELEASE_URL
      );
    } finally {
      Object.defineProperty(navigator, 'userAgent', {
        value: originalUa,
        configurable: true,
      });
    }
  });
});
