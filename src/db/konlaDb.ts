import Dexie, { type Table } from 'dexie';
import type { ConlangProject, EntryRelation, LexiconEntry } from '@/types/lexicon';

export interface MetaRecord {
  key: string;
  value: string;
}

export class KonlaDatabase extends Dexie {
  projects!: Table<ConlangProject, string>;
  entries!: Table<LexiconEntry, string>;
  relations!: Table<EntryRelation, string>;
  meta!: Table<MetaRecord, string>;

  constructor() {
    super('konla-lexicon-db');

    this.version(1).stores({
      projects: 'id, code, updatedAt, lastOpenedAt',
      entries: 'id, projectId, headword, status, starred, updatedAt, createdAt, *posIds, *tagIds',
      relations: 'id, projectId, sourceEntryId, targetEntryId, relationTypeId',
      meta: 'key',
    });
  }
}

export const db = new KonlaDatabase();
