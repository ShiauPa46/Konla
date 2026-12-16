import { db } from '@/db/konlaDb';
import { createId, nowIso } from '@/lib/utils';
import type { ConlangProject } from '@/types/lexicon';
import type { IProjectRepository, ProjectSummaryStats } from './interfaces';

export class DexieProjectRepository implements IProjectRepository {
  async listProjects(): Promise<ConlangProject[]> {
    const rows = await db.projects.toArray();
    return rows.sort((a, b) => b.lastOpenedAt.localeCompare(a.lastOpenedAt));
  }

  async getProjectById(id: string): Promise<ConlangProject | undefined> {
    return db.projects.get(id);
  }

  async createProject(
    input: Omit<ConlangProject, 'id' | 'createdAt' | 'updatedAt' | 'lastOpenedAt'>
  ): Promise<ConlangProject> {
    const ts = nowIso();
    const project: ConlangProject = {
      ...input,
      id: createId('proj'),
      createdAt: ts,
      updatedAt: ts,
      lastOpenedAt: ts,
    };
    await db.projects.add(project);
    return project;
  }

  async updateProject(
    id: string,
    patch: Partial<Omit<ConlangProject, 'id' | 'createdAt'>>
  ): Promise<ConlangProject> {
    const existing = await db.projects.get(id);
    if (!existing) {
      throw new Error(`项目不存在: ${id}`);
    }
    const updated: ConlangProject = {
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: nowIso(),
    };
    await db.projects.put(updated);
    return updated;
  }

  async touchLastOpened(id: string): Promise<void> {
    const existing = await db.projects.get(id);
    if (!existing) return;
    await db.projects.update(id, { lastOpenedAt: nowIso() });
  }

  async deleteProject(id: string): Promise<void> {
    await db.transaction('rw', db.projects, db.entries, db.relations, async () => {
      await db.relations.where('projectId').equals(id).delete();
      await db.entries.where('projectId').equals(id).delete();
      await db.projects.delete(id);
    });
  }

  async getProjectStats(projectId: string): Promise<ProjectSummaryStats> {
    const [entries, relationCount] = await Promise.all([
      db.entries.where('projectId').equals(projectId).toArray(),
      db.relations.where('projectId').equals(projectId).count(),
    ]);
    return {
      projectId,
      entryCount: entries.length,
      relationCount,
      completeCount: entries.filter((e) => e.status === 'complete').length,
    };
  }

  async listAllStats(): Promise<Record<string, ProjectSummaryStats>> {
    const [projects, entries, relations] = await Promise.all([
      db.projects.toArray(),
      db.entries.toArray(),
      db.relations.toArray(),
    ]);
    const stats: Record<string, ProjectSummaryStats> = {};
    for (const p of projects) {
      stats[p.id] = {
        projectId: p.id,
        entryCount: 0,
        relationCount: 0,
        completeCount: 0,
      };
    }
    for (const e of entries) {
      const target = stats[e.projectId];
      if (!target) continue;
      target.entryCount += 1;
      if (e.status === 'complete') target.completeCount += 1;
    }
    for (const r of relations) {
      const target = stats[r.projectId];
      if (!target) continue;
      target.relationCount += 1;
    }
    return stats;
  }
}
