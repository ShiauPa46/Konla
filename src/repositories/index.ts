import { DexieLexiconRepository } from './dexie-lexicon-repository';
import type { LexiconRepository } from './lexicon-repository';
import { InMemoryLexiconRepository } from './memory-lexicon-repository';

export * from './lexicon-repository';
export { DexieLexiconRepository } from './dexie-lexicon-repository';
export { InMemoryLexiconRepository } from './memory-lexicon-repository';

let activeRepository: LexiconRepository | null = null;

/**
 * 获取当前应用层全局 LexiconRepository 实例。
 * 浏览器环境默认使用 Dexie IndexedDB；无 IndexedDB 环境自动回退为内存仓储。
 */
export function getLexiconRepository(): LexiconRepository {
  if (!activeRepository) {
    activeRepository =
      typeof indexedDB !== 'undefined'
        ? new DexieLexiconRepository()
        : new InMemoryLexiconRepository();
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
