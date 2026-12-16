import { db } from '@/db/konlaDb';
import { compareUnicodeStrings, createId, getHeadwordInitial, nowIso } from '@/lib/utils';
import type {
  ConlangProject,
  EntryRelation,
  LexiconEntry,
  ResolvedEntryRelation,
} from '@/types/lexicon';
import type { EntryQueryOptions, IEntryRepository } from './interfaces';

function normSearch(value: string): string {
  return value.normalize('NFC').toLowerCase();
}

function matchesSearch(entry: LexiconEntry, queryText: string): boolean {
  const q = normSearch(queryText.trim());
  if (!q) return true;

  if (normSearch(entry.headword).includes(q)) return true;
  if (normSearch(entry.ipa).includes(q)) return true;
  if (normSearch(entry.etymologyNote).includes(q)) return true;

  for (const form of entry.forms) {
    if (normSearch(form.form).includes(q)) return true;
    if (form.ipa && normSearch(form.ipa).includes(q)) return true;
  }

  for (const sense of entry.senses) {
    for (const val of Object.values(sense.glosses)) {
      if (normSearch(val).includes(q)) return true;
    }
    if (sense.definitionNotes && normSearch(sense.definitionNotes).includes(q)) return true;
    if (sense.semanticDomain && normSearch(sense.semanticDomain).includes(q)) return true;
    for (const ex of sense.examples) {
      if (normSearch(ex.text).includes(q)) return true;
      for (const tr of Object.values(ex.translations)) {
        if (normSearch(tr).includes(q)) return true;
      }
    }
  }

  for (const val of Object.values(entry.customFieldValues)) {
    if (typeof val === 'string' && normSearch(val).includes(q)) return true;
    if (Array.isArray(val) && val.some((v) => normSearch(v).includes(q))) return true;
  }

  return false;
}

export class DexieEntryRepository implements IEntryRepository {
  async listEntries(projectId: string, query?: EntryQueryOptions): Promise<LexiconEntry[]> {
    let entries = await db.entries.where('projectId').equals(projectId).toArray();

    if (query?.hasRelationsOnly) {
      const rels = await db.relations.where('projectId').equals(projectId).toArray();
      const relatedIds = new Set<string>();
      for (const r of rels) {
        relatedIds.add(r.sourceEntryId);
        relatedIds.add(r.targetEntryId);
      }
      entries = entries.filter((e) => relatedIds.has(e.id));
    }

    if (query?.search) {
      entries = entries.filter((e) => matchesSearch(e, query.search!));
    }
    if (query?.posIds && query.posIds.length > 0) {
      entries = entries.filter((e) => query.posIds!.some((pid) => e.posIds.includes(pid)));
    }
    if (query?.tagIds && query.tagIds.length > 0) {
      entries = entries.filter((e) => query.tagIds!.some((tid) => e.tagIds.includes(tid)));
    }
    if (query?.status && query.status !== 'all') {
      entries = entries.filter((e) => e.status === query.status);
    }
    if (query?.starredOnly) {
      entries = entries.filter((e) => e.starred);
    }
    if (query?.initialLetter) {
      entries = entries.filter((e) => getHeadwordInitial(e.headword) === query.initialLetter);
    }

    const sortBy = query?.sortBy ?? 'headword';
    const sortDir = query?.sortDir ?? 'asc';
    const factor = sortDir === 'asc' ? 1 : -1;

    entries.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'headword') {
        cmp = compareUnicodeStrings(a.headword, b.headword);
      } else if (sortBy === 'updatedAt') {
        cmp = a.updatedAt.localeCompare(b.updatedAt);
      } else if (sortBy === 'createdAt') {
        cmp = a.createdAt.localeCompare(b.createdAt);
      } else if (sortBy === 'pos') {
        cmp = compareUnicodeStrings(a.posIds[0] ?? '', b.posIds[0] ?? '');
      }
      if (cmp === 0) {
        cmp = compareUnicodeStrings(a.headword, b.headword);
      }
      return cmp * factor;
    });

    return entries;
  }

  async listRecentEntries(limit = 6, projectId?: string): Promise<LexiconEntry[]> {
    const all = projectId
      ? await db.entries.where('projectId').equals(projectId).toArray()
      : await db.entries.toArray();
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, limit);
  }

  async getEntryById(id: string): Promise<LexiconEntry | undefined> {
    return db.entries.get(id);
  }

  async createEntry(
    input: Omit<LexiconEntry, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<LexiconEntry> {
    const ts = nowIso();
    const entry: LexiconEntry = {
      ...input,
      headword: input.headword.normalize('NFC'),
      ipa: input.ipa.normalize('NFC'),
      forms: input.forms.map((f) => ({
        ...f,
        form: f.form.normalize('NFC'),
        ipa: f.ipa ? f.ipa.normalize('NFC') : f.ipa,
      })),
      id: createId('ent'),
      createdAt: ts,
      updatedAt: ts,
    };
    await db.entries.add(entry);
    return entry;
  }

  async updateEntry(
    id: string,
    patch: Partial<Omit<LexiconEntry, 'id' | 'projectId' | 'createdAt'>>
  ): Promise<LexiconEntry> {
    const existing = await db.entries.get(id);
    if (!existing) {
      throw new Error(`词条不存在: ${id}`);
    }
    const nextForms = (patch.forms ?? existing.forms).map((f) => ({
      ...f,
      form: f.form.normalize('NFC'),
      ipa: f.ipa ? f.ipa.normalize('NFC') : f.ipa,
    }));
    const updated: LexiconEntry = {
      ...existing,
      ...patch,
      headword: (patch.headword ?? existing.headword).normalize('NFC'),
      ipa: (patch.ipa ?? existing.ipa).normalize('NFC'),
      forms: nextForms,
      id: existing.id,
      projectId: existing.projectId,
      createdAt: existing.createdAt,
      updatedAt: nowIso(),
    };
    await db.entries.put(updated);
    return updated;
  }

  async deleteEntry(id: string): Promise<void> {
    await db.transaction('rw', db.entries, db.relations, async () => {
      await db.relations.where('sourceEntryId').equals(id).delete();
      await db.relations.where('targetEntryId').equals(id).delete();
      await db.entries.delete(id);
    });
  }

  async bulkDeleteEntries(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await db.transaction('rw', db.entries, db.relations, async () => {
      for (const id of ids) {
        await db.relations.where('sourceEntryId').equals(id).delete();
        await db.relations.where('targetEntryId').equals(id).delete();
      }
      await db.entries.bulkDelete(ids);
    });
  }

  async bulkUpdateEntries(
    ids: string[],
    updater: (entry: LexiconEntry) => Partial<LexiconEntry>
  ): Promise<void> {
    if (ids.length === 0) return;
    await db.transaction('rw', db.entries, async () => {
      const items = await db.entries.bulkGet(ids);
      const ts = nowIso();
      const updatedList: LexiconEntry[] = [];
      for (const item of items) {
        if (!item) continue;
        const patch = updater(item);
        updatedList.push({
          ...item,
          ...patch,
          id: item.id,
          projectId: item.projectId,
          createdAt: item.createdAt,
          updatedAt: ts,
        });
      }
      if (updatedList.length > 0) {
        await db.entries.bulkPut(updatedList);
      }
    });
  }

  async listResolvedRelations(
    entryId: string,
    project: ConlangProject
  ): Promise<ResolvedEntryRelation[]> {
    const [outgoing, incoming] = await Promise.all([
      db.relations.where('sourceEntryId').equals(entryId).toArray(),
      db.relations.where('targetEntryId').equals(entryId).toArray(),
    ]);

    const otherIds = new Set<string>();
    for (const r of outgoing) otherIds.add(r.targetEntryId);
    for (const r of incoming) otherIds.add(r.sourceEntryId);

    const others = await db.entries.bulkGet(Array.from(otherIds));
    const entryMap = new Map<string, LexiconEntry>();
    for (const e of others) {
      if (e) entryMap.set(e.id, e);
    }

    const result: ResolvedEntryRelation[] = [];

    for (const r of outgoing) {
      const otherEntry = entryMap.get(r.targetEntryId);
      if (!otherEntry) continue;
      const relationType = project.relationTypes.find((rt) => rt.id === r.relationTypeId);
      result.push({
        relation: r,
        relationType,
        direction: 'outgoing',
        displayLabel: relationType?.name ?? '关联',
        otherEntry,
      });
    }

    for (const r of incoming) {
      const otherEntry = entryMap.get(r.sourceEntryId);
      if (!otherEntry) continue;
      const relationType = project.relationTypes.find((rt) => rt.id === r.relationTypeId);
      result.push({
        relation: r,
        relationType,
        direction: 'incoming',
        displayLabel: relationType?.isSymmetric
          ? relationType.name
          : relationType?.inverseName ?? '被关联',
        otherEntry,
      });
    }

    return result;
  }

  async addRelation(input: Omit<EntryRelation, 'id' | 'createdAt'>): Promise<EntryRelation> {
    if (input.sourceEntryId === input.targetEntryId) {
      throw new Error('不能将词条与自身建立关联');
    }
    const existing = await db.relations
      .where('sourceEntryId')
      .equals(input.sourceEntryId)
      .filter(
        (r) =>
          r.targetEntryId === input.targetEntryId && r.relationTypeId === input.relationTypeId
      )
      .first();
    if (existing) return existing;

    const relation: EntryRelation = {
      ...input,
      id: createId('rel'),
      createdAt: nowIso(),
    };
    await db.relations.add(relation);
    return relation;
  }

  async removeRelation(relationId: string): Promise<void> {
    await db.relations.delete(relationId);
  }

  async countAllEntries(): Promise<number> {
    return db.entries.count();
  }

  async countAllRelations(): Promise<number> {
    return db.relations.count();
  }
}
