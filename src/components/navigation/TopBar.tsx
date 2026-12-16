import { Link } from 'react-router-dom';
import { Menu, Plus, Search } from 'lucide-react';
import { useActiveProject, useAppStore } from '@/stores/useAppStore';
import { MyosotisMotif } from '@/components/brand/MyosotisMotif';
import { Button } from '@/components/ui/Button';
import { Breadcrumbs, type BreadcrumbItem } from '@/components/ui/Overlays';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ProjectSwitcher } from './ProjectSwitcher';

export function TopBar({ breadcrumbs }: { breadcrumbs: BreadcrumbItem[] }) {
  const activeProject = useActiveProject();
  const setMobileDrawerOpen = useAppStore((s) => s.setMobileDrawerOpen);
  const setQuickJumpOpen = useAppStore((s) => s.setQuickJumpOpen);

  return (
    <header className="konla-sticky-bar sticky top-0 z-30">
      <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-5 lg:px-7">
        {/* Left: Mobile drawer button + brand / Desktop breadcrumbs */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="打开导航抽屉"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-divider bg-surface text-ink-secondary hover:bg-state-hover md:hidden shrink-0"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 md:hidden text-ink"
          >
            <MyosotisMotif variant="mark" className="h-5 w-5" />
            <span className="font-display text-sm font-medium">Konla</span>
          </Link>

          <Breadcrumbs items={breadcrumbs} className="hidden md:flex" />
        </div>

        {/* Right: Quick search, mobile project pill, New Entry CTA, Theme toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="md:hidden">
            <ProjectSwitcher compact />
          </div>

          <button
            type="button"
            onClick={() => setQuickJumpOpen(true)}
            aria-label="打开全局快速搜索 (Ctrl+K)"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-divider bg-surface px-2.5 sm:px-3 text-xs text-ink-muted hover:border-outline hover:text-ink transition-colors"
          >
            <Search className="h-3.5 w-3.5 text-primary-text shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline whitespace-nowrap">快速检索词条…</span>
            <kbd className="hidden sm:inline-block rounded-xs border border-divider bg-surface-subtle px-1.5 py-0.5 font-slab text-[10px]">
              Ctrl K
            </kbd>
          </button>

          {activeProject && (
            <Button
              asChild
              size="sm"
              className="hidden sm:inline-flex"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              <Link to="/lexicon/new">新建词条</Link>
            </Button>
          )}

          <ThemeToggle variant="compact" />
        </div>
      </div>
    </header>
  );
}
