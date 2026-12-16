import type {
  ConlangProject,
  EntryRelation,
  EntryStatus,
  KonlaBackup,
  LexiconEntry,
  ResolvedEntryRelation,
} from '@/types/lexicon';

export interface EntryQueryOptions {
  search?: string;
  posIds?: string[];
  tagIds?: string[];
  status?: EntryStatus | 'all';
  hasRelationsOnly?: boolean;
  starredOnly?: boolean;
  initialLetter?: string;
  sortBy?: 'headword' | 'updatedAt' | 'createdAt' | 'pos';
  sortDir?: 'asc' | 'desc';
}

export interface ProjectSummaryStats {
  projectId: string;
  entryCount: number;
  relationCount: number;
  completeCount: number;
}

export interface IProjectRepository {
  listProjects(): Promise<ConlangProject[]>;
  getProjectById(id: string): Promise<ConlangProject | undefined>;
  createProject(
    input: Omit<ConlangProject, 'id' | 'createdAt' | 'updatedAt' | 'lastOpenedAt'>
  ): Promise<ConlangProject>;
  updateProject(
    id: string,
    patch: Partial<Omit<ConlangProject, 'id' | 'createdAt'>>
  ): Promise<ConlangProject>;
  touchLastOpened(id: string): Promise<void>;
  deleteProject(id: string): Promise<void>;
  getProjectStats(projectId: string): Promise<ProjectSummaryStats>;
  listAllStats(): Promise<Record<string, ProjectSummaryStats>>;
}

export interface IEntryRepository {
  listEntries(projectId: string, query?: EntryQueryOptions): Promise<LexiconEntry[]>;
  listRecentEntries(limit?: number, projectId?: string): Promise<LexiconEntry[]>;
  getEntryById(id: string): Promise<LexiconEntry | undefined>;
  createEntry(
    input: Omit<LexiconEntry, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<LexiconEntry>;
  updateEntry(
    id: string,
    patch: Partial<Omit<LexiconEntry, 'id' | 'projectId' | 'createdAt'>>
  ): Promise<LexiconEntry>;
  deleteEntry(id: string): Promise<void>;
  bulkDeleteEntries(ids: string[]): Promise<void>;
  bulkUpdateEntries(
    ids: string[],
    updater: (entry: LexiconEntry) => Partial<LexiconEntry>
  ): Promise<void>;
  listResolvedRelations(entryId: string, project: ConlangProject): Promise<ResolvedEntryRelation[]>;
  addRelation(input: Omit<EntryRelation, 'id' | 'createdAt'>): Promise<EntryRelation>;
  removeRelation(relationId: string): Promise<void>;
  countAllEntries(): Promise<number>;
  countAllRelations(): Promise<number>;
}

export interface IBackupRepository {
  ensureSeeded(): Promise<boolean>;
  resetDemoProjects(): Promise<void>;
  exportAll(): Promise<KonlaBackup>;
  exportProject(projectId: string): Promise<KonlaBackup>;
  importBackup(rawJson: unknown, mode: 'merge' | 'replace'): Promise<{
    projectsImported: number;
    entriesImported: number;
    relationsImported: number;
  }>;
}
