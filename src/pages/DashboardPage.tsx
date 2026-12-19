import {
  ArrowRight,
  ArrowUpDown,
  BookMarked,
  CheckCircle2,
  FolderOpen,
  GitBranch,
  Layers,
  Plus,
  RefreshCw,
  Snowflake,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PeripheralMotif } from '@/components/brand/PeripheralMotif';
import { IpaText } from '@/components/lexicon/IpaText';
import { PhonologyText } from '@/components/lexicon/PhonologyText';
import { ChristmasMenuButton } from '@/components/seasonal/ChristmasSeasonalMenu';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Skeleton } from '@/components/ui/StatusFeedback';
import { CreateProjectDialog } from '@/components/workspace/CreateProjectDialog';
import { ImportExportDialog } from '@/components/workspace/ImportExportDialog';
import { getGreeting, isChristmasSeason } from '@/data/greetings';
import { useI18n } from '@/i18n';
import { useUiStore } from '@/stores/ui-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function DashboardPage() {
  const navigate = useNavigate();
  const { locale, messages } = useI18n();
  const { christmasEnabled, christmasGreetingEnabled } = useUiStore();
  const {
    initialized,
    loading,
    projects,
    activeProjectId,
    entries,
    relations,
    entryCountsByProject,
    loadExampleWorkspace,
    selectProject,
  } = useWorkspaceStore();

  const [createOpen, setCreateOpen] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [importingExample, setImportingExample] = useState(false);
  const [greetingSeed, setGreetingSeed] = useState(() => Math.floor(Math.random() * 1000));

  const inChristmasSeason = isChristmasSeason();
  const greeting = useMemo(
    () =>
      getGreeting({
        locale,
        allowFestival: !inChristmasSeason || (christmasEnabled && christmasGreetingEnabled),
        seed: greetingSeed,
      }),
    [locale, inChristmasSeason, christmasEnabled, christmasGreetingEnabled, greetingSeed]
  );

  const activeProject = projects.find((project) => project.id === activeProjectId) ?? null;
  const completedCount = entries.filter((entry) => entry.status === 'complete').length;
  const totalEntriesCount = Object.values(entryCountsByProject).reduce((sum, n) => sum + n, 0);

  const handleLoadExample = async () => {
    setImportingExample(true);
    try {
      await loadExampleWorkspace();
    } finally {
      setImportingExample(false);
    }
  };

  if (!initialized && loading) {
    return (
      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        <div className="mx-auto max-w-5xl space-y-4">
          <Skeleton className="h-24 w-full" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-56 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="konla-page-enter relative flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
      <PeripheralMotif
        variant="dot-field"
        className="pointer-events-none absolute top-0 right-0 z-0 h-40 w-56 opacity-40"
      />

      <div className="relative z-10 mx-auto max-w-5xl space-y-6">
        {/* Timezone & Festival Random Greeting Strip */}
        <div className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--line-hairline)] bg-[var(--surface-card)]/90 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            {greeting.festival === 'christmas' ? (
              <Snowflake className="size-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
            ) : (
              <Sparkles className="size-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
            )}
            <p className="m-0 min-w-0 text-[13.5px] leading-snug text-ink-secondary">
              {greeting.text}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={messages.dashboard.refreshGreetingAria}
              title={messages.dashboard.refreshGreetingAria}
              onClick={() => setGreetingSeed((prev) => prev + 1)}
              className="size-8 rounded-[var(--radius-sm)]"
            >
              <RefreshCw className="size-3.5 text-ink-muted" aria-hidden="true" />
            </Button>
            <ChristmasMenuButton />
          </div>
        </div>

        {projects.length === 0 ? (
          <section className="space-y-5 pt-1">
            <div className="flex items-center gap-2.5">
              <FolderOpen className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
              <h1 className="m-0 font-serif text-[26px] font-bold tracking-tight text-ink sm:text-[30px]">
                {messages.dashboard.title}
              </h1>
            </div>

            <EmptyState
              title={messages.workspace.emptyTitle}
              description={messages.workspace.emptyDescription}
              footnote={messages.workspace.loadExampleMeta}
              primaryAction={
                <Button
                  variant="filled"
                  size="md"
                  disabled={importingExample}
                  onClick={handleLoadExample}
                  leadingIcon={<Sparkles className="size-4" aria-hidden="true" />}
                >
                  {importingExample
                    ? messages.workspace.loadingExample
                    : messages.workspace.loadExampleButton}
                </Button>
              }
              secondaryAction={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="outlined"
                    size="md"
                    onClick={() => setCreateOpen(true)}
                    leadingIcon={<Plus className="size-4" aria-hidden="true" />}
                  >
                    {messages.workspace.createBlankProject}
                  </Button>
                  <Button
                    variant="tonal"
                    size="md"
                    onClick={() => setImportExportOpen(true)}
                    leadingIcon={<Upload className="size-4" aria-hidden="true" />}
                  >
                    {messages.workspace.importExisting}
                  </Button>
                </div>
              }
            />
          </section>
        ) : (
          <>
            {/* Active Project Hero Strip */}
            {activeProject ? (
              <Card variant="elevated" padding="md" className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="sky">{activeProject.code}</Badge>
                      <Badge variant="mist">
                        {messages.dashboard.writingSystemsBadge(
                          activeProject.writingSystems.length
                        )}
                      </Badge>
                      <Badge variant="sage">
                        {messages.dashboard.glossLanguagesBadge(
                          activeProject.glossLanguages.length
                        )}
                      </Badge>
                    </div>
                    <h1 className="m-0 pt-1 font-serif text-[26px] font-bold tracking-tight text-ink sm:text-[30px]">
                      {activeProject.name}
                      {activeProject.autonym ? (
                        <span className="ml-2.5 font-headword text-[16px] font-normal text-ink-secondary">
                          {activeProject.autonym}
                        </span>
                      ) : null}
                    </h1>
                    {activeProject.description ? (
                      <p className="m-0 text-[13.5px] text-ink-secondary">
                        {activeProject.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outlined"
                      size="sm"
                      onClick={() => setImportExportOpen(true)}
                      leadingIcon={<ArrowUpDown className="size-3.5" aria-hidden="true" />}
                    >
                      <span>{messages.dashboard.importExport}</span>
                    </Button>
                    <Button variant="outlined" size="sm" onClick={() => setCreateOpen(true)}>
                      <Plus className="size-3.5" aria-hidden="true" />
                      <span>{messages.dashboard.newProject}</span>
                    </Button>
                    <Button variant="filled" size="sm" asChild>
                      <Link to="/lexicon">
                        <BookMarked className="size-3.5" aria-hidden="true" />
                        <span>{messages.shell.openLexicon}</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </div>

                {activeProject.phonologySummary ? (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/65 px-3.5 py-2.5 text-[13px] text-ink-secondary">
                    <span className="mr-1.5 font-semibold text-ink">
                      {messages.dashboard.phonologyLabel}
                    </span>
                    <PhonologyText text={activeProject.phonologySummary} />
                  </div>
                ) : null}
              </Card>
            ) : null}

            {/* KPI Grid */}
            <section aria-label="关键统计" className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              <Card variant="outlined" padding="sm">
                <div className="flex items-center justify-between text-[12px] text-ink-muted">
                  <span>{messages.dashboard.kpiProjects}</span>
                  <Layers className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                </div>
                <p className="m-0 mt-1.5 font-display text-[24px] font-semibold text-ink tabular-nums">
                  {projects.length}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                  {messages.dashboard.kpiTotalEntries(totalEntriesCount)}
                </p>
              </Card>

              <Card variant="outlined" padding="sm">
                <div className="flex items-center justify-between text-[12px] text-ink-muted">
                  <span>{messages.dashboard.kpiActiveEntries}</span>
                  <BookMarked className="size-3.5 text-[var(--tone-sky-fg)]" aria-hidden="true" />
                </div>
                <p className="m-0 mt-1.5 font-display text-[24px] font-semibold text-ink tabular-nums">
                  {entries.length}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                  {activeProject?.code ?? '—'}
                </p>
              </Card>

              <Card variant="outlined" padding="sm">
                <div className="flex items-center justify-between text-[12px] text-ink-muted">
                  <span>{messages.dashboard.kpiCompleteEntries}</span>
                  <CheckCircle2 className="size-3.5 text-[var(--status-success)]" aria-hidden="true" />
                </div>
                <p className="m-0 mt-1.5 font-display text-[24px] font-semibold text-ink tabular-nums">
                  {completedCount}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                  {messages.dashboard.kpiCompleteRatio(
                    entries.length > 0 ? Math.round((completedCount / entries.length) * 100) : 0
                  )}
                </p>
              </Card>

              <Card variant="outlined" padding="sm">
                <div className="flex items-center justify-between text-[12px] text-ink-muted">
                  <span>{messages.dashboard.kpiRelations}</span>
                  <GitBranch className="size-3.5 text-[var(--tone-amber-fg)]" aria-hidden="true" />
                </div>
                <p className="m-0 mt-1.5 font-display text-[24px] font-semibold text-ink tabular-nums">
                  {relations.length}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                  {messages.dashboard.kpiRelationsHint}
                </p>
              </Card>
            </section>

            {/* Recent Entries + Quick Project Switch */}
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <Card variant="outlined" padding="md" className="min-w-0 space-y-3.5 overflow-hidden">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="m-0 font-ui text-[15px] font-semibold text-ink">
                    {messages.dashboard.recentEntriesTitle}
                  </h2>
                  <Link
                    to="/lexicon"
                    className="shrink-0 text-[12.5px] font-medium text-[var(--color-primary)] hover:underline"
                  >
                    {messages.dashboard.viewAllEntries}
                  </Link>
                </div>

                {entries.length === 0 ? (
                  <p className="m-0 py-4 text-[13px] text-ink-muted">
                    {messages.dashboard.emptyEntriesHint}
                  </p>
                ) : (
                  <ul className="m-0 list-none divide-y divide-[var(--line-subtle)] p-0">
                    {[...entries]
                      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                      .slice(0, 6)
                      .map((entry) => {
                        const primaryGloss =
                          entry.senses[0]?.glosses['zh-CN'] ||
                          Object.values(entry.senses[0]?.glosses ?? {})[0] ||
                          messages.dashboard.noGlossFallback;
                        return (
                          <li key={entry.id} className="min-w-0">
                            <Link
                              to={`/lexicon?entry=${encodeURIComponent(entry.id)}`}
                              className="flex min-w-0 items-center justify-between gap-3 overflow-hidden py-2.5 text-left transition-colors hover:bg-[var(--surface-hover)]"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex min-w-0 flex-wrap items-baseline gap-2">
                                  <span className="block max-w-full min-w-0 truncate font-headword text-[15px] font-semibold text-ink">
                                    {entry.headword}
                                  </span>
                                  {entry.ipa ? (
                                    <IpaText
                                      value={entry.ipa}
                                      className="block max-w-full truncate text-[12.5px]"
                                    />
                                  ) : null}
                                </div>
                                <p className="m-0 truncate text-[12.5px] text-ink-secondary">
                                  {primaryGloss}
                                </p>
                              </div>
                              <Badge
                                className="shrink-0 whitespace-nowrap"
                                variant={
                                  entry.status === 'complete'
                                    ? 'success'
                                    : entry.status === 'review'
                                      ? 'warning'
                                      : 'neutral'
                                }
                              >
                                {messages.entryStatus[entry.status]}
                              </Badge>
                            </Link>
                          </li>
                        );
                      })}
                  </ul>
                )}
              </Card>

              <Card variant="outlined" padding="md" className="min-w-0 space-y-3 overflow-hidden">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="m-0 font-ui text-[15px] font-semibold text-ink">
                    {messages.dashboard.projectsListTitle}
                  </h2>
                  <Link
                    to="/projects"
                    className="shrink-0 text-[12.5px] font-medium text-[var(--color-primary)] hover:underline"
                  >
                    {messages.dashboard.manageProjects}
                  </Link>
                </div>

                <div className="space-y-2">
                  {projects.map((project) => {
                    const isActive = project.id === activeProjectId;
                    return (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() => void selectProject(project.id)}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/45 px-3 py-2.5 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-headword text-[14px] font-semibold text-ink">
                              {project.name}
                            </span>
                            {isActive ? (
                              <Badge variant="sky">{messages.dashboard.currentBadge}</Badge>
                            ) : null}
                          </div>
                          <span className="font-mono text-[11.5px] text-ink-muted">
                            {project.code} ·{' '}
                            {messages.dashboard.entriesCount(
                              entryCountsByProject[project.id] ?? 0
                            )}
                          </span>
                        </div>
                        <span className="shrink-0 text-[12px] text-[var(--color-primary)]">
                          {messages.dashboard.switchAction}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Card>
            </div>
          </>
        )}
      </div>

      <CreateProjectDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => navigate('/lexicon')}
      />

      <ImportExportDialog
        open={importExportOpen}
        onOpenChange={setImportExportOpen}
        defaultTab={projects.length === 0 ? 'import' : 'export'}
      />
    </div>
  );
}
