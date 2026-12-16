import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDownAZ,
  ArrowRight,
  CheckSquare,
  Copy,
  Download,
  Edit3,
  Eye,
  Filter,
  GitBranch,
  LayoutGrid,
  List,
  Plus,
  Star,
  Table as TableIcon,
  Trash2,
  X,
} from 'lucide-react';
import { entryRepo } from '@/repositories';
import { useActiveProject, useAppStore } from '@/stores/useAppStore';
import { useLexiconStore, type LexiconViewMode } from '@/stores/useLexiconStore';
import { useToastStore } from '@/stores/useToastStore';
import {
  cn,
  downloadJsonFile,
  formatRelativeTime,
  getHeadwordInitial,
} from '@/lib/utils';
import type { EntryStatus, LexiconEntry, ResolvedEntryRelation } from '@/types/lexicon';
import { AppShell } from '@/components/navigation/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Controls';
import {
  Card,
  DataTable,
  EmptyState,
  RuledList,
  SectionHeader,
  Skeleton,
} from '@/components/ui/DataDisplay';
import { SearchInput } from '@/components/ui/Input';
import { MultiSelect } from '@/components/ui/MultiSelect';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  Dialog,
  DialogContent,
  Drawer,
} from '@/components/ui/Overlays';
import { Select } from '@/components/ui/Select';
import {
  EntryCard,
  EntryPrintSpecimen,
  RelationsGraphCard,
} from '@/components/lexicon/EntryViewsAndFields';

export function LexiconPage() {
  const navigate = useNavigate();
  const ready = useAppStore((s) => s.ready);
  const refreshProjects = useAppStore((s) => s.refreshProjects);
  const scriptFontMap = useAppStore((s) => s.scriptFontMap);
  const activeProject = useActiveProject();
  const pushToast = useToastStore((s) => s.push);

  const {
    entries,
    loading,
    viewMode,
    previewEntryId,
    selectedIds,
    search,
    posIds,
    tagIds,
    status,
    hasRelationsOnly,
    starredOnly,
    initialLetter,
    sortBy,
    sortDir,
    setViewMode,
    setPreviewEntryId,
    toggleSelectedId,
    setSelectedIds,
    clearSelection,
    setSearch,
    setPosIds,
    setTagIds,
    setStatus,
    setHasRelationsOnly,
    setStarredOnly,
    setInitialLetter,
    setSort,
    resetFilters,
    fetchEntries,
  } = useLexiconStore();

  const [allProjectInitials, setAllProjectInitials] = useState<string[]>([]);
  const [previewRelations, setPreviewRelations] = useState<ResolvedEntryRelation[]>([]);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [deleteConfirmIds, setDeleteConfirmIds] = useState<string[] | null>(null);
  const [batchTagId, setBatchTagId] = useState('');

  // Load entries whenever project or filters change
  useEffect(() => {
    if (!ready || !activeProject) return;
    fetchEntries(activeProject.id);
  }, [
    ready,
    activeProject?.id,
    search,
    posIds,
    tagIds,
    status,
    hasRelationsOnly,
    starredOnly,
    initialLetter,
    sortBy,
    sortDir,
    fetchEntries,
  ]);

  // Collect index letters for the active project
  useEffect(() => {
    if (!ready || !activeProject) {
      setAllProjectInitials([]);
      return;
    }
    entryRepo.listEntries(activeProject.id).then((list) => {
      const letters = Array.from(new Set(list.map((e) => getHeadwordInitial(e.headword))));
      setAllProjectInitials(letters);
    });
    clearSelection();
    setPreviewEntryId(null);
  }, [ready, activeProject?.id, clearSelection, setPreviewEntryId]);

  const previewEntry = useMemo(
    () => entries.find((e) => e.id === previewEntryId) ?? null,
    [entries, previewEntryId]
  );

  useEffect(() => {
    if (!previewEntry || !activeProject) {
      setPreviewRelations([]);
      return;
    }
    entryRepo
      .listResolvedRelations(previewEntry.id, activeProject)
      .then(setPreviewRelations);
  }, [previewEntry, activeProject]);

  if (!activeProject) {
    return (
      <AppShell
        pageTitle="词典工作台"
        breadcrumbs={[{ label: '首页概览', to: '/' }, { label: '词典工作台' }]}
      >
        <EmptyState
          title="请先创建或选择一个人工语言项目"
          description="词典数据按语言项目独立存储，请在项目管理中新建或选择目标语言。"
          action={
            <Button asChild>
              <Link to="/projects">前往项目管理</Link>
            </Button>
          }
        />
      </AppShell>
    );
  }

  const primaryLang =
    activeProject.glossLanguages.find((l) => l.isPrimary) ?? activeProject.glossLanguages[0];
  const secondaryWsId = activeProject.writingSystems.find((w) => !w.isPrimary)?.id;

  const getPrimaryGloss = (entry: LexiconEntry) =>
    (primaryLang && entry.senses[0]?.glosses[primaryLang.code]) ||
    Object.values(entry.senses[0]?.glosses ?? {}).find(Boolean) ||
    '（暂无释义）';

  const hasActiveFilter =
    Boolean(search) ||
    posIds.length > 0 ||
    tagIds.length > 0 ||
    status !== 'all' ||
    hasRelationsOnly ||
    starredOnly ||
    Boolean(initialLetter);

  const handleToggleStar = async (entry: LexiconEntry) => {
    await entryRepo.updateEntry(entry.id, { starred: !entry.starred });
    await fetchEntries(activeProject.id);
  };

  const handleCopyEntry = async (entry: LexiconEntry) => {
    const text = `${entry.headword}${entry.ipa ? ` /${entry.ipa}/` : ''} — ${getPrimaryGloss(entry)}`;
    try {
      await navigator.clipboard.writeText(text);
      pushToast({ variant: 'success', title: '已复制到剪贴板', description: text });
    } catch {
      pushToast({ variant: 'info', title: '词条摘要', description: text });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmIds || deleteConfirmIds.length === 0) return;
    const count = deleteConfirmIds.length;
    await entryRepo.bulkDeleteEntries(deleteConfirmIds);
    if (previewEntryId && deleteConfirmIds.includes(previewEntryId)) {
      setPreviewEntryId(null);
    }
    clearSelection();
    setDeleteConfirmIds(null);
    await Promise.all([fetchEntries(activeProject.id), refreshProjects()]);
    pushToast({ variant: 'info', title: `已删除 ${count} 条词条` });
  };

  const handleBatchStatus = async (nextStatus: EntryStatus) => {
    await entryRepo.bulkUpdateEntries(selectedIds, () => ({ status: nextStatus }));
    await Promise.all([fetchEntries(activeProject.id), refreshProjects()]);
    pushToast({ variant: 'success', title: `已批量更新 ${selectedIds.length} 条词条状态` });
  };

  const handleBatchAddTag = async (tagId: string) => {
    if (!tagId) return;
    await entryRepo.bulkUpdateEntries(selectedIds, (entry) => ({
      tagIds: entry.tagIds.includes(tagId) ? entry.tagIds : [...entry.tagIds, tagId],
    }));
    await fetchEntries(activeProject.id);
    setBatchTagId('');
    pushToast({ variant: 'success', title: `已为 ${selectedIds.length} 条词条添加标签` });
  };

  const handleBatchExport = () => {
    const selectedEntries = entries.filter((e) => selectedIds.includes(e.id));
    downloadJsonFile(
      `konla-${activeProject.code}-selection-${selectedEntries.length}.json`,
      {
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        app: 'Konla',
        projects: [activeProject],
        entries: selectedEntries,
        relations: [],
      }
    );
    pushToast({ variant: 'success', title: `已导出选中的 ${selectedEntries.length} 条词条` });
  };

  const allSelected = entries.length > 0 && selectedIds.length === entries.length;

  const openEntryPreview = (entryId: string) => {
    setPreviewEntryId(entryId);
    if (window.innerWidth < 1280) {
      setMobilePreviewOpen(true);
    }
  };

  return (
    <AppShell
      pageTitle="词典工作台"
      breadcrumbs={[
        { label: '首页概览', to: '/' },
        { label: activeProject.name, to: '/projects' },
        { label: '词典工作台' },
      ]}
    >
      <div className="space-y-5">
        <SectionHeader
          title={`${activeProject.name} · 词典工作台`}
          subtitle={`共 ${entries.length} 条词条显示中${activeProject.autonym ? ` · ${activeProject.autonym}` : ''}`}
          motif="stem"
          action={
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setFiltersOpen((v) => !v)}
                leftIcon={<Filter className="h-3.5 w-3.5" />}
              >
                筛选{hasActiveFilter ? ' (已启用)' : ''}
              </Button>
              <Button asChild size="sm" leftIcon={<Plus className="h-4 w-4" />}>
                <Link to="/lexicon/new">新建词条</Link>
              </Button>
            </div>
          }
        />

        {/* Primary Search, Sort & View Controls */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <SearchInput
              value={search}
              onValueChange={setSearch}
              placeholder="搜索词头、本族字形、IPA、释义或词源…"
              wrapperClassName="w-full sm:w-80 flex-1 max-w-md"
            />

            <Select
              value={sortBy}
              onValueChange={(v) => setSort(v as typeof sortBy)}
              options={[
                { value: 'headword', label: '按词头 Unicode 序' },
                { value: 'updatedAt', label: '按最近修改' },
                { value: 'createdAt', label: '按创建时间' },
                { value: 'pos', label: '按词性分组' },
              ]}
              className="w-44"
            />

            <Button
              size="icon"
              variant="outline"
              onClick={() => setSort(sortBy)}
              aria-label={`当前排序：${sortDir === 'asc' ? '升序' : '降序'}，点击切换`}
              title={sortDir === 'asc' ? '升序 (A→Z / 旧→新)' : '降序 (Z→A / 新→旧)'}
            >
              <ArrowDownAZ
                className={cn('h-4 w-4 transition-transform', sortDir === 'desc' && 'rotate-180')}
                aria-hidden="true"
              />
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Quick status & relation toggles */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={starredOnly}
                onClick={() => setStarredOnly(!starredOnly)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs transition-colors',
                  starredOnly
                    ? 'border-warning bg-warning-bg text-warning font-medium'
                    : 'border-divider bg-surface text-ink-secondary hover:bg-state-hover'
                )}
              >
                <Star className={cn('h-3.5 w-3.5', starredOnly && 'fill-current')} aria-hidden="true" />
                <span>星标</span>
              </button>
              <button
                type="button"
                aria-pressed={hasRelationsOnly}
                onClick={() => setHasRelationsOnly(!hasRelationsOnly)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs transition-colors',
                  hasRelationsOnly
                    ? 'border-primary bg-state-selected text-primary-text font-medium'
                    : 'border-divider bg-surface text-ink-secondary hover:bg-state-hover'
                )}
              >
                <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                <span>有词源关联</span>
              </button>
            </div>

            {/* 3 View Modes */}
            <div
              role="group"
              aria-label="词典展示方式"
              className="inline-flex rounded-md border border-divider bg-surface p-0.5"
            >
              {(
                [
                  { id: 'ruled', label: '名录视图', icon: List },
                  { id: 'table', label: '表格视图', icon: TableIcon },
                  { id: 'card', label: '卡片视图', icon: LayoutGrid },
                ] as Array<{ id: LexiconViewMode; label: string; icon: typeof List }>
              ).map((item) => {
                const Icon = item.icon;
                const active = viewMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.label}
                    aria-pressed={active}
                    onClick={() => setViewMode(item.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs transition-colors',
                      active
                        ? 'bg-state-selected text-primary-text font-medium'
                        : 'text-ink-muted hover:text-ink'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Collapsible Faceted Filter Panel */}
        {filtersOpen && (
          <Card tone="subtle" className="p-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <MultiSelect
                label="按词性筛选"
                values={posIds}
                onValuesChange={setPosIds}
                placeholder="全部词性"
                options={activeProject.posCategories.map((p) => ({
                  value: p.id,
                  label: p.name,
                  badgeText: p.abbr,
                }))}
              />
              <MultiSelect
                label="按标签筛选"
                values={tagIds}
                onValuesChange={setTagIds}
                placeholder="全部标签"
                options={activeProject.tags.map((t) => ({
                  value: t.id,
                  label: t.name,
                }))}
              />
              <Select
                label="按编纂状态"
                value={status}
                onValueChange={(v) => setStatus(v as EntryStatus | 'all')}
                options={[
                  { value: 'all', label: '全部状态' },
                  { value: 'complete', label: '已完备' },
                  { value: 'review', label: '待校订' },
                  { value: 'draft', label: '草稿' },
                ]}
              />
            </div>
            {hasActiveFilter && (
              <div className="flex justify-end">
                <Button size="sm" variant="ghost" onClick={resetFilters} leftIcon={<X className="h-3.5 w-3.5" />}>
                  清空全部筛选条件
                </Button>
              </div>
            )}
          </Card>
        )}

        {/* Unicode Headword Initial Quick Index */}
        {allProjectInitials.length > 1 && (
          <div className="flex flex-wrap items-center gap-1 text-xs" aria-label="词头首字索引">
            <button
              type="button"
              onClick={() => setInitialLetter('')}
              className={cn(
                'rounded-sm px-2 py-1 transition-colors',
                initialLetter === ''
                  ? 'bg-primary text-primary-foreground font-medium'
                  : 'text-ink-muted hover:bg-state-hover hover:text-ink'
              )}
            >
              全部
            </button>
            {allProjectInitials.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => setInitialLetter(initialLetter === letter ? '' : letter)}
                className={cn(
                  'min-w-[26px] rounded-sm px-1.5 py-1 font-display transition-colors',
                  initialLetter === letter
                    ? 'bg-primary text-primary-foreground font-medium'
                    : 'text-ink-secondary hover:bg-state-hover hover:text-ink'
                )}
              >
                {letter}
              </button>
            ))}
          </div>
        )}

        {/* Batch Operations Bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-primary bg-surface-subtle px-4 py-2.5">
            <div className="flex items-center gap-3 text-sm">
              <Checkbox
                checked={allSelected}
                onCheckedChange={(checked) =>
                  setSelectedIds(checked ? entries.map((e) => e.id) : [])
                }
                ariaLabel="全选当前列表"
              />
              <span className="font-medium text-ink">
                已选中 <span className="tabular-slab text-primary-text">{selectedIds.length}</span> 项
              </span>
              <button
                type="button"
                onClick={clearSelection}
                className="text-xs text-ink-muted hover:text-ink underline"
              >
                取消选择
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value="__batch_status__"
                onValueChange={(v) => {
                  if (v !== '__batch_status__') handleBatchStatus(v as EntryStatus);
                }}
                options={[
                  { value: '__batch_status__', label: '批量设为状态…' },
                  { value: 'complete', label: '设为已完备' },
                  { value: 'review', label: '设为待校订' },
                  { value: 'draft', label: '设为草稿' },
                ]}
                className="w-36"
              />
              {activeProject.tags.length > 0 && (
                <Select
                  value={batchTagId || '__batch_tag__'}
                  onValueChange={(v) => {
                    if (v !== '__batch_tag__') handleBatchAddTag(v);
                  }}
                  options={[
                    { value: '__batch_tag__', label: '批量加标签…' },
                    ...activeProject.tags.map((t) => ({ value: t.id, label: t.name })),
                  ]}
                  className="w-36"
                />
              )}
              <Button size="sm" variant="outline" onClick={handleBatchExport} leftIcon={<Download className="h-3.5 w-3.5" />}>
                导出选中
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => setDeleteConfirmIds(selectedIds)}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              >
                批量删除
              </Button>
            </div>
          </div>
        )}

        {/* Main Content + Optional Split Preview Pane on Desktop */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            title={hasActiveFilter ? '没有符合筛选条件的词条' : `「${activeProject.name}」词典尚为空白`}
            description={
              hasActiveFilter
                ? '尝试放宽搜索关键词、清除词性或首字过滤条件。'
                : '录入您的第一条人工语言词条，记录词形、IPA 音标与多语释义。'
            }
            action={
              hasActiveFilter ? (
                <Button variant="outline" onClick={resetFilters}>
                  重置筛选条件
                </Button>
              ) : (
                <Button asChild>
                  <Link to="/lexicon/new">新建第一条词条</Link>
                </Button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
            <div className={cn(previewEntry ? 'xl:col-span-8' : 'xl:col-span-12')}>
              {viewMode === 'ruled' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-3 text-xs text-ink-muted">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={(c) => setSelectedIds(c ? entries.map((e) => e.id) : [])}
                        label="全选本页"
                      />
                    </div>
                    <span>右键词条行可打开快捷操作菜单</span>
                  </div>
                  <RuledList>
                    {entries.map((entry) => {
                      const posList = activeProject.posCategories.filter((p) =>
                        entry.posIds.includes(p.id)
                      );
                      const secondaryForm = secondaryWsId
                        ? entry.forms.find((f) => f.writingSystemId === secondaryWsId)
                        : entry.forms[0];
                      const checked = selectedIds.includes(entry.id);
                      const isPreviewing = previewEntryId === entry.id;
                      const statusTone =
                        entry.status === 'complete'
                          ? 'success'
                          : entry.status === 'review'
                            ? 'warning'
                            : 'default';
                      const statusLabel =
                        entry.status === 'complete'
                          ? '完备'
                          : entry.status === 'review'
                            ? '待校'
                            : '草稿';

                      return (
                        <ContextMenu key={entry.id}>
                          <ContextMenuTrigger asChild>
                            <li
                              className={cn(
                                'group flex items-start justify-between gap-3 px-3 py-3.5 transition-colors',
                                isPreviewing
                                  ? 'bg-state-selected border-l-[2.5px] border-l-primary'
                                  : 'hover:bg-state-hover'
                              )}
                            >
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                <div className="pt-0.5 shrink-0">
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={() => toggleSelectedId(entry.id)}
                                    ariaLabel={`选择 ${entry.headword}`}
                                  />
                                </div>

                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                                    <Link
                                      to={`/lexicon/${entry.id}`}
                                      className="font-display text-lg font-medium text-ink hover:text-primary-text transition-colors"
                                    >
                                      {entry.headword}
                                    </Link>
                                    {secondaryForm && (
                                      <span
                                        className="font-phonetic text-sm text-primary-text"
                                        style={
                                          scriptFontMap[secondaryForm.writingSystemId]
                                            ? {
                                                fontFamily: `"${scriptFontMap[secondaryForm.writingSystemId]}", var(--font-conlang)`,
                                              }
                                            : undefined
                                        }
                                      >
                                        {secondaryForm.form}
                                      </span>
                                    )}
                                    {entry.ipa && (
                                      <span className="font-phonetic text-xs text-ink-muted">
                                        /{entry.ipa}/
                                      </span>
                                    )}
                                    {posList.map((pos) => (
                                      <Badge key={pos.id} tone={pos.tone} slab>
                                        {pos.abbr}
                                      </Badge>
                                    ))}
                                  </div>

                                  <p className="text-sm text-ink-secondary line-clamp-2 leading-relaxed">
                                    {getPrimaryGloss(entry)}
                                  </p>

                                  {entry.etymologyNote && (
                                    <p className="text-xs text-ink-muted truncate">
                                      词源：{entry.etymologyNote}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                                <Badge tone={statusTone} className="hidden sm:inline-flex">
                                  {statusLabel}
                                </Badge>
                                <button
                                  type="button"
                                  onClick={() => handleToggleStar(entry)}
                                  aria-label={entry.starred ? '取消星标' : '设为星标'}
                                  className="rounded-sm p-1.5 text-ink-muted hover:text-warning hover:bg-surface"
                                >
                                  <Star
                                    className={cn(
                                      'h-4 w-4',
                                      entry.starred && 'fill-warning text-warning'
                                    )}
                                    aria-hidden="true"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEntryPreview(entry.id)}
                                  aria-label={`预览 ${entry.headword}`}
                                  title="速览标本"
                                  className="rounded-sm p-1.5 text-ink-muted hover:text-primary-text hover:bg-surface"
                                >
                                  <Eye className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <Link
                                  to={`/lexicon/${entry.id}`}
                                  aria-label={`编辑 ${entry.headword}`}
                                  className="rounded-sm p-1.5 text-ink-muted hover:text-primary-text hover:bg-surface"
                                >
                                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                              </div>
                            </li>
                          </ContextMenuTrigger>

                          <ContextMenuContent>
                            <ContextMenuItem onSelect={() => navigate(`/lexicon/${entry.id}`)}>
                              <Edit3 className="h-3.5 w-3.5" /> 打开词条编辑器
                            </ContextMenuItem>
                            <ContextMenuItem onSelect={() => openEntryPreview(entry.id)}>
                              <Eye className="h-3.5 w-3.5" /> 在侧栏预览标本
                            </ContextMenuItem>
                            <ContextMenuItem onSelect={() => handleCopyEntry(entry)}>
                              <Copy className="h-3.5 w-3.5" /> 复制词头与 IPA
                            </ContextMenuItem>
                            <ContextMenuItem onSelect={() => handleToggleStar(entry)}>
                              <Star className="h-3.5 w-3.5" /> {entry.starred ? '取消星标' : '添加星标'}
                            </ContextMenuItem>
                            <ContextMenuItem
                              danger
                              onSelect={() => setDeleteConfirmIds([entry.id])}
                            >
                              <Trash2 className="h-3.5 w-3.5" /> 删除词条
                            </ContextMenuItem>
                          </ContextMenuContent>
                        </ContextMenu>
                      );
                    })}
                  </RuledList>
                </div>
              )}

              {viewMode === 'table' && (
                <DataTable
                  caption={`${activeProject.name}词典数据表格`}
                  data={entries}
                  getRowKey={(r) => r.id}
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSortChange={(k) => setSort(k as typeof sortBy)}
                  selectedRowKey={previewEntryId}
                  onRowClick={(r) => openEntryPreview(r.id)}
                  columns={[
                    {
                      key: 'select',
                      header: '选',
                      render: (r) => (
                        <div onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selectedIds.includes(r.id)}
                            onCheckedChange={() => toggleSelectedId(r.id)}
                            ariaLabel={`选择 ${r.headword}`}
                          />
                        </div>
                      ),
                    },
                    {
                      key: 'headword',
                      header: '词头',
                      sortKey: 'headword',
                      render: (r) => (
                        <Link
                          to={`/lexicon/${r.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-display font-medium text-ink hover:text-primary-text whitespace-nowrap"
                        >
                          {r.headword}
                        </Link>
                      ),
                    },
                    {
                      key: 'ipa',
                      header: 'IPA',
                      render: (r) => (
                        <span className="font-phonetic text-xs text-ink-secondary whitespace-nowrap">
                          {r.ipa ? `/${r.ipa}/` : '—'}
                        </span>
                      ),
                    },
                    {
                      key: 'pos',
                      header: '词性',
                      sortKey: 'pos',
                      render: (r) => (
                        <div className="flex flex-wrap gap-1">
                          {activeProject.posCategories
                            .filter((p) => r.posIds.includes(p.id))
                            .map((pos) => (
                              <Badge key={pos.id} tone={pos.tone} slab>
                                {pos.abbr}
                              </Badge>
                            ))}
                        </div>
                      ),
                    },
                    {
                      key: 'gloss',
                      header: '主释义',
                      render: (r) => <span className="line-clamp-2 max-w-xs">{getPrimaryGloss(r)}</span>,
                    },
                    {
                      key: 'updated',
                      header: '修改时间',
                      sortKey: 'updatedAt',
                      render: (r) => (
                        <span className="text-xs text-ink-muted whitespace-nowrap">
                          {formatRelativeTime(r.updatedAt)}
                        </span>
                      ),
                    },
                  ]}
                />
              )}

              {viewMode === 'card' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {entries.map((entry) => (
                    <EntryCard
                      key={entry.id}
                      entry={entry}
                      project={activeProject}
                      selected={previewEntryId === entry.id}
                      scriptFontMap={scriptFontMap}
                      onClick={() => openEntryPreview(entry.id)}
                      onToggleStar={() => handleToggleStar(entry)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Desktop Split Preview Pane */}
            {previewEntry && (
              <aside
                aria-label="词条即时标本预览"
                className="hidden xl:block xl:col-span-4 sticky top-20 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-muted">词条速览</span>
                  <div className="flex items-center gap-1">
                    <Button asChild size="sm" variant="tonal" leftIcon={<Edit3 className="h-3.5 w-3.5" />}>
                      <Link to={`/lexicon/${previewEntry.id}`}>深度编辑</Link>
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="关闭速览面板"
                      onClick={() => setPreviewEntryId(null)}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
                <EntryPrintSpecimen
                  entry={previewEntry}
                  project={activeProject}
                  relations={previewRelations}
                  scriptFontMap={scriptFontMap}
                />
                <RelationsGraphCard
                  headword={previewEntry.headword}
                  relations={previewRelations}
                />
              </aside>
            )}
          </div>
        )}
      </div>

      {/* Tablet / Mobile Drawer Preview */}
      <Drawer
        open={mobilePreviewOpen && Boolean(previewEntry)}
        onOpenChange={setMobilePreviewOpen}
        title={previewEntry?.headword ?? '词条速览'}
        description={previewEntry?.ipa ? `/${previewEntry.ipa}/` : undefined}
      >
        {previewEntry && (
          <div className="space-y-4">
            <EntryPrintSpecimen
              entry={previewEntry}
              project={activeProject}
              relations={previewRelations}
              scriptFontMap={scriptFontMap}
            />
            <RelationsGraphCard headword={previewEntry.headword} relations={previewRelations} />
            <div className="flex gap-2 pt-2">
              <Button asChild className="flex-1" leftIcon={<CheckSquare className="h-4 w-4" />}>
                <Link to={`/lexicon/${previewEntry.id}`}>打开词条编辑器</Link>
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setMobilePreviewOpen(false);
                  setDeleteConfirmIds([previewEntry.id]);
                }}
              >
                删除
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Delete Entry Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteConfirmIds)}
        onOpenChange={(o) => !o && setDeleteConfirmIds(null)}
      >
        <DialogContent
          title="确认删除词条"
          description="删除词条同时会清理其与其他词条的双向词源/派生引用。"
        >
          <div className="space-y-4">
            <p className="text-sm text-ink-secondary">
              确定要永久删除选中的{' '}
              <span className="tabular-slab font-semibold text-ink">
                {deleteConfirmIds?.length ?? 0}
              </span>{' '}
              条词条吗？
            </p>
            <div className="flex justify-end gap-2 border-t border-divider-subtle pt-3">
              <Button variant="ghost" onClick={() => setDeleteConfirmIds(null)}>
                取消
              </Button>
              <Button variant="danger" onClick={handleConfirmDelete}>
                确认删除
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
