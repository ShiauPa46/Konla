import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, FolderKanban, Home, Palette, Plus, Search, Settings } from 'lucide-react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { entryRepo } from '@/repositories';
import { useActiveProject, useAppStore } from '@/stores/useAppStore';
import type { LexiconEntry } from '@/types/lexicon';

export function QuickJumpDialog() {
  const open = useAppStore((s) => s.quickJumpOpen);
  const setOpen = useAppStore((s) => s.setQuickJumpOpen);
  const activeProject = useActiveProject();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LexiconEntry[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useAppStore.getState().quickJumpOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen]);

  useEffect(() => {
    if (!open || !activeProject) {
      setResults([]);
      return;
    }
    let cancelled = false;
    entryRepo
      .listEntries(activeProject.id, {
        search: query,
        sortBy: query ? 'headword' : 'updatedAt',
        sortDir: query ? 'asc' : 'desc',
      })
      .then((list) => {
        if (!cancelled) setResults(list.slice(0, 8));
      });
    return () => {
      cancelled = true;
    };
  }, [open, query, activeProject]);

  const go = (to: string) => {
    setOpen(false);
    setQuery('');
    navigate(to);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          aria-label="全局快速检索与导航"
          className="fixed left-1/2 top-[12vh] z-50 w-[min(94vw,560px)] -translate-x-1/2 overflow-hidden rounded-lg border border-divider bg-[var(--color-surface-overlay)] text-ink shadow-overlay focus:outline-none"
        >
          <DialogPrimitive.Title className="sr-only">全局快速检索</DialogPrimitive.Title>
          <div className="flex items-center gap-2.5 border-b border-divider px-4 py-3">
            <Search className="h-4 w-4 text-primary-text shrink-0" aria-hidden="true" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                activeProject
                  ? `在「${activeProject.name}」中搜索词头、IPA、释义，或跳转页面…`
                  : '搜索或跳转页面…'
              }
              className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <kbd className="hidden sm:inline-block rounded-xs border border-divider bg-surface-subtle px-1.5 py-0.5 font-slab text-[11px] text-ink-muted">
              Esc
            </kbd>
          </div>

          <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
            {activeProject && (
              <div>
                <p className="px-2.5 py-1 text-[11px] font-medium text-ink-muted">
                  {query ? `「${activeProject.name}」匹配词条` : `「${activeProject.name}」最近词条`}
                </p>
                {results.length === 0 ? (
                  <p className="px-2.5 py-2 text-xs text-ink-muted">未找到匹配的词条。</p>
                ) : (
                  <ul className="space-y-0.5 list-none m-0 p-0">
                    {results.map((entry) => {
                      const gloss =
                        Object.values(entry.senses[0]?.glosses ?? {}).find(Boolean) ?? '（暂无释义）';
                      return (
                        <li key={entry.id}>
                          <button
                            type="button"
                            onClick={() => go(`/lexicon/${entry.id}`)}
                            className="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left hover:bg-state-hover transition-colors"
                          >
                            <div className="min-w-0">
                              <span className="font-display text-sm font-medium text-ink">
                                {entry.headword}
                              </span>
                              {entry.ipa && (
                                <span className="ml-2 font-phonetic text-xs text-primary-text">
                                  /{entry.ipa}/
                                </span>
                              )}
                              <p className="text-xs text-ink-muted truncate">{gloss}</p>
                            </div>
                            <span className="text-[11px] text-ink-muted shrink-0">编辑 →</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            <div className="border-t border-divider-subtle pt-2">
              <p className="px-2.5 py-1 text-[11px] font-medium text-ink-muted">页面与快捷动作</p>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { to: '/lexicon/new', label: '新建词条', icon: Plus },
                  { to: '/', label: '首页概览', icon: Home },
                  { to: '/lexicon', label: '词典工作台', icon: BookOpen },
                  { to: '/projects', label: '项目管理', icon: FolderKanban },
                  { to: '/settings', label: '项目设置', icon: Settings },
                  { to: '/design-system', label: '设计系统', icon: Palette },
                ].map((nav) => {
                  const Icon = nav.icon;
                  return (
                    <button
                      key={nav.to}
                      type="button"
                      onClick={() => go(nav.to)}
                      className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs text-ink-secondary hover:bg-state-hover hover:text-ink transition-colors text-left"
                    >
                      <Icon className="h-3.5 w-3.5 text-primary-text shrink-0" aria-hidden="true" />
                      <span>{nav.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
