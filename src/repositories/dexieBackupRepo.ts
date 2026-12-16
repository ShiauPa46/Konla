import { db } from '@/db/konlaDb';
import { createSeedData } from '@/db/seedData';
import { nowIso } from '@/lib/utils';
import { KonlaBackupSchema, type KonlaBackup } from '@/types/lexicon';
import type { IBackupRepository } from './interfaces';

const INIT_FLAG_KEY = 'initialized_v1';

export class DexieBackupRepository implements IBackupRepository {
  async ensureSeeded(): Promise<boolean> {
    const flag = await db.meta.get(INIT_FLAG_KEY);
    if (flag?.value === 'true') {
      return false;
    }

    const existingCount = await db.projects.count();
    if (existingCount > 0) {
      await db.meta.put({ key: INIT_FLAG_KEY, value: 'true' });
      return false;
    }

    const seed = createSeedData();
    await db.transaction('rw', db.projects, db.entries, db.relations, db.meta, async () => {
      await db.projects.bulkPut(seed.projects);
      await db.entries.bulkPut(seed.entries);
      await db.relations.bulkPut(seed.relations);
      await db.meta.put({ key: INIT_FLAG_KEY, value: 'true' });
    });
    return true;
  }

  async resetDemoProjects(): Promise<void> {
    const seed = createSeedData();
    await db.transaction('rw', db.projects, db.entries, db.relations, db.meta, async () => {
      await db.projects.bulkPut(seed.projects);
      await db.entries.bulkPut(seed.entries);
      await db.relations.bulkPut(seed.relations);
      await db.meta.put({ key: INIT_FLAG_KEY, value: 'true' });
    });
  }

  async exportAll(): Promise<KonlaBackup> {
    const [projects, entries, relations] = await Promise.all([
      db.projects.toArray(),
      db.entries.toArray(),
      db.relations.toArray(),
    ]);

    return {
      schemaVersion: 1,
      exportedAt: nowIso(),
      app: 'Konla',
      projects,
      entries,
      relations,
    };
  }

  async exportProject(projectId: string): Promise<KonlaBackup> {
    const project = await db.projects.get(projectId);
    if (!project) {
      throw new Error(`项目不存在: ${projectId}`);
    }
    const [entries, relations] = await Promise.all([
      db.entries.where('projectId').equals(projectId).toArray(),
      db.relations.where('projectId').equals(projectId).toArray(),
    ]);

    return {
      schemaVersion: 1,
      exportedAt: nowIso(),
      app: 'Konla',
      projects: [project],
      entries,
      relations,
    };
  }

  async importBackup(
    rawJson: unknown,
    mode: 'merge' | 'replace'
  ): Promise<{
    projectsImported: number;
    entriesImported: number;
    relationsImported: number;
  }> {
    const parsed = KonlaBackupSchema.parse(rawJson);

    await db.transaction('rw', db.projects, db.entries, db.relations, db.meta, async () => {
      if (mode === 'replace') {
        await db.relations.clear();
        await db.entries.clear();
        await db.projects.clear();
      }
      if (parsed.projects.length > 0) {
        await db.projects.bulkPut(parsed.projects);
      }
      if (parsed.entries.length > 0) {
        await db.entries.bulkPut(parsed.entries);
      }
      if (parsed.relations.length > 0) {
        await db.relations.bulkPut(parsed.relations);
      }
      await db.meta.put({ key: INIT_FLAG_KEY, value: 'true' });
    });

    return {
      projectsImported: parsed.projects.length,
      entriesImported: parsed.entries.length,
      relationsImported: parsed.relations.length,
    };
  }
}
