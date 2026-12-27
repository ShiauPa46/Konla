import { isCapacitorNative } from '@/platform/env';
import { DexieLexiconRepository } from './dexie-lexicon-repository';
import type { LexiconRepository } from './lexicon-repository';
import { InMemoryLexiconRepository } from './memory-lexicon-repository';
import { SqliteLexiconRepository } from './sqlite-lexicon-repository';

export * from './lexicon-repository';
export { DexieLexiconRepository } from './dexie-lexicon-repository';
export { InMemoryLexiconRepository } from './memory-lexicon-repository';
export { SqliteLexiconRepository } from './sqlite-lexicon-repository';

let activeRepository: LexiconRepository | null = null;

/**
 * 获取当前应用层全局 LexiconRepository 实例。
 * - Capacitor 原生端：SqliteLexiconRepository（独立 konla.db）
 * - Web / PWA：DexieLexiconRepository（IndexedDB）
 * - Node / 测试：InMemoryLexiconRepository
 */
export function getLexiconRepository(): LexiconRepository {
  if (!activeRepository) {
    if (isCapacitorNative()) {
      activeRepository = new SqliteLexiconRepository();
    } else if (typeof indexedDB !== 'undefined') {
      activeRepository = new DexieLexiconRepository();
    } else {
      activeRepository = new InMemoryLexiconRepository();
    }
  }
  return activeRepository;
}

/**
 * 在测试或定制适配器（如未来云同步 / Tauri 原生仓储）中注入仓储实现。
 */
export function setLexiconRepository(repo: LexiconRepository): void {
  activeRepository = repo;
}

/**
 * 重置单例仓储实例（主要用于单元测试隔离）。
 */
export function resetLexiconRepository(): void {
  activeRepository = null;
}
