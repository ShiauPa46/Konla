import { DexieBackupRepository } from './dexieBackupRepo';
import { DexieEntryRepository } from './dexieEntryRepo';
import { DexieProjectRepository } from './dexieProjectRepo';
import type { IBackupRepository, IEntryRepository, IProjectRepository } from './interfaces';

export const projectRepo: IProjectRepository = new DexieProjectRepository();
export const entryRepo: IEntryRepository = new DexieEntryRepository();
export const backupRepo: IBackupRepository = new DexieBackupRepository();

export * from './interfaces';
