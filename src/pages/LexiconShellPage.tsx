import {
  ArrowLeft,
  ArrowUpDown,
  BookMarked,
  LayoutList,
  Plus,
  Search,
  Sparkles,
  Star,
  Table2,
} from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EntryCard } from '@/components/lexicon/EntryCard';
import { EntryFullEditor } from '@/components/lexicon/EntryFullEditor';
import { LexiconDataTable } from '@/components/lexicon/LexiconDataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { EmptyState } from '@/components/ui/StatusFeedback';
import { SegmentedControl } from '@/components/ui/Tabs';
import { CreateProjectDialog } from '@/components/workspace/CreateProjectDialog';
import { ImportExportDialog } from '@/components/workspace/ImportExportDialog';
import { createDraftEntry, createId } from '@/domain/project-factory';
import type { EntryStatus, LexicalEntry, LexicalRelation, Tag } from '@/domain/types';
import { zhCN } from '@/i18n/zh-CN';
import { cn } from '@/lib/cn';
import { useWorkspaceStore } from '@/stores/workspace-store';

type StatusFilter = 'all' | EntryStatus;
type LexiconViewMode = 'list' | 'table';

export function LexiconShellPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    projects,
    activeProjectId,
    entries,
    relations,
    selectProject,
    updateProject,
    saveEntry,
    deleteEntry,
    saveRelation,
    deleteRelation,
    loadExampleWorkspace,
  } = useWorkspaceStore();

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [viewMode, setViewMode] = useState<LexiconViewMode>('list');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [posFilter, setPosFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [starredOnly, setStarredOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(100);

  const [selectedId, setSelectedId] = useState<string>('');
  const [draftNewEntry, setDraftNewEntry] = useState<LexicalEntry | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'editor'>('list');
  const [createOpen, setCreateOpen] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [editorDirty, setEditorDirty] = useState(false);
  const [pendingEntry, setPendingEntry] = useState<LexicalEntry | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const slashShortcutMetaRef = useRef<{ time: number; prevQuery: string } | null>(null);
  const queryRef = useRef(query);
  queryRef.current = query;

  const requestedEntryId = searchParams.get('entry');

  useEffect(() => {
    if (entries.length === 0) {
      setSelectedId('');
      setMobileView('list');
      return;
    }

    if (requestedEntryId && entries.some((e) => e.id === requestedEntryId)) {
      setSelectedId(requestedEntryId);
      setMobileView('editor');
      return;
    }

    setSelectedId((prev) => (prev && entries.some((e) => e.id === prev) ? prev : entries[0]!.id));
  }, [entries, requestedEntryId]);

  // Reset POS/Tag facet filters and batch size when switching projects or filters
  useEffect(() => {
    setPosFilter('all');
    setTagFilter('all');
    setDraftNewEntry(null);
  }, [activeProjectId]);

  useEffect(() => {
    setVisibleCount(100);
  }, [activeProjectId, deferredQuery, statusFilter, posFilter, tagFilter, starredOnly]);

  const filteredEntries = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      if (posFilter !== 'all' && !entry.posIds.includes(posFilter)) return false;
      if (tagFilter !== 'all' && !entry.tagIds.includes(tagFilter)) return false;
      if (starredOnly && !entry.starred) return false;
      if (!q) return true;

      const glossBlob = entry.senses
        .flatMap((sense) => Object.values(sense.glosses))
        .join(' ')
        .toLowerCase();
      return (
        entry.headword.toLowerCase().includes(q) ||
        entry.ipa.toLowerCase().includes(q) ||
        glossBlob.includes(q)
      );
    });
  }, [entries, deferredQuery, statusFilter, posFilter, tagFilter, starredOnly]);

  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, visibleCount),
    [filteredEntries, visibleCount]
  );

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) ?? null,
    [entries, selectedId]
  );

  const isEditingNewDraft = Boolean(draftNewEntry && draftNewEntry.projectId === activeProject?.id);
  const displayedEntry = isEditingNewDraft ? draftNewEntry : selectedEntry;

  const commitSelectEntry = useCallback(
    (entry: LexicalEntry) => {
      setDraftNewEntry(null);
      setSelectedId(entry.id);
      setMobileView('editor');
      setEditorDirty(false);
      setPendingEntry(null);
      if (requestedEntryId) {
        setSearchParams({}, { replace: true });
      }
    },
    [requestedEntryId, setSearchParams]
  );

  const handleSelectEntry = (entry: LexicalEntry) => {
    if (!isEditingNewDraft && entry.id === selectedId) {
      setMobileView('editor');
      return;
    }
    if (editorDirty) {
      setPendingEntry(entry);
      return;
    }
    commitSelectEntry(entry);
  };

  const handleCreateEntry = useCallback(async () => {
    if (!activeProject) return;
    setDraftNewEntry(createDraftEntry(activeProject.id));
    setMobileView('editor');
    setEditorDirty(false);
    setPendingEntry(null);
  }, [activeProject]);

  // Global keyboard shortcuts inside /lexicon: `/` or `Ctrl/Cmd+K` focus search; `Alt+N` new entry
  useEffect(() => {
    if (!activeProject) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setMobileView('list');
        queueMicrotask(() => {
          searchInputRef.current?.focus();
        });
        return;
      }

      if (event.key === '/' && !isEditable && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        slashShortcutMetaRef.current = {
          time: Date.now(),
          prevQuery: queryRef.current,
        };
        setMobileView('list');
        queueMicrotask(() => {
          searchInputRef.current?.focus();
        });
        return;
      }

      if (event.altKey && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        void handleCreateEntry();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject, handleCreateEntry]);

  const handleToggleStar = async (entry: LexicalEntry) => {
    await saveEntry({ ...entry, starred: !entry.starred });
  };

  const handleAddRelation = async (rel: Omit<LexicalRelation, 'id' | 'createdAt'>) => {
    await saveRelation({
      ...rel,
      id: createId('rel'),
      createdAt: new Date().toISOString(),
    });
  };

  const handleCreateTag = async (tag: Tag) => {
    if (!activeProject) return;
    if (activeProject.tags.some((existing) => existing.id === tag.id)) return;
    await updateProject({
      ...activeProject,
      tags: [...activeProject.tags, tag],
    });
  };

  if (!activeProject) {
    return (
      <div className="konla-page-enter flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <EmptyState
            title="请先选择一个语言项目"
            description="词典工作台围绕当前激活的语言项目运转。你可以新建空白语言项目、载入示例语料，或直接导入已有词典。"
            primaryAction={
              <Button
                variant="filled"
                size="md"
                onClick={() => void loadExampleWorkspace()}
                leadingIcon={<Sparkles className="size-4" aria-hidden="true" />}
              >
                {zhCN.workspace.loadExampleButton}
              </Button>
            }
            secondaryAction={
              <div className="flex flex-wrap gap-2">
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
                  leadingIcon={<ArrowUpDown className="size-4" aria-hidden="true" />}
                >
                  导入已有词典
                </Button>
              </div>
            }
          />
        </div>
        <CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
        <ImportExportDialog
          open={importExportOpen}
          onOpenChange={setImportExportOpen}
          defaultTab="import"
        />
      </div>
    );
  }

  const primaryGlossLang =
    activeProject.glossLanguages.find((l) => l.isPrimary)?.code ??
    activeProject.glossLanguages[0]?.code ??
    'zh-CN';
  const secondaryGlossLang =
    activeProject.glossLanguages.find((l) => l.code !== primaryGlossLang)?.code ?? 'en';

  const posOptions = [
    { value: 'all', label: '全部词性' },
    ...activeProject.posCategories.map((p) => ({
      value: p.id,
      label: `${p.abbr} ${p.name}`,
    })),
  ];

  const tagOptions = [
    { value: 'all', label: '全部标签' },
    ...activeProject.tags.map((tag) => ({
      value: tag.id,
      label: `#${tag.name}`,
    })),
  ];

  return (
    <div className="konla-page-enter flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Compact Workspace Sub-toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--line-hairline)] bg-[var(--surface-card)] px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <BookMarked className="size-4.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
          {projects.length > 1 ? (
            <div className="sm:hidden">
              <Select
                ariaLabel={zhCN.shell.switchProjectAria}
                value={activeProject.id}
                onValueChange={(nextId) => {
                  if (nextId && nextId !== activeProject.id) {
                    void selectProject(nextId);
                  }
                }}
                options={projects.map((p) => ({ value: p.id, label: p.name }))}
                className="h-8 min-h-8 w-36 text-[13px]"
              />
            </div>
          ) : null}
          <span
            className={cn(
              'truncate font-serif text-[18px] font-bold tracking-tight text-ink sm:text-[20px]',
              projects.length > 1 && 'hidden sm:inline'
            )}
          >
            {activeProject.name}
          </span>
          <Badge variant="sky">{activeProject.code}</Badge>
          <span className="hidden text-[12.5px] text-ink-muted sm:inline">
            {filteredEntries.length} / {entries.length} 条记录
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<LexiconViewMode>
            ariaLabel="切换词表视图"
            value={viewMode}
            onValueChange={setViewMode}
            options={[
              {
                value: 'list',
                label: '列表',
                icon: <LayoutList className="size-3.5" aria-hidden="true" />,
              },
              {
                value: 'table',
                label: '数据表',
                icon: <Table2 className="size-3.5" aria-hidden="true" />,
              },
            ]}
          />
          <Button
            variant="outlined"
            size="sm"
            onClick={() => setImportExportOpen(true)}
            leadingIcon={<ArrowUpDown className="size-3.5" aria-hidden="true" />}
          >
            <span className="hidden sm:inline">导入 / 导出</span>
            <span className="sm:hidden">互导</span>
          </Button>
          <Button
            variant="filled"
            size="sm"
            onClick={() => void handleCreateEntry()}
            leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
          >
            新建词条
          </Button>
        </div>
      </div>

      {/* Dual Independent Scrollbars on Desktop; Single-screen Push/Back on Mobile */}
      <div
        className={cn(
          'grid min-h-0 flex-1 grid-cols-1 overflow-hidden',
          viewMode === 'list'
            ? 'md:grid-cols-[360px_minmax(0,1fr)]'
            : 'md:grid-cols-[minmax(0,1.15fr)_minmax(380px,1fr)]'
        )}
      >
        {/* Left Pane: Filter Bar + Card List OR Database Table */}
        <section
          aria-label="词条索引工作区"
          className={cn(
            'min-h-0 flex-col border-r border-[var(--line-hairline)] bg-[var(--surface-subtle)]/35',
            mobileView === 'editor' ? 'hidden md:flex' : 'flex'
          )}
        >
          <div className="shrink-0 space-y-2.5 border-b border-[var(--line-subtle)] p-3.5">
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    const shortcutMeta = slashShortcutMetaRef.current;
                    if (
                      shortcutMeta &&
                      Date.now() - shortcutMeta.time < 150 &&
                      nextVal === `${shortcutMeta.prevQuery}/`
                    ) {
                      slashShortcutMetaRef.current = null;
                      return;
                    }
                    slashShortcutMetaRef.current = null;
                    setQuery(nextVal);
                  }}
                  placeholder="检索词头、IPA 或释义…（/）"
                  aria-label="检索词表"
                  className="pl-8"
                />
              </div>
              <Button
                type="button"
                variant={starredOnly ? 'tonal' : 'outlined'}
                size="icon"
                aria-label={starredOnly ? '显示全部词条' : '仅看星标词条'}
                aria-pressed={starredOnly}
                title="仅看星标词条"
                onClick={() => setStarredOnly((prev) => !prev)}
              >
                <Star
                  className={cn(
                    'size-4',
                    starredOnly && 'fill-current text-[var(--tone-amber-fg)]'
                  )}
                  aria-hidden="true"
                />
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <SegmentedControl<StatusFilter>
                ariaLabel="按词条状态筛选"
                value={statusFilter}
                onValueChange={setStatusFilter}
                options={[
                  { value: 'all', label: '全部' },
                  { value: 'draft', label: '草稿' },
                  { value: 'review', label: '待校订' },
                  { value: 'complete', label: '已完稿' },
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <Select
                ariaLabel="按词性筛选"
                value={posFilter}
                onValueChange={setPosFilter}
                options={posOptions}
                className="min-h-8 py-1 text-[12.5px]"
              />
              <Select
                ariaLabel="按标签筛选"
                value={tagFilter}
                onValueChange={setTagFilter}
                options={tagOptions}
                className="min-h-8 py-1 text-[12.5px]"
              />
            </div>
          </div>

          {viewMode === 'list' ? (
            <div
              data-testid="lexicon-list-scroll"
              className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3.5"
            >
              {visibleEntries.length === 0 ? (
                <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--line-hairline)] p-4 text-center text-[13px] text-ink-muted">
                  没有匹配当前检索条件的词条。
                </div>
              ) : (
                <>
                  {visibleEntries.map((entry) => (
                    <EntryCard
                      key={entry.id}
                      entry={entry}
                      posCategories={activeProject.posCategories}
                      tags={activeProject.tags}
                      writingSystems={activeProject.writingSystems}
                      primaryGlossLang={primaryGlossLang}
                      secondaryGlossLang={secondaryGlossLang}
                      selected={!isEditingNewDraft && entry.id === selectedId}
                      onSelect={handleSelectEntry}
                      onToggleStar={(item) => void handleToggleStar(item)}
                    />
                  ))}
                  {filteredEntries.length > visibleEntries.length ? (
                    <Button
                      type="button"
                      variant="outlined"
                      size="sm"
                      className="w-full"
                      onClick={() => setVisibleCount((prev) => prev + 100)}
                    >
                      加载更多（剩余 {filteredEntries.length - visibleEntries.length} 条）
                    </Button>
                  ) : null}
                </>
              )}
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <LexiconDataTable
                entries={visibleEntries}
                project={activeProject}
                selectedId={isEditingNewDraft ? '' : selectedId}
                onSelect={handleSelectEntry}
                onToggleStar={(item) => void handleToggleStar(item)}
              />
              {filteredEntries.length > visibleEntries.length ? (
                <div className="shrink-0 border-t border-[var(--line-hairline)] bg-[var(--surface-card)] px-3 py-2 text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setVisibleCount((prev) => prev + 100)}
                  >
                    加载更多（剩余 {filteredEntries.length - visibleEntries.length} 条）
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </section>

        {/* Right Pane: Independent Scrollable Full Entry Editor */}
        <section
          aria-label="词条编辑区"
          data-testid="lexicon-editor-scroll"
          className={cn(
            'min-h-0 flex-1 flex-col overflow-y-auto bg-[var(--surface-page)]',
            mobileView === 'list' ? 'hidden md:flex' : 'flex'
          )}
        >
          {/* Mobile Push/Back Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[var(--line-hairline)] bg-[var(--surface-header)] px-3.5 py-2.5 backdrop-blur-md md:hidden">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setMobileView('list')}
              leadingIcon={<ArrowLeft className="size-4" aria-hidden="true" />}
            >
              {zhCN.shell.backToList}
            </Button>
            <span className="truncate font-headword text-[14px] font-semibold text-ink">
              {displayedEntry?.headword || (isEditingNewDraft ? '新建词条' : '词条编辑')}
            </span>
          </div>

          {displayedEntry ? (
            <EntryFullEditor
              entry={displayedEntry}
              isNewDraft={isEditingNewDraft}
              project={activeProject}
              allEntries={entries}
              relations={relations}
              onDirtyChange={setEditorDirty}
              onSave={async (updated) => {
                const saved = await saveEntry(updated);
                if (isEditingNewDraft) {
                  setDraftNewEntry(null);
                  setSelectedId(saved.id);
                }
              }}
              onDelete={async (entryId) => {
                setEditorDirty(false);
                if (isEditingNewDraft) {
                  setDraftNewEntry(null);
                  setMobileView('list');
                  return;
                }
                await deleteEntry(entryId);
                setMobileView('list');
              }}
              onAddRelation={handleAddRelation}
              onRemoveRelation={deleteRelation}
              onCreateTag={handleCreateTag}
              onNavigateEntry={handleSelectEntry}
            />
          ) : (
            <div className="p-6">
              <EmptyState
                title="暂无词条"
                description="点击右上角「新建词条」，为当前语言项目添加第一条词典记录。"
                primaryAction={
                  <Button
                    variant="filled"
                    size="md"
                    onClick={() => void handleCreateEntry()}
                    leadingIcon={<Plus className="size-4" aria-hidden="true" />}
                  >
                    新建词条
                  </Button>
                }
              />
            </div>
          )}
        </section>
      </div>

      <ImportExportDialog open={importExportOpen} onOpenChange={setImportExportOpen} />

      <Dialog open={Boolean(pendingEntry)} onOpenChange={(open) => !open && setPendingEntry(null)}>
        <DialogContent
          title="当前词条有未保存的修改"
          description={
            pendingEntry
              ? `是否放弃当前编辑，切换至「${pendingEntry.headword}」？`
              : undefined
          }
          footer={
            <>
              <Button type="button" variant="ghost" size="sm" onClick={() => setPendingEntry(null)}>
                继续编辑
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => {
                  if (pendingEntry) {
                    commitSelectEntry(pendingEntry);
                  }
                }}
              >
                放弃修改并切换
              </Button>
            </>
          }
        >
          <p className="m-0 text-[13px] text-ink-secondary">
            可先取消返回，按 Ctrl+S 或点击「保存」后再切换词条。
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
