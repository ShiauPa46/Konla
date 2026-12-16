import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  FolderKanban,
  Home,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { MyosotisMotif } from '@/components/brand/MyosotisMotif';
import { Tooltip } from '@/components/ui/Overlays';
import { ProjectSwitcher } from './ProjectSwitcher';

export const PRIMARY_NAV_ITEMS = [
  { to: '/', label: '首页概览', shortLabel: '概览', icon: Home },
  { to: '/lexicon', label: '词典工作台', shortLabel: '词典', icon: BookOpen },
  { to: '/projects', label: '项目管理', shortLabel: '项目', icon: FolderKanban },
  { to: '/settings', label: '项目设置', shortLabel: '设置', icon: Settings },
];

function useIsTabletViewport(): boolean {
  const [isTablet, setIsTablet] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerWidth < 1024 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');
    const update = () => setIsTablet(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  return isTablet;
}

export function SidebarNav({
  forceExpanded = false,
  onNavigate,
}: {
  forceExpanded?: boolean;
  onNavigate?: () => void;
}) {
  const { pathname } = useLocation();
  const desktopCollapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useAppStore((s) => s.toggleSidebarCollapsed);
  const isTablet = useIsTabletViewport();
  const [tabletExpanded, setTabletExpanded] = useState(false);

  // Material 3 Expressive adaptive choreography:
  // Tablet (768-1023px) defaults to a compact 72px Navigation Rail; Desktop (>=1024px) defaults to 244px Sidebar.
  const isCollapsed = forceExpanded
    ? false
    : isTablet
      ? !tabletExpanded
      : desktopCollapsed;

  const handleToggleCollapse = () => {
    if (isTablet) {
      setTabletExpanded((prev) => !prev);
    } else {
      toggleSidebarCollapsed();
    }
  };

  const isItemActive = (to: string) => {
    if (to === '/') return pathname === '/';
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  return (
    <aside
      aria-label="主侧边导航"
      className={cn(
        'flex h-full flex-col border-r border-divider bg-surface transition-[width] duration-base ease-spatial',
        isCollapsed ? 'w-[72px]' : 'w-[244px]'
      )}
    >
      {/* Brand header */}
      <div
        className={cn(
          'flex h-14 items-center border-b border-divider px-3.5',
          isCollapsed ? 'justify-center' : 'justify-between'
        )}
      >
        <Link
          to="/"
          onClick={onNavigate}
          className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 text-ink hover:text-primary-text transition-colors"
        >
          <MyosotisMotif variant="mark" className="h-6 w-6" />
          {!isCollapsed && (
            <div className="flex flex-col leading-none">
              <span className="font-display text-base font-medium tracking-tight">Konla</span>
              <span className="text-[10px] text-ink-muted mt-0.5">词典工作台</span>
            </div>
          )}
        </Link>

        {!forceExpanded && !isCollapsed && (
          <Tooltip content="收起导航栏">
            <button
              type="button"
              onClick={handleToggleCollapse}
              aria-label="收起导航栏"
              className="rounded-md p-1.5 text-ink-muted hover:bg-state-hover hover:text-ink transition-colors"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* Project Switcher */}
      <div className={cn('border-b border-divider-subtle p-3', isCollapsed && 'px-2 flex justify-center')}>
        <ProjectSwitcher compact={isCollapsed} className={isCollapsed ? 'w-12 justify-center px-1' : undefined} />
      </div>

      {/* Primary Navigation */}
      <nav aria-label="核心工作区" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {PRIMARY_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.to);
          const linkNode = (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm whitespace-nowrap transition-all duration-fast ease-effects',
                active
                  ? 'bg-state-selected text-ink font-medium before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-primary'
                  : 'text-ink-secondary hover:bg-state-hover hover:text-ink',
                isCollapsed && 'justify-center px-2 flex-col gap-1 py-2'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0 transition-transform duration-fast',
                  active ? 'text-primary-text' : 'text-ink-muted group-hover:text-ink'
                )}
                aria-hidden="true"
              />
              <span className={cn(isCollapsed ? 'text-[10px] leading-none' : 'truncate')}>
                {isCollapsed ? item.shortLabel : item.label}
              </span>
            </Link>
          );

          return isCollapsed ? (
            <Tooltip key={item.to} content={item.label}>
              {linkNode}
            </Tooltip>
          ) : (
            linkNode
          );
        })}
      </nav>

      {/* Bottom utilities */}
      <div className="border-t border-divider p-2.5 space-y-1">
        <Link
          to="/design-system"
          onClick={onNavigate}
          aria-current={pathname === '/design-system' ? 'page' : undefined}
          className={cn(
            'flex items-center gap-3 rounded-md px-3 py-2 text-xs whitespace-nowrap text-ink-muted hover:bg-state-hover hover:text-ink transition-colors',
            isCollapsed && 'justify-center px-2'
          )}
        >
          <Palette className="h-4 w-4 shrink-0 text-primary-text" aria-hidden="true" />
          {!isCollapsed && <span>设计系统预览</span>}
        </Link>

        {!forceExpanded && isCollapsed && (
          <button
            type="button"
            onClick={handleToggleCollapse}
            aria-label="展开导航栏"
            className="flex w-full items-center justify-center rounded-md py-2 text-ink-muted hover:bg-state-hover hover:text-ink transition-colors"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </aside>
  );
}
