import type {
  KonlaWorkspaceExport,
  LexicalEntry,
  LexicalRelation,
  Project,
} from '@/domain/types';

export interface AppSettingRecord {
  key: string;
  value: unknown;
  updatedAt: string;
}

export type ProjectAssetKind = 'custom-font' | 'image' | 'attachment';

export interface ProjectAssetRecord {
  id: string;
  projectId: string;
  kind: ProjectAssetKind;
  name: string;
  mimeType: string;
  fontFamily?: string;
  data: Blob | ArrayBuffer;
  createdAt: string;
  updatedAt: string;
}

export type ImportWorkspaceMode = 'merge' | 'replace';

export interface ImportWorkspaceResult {
  projectsImported: number;
  entriesImported: number;
  relationsImported: number;
}

/**
 * Konla 词典持久化仓储抽象契约：
 * UI 与 Zustand 状态层仅依赖本接口，严禁直接耦合 Dexie / IndexedDB 细节，
 * 以便未来扩展 Cloudflare Workers / EdgeOne Pages 云端同步或 Tauri 桌面原生存储。
 */
export interface LexiconRepository {
  readonly driverName: string;

  // Projects
  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | undefined>;
  saveProject(project: Project): Promise<Project>;
  touchProjectOpened(id: string, openedAt?: string): Promise<void>;
  deleteProject(id: string): Promise<void>;

  // Entries
  listEntries(projectId: string): Promise<LexicalEntry[]>;
  countEntriesByProject(): Promise<Record<string, number>>;
  getEntry(id: string): Promise<LexicalEntry | undefined>;
  saveEntry(entry: LexicalEntry): Promise<LexicalEntry>;
  bulkSaveEntries(entries: LexicalEntry[]): Promise<void>;
  deleteEntry(id: string): Promise<void>;

  // Relations
  listRelations(projectId: string): Promise<LexicalRelation[]>;
  saveRelation(relation: LexicalRelation): Promise<LexicalRelation>;
  deleteRelation(id: string): Promise<void>;

  // Settings
  getSetting<T = unknown>(key: string): Promise<T | undefined>;
  setSetting<T = unknown>(key: string, value: T): Promise<void>;
  deleteSetting(key: string): Promise<void>;

  // Project Assets (custom fonts, attachments)
  listAssets(projectId: string, kind?: ProjectAssetKind): Promise<ProjectAssetRecord[]>;
  saveAsset(asset: ProjectAssetRecord): Promise<ProjectAssetRecord>;
  deleteAsset(id: string): Promise<void>;

  // Workspace Bulk Import / Export / Clear
  importWorkspace(
    payload: KonlaWorkspaceExport,
    mode?: ImportWorkspaceMode
  ): Promise<ImportWorkspaceResult>;
  exportWorkspace(projectIds?: string[]): Promise<KonlaWorkspaceExport>;
  clearWorkspace(): Promise<void>;
}
