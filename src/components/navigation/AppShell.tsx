import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useActiveProject, useAppStore } from '@/stores/useAppStore';
import { Drawer, type BreadcrumbItem } from '@/components/ui/Overlays';
import { SidebarNav } from './SidebarNav';
import { TopBar } from './TopBar';
import { MobileBottomNav } from './MobileBottomNav';
import { QuickJumpDialog } from './QuickJumpDialog';

export function AppShell({
  pageTitle,
  breadcrumbs,
  children,
}: {
  pageTitle: string;
  breadcrumbs: BreadcrumbItem[];
  children: ReactNode;
}) {
  const { pathname } = useLocation();
  const activeProject = useActiveProject();
  const mobileDrawerOpen = useAppStore((s) => s.mobileDrawerOpen);
  const setMobileDrawerOpen = useAppStore((s) => s.setMobileDrawerOpen);

  useEffect(() => {
    const projectSuffix = activeProject ? ` · ${activeProject.name}` : '';
    document.title = `${pageTitle}${projectSuffix} | Konla`;
  }, [pageTitle, activeProject]);

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [pathname, setMobileDrawerOpen]);

  return (
    <div className="flex min-h-dvh bg-background text-ink">
      <a
        href="#main-content"
        className="visually-hidden fixed left-3 top-3 z-[70] rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground shadow-overlay"
      >
        跳到主要内容
      </a>

      {/* Desktop & Tablet Navigation Rail / Sidebar */}
      <div className="hidden md:block shrink-0 sticky top-0 h-dvh">
        <SidebarNav />
      </div>

      {/* Mobile Navigation Drawer */}
      <Drawer
        open={mobileDrawerOpen}
        onOpenChange={setMobileDrawerOpen}
        side="left"
        title="Konla 导航"
        description="切换人工语言项目或工作区"
        className="w-[268px] p-0"
      >
        <div className="-mx-5 -my-4 h-full">
          <SidebarNav forceExpanded onNavigate={() => setMobileDrawerOpen(false)} />
        </div>
      </Drawer>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar breadcrumbs={breadcrumbs} />

        <main
          id="main-content"
          tabIndex={-1}
          key={pathname}
          className="konla-page-enter flex-1 px-3.5 py-5 pb-24 sm:px-6 md:pb-10 lg:px-8 focus:outline-none"
        >
          <div className="mx-auto w-full max-w-[1240px]">{children}</div>
        </main>
      </div>

      <MobileBottomNav />
      <QuickJumpDialog />
    </div>
  );
}
