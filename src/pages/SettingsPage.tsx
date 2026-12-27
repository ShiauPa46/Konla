import {
  ArrowUpDown,
  Download,
  ExternalLink,
  Palette,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KonlaLogo } from '@/components/brand/KonlaLogo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/Dialog';
import { HeadwordFontSwitcher } from '@/components/ui/HeadwordFontSwitcher';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { ImportExportDialog } from '@/components/workspace/ImportExportDialog';
import { APP_VERSION, getChangelogEntries } from '@/data/changelog';
import { isChristmasSeason, isFestivalSeason } from '@/data/greetings';
import { EXAMPLE_PROJECT_IDS } from '@/domain/example-data';
import { SUPPORTED_LOCALES, useI18n, type AppLocale } from '@/i18n';
import { usePwaInstall } from '@/lib/pwa-install';
import { GITHUB_LATEST_RELEASE_URL, usePwaUpdateStore } from '@/lib/pwa-update';
import { isCapacitorNative } from '@/platform';
import { useThemeStore, UI_SCALE_MAX, UI_SCALE_MIN } from '@/stores/theme-store';
import { useUiStore } from '@/stores/ui-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function SettingsPage() {
  const { locale, messages, setLocale } = useI18n();
  const {
    christmasEnabled,
    christmasSnowEnabled,
    christmasGreetingEnabled,
    setChristmasEnabled,
    setChristmasSnowEnabled,
    setChristmasGreetingEnabled,
  } = useUiStore();
  const {
    driverName,
    projects,
    entryCountsByProject,
    loadExampleWorkspace,
    removeExampleWorkspace,
    clearAllData,
  } = useWorkspaceStore();

  const { uiScaleMode, uiScale, setUiScaleSystem, setUiScale } = useThemeStore();
  const {
    isInstalled,
    canPromptInstall,
    isIosSafari,
    isAndroidBrowser,
    promptInstall,
  } = usePwaInstall();
  const {
    needRefresh,
    checking,
    latestVersion,
    status: updateStatus,
    checkForUpdate,
    applyUpdate,
  } = usePwaUpdateStore();

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const totalEntries = Object.values(entryCountsByProject).reduce((sum, n) => sum + n, 0);
  const hasExampleProjects = projects.some((p) => EXAMPLE_PROJECT_IDS.includes(p.id));
  const changelogEntries = getChangelogEntries(locale);
  const latestRelease = changelogEntries[0];
  const inChristmasSeason = isChristmasSeason();
  const showSeasonalSection = isFestivalSeason();
  const isNative = isCapacitorNative();

  const handleConfirmClear = async () => {
    setClearing(true);
    try {
      await clearAllData();
      setClearConfirmOpen(false);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="konla-page-enter flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <h1 className="m-0 flex items-center gap-2.5 font-serif text-[1.625rem] font-bold tracking-tight text-ink sm:text-[1.875rem]">
          <Settings className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
          <span>{messages.settings.title}</span>
        </h1>

        {/* 1. 外观与字体（严格等距 divide-y 行布局，确保标签居中对齐） */}
        <Card variant="outlined" padding="none" className="overflow-hidden">
          <div className="border-b border-[var(--line-subtle)] px-5 py-4 sm:px-6">
            <h2 className="m-0 font-ui text-[0.9375rem] font-semibold text-ink">
              {messages.settings.appearanceTitle}
            </h2>
          </div>

          <div className="divide-y divide-[var(--line-subtle)] px-5 sm:px-6">
            {/* 界面语言 */}
            <div className="flex flex-col gap-2.5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-[0.875rem] font-medium text-ink">
                {messages.settings.interfaceLanguage}
              </span>
              <Select
                ariaLabel={messages.settings.interfaceLanguage}
                value={locale}
                onValueChange={(next) => setLocale(next as AppLocale)}
                options={SUPPORTED_LOCALES.map((opt) => ({
                  value: opt.code,
                  label: opt.nativeLabel,
                }))}
                className="w-full sm:w-52"
              />
            </div>

            {/* 界面主题 */}
            <div className="flex flex-col gap-2.5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-[0.875rem] font-medium text-ink">
                {messages.settings.themeLabel}
              </span>
              <ThemeSwitcher variant="tri-state" />
            </div>

            {/* 界面尺寸 / 缩放 */}
            <div className="flex flex-col gap-3 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-[0.875rem] font-medium text-ink">
                    {messages.settings.uiScaleLabel}
                  </span>
                  <span className="block text-[0.75rem] text-ink-muted">
                    {messages.settings.uiScaleHint}
                  </span>
                </div>
                <Badge variant="mist">
                  {uiScaleMode === 'system'
                    ? messages.settings.uiScaleSystem
                    : messages.settings.uiScaleCustomValue(Math.round(uiScale * 100))}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={uiScaleMode === 'system' ? 'filled' : 'outlined'}
                  onClick={setUiScaleSystem}
                >
                  {messages.settings.uiScaleSystem}
                </Button>
                {[
                  { value: 0.9, label: `${messages.settings.uiScaleCompact} 90%` },
                  { value: 1, label: `${messages.settings.uiScaleStandard} 100%` },
                  { value: 1.1, label: `${messages.settings.uiScaleComfortable} 110%` },
                  { value: 1.25, label: `${messages.settings.uiScaleLarge} 125%` },
                ].map((preset) => {
                  const active =
                    uiScaleMode === 'custom' && Math.abs(uiScale - preset.value) < 0.005;
                  return (
                    <Button
                      key={preset.value}
                      type="button"
                      size="sm"
                      variant={active ? 'filled' : 'outlined'}
                      onClick={() => setUiScale(preset.value)}
                    >
                      {preset.label}
                    </Button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-[0.7188rem] text-ink-muted">85%</span>
                <input
                  type="range"
                  aria-label={messages.settings.uiScaleLabel}
                  min={UI_SCALE_MIN}
                  max={UI_SCALE_MAX}
                  step={0.05}
                  value={uiScale}
                  onChange={(e) => setUiScale(Number(e.target.value))}
                  className="h-2 flex-1 cursor-pointer accent-[var(--color-primary)]"
                />
                <span className="font-mono text-[0.7188rem] text-ink-muted">130%</span>
              </div>
            </div>

            {/* 词头字体 */}
            <div className="space-y-3 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[0.875rem] font-medium text-ink">
                  {messages.settings.headwordFontLabel}
                </span>
                <HeadwordFontSwitcher />
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/55 px-4 py-3">
                <span className="font-headword text-[1rem] font-semibold text-ink">
                  myosótë · lúmen · *luH- · Narvëa · Тарха · қалма · сүрүт
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* 1.5 节日氛围（仅在节日前后一周展示；圣诞彩蛋/飘雪仅在圣诞季展示） */}
        {showSeasonalSection ? (
          <Card variant="outlined" padding="none" className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[var(--line-subtle)] px-5 py-4 sm:px-6">
              <Snowflake className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
              <h2 className="m-0 font-ui text-[0.9375rem] font-semibold text-ink">
                {messages.settings.seasonalSectionTitle}
              </h2>
            </div>

            <div className="divide-y divide-[var(--line-subtle)] px-5 sm:px-6">
              <div className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <span className="block text-[0.875rem] font-medium text-ink">
                    {messages.seasonal.enableGreeting}
                  </span>
                  <span className="block text-[0.75rem] text-ink-muted">
                    {messages.settings.seasonalGreetingDesc}
                  </span>
                </div>
                <Switch
                  checked={christmasGreetingEnabled}
                  aria-label={messages.seasonal.enableGreeting}
                  onCheckedChange={setChristmasGreetingEnabled}
                />
              </div>

              {inChristmasSeason ? (
                <>
                  <div className="flex items-center justify-between gap-4 py-4">
                    <div className="min-w-0">
                      <span className="block text-[0.875rem] font-medium text-ink">
                        {messages.settings.christmasLabel}
                      </span>
                      <span className="block text-[0.75rem] text-ink-muted">
                        {messages.settings.christmasDesc}
                      </span>
                    </div>
                    <Switch
                      checked={christmasEnabled}
                      aria-label={messages.settings.christmasLabel}
                      onCheckedChange={setChristmasEnabled}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4 py-4">
                    <span className="text-[0.875rem] font-medium text-ink">
                      {messages.settings.christmasSnowLabel}
                    </span>
                    <Switch
                      checked={christmasSnowEnabled}
                      disabled={!christmasEnabled}
                      aria-label={messages.settings.christmasSnowLabel}
                      onCheckedChange={setChristmasSnowEnabled}
                    />
                  </div>
                </>
              ) : null}
            </div>
          </Card>
        ) : null}

        {/* 2. 数据与备份 */}
        <Card variant="outlined" padding="md" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-3">
            <h2 className="m-0 font-ui text-[0.9375rem] font-semibold text-ink">
              {messages.settings.dataTitle}
            </h2>
            <span className="text-[0.7813rem] text-ink-muted">
              {messages.settings.dataSummary(projects.length, totalEntries)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outlined"
              size="sm"
              onClick={() => setImportExportOpen(true)}
              leadingIcon={<ArrowUpDown className="size-3.5" aria-hidden="true" />}
            >
              {messages.settings.importExport}
            </Button>

            {hasExampleProjects ? (
              <Button
                variant="tonal"
                size="sm"
                onClick={() => void removeExampleWorkspace()}
                leadingIcon={<Trash2 className="size-3.5" aria-hidden="true" />}
              >
                {messages.workspace.removeExampleButton}
              </Button>
            ) : (
              <Button
                variant="tonal"
                size="sm"
                onClick={() => void loadExampleWorkspace()}
                leadingIcon={<Sparkles className="size-3.5" aria-hidden="true" />}
              >
                {messages.workspace.loadExampleShort}
              </Button>
            )}

            <Button variant="outlined" size="sm" asChild>
              <Link to="/project-settings">
                <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                <span>{messages.settings.currentProjectSettings}</span>
              </Link>
            </Button>

            <Button
              variant="danger"
              size="sm"
              disabled={projects.length === 0}
              onClick={() => setClearConfirmOpen(true)}
              leadingIcon={<Trash2 className="size-3.5" aria-hidden="true" />}
            >
              {messages.settings.clearAllData}
            </Button>
          </div>

          <p className="m-0 text-[0.75rem] text-ink-muted">{messages.workspace.examplePurposeHint}</p>
        </Card>

        {/* 3. 开发者设置（含设计规范工坊入口） */}
        <CollapsibleSection title={messages.settings.developerTitle} defaultOpen={false}>
          <div className="flex flex-col gap-4">
            <div className="grid gap-3 text-[0.7813rem] sm:grid-cols-3">
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5">
                <span className="block text-[0.6875rem] text-ink-muted">
                  {messages.settings.storageDriverLabel}
                </span>
                <span className="font-mono font-semibold text-ink">{driverName}</span>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5">
                <span className="block text-[0.6875rem] text-ink-muted">
                  {messages.settings.projectsCountLabel}
                </span>
                <span className="font-display text-[1rem] font-semibold text-ink">
                  {projects.length}
                </span>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5">
                <span className="block text-[0.6875rem] text-ink-muted">
                  {messages.settings.entriesCountLabel}
                </span>
                <span className="font-display text-[1rem] font-semibold text-ink">
                  {totalEntries}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outlined" size="sm" asChild>
                <Link to="/design-system">
                  <Palette className="size-3.5" aria-hidden="true" />
                  <span>{messages.settings.openDesignSystem}</span>
                </Link>
              </Button>
            </div>
          </div>
        </CollapsibleSection>

        {/* 4. 关于 Konla、检查更新与更新日志 */}
        <Card variant="tonal" padding="md" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <KonlaLogo
              variant="spine-cyme"
              size={30}
              layout="stacked"
              subtitle="Conlang Studio"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="sky">{APP_VERSION}</Badge>
              <Badge variant="sage">GNU AGPL-3.0</Badge>
              {isInstalled ? (
                <Badge variant="mist">{messages.settings.runningAsAppBadge}</Badge>
              ) : null}
            </div>
          </div>

          <p className="m-0 text-[0.8438rem] leading-relaxed text-ink-secondary">
            {messages.settings.aboutDescription}
          </p>

          {/* Check for Updates Row (Web / PWA + Capacitor Android via GitHub Releases) */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-tint)] bg-[var(--surface-card)] px-4 py-3 text-[0.7813rem]">
            <div className="flex min-w-0 items-center gap-2 text-ink-secondary">
              <RefreshCw
                className={`size-4 shrink-0 text-[var(--color-primary)] ${checking ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="min-w-0">
                {needRefresh
                  ? isNative && latestVersion
                    ? messages.settings.nativeUpdateReadyHint(latestVersion)
                    : messages.settings.updateReadyHint
                  : updateStatus === 'error'
                    ? messages.settings.updateErrorHint
                    : updateStatus === 'up-to-date'
                      ? messages.settings.upToDateHint
                      : `${messages.settings.checkUpdateButton} · ${APP_VERSION}`}
              </span>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {needRefresh ? (
                <Button
                  type="button"
                  variant="filled"
                  size="sm"
                  onClick={() => void applyUpdate()}
                >
                  {isNative ? messages.shell.downloadApkButton : messages.shell.updateNowButton}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outlined"
                  size="sm"
                  disabled={checking}
                  onClick={() => void checkForUpdate()}
                >
                  {checking ? messages.settings.checkingUpdate : messages.settings.checkUpdateButton}
                </Button>
              )}
              {isNative && updateStatus === 'error' ? (
                <Button variant="ghost" size="sm" asChild>
                  <a href={GITHUB_LATEST_RELEASE_URL} target="_blank" rel="noreferrer">
                    {messages.settings.openReleasesButton}
                  </a>
                </Button>
              ) : null}
            </div>
          </div>

          {!isNative && isAndroidBrowser ? (
            <div className="flex flex-wrap items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-tint)] bg-[var(--surface-card)] px-4 py-3 text-[0.7813rem] text-ink-secondary">
              <Download className="size-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
              <span className="min-w-0 flex-1">{messages.settings.androidApkPrompt}</span>
              <Button variant="filled" size="sm" asChild>
                <a href={GITHUB_LATEST_RELEASE_URL} target="_blank" rel="noreferrer">
                  {messages.settings.androidApkButton}
                </a>
              </Button>
            </div>
          ) : null}

          {!isNative && !isInstalled ? (
            <div className="flex flex-wrap items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-tint)] bg-[var(--surface-card)] px-4 py-3 text-[0.7813rem] text-ink-secondary">
              <Download className="size-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                {canPromptInstall
                  ? messages.settings.installPromptAvailable
                  : isIosSafari
                    ? messages.settings.installPromptIos
                    : messages.settings.installPromptDesktop}
              </span>
              {canPromptInstall ? (
                <Button
                  type="button"
                  variant="filled"
                  size="sm"
                  onClick={() => void promptInstall()}
                >
                  {messages.settings.installAsAppButton}
                </Button>
              ) : null}
            </div>
          ) : null}

          {latestRelease ? (
            <div className="flex flex-col gap-3.5 border-t border-[var(--line-subtle)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 font-ui text-[0.9063rem] font-semibold text-ink">
                  {messages.settings.changelogHeading(latestRelease.version)}
                </h2>
                <span className="font-mono text-[0.75rem] text-ink-muted">
                  {latestRelease.date}
                </span>
              </div>
              <p className="m-0 text-[0.8125rem] leading-relaxed text-ink-secondary">
                {latestRelease.summary}
              </p>
              <div className="flex flex-col gap-3.5">
                {latestRelease.sections.map((section) => (
                  <div key={section.title} className="flex flex-col gap-1.5">
                    <h3 className="m-0 text-[0.7813rem] font-semibold text-ink">
                      {section.title}
                    </h3>
                    <ul className="m-0 list-disc space-y-1 pl-5 text-[0.7813rem] leading-relaxed text-ink-secondary">
                      {section.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-4 border-t border-[var(--line-subtle)] pt-3.5 text-[0.7813rem]">
            <a
              href="https://ShiauPa.top"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--color-primary)] hover:underline"
            >
              <span>{messages.settings.authorSiteLabel}</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/ShiauPa46/Konla"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--color-primary)] hover:underline"
            >
              <span>{messages.settings.githubRepoLabel}</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </Card>
      </div>

      <ImportExportDialog open={importExportOpen} onOpenChange={setImportExportOpen} />

      <Dialog open={clearConfirmOpen} onOpenChange={setClearConfirmOpen}>
        <DialogContent
          title={messages.settings.clearDialogTitle}
          description={messages.settings.clearDialogDesc}
          footer={
            <>
              <DialogClose asChild>
                <Button type="button" variant="ghost" size="sm">
                  {messages.settings.cancel}
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={clearing}
                onClick={() => void handleConfirmClear()}
              >
                {clearing ? messages.settings.clearing : messages.settings.confirmClear}
              </Button>
            </>
          }
        >
          <p className="m-0 text-[0.8125rem] text-ink-secondary">
            {messages.settings.clearDialogHint}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
