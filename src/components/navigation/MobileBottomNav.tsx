import { Link, useLocation } from 'react-router-dom';
import { BookOpen, FolderKanban, Home, Plus, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const isActive = (to: string) =>
    to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);

  return (
    <nav
      aria-label="移动端底部导航"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-divider bg-surface-header backdrop-blur-md md:hidden"
      style={{
        paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom, 0px))',
      }}
    >
      <div className="grid grid-cols-5 items-center px-1 pt-1">
        <Link
          to="/"
          aria-current={isActive('/') ? 'page' : undefined}
          className={cn(
            'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] whitespace-nowrap transition-colors',
            isActive('/') ? 'text-primary-text font-medium' : 'text-ink-muted'
          )}
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>概览</span>
        </Link>

        <Link
          to="/lexicon"
          aria-current={pathname === '/lexicon' ? 'page' : undefined}
          className={cn(
            'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] whitespace-nowrap transition-colors',
            pathname === '/lexicon' ? 'text-primary-text font-medium' : 'text-ink-muted'
          )}
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>词典</span>
        </Link>

        <div className="flex justify-center">
          <Link
            to="/lexicon/new"
            aria-label="新建词条"
            className="inline-flex h-10 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-subtle hover:bg-primary-hover active:scale-95 transition-transform"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>

        <Link
          to="/projects"
          aria-current={isActive('/projects') ? 'page' : undefined}
          className={cn(
            'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] whitespace-nowrap transition-colors',
            isActive('/projects') ? 'text-primary-text font-medium' : 'text-ink-muted'
          )}
        >
          <FolderKanban className="h-4 w-4" aria-hidden="true" />
          <span>项目</span>
        </Link>

        <Link
          to="/settings"
          aria-current={isActive('/settings') ? 'page' : undefined}
          className={cn(
            'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] whitespace-nowrap transition-colors',
            isActive('/settings') ? 'text-primary-text font-medium' : 'text-ink-muted'
          )}
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
          <span>设置</span>
        </Link>
      </div>
    </nav>
  );
}
