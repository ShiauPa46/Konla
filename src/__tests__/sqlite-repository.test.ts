import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { SqliteLexiconRepository } from '@/repositories/sqlite-lexicon-repository';

// In-memory mock store for Capacitor SQLite & Filesystem
const tables: Record<string, Map<string, Record<string, unknown>>> = {
  projects: new Map(),
  entries: new Map(),
  relations: new Map(),
  settings: new Map(),
  assets: new Map(),
};
const files = new Map<string, string>();

const mockConn = {
  open: vi.fn(async () => {}),
  execute: vi.fn(async () => {}),
  run: vi.fn(async (sql: string, values: unknown[] = []) => {
    if (sql.includes('INTO projects')) {
      tables.projects!.set(String(values[0]), {
        id: values[0],
        code: values[1],
        updated_at: values[2],
        last_opened_at: values[3],
        data_json: values[4],
      });
    } else if (sql.includes('INTO entries')) {
      tables.entries!.set(String(values[0]), {
        id: values[0],
        project_id: values[1],
        headword: values[2],
        status: values[3],
        starred: values[4],
        updated_at: values[5],
        data_json: values[6],
      });
    } else if (sql.includes('INTO relations')) {
      tables.relations!.set(String(values[0]), {
        id: values[0],
        project_id: values[1],
        source_entry_id: values[2],
        target_entry_id: values[3],
        relation_type_id: values[4],
        data_json: values[5],
      });
    } else if (sql.includes('INTO settings')) {
      tables.settings!.set(String(values[0]), {
        key: values[0],
        value_json: values[1],
        updated_at: values[2],
      });
    } else if (sql.includes('INTO assets')) {
      tables.assets!.set(String(values[0]), {
        id: values[0],
        project_id: values[1],
        kind: values[2],
        name: values[3],
        mime_type: values[4],
        font_family: values[5],
        file_path: values[6],
        created_at: values[7],
        updated_at: values[8],
      });
    } else if (sql.startsWith('DELETE FROM relations WHERE id')) {
      tables.relations!.delete(String(values[0]));
    } else if (sql.startsWith('DELETE FROM settings WHERE key')) {
      tables.settings!.delete(String(values[0]));
    } else if (sql.startsWith('DELETE FROM assets WHERE id')) {
      tables.assets!.delete(String(values[0]));
    }
  }),
  executeSet: vi.fn(async (set: Array<{ statement: string; values: unknown[] }>) => {
    for (const item of set) {
      if (item.statement === 'DELETE FROM projects') tables.projects!.clear();
      else if (item.statement === 'DELETE FROM entries') tables.entries!.clear();
      else if (item.statement === 'DELETE FROM relations') tables.relations!.clear();
      else if (item.statement === 'DELETE FROM settings') tables.settings!.clear();
      else if (item.statement === 'DELETE FROM assets') tables.assets!.clear();
      else if (item.statement.includes('DELETE FROM projects WHERE id')) {
        tables.projects!.delete(String(item.values[0]));
      } else if (item.statement.includes('DELETE FROM entries WHERE project_id')) {
        for (const [k, v] of tables.entries!.entries()) {
          if (v.project_id === item.values[0]) tables.entries!.delete(k);
        }
      } else if (item.statement.includes('DELETE FROM relations WHERE project_id')) {
        for (const [k, v] of tables.relations!.entries()) {
          if (v.project_id === item.values[0]) tables.relations!.delete(k);
        }
      } else if (item.statement.includes('DELETE FROM assets WHERE project_id')) {
        for (const [k, v] of tables.assets!.entries()) {
          if (v.project_id === item.values[0]) tables.assets!.delete(k);
        }
      } else if (item.statement.includes('DELETE FROM entries WHERE id')) {
        tables.entries!.delete(String(item.values[0]));
      } else if (item.statement.includes('DELETE FROM relations WHERE source_entry_id')) {
        for (const [k, v] of tables.relations!.entries()) {
          if (v.source_entry_id === item.values[0] || v.target_entry_id === item.values[1]) {
            tables.relations!.delete(k);
          }
        }
      } else {
        await mockConn.run(item.statement, item.values);
      }
    }
  }),
  query: vi.fn(async (sql: string, values: unknown[] = []) => {
    if (sql.includes('FROM projects WHERE id')) {
      const row = tables.projects!.get(String(values[0]));
      return { values: row ? [row] : [] };
    }
    if (sql.includes('FROM projects')) {
      return { values: Array.from(tables.projects!.values()) };
    }
    if (sql.includes('COUNT(*)')) {
      const counts = new Map<string, number>();
      for (const row of tables.entries!.values()) {
        const pid = String(row.project_id);
        counts.set(pid, (counts.get(pid) ?? 0) + 1);
      }
      return {
        values: Array.from(counts.entries()).map(([project_id, cnt]) => ({ project_id, cnt })),
      };
    }
    if (sql.includes('FROM entries WHERE project_id')) {
      return {
        values: Array.from(tables.entries!.values()).filter((r) => r.project_id === values[0]),
      };
    }
    if (sql.includes('FROM entries WHERE id')) {
      const row = tables.entries!.get(String(values[0]));
      return { values: row ? [row] : [] };
    }
    if (sql.includes('FROM entries')) {
      return { values: Array.from(tables.entries!.values()) };
    }
    if (sql.includes('FROM relations WHERE project_id')) {
      return {
        values: Array.from(tables.relations!.values()).filter((r) => r.project_id === values[0]),
      };
    }
    if (sql.includes('FROM relations')) {
      return { values: Array.from(tables.relations!.values()) };
    }
    if (sql.includes('FROM settings WHERE key')) {
      const row = tables.settings!.get(String(values[0]));
      return { values: row ? [row] : [] };
    }
    if (sql.includes('FROM assets WHERE project_id = ? AND kind = ?')) {
      return {
        values: Array.from(tables.assets!.values()).filter(
          (r) => r.project_id === values[0] && r.kind === values[1]
        ),
      };
    }
    if (sql.includes('FROM assets WHERE project_id')) {
      return {
        values: Array.from(tables.assets!.values()).filter((r) => r.project_id === values[0]),
      };
    }
    if (sql.includes('FROM assets WHERE id')) {
      const row = tables.assets!.get(String(values[0]));
      return { values: row ? [row] : [] };
    }
    if (sql.includes('FROM assets')) {
      return { values: Array.from(tables.assets!.values()) };
    }
    return { values: [] };
  }),
};

vi.mock('@capacitor-community/sqlite', () => ({
  CapacitorSQLite: {},
  SQLiteConnection: class {
    async checkConnectionsConsistency() {
      return { result: false };
    }
    async isConnection() {
      return { result: false };
    }
    async retrieveConnection() {
      return mockConn;
    }
    async createConnection() {
      return mockConn;
    }
  },
}));

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Data: 'DATA', Cache: 'CACHE', Documents: 'DOCUMENTS' },
  Filesystem: {
    writeFile: vi.fn(async ({ path, data }: { path: string; data: string }) => {
      files.set(path, data);
      return { uri: `file://${path}` };
    }),
    readFile: vi.fn(async ({ path }: { path: string }) => {
      const data = files.get(path);
      if (data === undefined) throw new Error('missing file');
      return { data };
    }),
    deleteFile: vi.fn(async ({ path }: { path: string }) => {
      files.delete(path);
    }),
  },
}));

describe('SqliteLexiconRepository', () => {
  beforeEach(() => {
    Object.values(tables).forEach((m) => m.clear());
    files.clear();
  });

  it('imports, queries, cascade-deletes entries/projects, and persists assets in native files', async () => {
    const repo = new SqliteLexiconRepository('test-konla');
    expect(repo.driverName).toBe('capacitor-sqlite');

    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    const projects = await repo.listProjects();
    expect(projects).toHaveLength(2);
    expect(await repo.countEntriesByProject()).toEqual({
      proj_narvean: 15,
      proj_tarkha: 4,
    });

    const bytes = new Uint8Array([1, 2, 3, 4]);
    await repo.saveAsset({
      id: 'asset_1',
      projectId: 'proj_narvean',
      kind: 'image',
      name: 'flower.png',
      mimeType: 'image/png',
      data: bytes.buffer,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const assets = await repo.listAssets('proj_narvean', 'image');
    expect(assets).toHaveLength(1);
    expect(new Uint8Array(assets[0]!.data as ArrayBuffer)).toEqual(bytes);
    expect(files.size).toBe(1);

    await repo.deleteEntry('ent_nrv_lumen');
    expect(await repo.getEntry('ent_nrv_lumen')).toBeUndefined();
    const rels = await repo.listRelations('proj_narvean');
    expect(rels.some((r) => r.sourceEntryId === 'ent_nrv_lumen' || r.targetEntryId === 'ent_nrv_lumen')).toBe(false);

    await repo.deleteProject('proj_narvean');
    expect(files.size).toBe(0);
    expect(await repo.listProjects()).toHaveLength(1);
  });
});
