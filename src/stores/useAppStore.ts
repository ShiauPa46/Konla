import { create } from 'zustand';
import type { ConlangProject } from '@/types/lexicon';
import type { ProjectSummaryStats } from '@/repositories/interfaces';
import { backupRepo, projectRepo } from '@/repositories';
import { registerCustomProjectFont } from '@/lib/utils';

const ACTIVE_PROJECT_KEY = 'konla-active-project';
const SIDEBAR_COLLAPSED_KEY = 'konla-sidebar-collapsed';

function readStoredSidebar(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

interface AppState {
  ready: boolean;
  loading: boolean;
  projects: ConlangProject[];
  activeProjectId: string | null;
  statsByProject: Record<string, ProjectSummaryStats>;
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;
  quickJumpOpen: boolean;
  scriptFontMap: Record<string, string>;

  bootstrap: () => Promise<void>;
  refreshProjects: () => Promise<void>;
  setActiveProject: (projectId: string) => Promise<void>;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
  setQuickJumpOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  loading: false,
  projects: [],
  activeProjectId: null,
  statsByProject: {},
  sidebarCollapsed: readStoredSidebar(),
  mobileDrawerOpen: false,
  quickJumpOpen: false,
  scriptFontMap: {},

  bootstrap: async () => {
    if (get().loading) return;
    set({ loading: true });
    try {
      await backupRepo.ensureSeeded();
      await get().refreshProjects();
    } finally {
      set({ ready: true, loading: false });
    }
  },

  refreshProjects: async () => {
    const [projects, statsByProject] = await Promise.all([
      projectRepo.listProjects(),
      projectRepo.listAllStats(),
    ]);

    let storedId: string | null = null;
    try {
      storedId = localStorage.getItem(ACTIVE_PROJECT_KEY);
    } catch {
      storedId = null;
    }

    const currentId = get().activeProjectId;
    const candidateId =
      (currentId && projects.some((p) => p.id === currentId) && currentId) ||
      (storedId && projects.some((p) => p.id === storedId) && storedId) ||
      projects[0]?.id ||
      null;

    if (candidateId) {
      try {
        localStorage.setItem(ACTIVE_PROJECT_KEY, candidateId);
      } catch {
        // ignore
      }
    }

    // Register custom uploaded fonts for active project writing systems
    const active = projects.find((p) => p.id === candidateId);
    const fontMap: Record<string, string> = {};
    if (active) {
      await Promise.all(
        active.writingSystems.map(async (ws) => {
          if (ws.customFontDataUrl) {
            const loadedFamily = await registerCustomProjectFont(
              active.id,
              ws.id,
              ws.customFontDataUrl
            );
            if (loadedFamily) {
              fontMap[ws.id] = loadedFamily;
            }
          }
        })
      );
    }

    set({
      projects,
      statsByProject,
      activeProjectId: candidateId,
      scriptFontMap: fontMap,
    });
  },

  setActiveProject: async (projectId) => {
    try {
      localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
    } catch {
      // ignore
    }
    await projectRepo.touchLastOpened(projectId);
    set({ activeProjectId: projectId });
    await get().refreshProjects();
  },

  setSidebarCollapsed: (collapsed) => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    } catch {
      // ignore
    }
    set({ sidebarCollapsed: collapsed });
  },

  toggleSidebarCollapsed: () => {
    get().setSidebarCollapsed(!get().sidebarCollapsed);
  },

  setMobileDrawerOpen: (open) => set({ mobileDrawerOpen: open }),
  setQuickJumpOpen: (open) => set({ quickJumpOpen: open }),
}));

export function useActiveProject(): ConlangProject | undefined {
  const projects = useAppStore((s) => s.projects);
  const activeId = useAppStore((s) => s.activeProjectId);
  return projects.find((p) => p.id === activeId) ?? projects[0];
}
