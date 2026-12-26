import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';
import { Directory, Filesystem } from '@capacitor/filesystem';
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
  ImportWorkspaceMode,
  ImportWorkspaceResult,
  LexiconRepository,
  ProjectAssetKind,
  ProjectAssetRecord,
} from './lexicon-repository';

const ASSETS_ROOT_DIR = 'konla-assets';

function sanitizeFileSegment(name: string): string {
  return name.replace(/[^a-zA-Z0-9._\-\u4e00-\u9fff]/g, '_') || 'asset.bin';
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.includes(',') ? base64.split(',')[1] ?? base64 : base64;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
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
 * 基于 @capacitor-community/sqlite 的原生 SQLite 本地仓储实现：
 * - 结构化数据写入独立 konla.db 文件，规避 Android WebView 缓存清理丢数据风险
 * - 自定义字体、图片与附件写入原生文件系统（Directory.Data），数据库仅存元信息与相对路径
 */
export class SqliteLexiconRepository implements LexiconRepository {
  readonly driverName = 'capacitor-sqlite';
  private readonly dbName: string;
  private readonly sqlite: SQLiteConnection;
  private db: SQLiteDBConnection | null = null;
  private openPromise: Promise<SQLiteDBConnection> | null = null;

  constructor(dbName = 'konla') {
    this.dbName = dbName;
    this.sqlite = new SQLiteConnection(CapacitorSQLite);
  }

  private async ensureOpen(): Promise<SQLiteDBConnection> {
    if (this.db) return this.db;
    if (!this.openPromise) {
      this.openPromise = (async () => {
        const retCC = await this.sqlite.checkConnectionsConsistency();
        const isConn = (await this.sqlite.isConnection(this.dbName, false)).result;
        const conn =
          retCC.result && isConn
            ? await this.sqlite.retrieveConnection(this.dbName, false)
            : await this.sqlite.createConnection(this.dbName, false, 'no-encryption', 1, false);
        await conn.open();
        await conn.execute(`
          CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY NOT NULL,
            code TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            last_opened_at TEXT,
            data_json TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS entries (
            id TEXT PRIMARY KEY NOT NULL,
            project_id TEXT NOT NULL,
            headword TEXT NOT NULL,
            status TEXT NOT NULL,
            starred INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL,
            data_json TEXT NOT NULL
          );
          CREATE INDEX IF NOT EXISTS idx_entries_project_id ON entries(project_id);
          CREATE TABLE IF NOT EXISTS relations (
            id TEXT PRIMARY KEY NOT NULL,
            project_id TEXT NOT NULL,
            source_entry_id TEXT NOT NULL,
            target_entry_id TEXT NOT NULL,
            relation_type_id TEXT NOT NULL,
            data_json TEXT NOT NULL
          );
          CREATE INDEX IF NOT EXISTS idx_relations_project_id ON relations(project_id);
          CREATE INDEX IF NOT EXISTS idx_relations_source ON relations(source_entry_id);
          CREATE INDEX IF NOT EXISTS idx_relations_target ON relations(target_entry_id);
          CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY NOT NULL,
            value_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS assets (
            id TEXT PRIMARY KEY NOT NULL,
            project_id TEXT NOT NULL,
            kind TEXT NOT NULL,
            name TEXT NOT NULL,
            mime_type TEXT NOT NULL,
            font_family TEXT,
            file_path TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );
          CREATE INDEX IF NOT EXISTS idx_assets_project_kind ON assets(project_id, kind);
        `);
        this.db = conn;
        return conn;
      })();
    }
    return this.openPromise;
  }

  private async removeAssetFile(filePath: string): Promise<void> {
    try {
      await Filesystem.deleteFile({ path: filePath, directory: Directory.Data });
    } catch {
      // Ignore missing files on cleanup
    }
  }

  async listProjects(): Promise<Project[]> {
    const db = await this.ensureOpen();
    const res = await db.query('SELECT data_json FROM projects');
    const projects = (res.values ?? []).map((row) =>
      projectSchema.parse(JSON.parse(String(row.data_json)))
    );
    return sortProjectsByRecent(projects);
  }

  async getProject(id: string): Promise<Project | undefined> {
    const db = await this.ensureOpen();
    const res = await db.query('SELECT data_json FROM projects WHERE id = ? LIMIT 1', [id]);
    const row = res.values?.[0];
    return row ? projectSchema.parse(JSON.parse(String(row.data_json))) : undefined;
  }

  async saveProject(project: Project): Promise<Project> {
    const validated = projectSchema.parse(project);
    const db = await this.ensureOpen();
    await db.run(
      `INSERT OR REPLACE INTO projects (id, code, updated_at, last_opened_at, data_json)
       VALUES (?, ?, ?, ?, ?)`,
      [
        validated.id,
        validated.code,
        validated.updatedAt,
        validated.lastOpenedAt ?? null,
        JSON.stringify(validated),
      ]
    );
    return validated;
  }

  async touchProjectOpened(id: string, openedAt = new Date().toISOString()): Promise<void> {
    const existing = await this.getProject(id);
    if (!existing) return;
    await this.saveProject({ ...existing, lastOpenedAt: openedAt });
  }

  async deleteProject(id: string): Promise<void> {
    const db = await this.ensureOpen();
    const assetRows = await db.query('SELECT file_path FROM assets WHERE project_id = ?', [id]);
    for (const row of assetRows.values ?? []) {
      await this.removeAssetFile(String(row.file_path));
    }
    await db.executeSet([
      { statement: 'DELETE FROM projects WHERE id = ?', values: [id] },
      { statement: 'DELETE FROM entries WHERE project_id = ?', values: [id] },
      { statement: 'DELETE FROM relations WHERE project_id = ?', values: [id] },
      { statement: 'DELETE FROM assets WHERE project_id = ?', values: [id] },
    ]);
  }

  async listEntries(projectId: string): Promise<LexicalEntry[]> {
    const db = await this.ensureOpen();
    const res = await db.query('SELECT data_json FROM entries WHERE project_id = ?', [projectId]);
    const entries = (res.values ?? []).map((row) =>
      lexicalEntrySchema.parse(JSON.parse(String(row.data_json)))
    );
    return sortEntriesByHeadword(entries);
  }

  async countEntriesByProject(): Promise<Record<string, number>> {
    const db = await this.ensureOpen();
    const res = await db.query(
      'SELECT project_id, COUNT(*) AS cnt FROM entries GROUP BY project_id'
    );
    const counts: Record<string, number> = {};
    for (const row of res.values ?? []) {
      counts[String(row.project_id)] = Number(row.cnt);
    }
    return counts;
  }

  async getEntry(id: string): Promise<LexicalEntry | undefined> {
    const db = await this.ensureOpen();
    const res = await db.query('SELECT data_json FROM entries WHERE id = ? LIMIT 1', [id]);
    const row = res.values?.[0];
    return row ? lexicalEntrySchema.parse(JSON.parse(String(row.data_json))) : undefined;
  }

  async saveEntry(entry: LexicalEntry): Promise<LexicalEntry> {
    const validated = lexicalEntrySchema.parse(entry);
    const db = await this.ensureOpen();
    await db.run(
      `INSERT OR REPLACE INTO entries (id, project_id, headword, status, starred, updated_at, data_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        validated.id,
        validated.projectId,
        validated.headword,
        validated.status,
        validated.starred ? 1 : 0,
        validated.updatedAt,
        JSON.stringify(validated),
      ]
    );
    return validated;
  }

  async bulkSaveEntries(entries: LexicalEntry[]): Promise<void> {
    if (entries.length === 0) return;
    const db = await this.ensureOpen();
    const statements = entries.map((item) => {
      const v = lexicalEntrySchema.parse(item);
      return {
        statement: `INSERT OR REPLACE INTO entries (id, project_id, headword, status, starred, updated_at, data_json)
                    VALUES (?, ?, ?, ?, ?, ?, ?)`,
        values: [
          v.id,
          v.projectId,
          v.headword,
          v.status,
          v.starred ? 1 : 0,
          v.updatedAt,
          JSON.stringify(v),
        ],
      };
    });
    await db.executeSet(statements);
  }

  async deleteEntry(id: string): Promise<void> {
    const db = await this.ensureOpen();
    await db.executeSet([
      { statement: 'DELETE FROM entries WHERE id = ?', values: [id] },
      {
        statement: 'DELETE FROM relations WHERE source_entry_id = ? OR target_entry_id = ?',
        values: [id, id],
      },
    ]);
  }

  async listRelations(projectId: string): Promise<LexicalRelation[]> {
    const db = await this.ensureOpen();
    const res = await db.query('SELECT data_json FROM relations WHERE project_id = ?', [projectId]);
    return (res.values ?? []).map((row) =>
      lexicalRelationSchema.parse(JSON.parse(String(row.data_json)))
    );
  }

  async saveRelation(relation: LexicalRelation): Promise<LexicalRelation> {
    const validated = lexicalRelationSchema.parse(relation);
    const db = await this.ensureOpen();
    await db.run(
      `INSERT OR REPLACE INTO relations (id, project_id, source_entry_id, target_entry_id, relation_type_id, data_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        validated.id,
        validated.projectId,
        validated.sourceEntryId,
        validated.targetEntryId,
        validated.relationTypeId,
        JSON.stringify(validated),
      ]
    );
    return validated;
  }

  async deleteRelation(id: string): Promise<void> {
    const db = await this.ensureOpen();
    await db.run('DELETE FROM relations WHERE id = ?', [id]);
  }

  async getSetting<T = unknown>(key: string): Promise<T | undefined> {
    const db = await this.ensureOpen();
    const res = await db.query('SELECT value_json FROM settings WHERE key = ? LIMIT 1', [key]);
    const row = res.values?.[0];
    return row ? (JSON.parse(String(row.value_json)) as T) : undefined;
  }

  async setSetting<T = unknown>(key: string, value: T): Promise<void> {
    const db = await this.ensureOpen();
    await db.run(
      'INSERT OR REPLACE INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)',
      [key, JSON.stringify(value), new Date().toISOString()]
    );
  }

  async deleteSetting(key: string): Promise<void> {
    const db = await this.ensureOpen();
    await db.run('DELETE FROM settings WHERE key = ?', [key]);
  }

  async listAssets(projectId: string, kind?: ProjectAssetKind): Promise<ProjectAssetRecord[]> {
    const db = await this.ensureOpen();
    const res = kind
      ? await db.query(
          'SELECT * FROM assets WHERE project_id = ? AND kind = ?',
          [projectId, kind]
        )
      : await db.query('SELECT * FROM assets WHERE project_id = ?', [projectId]);

    const result: ProjectAssetRecord[] = [];
    for (const row of res.values ?? []) {
      try {
        const fileRes = await Filesystem.readFile({
          path: String(row.file_path),
          directory: Directory.Data,
        });
        const buffer =
          typeof fileRes.data === 'string'
            ? base64ToArrayBuffer(fileRes.data)
            : await fileRes.data.arrayBuffer();
        result.push({
          id: String(row.id),
          projectId: String(row.project_id),
          kind: String(row.kind) as ProjectAssetKind,
          name: String(row.name),
          mimeType: String(row.mime_type),
          fontFamily: row.font_family ? String(row.font_family) : undefined,
          data: buffer,
          createdAt: String(row.created_at),
          updatedAt: String(row.updated_at),
        });
      } catch {
        // Skip unreadable asset files rather than crashing workspace load
      }
    }
    return result;
  }

  async saveAsset(asset: ProjectAssetRecord): Promise<ProjectAssetRecord> {
    const db = await this.ensureOpen();
    const safeName = sanitizeFileSegment(asset.name);
    const filePath = `${ASSETS_ROOT_DIR}/${asset.projectId}/${asset.id}_${safeName}`;
    const buffer =
      asset.data instanceof ArrayBuffer ? asset.data : await asset.data.arrayBuffer();
    await Filesystem.writeFile({
      path: filePath,
      data: arrayBufferToBase64(buffer),
      directory: Directory.Data,
      recursive: true,
    });
    await db.run(
      `INSERT OR REPLACE INTO assets (id, project_id, kind, name, mime_type, font_family, file_path, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        asset.id,
        asset.projectId,
        asset.kind,
        asset.name,
        asset.mimeType,
        asset.fontFamily ?? null,
        filePath,
        asset.createdAt,
        asset.updatedAt,
      ]
    );
    return asset;
  }

  async deleteAsset(id: string): Promise<void> {
    const db = await this.ensureOpen();
    const res = await db.query('SELECT file_path FROM assets WHERE id = ? LIMIT 1', [id]);
    const row = res.values?.[0];
    if (row) {
      await this.removeAssetFile(String(row.file_path));
    }
    await db.run('DELETE FROM assets WHERE id = ?', [id]);
  }

  async importWorkspace(
    payload: KonlaWorkspaceExport,
    mode: ImportWorkspaceMode = 'merge'
  ): Promise<ImportWorkspaceResult> {
    const parsed = konlaWorkspaceExportSchema.parse(payload);
    const db = await this.ensureOpen();
    const statements: Array<{ statement: string; values: unknown[] }> = [];

    if (mode === 'replace') {
      statements.push(
        { statement: 'DELETE FROM projects', values: [] },
        { statement: 'DELETE FROM entries', values: [] },
        { statement: 'DELETE FROM relations', values: [] }
      );
    }

    for (const p of parsed.projects) {
      statements.push({
        statement: `INSERT OR REPLACE INTO projects (id, code, updated_at, last_opened_at, data_json)
                    VALUES (?, ?, ?, ?, ?)`,
        values: [p.id, p.code, p.updatedAt, p.lastOpenedAt ?? null, JSON.stringify(p)],
      });
    }

    for (const e of parsed.entries) {
      statements.push({
        statement: `INSERT OR REPLACE INTO entries (id, project_id, headword, status, starred, updated_at, data_json)
                    VALUES (?, ?, ?, ?, ?, ?, ?)`,
        values: [
          e.id,
          e.projectId,
          e.headword,
          e.status,
          e.starred ? 1 : 0,
          e.updatedAt,
          JSON.stringify(e),
        ],
      });
    }

    for (const r of parsed.relations) {
      statements.push({
        statement: `INSERT OR REPLACE INTO relations (id, project_id, source_entry_id, target_entry_id, relation_type_id, data_json)
                    VALUES (?, ?, ?, ?, ?, ?)`,
        values: [
          r.id,
          r.projectId,
          r.sourceEntryId,
          r.targetEntryId,
          r.relationTypeId,
          JSON.stringify(r),
        ],
      });
    }

    if (statements.length > 0) {
      await db.executeSet(statements);
    }

    return {
      projectsImported: parsed.projects.length,
      entriesImported: parsed.entries.length,
      relationsImported: parsed.relations.length,
    };
  }

  async exportWorkspace(projectIds?: string[]): Promise<KonlaWorkspaceExport> {
    const allProjects = await this.listProjects();
    const idSet = projectIds ? new Set(projectIds) : null;
    const projects = idSet ? allProjects.filter((p) => idSet.has(p.id)) : allProjects;
    const selectedIds = new Set(projects.map((p) => p.id));

    const db = await this.ensureOpen();
    const entryRes = await db.query('SELECT project_id, data_json FROM entries');
    const entries = sortEntriesByHeadword(
      (entryRes.values ?? [])
        .filter((row) => !idSet || selectedIds.has(String(row.project_id)))
        .map((row) => lexicalEntrySchema.parse(JSON.parse(String(row.data_json))))
    );

    const relRes = await db.query('SELECT project_id, data_json FROM relations');
    const relations = (relRes.values ?? [])
      .filter((row) => !idSet || selectedIds.has(String(row.project_id)))
      .map((row) => lexicalRelationSchema.parse(JSON.parse(String(row.data_json))));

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
    const db = await this.ensureOpen();
    const assetRows = await db.query('SELECT file_path FROM assets');
    for (const row of assetRows.values ?? []) {
      await this.removeAssetFile(String(row.file_path));
    }
    await db.executeSet([
      { statement: 'DELETE FROM projects', values: [] },
      { statement: 'DELETE FROM entries', values: [] },
      { statement: 'DELETE FROM relations', values: [] },
      { statement: 'DELETE FROM settings', values: [] },
      { statement: 'DELETE FROM assets', values: [] },
    ]);
  }
}
