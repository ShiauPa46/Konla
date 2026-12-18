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

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

/**
 * 内存仓储实现：用于 Node/Vitest 单元测试及无 IndexedDB 环境的确定性回退。
 */
export class InMemoryLexiconRepository implements LexiconRepository {
  readonly driverName = 'in-memory';
  private projects = new Map<string, Project>();
  private entries = new Map<string, LexicalEntry>();
  private relations = new Map<string, LexicalRelation>();
  private settings = new Map<string, AppSettingRecord>();
  private assets = new Map<string, ProjectAssetRecord>();

  async listProjects(): Promise<Project[]> {
    return [...this.projects.values()]
      .map((p) => cloneData(p))
      .sort((a, b) => (b.lastOpenedAt ?? b.updatedAt).localeCompare(a.lastOpenedAt ?? a.updatedAt));
  }

  async getProject(id: string): Promise<Project | undefined> {
    const found = this.projects.get(id);
    return found ? cloneData(found) : undefined;
  }

  async saveProject(project: Project): Promise<Project> {
    const validated = projectSchema.parse(project);
    this.projects.set(validated.id, cloneData(validated));
    return cloneData(validated);
  }

  async touchProjectOpened(id: string, openedAt = new Date().toISOString()): Promise<void> {
    const existing = this.projects.get(id);
    if (existing) {
      this.projects.set(id, { ...existing, lastOpenedAt: openedAt });
    }
  }

  async deleteProject(id: string): Promise<void> {
    this.projects.delete(id);
    for (const [entryId, entry] of this.entries.entries()) {
      if (entry.projectId === id) {
        this.entries.delete(entryId);
      }
    }
    for (const [relId, rel] of this.relations.entries()) {
      if (rel.projectId === id) {
        this.relations.delete(relId);
      }
    }
    for (const [assetId, asset] of this.assets.entries()) {
      if (asset.projectId === id) {
        this.assets.delete(assetId);
      }
    }
  }

  async listEntries(projectId: string): Promise<LexicalEntry[]> {
    return [...this.entries.values()]
      .filter((e) => e.projectId === projectId)
      .map((e) => cloneData(e))
      .sort((a, b) => a.headword.localeCompare(b.headword, undefined, { sensitivity: 'base' }));
  }

  async countEntriesByProject(): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    for (const entry of this.entries.values()) {
      counts[entry.projectId] = (counts[entry.projectId] ?? 0) + 1;
    }
    return counts;
  }

  async getEntry(id: string): Promise<LexicalEntry | undefined> {
    const found = this.entries.get(id);
    return found ? cloneData(found) : undefined;
  }

  async saveEntry(entry: LexicalEntry): Promise<LexicalEntry> {
    const validated = lexicalEntrySchema.parse(entry);
    this.entries.set(validated.id, cloneData(validated));
    return cloneData(validated);
  }

  async bulkSaveEntries(entries: LexicalEntry[]): Promise<void> {
    for (const item of entries) {
      const validated = lexicalEntrySchema.parse(item);
      this.entries.set(validated.id, cloneData(validated));
    }
  }

  async deleteEntry(id: string): Promise<void> {
    this.entries.delete(id);
    for (const [relId, rel] of this.relations.entries()) {
      if (rel.sourceEntryId === id || rel.targetEntryId === id) {
        this.relations.delete(relId);
      }
    }
  }

  async listRelations(projectId: string): Promise<LexicalRelation[]> {
    return [...this.relations.values()]
      .filter((r) => r.projectId === projectId)
      .map((r) => cloneData(r));
  }

  async saveRelation(relation: LexicalRelation): Promise<LexicalRelation> {
    const validated = lexicalRelationSchema.parse(relation);
    this.relations.set(validated.id, cloneData(validated));
    return cloneData(validated);
  }

  async deleteRelation(id: string): Promise<void> {
    this.relations.delete(id);
  }

  async getSetting<T = unknown>(key: string): Promise<T | undefined> {
    const record = this.settings.get(key);
    return record ? cloneData(record.value as T) : undefined;
  }

  async setSetting<T = unknown>(key: string, value: T): Promise<void> {
    this.settings.set(key, {
      key,
      value: cloneData(value),
      updatedAt: new Date().toISOString(),
    });
  }

  async deleteSetting(key: string): Promise<void> {
    this.settings.delete(key);
  }

  async listAssets(projectId: string, kind?: ProjectAssetKind): Promise<ProjectAssetRecord[]> {
    return [...this.assets.values()].filter(
      (asset) => asset.projectId === projectId && (!kind || asset.kind === kind)
    );
  }

  async saveAsset(asset: ProjectAssetRecord): Promise<ProjectAssetRecord> {
    this.assets.set(asset.id, asset);
    return asset;
  }

  async deleteAsset(id: string): Promise<void> {
    this.assets.delete(id);
  }

  async importWorkspace(
    payload: KonlaWorkspaceExport,
    mode: ImportWorkspaceMode = 'merge'
  ): Promise<ImportWorkspaceResult> {
    const parsed = konlaWorkspaceExportSchema.parse(payload);
    if (mode === 'replace') {
      this.projects.clear();
      this.entries.clear();
      this.relations.clear();
    }
    for (const project of parsed.projects) {
      this.projects.set(project.id, cloneData(project));
    }
    for (const entry of parsed.entries) {
      this.entries.set(entry.id, cloneData(entry));
    }
    for (const relation of parsed.relations) {
      this.relations.set(relation.id, cloneData(relation));
    }
    return {
      projectsImported: parsed.projects.length,
      entriesImported: parsed.entries.length,
      relationsImported: parsed.relations.length,
    };
  }

  async exportWorkspace(projectIds?: string[]): Promise<KonlaWorkspaceExport> {
    const idSet = projectIds ? new Set(projectIds) : null;
    const allProjects = await this.listProjects();
    const projects = idSet ? allProjects.filter((p) => idSet.has(p.id)) : allProjects;
    const selectedIds = new Set(projects.map((p) => p.id));

    const entries = [...this.entries.values()]
      .filter((e) => !idSet || selectedIds.has(e.projectId))
      .map((e) => cloneData(e))
      .sort((a, b) => a.headword.localeCompare(b.headword, undefined, { sensitivity: 'base' }));

    const relations = [...this.relations.values()]
      .filter((r) => !idSet || selectedIds.has(r.projectId))
      .map((r) => cloneData(r));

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
    this.projects.clear();
    this.entries.clear();
    this.relations.clear();
    this.settings.clear();
    this.assets.clear();
  }
}
