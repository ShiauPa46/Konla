import Dexie, { type Table } from 'dexie';
import {
  konlaWorkspaceExportSchema,
  lexicalEntrySchema,
  lexicalRelationSchema,
  projectSchema,
} from '@/domain/schemas';
import type {
  KonlaWorkspaceExport,
  LexicalEntry,
  LexicalRelation,
  Project,
} from '@/domain/types';
import type {
  AppSettingRecord,
  ImportWorkspaceMode,
  ImportWorkspaceResult,
  LexiconRepository,
  ProjectAssetKind,
  ProjectAssetRecord,
} from './lexicon-repository';

class KonlaDexieDatabase extends Dexie {
  projects!: Table<Project, string>;
  entries!: Table<LexicalEntry, string>;
  relations!: Table<LexicalRelation, string>;
  settings!: Table<AppSettingRecord, string>;
  assets!: Table<ProjectAssetRecord, string>;

  constructor(dbName: string) {
    super(dbName);
    this.version(1).stores({
      projects: 'id, code, updatedAt, lastOpenedAt',
      entries: 'id, projectId, headword, status, starred, updatedAt, *posIds, *tagIds',
      relations: 'id, projectId, sourceEntryId, targetEntryId, relationTypeId',
      settings: 'key',
      assets: 'id, projectId, kind',
    });
  }
}

function sortProjectsByRecent(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => {
    const timeA = a.lastOpenedAt ?? a.updatedAt;
    const timeB = b.lastOpenedAt ?? b.updatedAt;
    return timeB.localeCompare(timeA);
  });
}

function sortEntriesByHeadword(entries: LexicalEntry[]): LexicalEntry[] {
  return [...entries].sort((a, b) =>
    a.headword.localeCompare(b.headword, undefined, { sensitivity: 'base' })
  );
}

/**
 * 基于 Dexie.js 的 IndexedDB 本地优先仓储实现。
 */
export class DexieLexiconRepository implements LexiconRepository {
  readonly driverName = 'dexie-indexeddb';
  private readonly db: KonlaDexieDatabase;

  constructor(dbName = 'konla-workspace-v1') {
    this.db = new KonlaDexieDatabase(dbName);
  }

  async listProjects(): Promise<Project[]> {
    const items = await this.db.projects.toArray();
    return sortProjectsByRecent(items);
  }

  async getProject(id: string): Promise<Project | undefined> {
    return this.db.projects.get(id);
  }

  async saveProject(project: Project): Promise<Project> {
    const validated = projectSchema.parse(project);
    await this.db.projects.put(validated);
    return validated;
  }

  async touchProjectOpened(id: string, openedAt = new Date().toISOString()): Promise<void> {
    await this.db.projects.update(id, { lastOpenedAt: openedAt });
  }

  async deleteProject(id: string): Promise<void> {
    await this.db.transaction(
      'rw',
      [this.db.projects, this.db.entries, this.db.relations, this.db.assets],
      async () => {
        await this.db.projects.delete(id);
        await this.db.entries.where('projectId').equals(id).delete();
        await this.db.relations.where('projectId').equals(id).delete();
        await this.db.assets.where('projectId').equals(id).delete();
      }
    );
  }

  async listEntries(projectId: string): Promise<LexicalEntry[]> {
    const items = await this.db.entries.where('projectId').equals(projectId).toArray();
    return sortEntriesByHeadword(items);
  }

  async countEntriesByProject(): Promise<Record<string, number>> {
    const entries = await this.db.entries.toArray();
    const counts: Record<string, number> = {};
    for (const entry of entries) {
      counts[entry.projectId] = (counts[entry.projectId] ?? 0) + 1;
    }
    return counts;
  }

  async getEntry(id: string): Promise<LexicalEntry | undefined> {
    return this.db.entries.get(id);
  }

  async saveEntry(entry: LexicalEntry): Promise<LexicalEntry> {
    const validated = lexicalEntrySchema.parse(entry);
    await this.db.entries.put(validated);
    return validated;
  }

  async bulkSaveEntries(entries: LexicalEntry[]): Promise<void> {
    const validated = entries.map((item) => lexicalEntrySchema.parse(item));
    await this.db.entries.bulkPut(validated);
  }

  async deleteEntry(id: string): Promise<void> {
    await this.db.transaction('rw', [this.db.entries, this.db.relations], async () => {
      await this.db.entries.delete(id);
      await this.db.relations.where('sourceEntryId').equals(id).delete();
      await this.db.relations.where('targetEntryId').equals(id).delete();
    });
  }

  async listRelations(projectId: string): Promise<LexicalRelation[]> {
    return this.db.relations.where('projectId').equals(projectId).toArray();
  }

  async saveRelation(relation: LexicalRelation): Promise<LexicalRelation> {
    const validated = lexicalRelationSchema.parse(relation);
    await this.db.relations.put(validated);
    return validated;
  }

  async deleteRelation(id: string): Promise<void> {
    await this.db.relations.delete(id);
  }

  async getSetting<T = unknown>(key: string): Promise<T | undefined> {
    const record = await this.db.settings.get(key);
    return record ? (record.value as T) : undefined;
  }

  async setSetting<T = unknown>(key: string, value: T): Promise<void> {
    await this.db.settings.put({
      key,
      value,
      updatedAt: new Date().toISOString(),
    });
  }

  async deleteSetting(key: string): Promise<void> {
    await this.db.settings.delete(key);
  }

  async listAssets(projectId: string, kind?: ProjectAssetKind): Promise<ProjectAssetRecord[]> {
    const all = await this.db.assets.where('projectId').equals(projectId).toArray();
    return kind ? all.filter((asset) => asset.kind === kind) : all;
  }

  async saveAsset(asset: ProjectAssetRecord): Promise<ProjectAssetRecord> {
    await this.db.assets.put(asset);
    return asset;
  }

  async deleteAsset(id: string): Promise<void> {
    await this.db.assets.delete(id);
  }

  async importWorkspace(
    payload: KonlaWorkspaceExport,
    mode: ImportWorkspaceMode = 'merge'
  ): Promise<ImportWorkspaceResult> {
    const parsed = konlaWorkspaceExportSchema.parse(payload);

    await this.db.transaction(
      'rw',
      [this.db.projects, this.db.entries, this.db.relations],
      async () => {
        if (mode === 'replace') {
          await this.db.projects.clear();
          await this.db.entries.clear();
          await this.db.relations.clear();
        }
        if (parsed.projects.length > 0) {
          await this.db.projects.bulkPut(parsed.projects);
        }
        if (parsed.entries.length > 0) {
          await this.db.entries.bulkPut(parsed.entries);
        }
        if (parsed.relations.length > 0) {
          await this.db.relations.bulkPut(parsed.relations);
        }
      }
    );

    return {
      projectsImported: parsed.projects.length,
      entriesImported: parsed.entries.length,
      relationsImported: parsed.relations.length,
    };
  }

  async exportWorkspace(projectIds?: string[]): Promise<KonlaWorkspaceExport> {
    const allProjects = await this.listProjects();
    const idSet = projectIds ? new Set(projectIds) : null;
    const projects = idSet
      ? allProjects.filter((project) => idSet.has(project.id))
      : allProjects;
    const selectedIds = new Set(projects.map((p) => p.id));

    const allEntries = await this.db.entries.toArray();
    const entries = sortEntriesByHeadword(
      idSet ? allEntries.filter((e) => selectedIds.has(e.projectId)) : allEntries
    );

    const allRelations = await this.db.relations.toArray();
    const relations = idSet
      ? allRelations.filter((r) => selectedIds.has(r.projectId))
      : allRelations;

    return konlaWorkspaceExportSchema.parse({
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      app: 'Konla',
      projects,
      entries,
      relations,
    });
  }

  async clearWorkspace(): Promise<void> {
    await this.db.transaction(
      'rw',
      [this.db.projects, this.db.entries, this.db.relations, this.db.settings, this.db.assets],
      async () => {
        await this.db.projects.clear();
        await this.db.entries.clear();
        await this.db.relations.clear();
        await this.db.settings.clear();
        await this.db.assets.clear();
      }
    );
  }
}
