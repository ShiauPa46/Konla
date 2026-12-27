import {
  ArrowLeft,
  ArrowUpDown,
  BookMarked,
  LayoutList,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Search,
  Sparkles,
  Star,
  Table2,
} from 'lucide-react';
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import { EntryCard } from '@/components/lexicon/EntryCard';
import { EntryDetailView } from '@/components/lexicon/EntryDetailView';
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
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { registerBackHandler } from '@/platform';
import { useUiStore } from '@/stores/ui-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

type StatusFilter = 'all' | EntryStatus;
type LexiconViewMode = 'list' | 'table';
type DesktopEditorMode = 'split' | 'hidden' | 'expanded';
type EntrySortKey = 'headword-asc' | 'headword-desc' | 'updated-desc' | 'created-asc' | 'status-asc';

const DESKTOP_MODE_STORAGE_KEY = 'konla-lexicon-desktop-mode';
const DESKTOP_LIST_WIDTH_STORAGE_KEY = 'konla-lexicon-list-width';
const DESKTOP_LIST_MIN_WIDTH = 280;
const DESKTOP_LIST_MAX_WIDTH = 680;
const DESKTOP_LIST_DEFAULT_WIDTH = 360;
const DESKTOP_TABLE_DEFAULT_WIDTH = 480;

function clampDesktopListWidth(width: number): number {
  return Math.min(DESKTOP_LIST_MAX_WIDTH, Math.max(DESKTOP_LIST_MIN_WIDTH, Math.round(width)));
}

function readInitialDesktopEditorMode(): DesktopEditorMode {
  try {
    const raw =
      typeof localStorage !== 'undefined' ? localStorage.getItem(DESKTOP_MODE_STORAGE_KEY) : null;
    if (raw === 'split' || raw === 'hidden' || raw === 'expanded') return raw;
  } catch {
    // Ignore storage access errors
  }
  return 'split';
}

function readInitialDesktopListWidth(): number {
  try {
    const raw =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem(DESKTOP_LIST_WIDTH_STORAGE_KEY)
        : null;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      return clampDesktopListWidth(parsed);
    }
  } catch {
    // Ignore storage access errors
  }
  return DESKTOP_LIST_DEFAULT_WIDTH;
}

const STATUS_SORT_ORDER: Record<EntryStatus, number> = {
  draft: 0,
  review: 1,
  complete: 2,
};

const headwordCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function LexiconShellPage() {
  const { messages } = useI18n();
  const setMobileDetailOpen = useUiStore((state) => state.setMobileDetailOpen);
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    projects,
    activeProjectId,
    entries,
    relations,
    activeProjectImages,
    selectProject,
    updateProject,
    saveEntry,
    deleteEntry,
    saveRelation,
    deleteRelation,
    uploadEntryImage,
    loadExampleWorkspace,
  } = useWorkspaceStore();

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [viewMode, setViewMode] = useState<LexiconViewMode>('list');
  const [sortBy, setSortBy] = useState<EntrySortKey>('headword-asc');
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
  const [entryMode, setEntryMode] = useState<'view' | 'edit'>('view');
  const [desktopEditorMode, setDesktopEditorMode] = useState<DesktopEditorMode>(
    readInitialDesktopEditorMode
  );
  const [desktopListWidth, setDesktopListWidth] = useState<number>(readInitialDesktopListWidth);
  const [isResizing, setIsResizing] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [editorDirty, setEditorDirty] = useState(false);
  const [pendingEntry, setPendingEntry] = useState<LexicalEntry | null>(null);
  const [pendingNavAction, setPendingNavAction] = useState<(() => void) | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const slashShortcutMetaRef = useRef<{ time: number; prevQuery: string } | null>(null);
  const queryRef = useRef(query);
  queryRef.current = query;

  const persistDesktopEditorMode = useCallback((mode: DesktopEditorMode) => {
    setDesktopEditorMode(mode);
    try {
      localStorage.setItem(DESKTOP_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const persistDesktopListWidth = useCallback((width: number) => {
    const clamped = clampDesktopListWidth(width);
    setDesktopListWidth(clamped);
    try {
      localStorage.setItem(DESKTOP_LIST_WIDTH_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleSplitterPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const container = splitContainerRef.current;
    if (!container) return;
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = desktopListWidth;
    const containerWidth = container.getBoundingClientRect().width;
    const maxAllowed = Math.max(
      DESKTOP_LIST_MIN_WIDTH,
      Math.min(DESKTOP_LIST_MAX_WIDTH, Math.round(containerWidth - 360))
    );

    setIsResizing(true);
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';

    const onMove = (moveEvent: PointerEvent) => {
      const next = Math.min(maxAllowed, Math.max(DESKTOP_LIST_MIN_WIDTH, startWidth + (moveEvent.clientX - startX)));
      setDesktopListWidth(Math.round(next));
    };

    const onUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.body.style.userSelect = prevUserSelect;
      setIsResizing(false);
      const finalWidth = Math.min(
        maxAllowed,
        Math.max(DESKTOP_LIST_MIN_WIDTH, startWidth + (upEvent.clientX - startX))
      );
      persistDesktopListWidth(finalWidth);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleSplitterKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      persistDesktopListWidth(desktopListWidth - 24);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      persistDesktopListWidth(desktopListWidth + 24);
    }
  };

  const handleSplitterDoubleClick = () => {
    persistDesktopListWidth(
      viewMode === 'table' ? DESKTOP_TABLE_DEFAULT_WIDTH : DESKTOP_LIST_DEFAULT_WIDTH
    );
  };

  const requestedEntryId = searchParams.get('entry');
  const requestedMode = searchParams.get('mode');

  // Notify AppShell to hide mobile bottom Tab Bar when viewing the secondary entry detail/editor
  useEffect(() => {
    const isDetail = Boolean(activeProject) && mobileView === 'editor';
    setMobileDetailOpen(isDetail);
    return () => setMobileDetailOpen(false);
  }, [activeProject, mobileView, setMobileDetailOpen]);

  // Sync URL search params -> UI state so browser/gesture Back pops Edit → Detail → List cleanly
  useEffect(() => {
    if (entries.length === 0) {
      setSelectedId('');
      if (!draftNewEntry) {
        setMobileView('list');
        setEntryMode('view');
      }
      return;
    }

    if (requestedEntryId && entries.some((e) => e.id === requestedEntryId)) {
      setSelectedId(requestedEntryId);
      setMobileView('editor');
      setEntryMode(requestedMode === 'edit' ? 'edit' : 'view');
      setDraftNewEntry(null);
      return;
    }

    if (!requestedEntryId) {
      if (!draftNewEntry) {
        setMobileView('list');
        setEntryMode('view');
      }
      setSelectedId((prev) => (prev && entries.some((e) => e.id === prev) ? prev : entries[0]!.id));
    }
  }, [entries, requestedEntryId, requestedMode, draftNewEntry]);

  // Register Android hardware/gesture back handlers (Edit -> Detail -> List)
  useEffect(() => {
    const unregisterEdit = registerBackHandler(30, () => {
      if (entryMode === 'edit' && (draftNewEntry || mobileView === 'editor' || requestedMode === 'edit')) {
        const leaveEdit = () => {
          setEditorDirty(false);
          if (draftNewEntry) {
            setDraftNewEntry(null);
            setEntryMode('view');
            setMobileView('list');
            setSearchParams({}, { replace: true });
          } else {
            setEntryMode('view');
            if (selectedId) {
              setSearchParams({ entry: selectedId }, { replace: true });
            }
          }
        };
        if (editorDirty) {
          setPendingNavAction(() => leaveEdit);
          return true;
        }
        leaveEdit();
        return true;
      }
      return false;
    });

    const unregisterDetail = registerBackHandler(20, () => {
      if (mobileView === 'editor' || requestedEntryId) {
        setMobileView('list');
        setEntryMode('view');
        setDraftNewEntry(null);
        setSearchParams({}, { replace: true });
        return true;
      }
      return false;
    });

    return () => {
      unregisterEdit();
      unregisterDetail();
    };
  }, [draftNewEntry, editorDirty, entryMode, mobileView, requestedEntryId, requestedMode, selectedId, setSearchParams]);

  useEffect(() => {
    setPosFilter('all');
    setTagFilter('all');
    setDraftNewEntry(null);
  }, [activeProjectId]);

  useEffect(() => {
    setVisibleCount(100);
  }, [activeProjectId, deferredQuery, statusFilter, posFilter, tagFilter, starredOnly, sortBy]);

  const filteredAndSortedEntries = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const filtered = entries.filter((entry) => {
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

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'headword-desc':
          return headwordCollator.compare(b.headword, a.headword);
        case 'updated-desc':
          return b.updatedAt.localeCompare(a.updatedAt);
        case 'created-asc':
          return a.createdAt.localeCompare(b.createdAt);
        case 'status-asc': {
          const diff = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status];
          return diff !== 0 ? diff : headwordCollator.compare(a.headword, b.headword);
        }
        case 'headword-asc':
        default:
          return headwordCollator.compare(a.headword, b.headword);
      }
    });
  }, [entries, deferredQuery, statusFilter, posFilter, tagFilter, starredOnly, sortBy]);

  const visibleEntries = useMemo(
    () => filteredAndSortedEntries.slice(0, visibleCount),
    [filteredAndSortedEntries, visibleCount]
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
      setEntryMode('view');
      setEditorDirty(false);
      setPendingEntry(null);
      setPendingNavAction(null);
      setSearchParams({ entry: entry.id }, { replace: Boolean(requestedEntryId) });
    },
    [requestedEntryId, setSearchParams]
  );

  const handleSelectEntry = (entry: LexicalEntry) => {
    if (!isEditingNewDraft && entry.id === selectedId && mobileView === 'editor' && entryMode === 'view') {
      return;
    }
    if (entryMode === 'edit' && editorDirty) {
      setPendingEntry(entry);
      return;
    }
    commitSelectEntry(entry);
  };

  const handleCreateEntry = useCallback(async () => {
    if (!activeProject) return;
    setDraftNewEntry(createDraftEntry(activeProject.id));
    setMobileView('editor');
    setEntryMode('edit');
    if (desktopEditorMode === 'hidden') {
      persistDesktopEditorMode('split');
    }
    setEditorDirty(false);
    setPendingEntry(null);
    setPendingNavAction(null);
  }, [activeProject, desktopEditorMode, persistDesktopEditorMode]);

  const handleEnterEditMode = () => {
    setEntryMode('edit');
    if (selectedEntry) {
      setSearchParams({ entry: selectedEntry.id, mode: 'edit' }, { replace: false });
    }
  };

  const handleExitEditMode = () => {
    const doExit = () => {
      setEditorDirty(false);
      setPendingNavAction(null);
      if (isEditingNewDraft) {
        setDraftNewEntry(null);
        setEntryMode('view');
        setMobileView('list');
        setSearchParams({}, { replace: true });
      } else {
        setEntryMode('view');
        if (selectedEntry) {
          setSearchParams({ entry: selectedEntry.id }, { replace: true });
        }
      }
    };
    if (editorDirty) {
      setPendingNavAction(() => doExit);
      return;
    }
    doExit();
  };

  const handleBackToList = () => {
    const doBack = () => {
      setEditorDirty(false);
      setPendingNavAction(null);
      setDraftNewEntry(null);
      setEntryMode('view');
      setMobileView('list');
      setSearchParams({}, { replace: true });
    };
    if (entryMode === 'edit' && editorDirty) {
      setPendingNavAction(() => doBack);
      return;
    }
    doBack();
  };

  // Global keyboard shortcuts inside /lexicon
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
      <div className="konla-page-enter flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        <div className="mx-auto max-w-3xl">
          <EmptyState
            title={messages.lexicon.selectProjectFirstTitle}
            description={messages.lexicon.selectProjectFirstDesc}
            primaryAction={
              <Button
                variant="filled"
                size="md"
                onClick={() => void loadExampleWorkspace()}
                leadingIcon={<Sparkles className="size-4" aria-hidden="true" />}
              >
                {messages.workspace.loadExampleButton}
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
                  {messages.workspace.createBlankProject}
                </Button>
                <Button
                  variant="tonal"
                  size="md"
                  onClick={() => setImportExportOpen(true)}
                  leadingIcon={<ArrowUpDown className="size-4" aria-hidden="true" />}
                >
                  {messages.workspace.importExisting}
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
    { value: 'all', label: messages.lexicon.allPos },
    ...activeProject.posCategories.map((p) => ({
      value: p.id,
      label: `${p.abbr} ${p.name}`,
    })),
  ];

  const tagOptions = [
    { value: 'all', label: messages.lexicon.allTags },
    ...activeProject.tags.map((tag) => ({
      value: tag.id,
      label: `#${tag.name}`,
    })),
  ];

  const sortOptions: Array<{ value: EntrySortKey; label: string }> = [
    { value: 'headword-asc', label: messages.lexicon.sortHeadwordAsc },
    { value: 'headword-desc', label: messages.lexicon.sortHeadwordDesc },
    { value: 'updated-desc', label: messages.lexicon.sortUpdatedDesc },
    { value: 'created-asc', label: messages.lexicon.sortCreatedAsc },
    { value: 'status-asc', label: messages.lexicon.sortStatusAsc },
  ];

  return (
    <div className="konla-page-enter relative flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Desktop Workspace Sub-toolbar (hidden on mobile; mobile uses compact view toggle & FAB) */}
      <div className="hidden shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--line-hairline)] bg-[var(--surface-card)] px-4 py-3 sm:px-6 md:flex">
        <div className="flex min-w-0 items-center gap-2.5">
          <BookMarked className="size-4.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
          {projects.length > 1 ? (
            <div className="sm:hidden">
              <Select
                ariaLabel={messages.shell.switchProjectAria}
                value={activeProject.id}
                onValueChange={(nextId) => {
                  if (nextId && nextId !== activeProject.id) {
                    void selectProject(nextId);
                  }
                }}
                options={projects.map((p) => ({ value: p.id, label: p.name }))}
                className="h-8 min-h-8 w-36 text-[0.8125rem]"
              />
            </div>
          ) : null}
          <span
            className={cn(
              'truncate font-serif text-[1.125rem] font-bold tracking-tight text-ink sm:text-[1.25rem]',
              projects.length > 1 && 'hidden sm:inline'
            )}
          >
            {activeProject.name}
          </span>
          <Badge variant="sky" className="uppercase">
            {activeProject.code.toUpperCase()}
          </Badge>
          <span className="hidden text-[0.7813rem] text-ink-muted sm:inline">
            {messages.lexicon.recordsRatio(filteredAndSortedEntries.length, entries.length)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<LexiconViewMode>
            ariaLabel={messages.lexicon.switchViewAria}
            value={viewMode}
            onValueChange={setViewMode}
            options={[
              {
                value: 'list',
                label: messages.lexicon.viewList,
                icon: <LayoutList className="size-3.5" aria-hidden="true" />,
              },
              {
                value: 'table',
                label: messages.lexicon.viewTable,
                icon: <Table2 className="size-3.5" aria-hidden="true" />,
              },
            ]}
          />
          {desktopEditorMode === 'hidden' ? (
            <Button
              type="button"
              variant="tonal"
              size="sm"
              className="hidden md:inline-flex"
              onClick={() => persistDesktopEditorMode('split')}
              leadingIcon={<PanelRightOpen className="size-3.5" aria-hidden="true" />}
            >
              <span>{messages.lexicon.showEditor}</span>
            </Button>
          ) : null}
          <Button
            variant="outlined"
            size="sm"
            onClick={() => setImportExportOpen(true)}
            leadingIcon={<ArrowUpDown className="size-3.5" aria-hidden="true" />}
          >
            <span>{messages.lexicon.importExport}</span>
          </Button>
          <Button
            variant="filled"
            size="sm"
            onClick={() => void handleCreateEntry()}
            leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
          >
            {messages.lexicon.newEntry}
          </Button>
        </div>
      </div>

      {/* Dual Independent Scrollbars on Desktop (resizable/hideable/expandable); Single-screen Push/Back on Mobile */}
      <div
        ref={splitContainerRef}
        style={{ '--lexicon-list-w': `${desktopListWidth}px` } as CSSProperties}
        className="flex min-h-0 flex-1 overflow-hidden"
      >
        {/* Left Pane: Filter + Sort Bar + Card List OR Database Table */}
        <section
          aria-label="词条索引工作区"
          className={cn(
            'min-h-0 min-w-0 flex-col border-r border-[var(--line-hairline)] bg-[var(--surface-subtle)]/35',
            mobileView === 'editor' ? 'hidden' : 'flex flex-1',
            desktopEditorMode === 'expanded'
              ? 'md:hidden'
              : desktopEditorMode === 'hidden'
                ? 'md:flex md:flex-1 md:border-r-0'
                : 'md:flex md:flex-none md:shrink-0 md:w-[var(--lexicon-list-w)]'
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
                  placeholder={messages.lexicon.searchPlaceholder}
                  aria-label={messages.lexicon.searchAria}
                  className="pl-8"
                />
              </div>
              <Button
                type="button"
                variant={starredOnly ? 'tonal' : 'outlined'}
                size="icon"
                aria-label={
                  starredOnly
                    ? messages.lexicon.showAllEntriesAria
                    : messages.lexicon.starredOnlyAria
                }
                aria-pressed={starredOnly}
                title={messages.lexicon.starredOnlyAria}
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

            <div className="flex items-center justify-between gap-1.5">
              <SegmentedControl<StatusFilter>
                ariaLabel={messages.lexicon.filterStatusAria}
                value={statusFilter}
                onValueChange={setStatusFilter}
                options={[
                  { value: 'all', label: messages.lexicon.allStatus },
                  { value: 'draft', label: messages.entryStatus.draft },
                  { value: 'review', label: messages.entryStatus.review },
                  { value: 'complete', label: messages.entryStatus.complete },
                ]}
              />

              {/* Compact icon-only List / Table toggle on mobile */}
              <div
                role="group"
                aria-label={messages.lexicon.switchViewAria}
                className="inline-flex shrink-0 items-center gap-0.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)] p-0.5 md:hidden"
              >
                <button
                  type="button"
                  aria-label={messages.lexicon.viewList}
                  title={messages.lexicon.viewList}
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className={cn(
                    'inline-flex size-7 cursor-pointer items-center justify-center rounded-[6px] transition-colors',
                    viewMode === 'list'
                      ? 'bg-[var(--surface-card)] text-[var(--color-primary)] shadow-[var(--shadow-xs)]'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  <LayoutList className="size-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={messages.lexicon.viewTable}
                  title={messages.lexicon.viewTable}
                  aria-pressed={viewMode === 'table'}
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'inline-flex size-7 cursor-pointer items-center justify-center rounded-[6px] transition-colors',
                    viewMode === 'table'
                      ? 'bg-[var(--surface-card)] text-[var(--color-primary)] shadow-[var(--shadow-xs)]'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  <Table2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <Select
                ariaLabel={messages.lexicon.filterPosAria}
                value={posFilter}
                onValueChange={setPosFilter}
                options={posOptions}
                className="min-h-8 py-1 text-[0.75rem]"
              />
              <Select
                ariaLabel={messages.lexicon.filterTagAria}
                value={tagFilter}
                onValueChange={setTagFilter}
                options={tagOptions}
                className="min-h-8 py-1 text-[0.75rem]"
              />
              <Select
                ariaLabel={messages.lexicon.sortAria}
                value={sortBy}
                onValueChange={(next) => setSortBy(next as EntrySortKey)}
                options={sortOptions}
                className="min-h-8 py-1 text-[0.75rem]"
              />
            </div>
          </div>

          {viewMode === 'list' ? (
            <div
              data-testid="lexicon-list-scroll"
              className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3.5 pb-24 md:pb-3.5"
            >
              {visibleEntries.length === 0 ? (
                <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--line-hairline)] p-4 text-center text-[0.8125rem] text-ink-muted">
                  {messages.lexicon.emptyFilterResult}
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
                  {filteredAndSortedEntries.length > visibleEntries.length ? (
                    <Button
                      type="button"
                      variant="outlined"
                      size="sm"
                      className="w-full"
                      onClick={() => setVisibleCount((prev) => prev + 100)}
                    >
                      {messages.lexicon.loadMore(
                        filteredAndSortedEntries.length - visibleEntries.length
                      )}
                    </Button>
                  ) : null}
                </>
              )}
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden pb-20 md:pb-0">
              <LexiconDataTable
                entries={visibleEntries}
                project={activeProject}
                selectedId={isEditingNewDraft ? '' : selectedId}
                onSelect={handleSelectEntry}
                onToggleStar={(item) => void handleToggleStar(item)}
              />
              {filteredAndSortedEntries.length > visibleEntries.length ? (
                <div className="shrink-0 border-t border-[var(--line-hairline)] bg-[var(--surface-card)] px-3 py-2 text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setVisibleCount((prev) => prev + 100)}
                  >
                    {messages.lexicon.loadMore(
                      filteredAndSortedEntries.length - visibleEntries.length
                    )}
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </section>

        {/* Desktop Interactive Splitter Handle */}
        {desktopEditorMode === 'split' ? (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label={messages.lexicon.resizeSplitterAria}
            aria-valuemin={DESKTOP_LIST_MIN_WIDTH}
            aria-valuemax={DESKTOP_LIST_MAX_WIDTH}
            aria-valuenow={desktopListWidth}
            title={messages.lexicon.resizeSplitterAria}
            onPointerDown={handleSplitterPointerDown}
            onKeyDown={handleSplitterKeyDown}
            onDoubleClick={handleSplitterDoubleClick}
            className={cn(
              'group hidden w-2 shrink-0 cursor-col-resize items-center justify-center bg-transparent transition-colors md:flex',
              'hover:bg-[var(--state-selected-bg)] focus-visible:bg-[var(--state-selected-bg)] focus-visible:outline-none',
              isResizing && 'bg-[var(--state-selected-bg)]'
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'h-10 w-1 rounded-full bg-[var(--line-hairline)] transition-colors group-hover:bg-[var(--color-primary)]',
                isResizing && 'bg-[var(--color-primary)]'
              )}
            />
          </div>
        ) : null}

        {/* Right Pane: Independent Scrollable Full Entry Editor */}
        <section
          aria-label="词条编辑区"
          data-testid="lexicon-editor-scroll"
          className={cn(
            'konla-mobile-push min-h-0 min-w-0 flex-col overflow-y-auto bg-[var(--surface-page)]',
            mobileView === 'list' ? 'hidden' : 'flex flex-1',
            desktopEditorMode === 'hidden' ? 'md:hidden' : 'md:flex md:flex-1'
          )}
        >
          {/* Desktop Editor Pane Controls: Expand/Restore + Hide */}
          <div className="sticky top-0 z-10 hidden items-center justify-between gap-2 border-b border-[var(--line-subtle)] bg-[var(--surface-page)]/92 px-5 py-2 backdrop-blur-sm md:flex">
            <span className="truncate font-headword text-[0.8438rem] font-medium text-ink-secondary">
              {displayedEntry?.headword ||
                (isEditingNewDraft ? messages.lexicon.newEntry : messages.lexicon.unnamedEntry)}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  persistDesktopEditorMode(desktopEditorMode === 'expanded' ? 'split' : 'expanded')
                }
                leadingIcon={
                  desktopEditorMode === 'expanded' ? (
                    <Minimize2 className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="size-3.5" aria-hidden="true" />
                  )
                }
              >
                {desktopEditorMode === 'expanded'
                  ? messages.lexicon.restoreSplit
                  : messages.lexicon.expandEditor}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => persistDesktopEditorMode('hidden')}
                leadingIcon={<PanelRightClose className="size-3.5" aria-hidden="true" />}
              >
                {messages.lexicon.hideEditor}
              </Button>
            </div>
          </div>

          {/* Mobile Push/Back Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[var(--line-hairline)] bg-[var(--surface-header)] px-3.5 py-2.5 backdrop-blur-md md:hidden">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={entryMode === 'edit' && !isEditingNewDraft ? handleExitEditMode : handleBackToList}
              leadingIcon={<ArrowLeft className="size-4" aria-hidden="true" />}
            >
              {entryMode === 'edit' && !isEditingNewDraft
                ? messages.lexicon.backToDetail
                : messages.shell.backToList}
            </Button>
            <span className="truncate font-headword text-[0.9375rem] font-semibold text-ink">
              {displayedEntry?.headword ||
                (isEditingNewDraft ? messages.lexicon.newEntry : messages.lexicon.unnamedEntry)}
            </span>
          </div>

          {displayedEntry ? (
            entryMode === 'edit' || isEditingNewDraft ? (
              <EntryFullEditor
                entry={displayedEntry}
                isNewDraft={isEditingNewDraft}
                expanded={desktopEditorMode === 'expanded'}
                project={activeProject}
                allEntries={entries}
                relations={relations}
                projectImages={activeProjectImages}
                onDirtyChange={setEditorDirty}
                onCancel={handleExitEditMode}
                onUploadImage={(file) => uploadEntryImage(activeProject.id, file)}
                onSave={async (updated) => {
                  const saved = await saveEntry(updated);
                  setEditorDirty(false);
                  if (isEditingNewDraft) {
                    setDraftNewEntry(null);
                  }
                  setSelectedId(saved.id);
                  setEntryMode('view');
                  setSearchParams({ entry: saved.id }, { replace: true });
                }}
                onDelete={async (entryId) => {
                  setEditorDirty(false);
                  if (isEditingNewDraft) {
                    setDraftNewEntry(null);
                    setEntryMode('view');
                    setMobileView('list');
                    setSearchParams({}, { replace: true });
                    return;
                  }
                  await deleteEntry(entryId);
                  setEntryMode('view');
                  setMobileView('list');
                  setSearchParams({}, { replace: true });
                }}
                onAddRelation={handleAddRelation}
                onRemoveRelation={deleteRelation}
                onCreateTag={handleCreateTag}
                onNavigateEntry={handleSelectEntry}
              />
            ) : (
              <EntryDetailView
                entry={displayedEntry}
                expanded={desktopEditorMode === 'expanded'}
                project={activeProject}
                allEntries={entries}
                relations={relations}
                projectImages={activeProjectImages}
                onEdit={handleEnterEditMode}
                onDelete={async (entryId) => {
                  await deleteEntry(entryId);
                  setMobileView('list');
                  setSearchParams({}, { replace: true });
                }}
                onToggleStar={handleToggleStar}
                onNavigateEntry={handleSelectEntry}
              />
            )
          ) : (
            <div className="p-6">
              <EmptyState
                title={messages.lexicon.emptyEntriesTitle}
                description={messages.lexicon.emptyEntriesDesc}
                primaryAction={
                  <Button
                    variant="filled"
                    size="md"
                    onClick={() => void handleCreateEntry()}
                    leadingIcon={<Plus className="size-4" aria-hidden="true" />}
                  >
                    {messages.lexicon.newEntry}
                  </Button>
                }
              />
            </div>
          )}
        </section>
      </div>

      {mobileView === 'list' ? (
        <button
          type="button"
          aria-label={messages.lexicon.newEntry}
          title={messages.lexicon.newEntry}
          onClick={() => void handleCreateEntry()}
          className="absolute right-4 bottom-4 z-30 inline-flex size-14 cursor-pointer items-center justify-center rounded-[16px] bg-[var(--color-primary)] text-[var(--color-on-primary)] shadow-[var(--shadow-lg)] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)] md:hidden"
        >
          <Plus className="size-6" strokeWidth={2.25} aria-hidden="true" />
        </button>
      ) : null}

      <ImportExportDialog open={importExportOpen} onOpenChange={setImportExportOpen} />

      <Dialog
        open={Boolean(pendingEntry || pendingNavAction)}
        onOpenChange={(open) => {
          if (!open) {
            setPendingEntry(null);
            setPendingNavAction(null);
          }
        }}
      >
        <DialogContent
          title={messages.lexicon.unsavedSwitchTitle}
          description={
            pendingEntry
              ? messages.lexicon.unsavedSwitchDesc(pendingEntry.headword)
              : messages.lexicon.unsavedSwitchHint
          }
          footer={
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPendingEntry(null);
                  setPendingNavAction(null);
                }}
              >
                {messages.lexicon.continueEditing}
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => {
                  if (pendingEntry) {
                    commitSelectEntry(pendingEntry);
                  } else if (pendingNavAction) {
                    const action = pendingNavAction;
                    setPendingNavAction(null);
                    action();
                  }
                }}
              >
                {messages.lexicon.discardAndSwitch}
              </Button>
            </>
          }
        >
          <p className="m-0 text-[0.8125rem] text-ink-secondary">
            {messages.lexicon.unsavedSwitchHint}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
