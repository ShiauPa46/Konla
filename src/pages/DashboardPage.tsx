import {
  ArrowRight,
  ArrowUpDown,
  BookMarked,
  CheckCircle2,
  FolderOpen,
  GitBranch,
  Layers,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PeripheralMotif } from '@/components/brand/PeripheralMotif';
import { IpaText } from '@/components/lexicon/IpaText';
import { PhonologyText } from '@/components/lexicon/PhonologyText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Skeleton } from '@/components/ui/StatusFeedback';
import { CreateProjectDialog } from '@/components/workspace/CreateProjectDialog';
import { ImportExportDialog } from '@/components/workspace/ImportExportDialog';
import { zhCN } from '@/i18n/zh-CN';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function DashboardPage() {
  const navigate = useNavigate();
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
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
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
        {projects.length === 0 ? (
          <section className="space-y-5 pt-1">
            <div className="flex items-center gap-2.5">
              <FolderOpen className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
              <h1 className="m-0 font-serif text-[26px] font-bold tracking-tight text-ink sm:text-[30px]">
                工作台
              </h1>
            </div>

            <EmptyState
              title={zhCN.workspace.emptyTitle}
              description={zhCN.workspace.emptyDescription}
              footnote={zhCN.workspace.loadExampleMeta}
              primaryAction={
                <Button
                  variant="filled"
                  size="md"
                  disabled={importingExample}
                  onClick={handleLoadExample}
                  leadingIcon={<Sparkles className="size-4" aria-hidden="true" />}
                >
                  {importingExample ? '正在载入示例语料…' : zhCN.workspace.loadExampleButton}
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
                    {zhCN.workspace.createBlankProject}
                  </Button>
                  <Button
                    variant="tonal"
                    size="md"
                    onClick={() => setImportExportOpen(true)}
                    leadingIcon={<Upload className="size-4" aria-hidden="true" />}
                  >
                    导入已有词典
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
                        {activeProject.writingSystems.length} 套文字系统
                      </Badge>
                      <Badge variant="sage">
                        {activeProject.glossLanguages.length} 种释义语言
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
                      <p className="m-0 text-[13px] text-ink-secondary">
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
                      <span>导入 / 导出</span>
                    </Button>
                    <Button variant="outlined" size="sm" onClick={() => setCreateOpen(true)}>
                      <Plus className="size-3.5" aria-hidden="true" />
                      <span>新建项目</span>
                    </Button>
                    <Button variant="filled" size="sm" asChild>
                      <Link to="/lexicon">
                        <BookMarked className="size-3.5" aria-hidden="true" />
                        <span>{zhCN.shell.openLexicon}</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </div>

                {activeProject.phonologySummary ? (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/65 px-3 py-2 text-[12.5px] text-ink-secondary">
                    <span className="mr-1.5 font-semibold text-ink">音系概览：</span>
                    <PhonologyText text={activeProject.phonologySummary} />
                  </div>
                ) : null}
              </Card>
            ) : null}

            {/* KPI Grid */}
            <section aria-label="关键统计" className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              <Card variant="outlined" padding="sm">
                <div className="flex items-center justify-between text-[12px] text-ink-muted">
                  <span>语言项目</span>
                  <Layers className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                </div>
                <p className="m-0 mt-1.5 font-display text-[24px] font-semibold text-ink tabular-nums">
                  {projects.length}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                  全库共 {totalEntriesCount} 词条
                </p>
              </Card>

              <Card variant="outlined" padding="sm">
                <div className="flex items-center justify-between text-[12px] text-ink-muted">
                  <span>当前项目词条</span>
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
                  <span>已完稿词条</span>
                  <CheckCircle2 className="size-3.5 text-[var(--status-success)]" aria-hidden="true" />
                </div>
                <p className="m-0 mt-1.5 font-display text-[24px] font-semibold text-ink tabular-nums">
                  {completedCount}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                  占比 {entries.length > 0 ? Math.round((completedCount / entries.length) * 100) : 0}%
                </p>
              </Card>

              <Card variant="outlined" padding="sm">
                <div className="flex items-center justify-between text-[12px] text-ink-muted">
                  <span>词条关联关系</span>
                  <GitBranch className="size-3.5 text-[var(--tone-amber-fg)]" aria-hidden="true" />
                </div>
                <p className="m-0 mt-1.5 font-display text-[24px] font-semibold text-ink tabular-nums">
                  {relations.length}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">派生 / 语义网络</p>
              </Card>
            </section>

            {/* Recent Entries + Quick Project Switch */}
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <Card variant="outlined" padding="md" className="min-w-0 space-y-3.5 overflow-hidden">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="m-0 font-ui text-[15px] font-semibold text-ink">
                    最近编辑的词条
                  </h2>
                  <Link
                    to="/lexicon"
                    className="shrink-0 text-[12.5px] font-medium text-[var(--color-primary)] hover:underline"
                  >
                    进入全部词条 →
                  </Link>
                </div>

                {entries.length === 0 ? (
                  <p className="m-0 py-4 text-[13px] text-ink-muted">
                    当前项目尚无词条，前往词典工作台创建第一个词头。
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
                          '暂无释义';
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
                                {zhCN.entryStatus[entry.status]}
                              </Badge>
                            </Link>
                          </li>
                        );
                      })}
                  </ul>
                )}
              </Card>

              <Card variant="outlined" padding="md" className="min-w-0 space-y-3 overflow-hidden">
                <div className="flex items-center justify-between">
                  <h2 className="m-0 font-ui text-[14.5px] font-semibold text-ink">
                    工作区语言项目
                  </h2>
                  <Link
                    to="/projects"
                    className="text-[12.5px] font-medium text-[var(--color-primary)] hover:underline"
                  >
                    管理项目 →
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
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/45 px-3 py-2 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-headword text-[14px] font-semibold text-ink">
                              {project.name}
                            </span>
                            {isActive ? <Badge variant="sky">当前</Badge> : null}
                          </div>
                          <span className="font-mono text-[11.5px] text-ink-muted">
                            {project.code} · {entryCountsByProject[project.id] ?? 0} 词条
                          </span>
                        </div>
                        <span className="text-[12px] text-[var(--color-primary)]">切换</span>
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
