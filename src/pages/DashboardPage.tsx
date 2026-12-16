import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  FolderPlus,
  Plus,
  RotateCcw,
  Settings,
  Upload,
} from 'lucide-react';
import { backupRepo, entryRepo } from '@/repositories';
import { useActiveProject, useAppStore } from '@/stores/useAppStore';
import { useToastStore } from '@/stores/useToastStore';
import { formatRelativeTime } from '@/lib/utils';
import type { LexiconEntry } from '@/types/lexicon';
import { DotField } from '@/components/brand/DotField';
import { MyosotisMotif } from '@/components/brand/MyosotisMotif';
import { AppShell } from '@/components/navigation/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  EmptyState,
  RuledList,
  SectionHeader,
  Skeleton,
  StatCard,
} from '@/components/ui/DataDisplay';

export function DashboardPage() {
  const navigate = useNavigate();
  const ready = useAppStore((s) => s.ready);
  const projects = useAppStore((s) => s.projects);
  const statsByProject = useAppStore((s) => s.statsByProject);
  const setActiveProject = useAppStore((s) => s.setActiveProject);
  const refreshProjects = useAppStore((s) => s.refreshProjects);
  const activeProject = useActiveProject();
  const pushToast = useToastStore((s) => s.push);

  const [recentEntries, setRecentEntries] = useState<LexiconEntry[]>([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [totalRelations, setTotalRelations] = useState(0);
  const [loadingData, setLoadingData] = useState(true);

  const loadDashboard = async () => {
    setLoadingData(true);
    try {
      const [recent, entryCount, relCount] = await Promise.all([
        entryRepo.listRecentEntries(7),
        entryRepo.countAllEntries(),
        entryRepo.countAllRelations(),
      ]);
      setRecentEntries(recent);
      setTotalEntries(entryCount);
      setTotalRelations(relCount);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (ready) {
      loadDashboard();
    }
  }, [ready, projects.length]);

  const activeStats = activeProject ? statsByProject[activeProject.id] : undefined;

  const handleRestoreDemo = async () => {
    await backupRepo.resetDemoProjects();
    await refreshProjects();
    await loadDashboard();
    pushToast({
      variant: 'success',
      title: '已载入示例人工语言项目',
      description: '已恢复纳尔维语（Narvëa）与塔尔卡语（Tarkha）词典档案。',
    });
  };

  return (
    <AppShell pageTitle="首页概览" breadcrumbs={[{ label: '首页概览' }]}>
      <div className="space-y-8">
        {/* Quiet Organic Welcome Hero */}
        <section className="group relative overflow-hidden rounded-lg border border-divider bg-surface p-6 sm:p-8">
          <DotField className="absolute right-0 top-0 h-44 w-48 opacity-65" />
          <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-divider bg-surface-subtle px-3 py-1 text-xs text-primary-text">
                <MyosotisMotif variant="mark" className="h-3.5 w-3.5" />
                <span>Local-first 离线优先 · 数据保存在本地 IndexedDB</span>
              </div>

              {activeProject ? (
                <>
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-ink">
                      当前工作语言：{activeProject.name}
                      {activeProject.autonym && (
                        <span className="ml-2.5 text-lg font-normal text-primary-text">
                          {activeProject.autonym}
                        </span>
                      )}
                    </h1>
                    <p className="max-w-2xl text-sm text-ink-secondary leading-relaxed">
                      {activeProject.description || '在安静、清晰的词汇档案空间中继续构词与编纂词典。'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <Button asChild leftIcon={<Plus className="h-4 w-4" />}>
                      <Link to="/lexicon/new">新建词条</Link>
                    </Button>
                    <Button asChild variant="tonal" leftIcon={<BookOpen className="h-4 w-4" />}>
                      <Link to="/lexicon">打开词典工作台</Link>
                    </Button>
                    <Button asChild variant="outline" leftIcon={<FolderPlus className="h-4 w-4" />}>
                      <Link to="/projects?new=1">新建语言项目</Link>
                    </Button>
                    <Button asChild variant="ghost" leftIcon={<Upload className="h-4 w-4" />}>
                      <Link to="/settings?tab=backup">导入 / 备份数据</Link>
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <h1 className="font-display text-2xl font-medium text-ink">
                    欢迎来到 Konla 词典工作台
                  </h1>
                  <p className="text-sm text-ink-secondary">
                    当前尚未创建任何人工语言项目，您可以从空白项目开始，或载入示例项目体验多词形与词根派生工作流。
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <Button asChild leftIcon={<FolderPlus className="h-4 w-4" />}>
                      <Link to="/projects?new=1">创建第一个语言项目</Link>
                    </Button>
                    <Button variant="outline" onClick={handleRestoreDemo} leftIcon={<RotateCcw className="h-4 w-4" />}>
                      载入示例语言项目
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="hidden lg:flex lg:col-span-4 justify-end">
              <MyosotisMotif variant="hero" className="h-48 w-48" />
            </div>
          </div>
        </section>

        {/* Restrained Key Metrics */}
        <section aria-label="词典概览统计" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label="语言项目数"
            value={projects.length}
            detail="独立文字与语法体系"
          />
          <StatCard
            label="词条总数"
            value={totalEntries}
            detail="跨全部语言项目"
            accent
          />
          <StatCard
            label="词根与关联关系"
            value={totalRelations}
            detail="自动维护双向谱系"
          />
          <StatCard
            label={activeProject ? `${activeProject.name}词条` : '当前项目词条'}
            value={activeStats?.entryCount ?? 0}
            detail={
              activeStats
                ? `已完备 ${activeStats.completeCount} 条`
                : '尚未选择工作项目'
            }
          />
        </section>

        {/* Asymmetric 2-Column Editorial Flow */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Recent Edited Entries */}
          <section className="lg:col-span-7 space-y-4">
            <SectionHeader
              title="最近编辑的词条"
              subtitle="按修改时间倒序展示，点击可直接进入深度编辑器"
              motif="stem"
              action={
                activeProject && (
                  <Button asChild size="sm" variant="ghost">
                    <Link to="/lexicon">查看全部 →</Link>
                  </Button>
                )
              }
            />

            {loadingData ? (
              <div className="space-y-3">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : recentEntries.length === 0 ? (
              <EmptyState
                title="还没有最近编辑的词条"
                description="创建词条后，这里将列出您近期修订的词汇记录。"
                action={
                  activeProject ? (
                    <Button asChild size="sm">
                      <Link to="/lexicon/new">撰写第一条词条</Link>
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <RuledList>
                {recentEntries.map((entry) => {
                  const proj = projects.find((p) => p.id === entry.projectId);
                  const gloss =
                    Object.values(entry.senses[0]?.glosses ?? {}).find(Boolean) ?? '（暂无释义）';
                  const posAbbrs = proj?.posCategories
                    .filter((c) => entry.posIds.includes(c.id))
                    .map((c) => c.abbr);

                  return (
                    <li key={entry.id}>
                      <Link
                        to={`/lexicon/${entry.id}`}
                        onClick={async () => {
                          if (proj && proj.id !== activeProject?.id) {
                            await setActiveProject(proj.id);
                          }
                        }}
                        className="group flex items-center justify-between gap-3 px-3 py-3 hover:bg-state-hover transition-colors"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-display text-base font-medium text-ink group-hover:text-primary-text transition-colors">
                              {entry.headword}
                            </span>
                            {entry.ipa && (
                              <span className="font-phonetic text-xs text-ink-muted">
                                /{entry.ipa}/
                              </span>
                            )}
                            {posAbbrs?.map((abbr) => (
                              <Badge key={abbr} tone="mist" slab>
                                {abbr}
                              </Badge>
                            ))}
                            {proj && (
                              <span className="text-[11px] text-ink-muted">· {proj.name}</span>
                            )}
                          </div>
                          <p className="text-xs text-ink-secondary truncate">{gloss}</p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 text-xs text-ink-muted">
                          <span className="hidden sm:inline">
                            {formatRelativeTime(entry.updatedAt)}
                          </span>
                          <ArrowRight
                            className="h-4 w-4 text-primary-text opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-fast ease-quiet"
                            aria-hidden="true"
                          />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </RuledList>
            )}
          </section>

          {/* Right: Recent Projects & Shortcuts */}
          <section className="lg:col-span-5 space-y-4">
            <SectionHeader
              title="最近打开的项目"
              subtitle="每个项目拥有独立的文字、词性与字段体系"
              action={
                <Button asChild size="sm" variant="ghost">
                  <Link to="/projects">全部项目 →</Link>
                </Button>
              }
            />

            {projects.length === 0 ? (
              <EmptyState
                variant="stem"
                title="暂无语言项目"
                description="点击下方按钮创建一个新的人工语言项目。"
                action={
                  <Button asChild size="sm">
                    <Link to="/projects?new=1">新建语言项目</Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {projects.slice(0, 4).map((proj) => {
                  const stats = statsByProject[proj.id];
                  const isCurrent = proj.id === activeProject?.id;
                  return (
                    <Card
                      key={proj.id}
                      selected={isCurrent}
                      className="p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="tabular-slab rounded-sm bg-surface-subtle px-1.5 py-0.5 text-[11px] font-semibold uppercase text-primary-text border border-divider">
                              {proj.code}
                            </span>
                            <h3 className="font-display text-base font-medium text-ink truncate">
                              {proj.name}
                            </h3>
                            {isCurrent && <Badge tone="sky">当前</Badge>}
                          </div>
                          {proj.autonym && (
                            <p className="text-xs text-ink-muted mt-0.5">{proj.autonym}</p>
                          )}
                        </div>
                        <span className="tabular-slab text-xs text-ink-muted shrink-0">
                          {stats?.entryCount ?? 0} 词条
                        </span>
                      </div>

                      {proj.description && (
                        <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                          {proj.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-ink-muted">
                          {proj.writingSystems.length} 文字系统 · {proj.posCategories.length} 词性
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant={isCurrent ? 'tonal' : 'outline'}
                            onClick={async () => {
                              await setActiveProject(proj.id);
                              navigate('/lexicon');
                            }}
                          >
                            进入词典
                          </Button>
                          {isCurrent && (
                            <Button asChild size="icon" variant="ghost" aria-label="项目设置">
                              <Link to="/settings">
                                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
