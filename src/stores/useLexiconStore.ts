import { create } from 'zustand';
import { entryRepo } from '@/repositories';
import type { EntryQueryOptions } from '@/repositories/interfaces';
import type { EntryStatus, LexiconEntry } from '@/types/lexicon';

export type LexiconViewMode = 'ruled' | 'table' | 'card';

interface LexiconState {
  entries: LexiconEntry[];
  loading: boolean;
  viewMode: LexiconViewMode;
  previewEntryId: string | null;
  selectedIds: string[];

  // Filters & sorting
  search: string;
  posIds: string[];
  tagIds: string[];
  status: EntryStatus | 'all';
  hasRelationsOnly: boolean;
  starredOnly: boolean;
  initialLetter: string;
  sortBy: NonNullable<EntryQueryOptions['sortBy']>;
  sortDir: NonNullable<EntryQueryOptions['sortDir']>;

  setViewMode: (mode: LexiconViewMode) => void;
  setPreviewEntryId: (id: string | null) => void;
  toggleSelectedId: (id: string) => void;
  setSelectedIds: (ids: string[]) => void;
  clearSelection: () => void;

  setSearch: (search: string) => void;
  setPosIds: (posIds: string[]) => void;
  setTagIds: (tagIds: string[]) => void;
  setStatus: (status: EntryStatus | 'all') => void;
  setHasRelationsOnly: (val: boolean) => void;
  setStarredOnly: (val: boolean) => void;
  setInitialLetter: (letter: string) => void;
  setSort: (sortBy: NonNullable<EntryQueryOptions['sortBy']>) => void;
  resetFilters: () => void;

  fetchEntries: (projectId: string) => Promise<void>;
}

export const useLexiconStore = create<LexiconState>((set, get) => ({
  entries: [],
  loading: false,
  viewMode: 'ruled',
  previewEntryId: null,
  selectedIds: [],

  search: '',
  posIds: [],
  tagIds: [],
  status: 'all',
  hasRelationsOnly: false,
  starredOnly: false,
  initialLetter: '',
  sortBy: 'headword',
  sortDir: 'asc',

  setViewMode: (viewMode) => set({ viewMode }),
  setPreviewEntryId: (previewEntryId) => set({ previewEntryId }),
  toggleSelectedId: (id) =>
    set((s) => ({
      selectedIds: s.selectedIds.includes(id)
        ? s.selectedIds.filter((item) => item !== id)
        : [...s.selectedIds, id],
    })),
  setSelectedIds: (selectedIds) => set({ selectedIds }),
  clearSelection: () => set({ selectedIds: [] }),

  setSearch: (search) => set({ search }),
  setPosIds: (posIds) => set({ posIds }),
  setTagIds: (tagIds) => set({ tagIds }),
  setStatus: (status) => set({ status }),
  setHasRelationsOnly: (hasRelationsOnly) => set({ hasRelationsOnly }),
  setStarredOnly: (starredOnly) => set({ starredOnly }),
  setInitialLetter: (initialLetter) => set({ initialLetter }),
  setSort: (sortBy) =>
    set((s) => ({
      sortBy,
      sortDir: s.sortBy === sortBy ? (s.sortDir === 'asc' ? 'desc' : 'asc') : 'asc',
    })),
  resetFilters: () =>
    set({
      search: '',
      posIds: [],
      tagIds: [],
      status: 'all',
      hasRelationsOnly: false,
      starredOnly: false,
      initialLetter: '',
    }),

  fetchEntries: async (projectId) => {
    const s = get();
    set({ loading: true });
    try {
      const entries = await entryRepo.listEntries(projectId, {
        search: s.search,
        posIds: s.posIds,
        tagIds: s.tagIds,
        status: s.status,
        hasRelationsOnly: s.hasRelationsOnly,
        starredOnly: s.starredOnly,
        initialLetter: s.initialLetter || undefined,
        sortBy: s.sortBy,
        sortDir: s.sortDir,
      });
      set({ entries });
    } finally {
      set({ loading: false });
    }
  },
}));
