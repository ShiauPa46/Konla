import {
  BookMarked,
  Check,
  ChevronsUpDown,
  Download,
  FolderKanban,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { KonlaLogo } from '@/components/brand/KonlaLogo';
import { ChristmasMenuButton, ChristmasSnowOverlay } from '@/components/seasonal/ChristmasSeasonalMenu';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { Select } from '@/components/ui/Select';
import { AlertBanner } from '@/components/ui/StatusFeedback';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { useIsMobilePhoneUA } from '@/lib/device';
import { usePwaInstall } from '@/lib/pwa-install';
import { GITHUB_LATEST_RELEASE_URL, usePwaUpdateStore } from '@/lib/pwa-update';
import {
  bindNativeBackButtonListener,
  isCapacitorNative,
  minimizeOrExitNativeApp,
  registerBackHandler,
} from '@/platform';
import { useUiStore } from '@/stores/ui-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

const SIDEBAR_STORAGE_KEY = 'konla-sidebar-collapsed';

function readInitialSidebarCollapsed(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { messages } = useI18n();
  const mobileDetailOpen = useUiStore((state) => state.mobileDetailOpen);
  const toastMessage = useUiStore((state) => state.toastMessage);
  const showToast = useUiStore((state) => state.showToast);
  const lastRootBackAtRef = useRef(0);
  const {
    needRefresh,
    latestVersion,
    init: initPwaUpdate,
    applyUpdate,
    dismissUpdate,
  } = usePwaUpdateStore();
  const {
    initialized,
    loading,
    error,
    projects,
    activeProjectId,
    entryCountsByProject,
    bootstrap,
    selectProject,
    clearError,
  } = useWorkspaceStore();

  const isPhoneUA = useIsMobilePhoneUA();
  const {
    isInstalled,
    canPromptInstall,
    isIosSafari,
    isAndroidBrowser,
    dismissed,
    promptInstall,
    dismissBanner,
  } = usePwaInstall();

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(readInitialSidebarCollapsed);
  const [projectPopoverOpen, setProjectPopoverOpen] = useState(false);

  useEffect(() => {
    if (!initialized && !loading) {
      void bootstrap();
    }
  }, [bootstrap, initialized, loading]);

  useEffect(() => {
    initPwaUpdate();
  }, [initPwaUpdate]);

  useEffect(() => bindNativeBackButtonListener(), []);

  useEffect(() => {
    const unregisterTab = registerBackHandler(10, () => {
      if (location.pathname !== '/') {
        navigate('/', { replace: true });
        return true;
      }
      return false;
    });
    const unregisterExit = registerBackHandler(0, () => {
      if (location.pathname !== '/') return false;
      const now = Date.now();
      if (now - lastRootBackAtRef.current < 2000) {
        void minimizeOrExitNativeApp();
        return true;
      }
      lastRootBackAtRef.current = now;
      showToast(messages.shell.doubleBackExitHint, 2000);
      return true;
    });
    return () => {
      unregisterTab();
      unregisterExit();
    };
  }, [location.pathname, messages.shell.doubleBackExitHint, navigate, showToast]);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors in restricted environments
      }
      return next;
    });
  };

  const desktopNavItems = [
    { to: '/', label: messages.nav.dashboard, icon: LayoutDashboard, end: true },
    { to: '/projects', label: messages.nav.projects, icon: FolderKanban },
    { to: '/lexicon', label: messages.nav.lexicon, icon: BookMarked },
    { to: '/project-settings', label: messages.nav.projectSettings, icon: SlidersHorizontal },
    { to: '/settings', label: messages.nav.settings, icon: Settings },
  ];

  const mobileTabItems = [
    { to: '/', label: messages.nav.dashboard, icon: LayoutDashboard, end: true },
    { to: '/projects', label: messages.nav.projectsMobile, icon: FolderKanban },
    { to: '/lexicon', label: messages.nav.lexiconMobile, icon: BookMarked },
    { to: '/settings', label: messages.nav.settingsMobile, icon: Settings },
  ];

  const activeProject = projects.find((project) => project.id === activeProjectId) ?? null;
  const isNative = isCapacitorNative();
  const showAndroidApkBanner = !isNative && isAndroidBrowser && !dismissed;
  const showInstallBanner =
    !isNative &&
    !showAndroidApkBanner &&
    !isInstalled &&
    !dismissed &&
    (canPromptInstall || isIosSafari);

  const projectOptions = projects.map((project) => ({
    value: project.id,
    label: project.name,
    hint: `${project.code.toUpperCase()} · ${entryCountsByProject[project.id] ?? 0}`,
  }));

  return (
    <div
      className={cn(
        'app-shell-viewport relative flex flex-col overflow-hidden bg-[var(--surface-page)] text-ink',
        isPhoneUA && 'pt-[env(safe-area-inset-top)]'
      )}
    >
      <ChristmasSnowOverlay />

      <a
        href="#main-content"
        className="visually-hidden focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[var(--radius-sm)] focus:bg-[var(--color-primary)] focus:px-3 focus:py-1.5 focus:text-[0.8125rem] focus:font-medium focus:text-white"
      >
        {messages.nav.skipToMain}
      </a>

      {/* Tablet / Mobile Header Bar (hidden on desktop and phone UA) */}
      {!isPhoneUA ? (
        <header className="relative z-20 flex h-13 shrink-0 items-center justify-between gap-2.5 border-b border-[var(--line-hairline)] bg-[var(--surface-header)] px-4 backdrop-blur-md md:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              className="shrink-0 rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
            >
              <KonlaLogo variant="spine-cyme" size={24} subtitle="Conlang Studio" />
            </Link>

            {projects.length > 0 ? (
              <div className="hidden items-center sm:flex">
                <span className="mr-2.5 h-4 w-px bg-[var(--line-hairline)]" aria-hidden="true" />
                <Select
                  ariaLabel={messages.shell.switchProjectAria}
                  placeholder={messages.shell.switchProjectAria}
                  value={activeProjectId ?? ''}
                  onValueChange={(nextId) => {
                    if (nextId && nextId !== activeProjectId) {
                      void selectProject(nextId);
                    }
                  }}
                  options={projectOptions}
                  className="h-8 min-h-8 w-44 text-[0.8125rem]"
                />
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <ChristmasMenuButton />
            <ThemeSwitcher variant="icon" />
          </div>
        </header>
      ) : null}

      {/* Main Split Shell: Full-height Desktop Sidebar + Main Viewport */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          aria-label={messages.nav.desktopSidebarAria}
          className={cn(
            'hidden shrink-0 flex-col border-r border-[var(--line-hairline)] bg-[var(--surface-subtle)]/70 transition-[width] duration-[var(--duration-base)] ease-[var(--ease-expressive)] md:flex',
            sidebarCollapsed ? 'w-[72px]' : 'w-64'
          )}
        >
          {/* Sidebar Brand Header */}
          <div
            className={cn(
              'flex shrink-0 items-center border-b border-[var(--line-hairline)]',
              sidebarCollapsed ? 'justify-center px-2 py-3.5' : 'justify-between gap-2 px-4 py-3.5'
            )}
          >
            {!sidebarCollapsed ? (
              <Link
                to="/"
                className="min-w-0 rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
              >
                <KonlaLogo
                  variant="spine-cyme"
                  size={28}
                  layout="stacked"
                  subtitle="Conlang Studio"
                />
              </Link>
            ) : (
              <Link
                to="/"
                title="Konla · Conlang Studio"
                className="rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
              >
                <KonlaLogo variant="spine-cyme" size={26} showWordmark={false} />
              </Link>
            )}

            {!sidebarCollapsed ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={toggleSidebar}
                aria-label={messages.nav.collapseSidebar}
                title={messages.nav.collapseSidebar}
                className="size-8 shrink-0 rounded-[var(--radius-sm)]"
              >
                <PanelLeftClose className="size-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>

          {/* Card-style Active Project Switcher */}
          <div
            className={cn(
              'shrink-0 border-b border-[var(--line-subtle)]',
              sidebarCollapsed ? 'p-2.5' : 'p-3.5'
            )}
          >
            {projects.length > 0 && activeProject ? (
              <Popover open={projectPopoverOpen} onOpenChange={setProjectPopoverOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={messages.shell.switchProjectAria}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--line-hairline)] bg-[var(--surface-card)] text-left shadow-[var(--shadow-xs)] transition-colors',
                      'hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)]',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
                      sidebarCollapsed ? 'justify-center p-2' : 'px-3.5 py-2.5'
                    )}
                  >
                    <span className="inline-flex h-8 min-w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary-container)] px-2 font-display-slab text-[0.7188rem] font-bold tracking-wide uppercase text-[var(--color-on-primary-container)]">
                      {activeProject.code.toUpperCase()}
                    </span>

                    {!sidebarCollapsed ? (
                      <>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-headword text-[0.9063rem] font-semibold text-ink">
                            {activeProject.name}
                          </span>
                          <span className="block truncate font-headword text-[0.75rem] text-ink-muted">
                            {activeProject.autonym ||
                              messages.dashboard.entriesCount(
                                entryCountsByProject[activeProject.id] ?? 0
                              )}
                          </span>
                        </span>
                        <ChevronsUpDown
                          className="size-4 shrink-0 text-ink-muted"
                          aria-hidden="true"
                        />
                      </>
                    ) : null}
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-64 space-y-1.5 p-2">
                  <div className="px-2 py-1 text-[0.7188rem] font-medium text-ink-muted">
                    {messages.shell.switchProjectTitle}
                  </div>
                  <div className="max-h-60 space-y-1 overflow-y-auto">
                    {projects.map((project) => {
                      const isActive = project.id === activeProject.id;
                      return (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => {
                            setProjectPopoverOpen(false);
                            if (project.id !== activeProject.id) {
                              void selectProject(project.id);
                            }
                          }}
                          className={cn(
                            'flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-left transition-colors',
                            isActive
                              ? 'bg-[var(--state-selected-bg)] text-ink'
                              : 'hover:bg-[var(--state-hover-bg)] text-ink-secondary'
                          )}
                        >
                          <span className="inline-flex min-w-9 shrink-0 items-center justify-center rounded-[var(--radius-xs)] bg-[var(--surface-muted)] px-1.5 py-0.5 font-display-slab text-[0.6875rem] font-semibold uppercase text-ink">
                            {project.code.toUpperCase()}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-headword text-[0.8438rem] font-semibold text-ink">
                              {project.name}
                            </span>
                            <span className="block truncate text-[0.6875rem] text-ink-muted">
                              {messages.dashboard.entriesCount(
                                entryCountsByProject[project.id] ?? 0
                              )}
                            </span>
                          </span>
                          {isActive ? (
                            <Check
                              className="size-4 shrink-0 text-[var(--color-primary)]"
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                  <div className="border-t border-[var(--line-subtle)] pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProjectPopoverOpen(false);
                        navigate('/projects');
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-1.5 text-[0.7813rem] font-medium text-[var(--color-primary)] hover:bg-[var(--state-hover-bg)]"
                    >
                      <span>{messages.nav.manageAllProjects}</span>
                      <FolderKanban className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
            ) : (
              <Link
                to="/projects"
                title={messages.shell.noProjectPlaceholder}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-[var(--radius-lg)] border border-dashed border-[var(--line-hairline)] bg-[var(--surface-card)]/60 text-left text-ink-muted transition-colors hover:border-[var(--color-primary)] hover:text-ink',
                  sidebarCollapsed ? 'justify-center p-2.5' : 'px-3.5 py-2.5'
                )}
              >
                <FolderKanban className="size-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed ? (
                  <span className="min-w-0 flex-1 truncate text-[0.7813rem]">
                    {messages.shell.noProjectPlaceholder}
                  </span>
                ) : null}
              </Link>
            )}
          </div>

          {/* Primary Navigation */}
          <nav
            aria-label={messages.nav.primaryNavAria}
            className="flex-1 space-y-1.5 overflow-y-auto px-3 py-3"
          >
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const badgeCount =
                item.to === '/projects'
                  ? projects.length
                  : item.to === '/lexicon' && activeProjectId
                    ? entryCountsByProject[activeProjectId] ?? 0
                    : null;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-[var(--radius-md)] px-3.5 py-2.5 text-[0.875rem] transition-colors',
                      sidebarCollapsed && 'justify-center px-2.5',
                      isActive
                        ? 'border border-[var(--line-hairline)] bg-[var(--surface-card)] font-semibold text-[var(--color-primary)] shadow-[var(--shadow-xs)]'
                        : 'border border-transparent text-ink-secondary hover:bg-[var(--state-hover-bg)] hover:text-ink'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          className="absolute top-2 bottom-2 left-1 w-[3px] rounded-full bg-[var(--color-primary)]"
                        />
                      ) : null}
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      {!sidebarCollapsed ? (
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      ) : null}
                      {!sidebarCollapsed && badgeCount !== null && badgeCount > 0 ? (
                        <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[0.6875rem] font-medium text-ink-secondary">
                          {badgeCount}
                        </span>
                      ) : null}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Sidebar Footer: Theme Switch, Seasonal Menu & Expand Control */}
          <div
            className={cn(
              'flex items-center border-t border-[var(--line-subtle)] px-3.5 py-3',
              sidebarCollapsed ? 'flex-col gap-2 px-2' : 'justify-between gap-2'
            )}
          >
            <div className={cn('flex items-center gap-1', sidebarCollapsed && 'flex-col')}>
              <ThemeSwitcher variant="icon" />
              <ChristmasMenuButton />
            </div>
            {sidebarCollapsed ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={toggleSidebar}
                aria-label={messages.nav.expandSidebar}
                title={messages.nav.expandSidebar}
                className="size-8 rounded-[var(--radius-sm)]"
              >
                <PanelLeftOpen className="size-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        </aside>

        {/* Main View Area */}
        <main
          id="main-content"
          tabIndex={-1}
          className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden focus:outline-none"
        >
          {/* PWA / Native Android Update Banner */}
          {needRefresh ? (
            <div
              role="status"
              aria-label={
                isNative && latestVersion
                  ? messages.shell.nativeUpdateAvailableBanner(latestVersion)
                  : messages.shell.updateAvailableBanner
              }
              className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--color-primary)]/35 bg-[var(--color-primary-container)] px-4 py-2.5 text-[var(--color-on-primary-container)] sm:px-6"
            >
              <div className="flex min-w-0 items-center gap-2 text-[0.8125rem] font-medium">
                <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  {isNative && latestVersion
                    ? messages.shell.nativeUpdateAvailableBanner(latestVersion)
                    : messages.shell.updateAvailableBanner}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  variant="filled"
                  size="sm"
                  onClick={() => void applyUpdate()}
                >
                  {isNative ? messages.shell.downloadApkButton : messages.shell.updateNowButton}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={dismissUpdate}
                >
                  {messages.shell.dismissUpdate}
                </Button>
              </div>
            </div>
          ) : null}

          {showAndroidApkBanner ? (
            <div
              role="region"
              aria-label="Android APK 下载推荐"
              className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-tint)] bg-[var(--surface-subtle)] px-4 py-2.5 sm:px-6"
            >
              <div className="flex min-w-0 items-center gap-2 text-[0.8125rem] text-ink">
                <Download
                  className="size-4 shrink-0 text-[var(--color-primary)]"
                  aria-hidden="true"
                />
                <span className="min-w-0">{messages.shell.androidApkBanner}</span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button variant="tonal" size="sm" asChild>
                  <a href={GITHUB_LATEST_RELEASE_URL} target="_blank" rel="noreferrer">
                    {messages.shell.getAndroidApkButton}
                  </a>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={messages.shell.closeInstallBanner}
                  onClick={dismissBanner}
                >
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}

          {showInstallBanner ? (
            <div
              role="region"
              aria-label="应用安装提示"
              className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-tint)] bg-[var(--surface-subtle)] px-4 py-2.5 sm:px-6"
            >
              <div className="flex min-w-0 items-center gap-2 text-[0.8125rem] text-ink">
                <Download
                  className="size-4 shrink-0 text-[var(--color-primary)]"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  {canPromptInstall
                    ? messages.shell.installBannerPrompt
                    : messages.shell.installBannerIos}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {canPromptInstall ? (
                  <Button
                    type="button"
                    variant="tonal"
                    size="sm"
                    onClick={() => void promptInstall()}
                  >
                    {messages.shell.installAppButton}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={messages.shell.closeInstallBanner}
                  onClick={dismissBanner}
                >
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="shrink-0 border-b border-[var(--line-hairline)] px-4 py-2.5 sm:px-6">
              <AlertBanner
                tone="error"
                title={messages.shell.operationFailed}
                description={error}
                action={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={messages.shell.closeError}
                    onClick={clearError}
                  >
                    <X className="size-4" aria-hidden="true" />
                  </Button>
                }
              />
            </div>
          ) : null}
          <Outlet />
        </main>
      </div>

      {/* Mobile Native-App-Like Bottom Tab Bar (hidden when inside secondary detail page like entry editor) */}
      <nav
        aria-label={messages.nav.mobileNavAria}
        className={cn(
          'relative z-20 shrink-0 border-t border-[var(--line-hairline)] bg-[var(--surface-header)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-all duration-[var(--duration-fast)] md:hidden',
          mobileDetailOpen && 'hidden'
        )}
      >
        <div className="grid h-16 grid-cols-4">
          {mobileTabItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                replace
                className={({ isActive }) =>
                  cn(
                    'relative flex flex-col items-center justify-center gap-1 text-[0.7188rem] font-medium transition-colors',
                    isActive ? 'font-semibold text-[var(--color-primary)]' : 'text-ink-muted'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-[var(--color-primary)]"
                      />
                    ) : null}
                    <span
                      className={cn(
                        'inline-flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                        isActive && 'bg-[var(--state-selected-bg)]'
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Lightweight Toast Overlay (e.g. double-back exit hint) */}
      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--tooltip-bg)] px-4 py-2 text-[0.8125rem] font-medium text-[var(--tooltip-fg)] shadow-[var(--shadow-md)]"
        >
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
}
