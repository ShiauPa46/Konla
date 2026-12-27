import { create } from 'zustand';
import { EXAMPLE_PROJECT_IDS, KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { createBlankProject, createId, type CreateBlankProjectInput } from '@/domain/project-factory';
import type { LexicalEntry, LexicalRelation, Project } from '@/domain/types';
import {
  applyProjectCustomFonts,
  inferFontMimeType,
  resetProjectCustomFont,
} from '@/lib/custom-font-loader';
import { compressImageIfNeeded, revokeAssetObjectUrl, revokeProjectImageUrls } from '@/lib/image-asset-loader';
import { getLexiconRepository, type ProjectAssetRecord } from '@/repositories';
import {
  exportFromRepository,
  importIntoRepository,
  readFileBytes,
  type ExportFormat,
  type ImportExecutionOptions,
  type ImportExecutionSummary,
} from '@/services/import-export';

export const ACTIVE_PROJECT_SETTING_KEY = 'workspace.activeProjectId';

function sortEntries(entries: LexicalEntry[]): LexicalEntry[] {
  return [...entries].sort((a, b) =>
    a.headword.localeCompare(b.headword, undefined, { sensitivity: 'base' })
  );
}

function formatError(err: unknown): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return '本地数据库操作失败，请检查数据格式或存储权限。';
}

export interface WorkspaceState {
  initialized: boolean;
  loading: boolean;
  error: string | null;
  driverName: string;
  projects: Project[];
  activeProjectId: string | null;
  entries: LexicalEntry[];
  relations: LexicalRelation[];
  activeProjectFonts: ProjectAssetRecord[];
  activeProjectImages: ProjectAssetRecord[];
  entryCountsByProject: Record<string, number>;

  bootstrap: (force?: boolean) => Promise<void>;
  selectProject: (projectId: string | null) => Promise<void>;
  createProject: (input: CreateBlankProjectInput) => Promise<Project>;
  updateProject: (project: Project) => Promise<Project>;
  duplicateProject: (projectId: string) => Promise<Project>;
  deleteProject: (projectId: string) => Promise<void>;
  loadExampleWorkspace: () => Promise<void>;
  removeExampleWorkspace: () => Promise<void>;
  exportWorkspaceData: (
    format: ExportFormat,
    projectId?: string
  ) => Promise<{ blob: Blob; filename: string; mimeType: string }>;
  importWorkspaceFile: (
    file: File,
    options: ImportExecutionOptions
  ) => Promise<ImportExecutionSummary>;
  clearAllData: () => Promise<void>;

  saveEntry: (entry: LexicalEntry) => Promise<LexicalEntry>;
  deleteEntry: (entryId: string) => Promise<void>;
  saveRelation: (relation: LexicalRelation) => Promise<LexicalRelation>;
  deleteRelation: (relationId: string) => Promise<void>;

  registerProjectCustomFont: (
    projectId: string,
    file: File,
    fontFamily?: string
  ) => Promise<ProjectAssetRecord>;
  removeProjectCustomFont: (assetId: string) => Promise<void>;
  uploadEntryImage: (projectId: string, file: File) => Promise<ProjectAssetRecord>;
  removeProjectImage: (assetId: string) => Promise<void>;
  clearError: () => void;
}

function getPrimaryWsFontFamily(project: Project | null | undefined): string | null {
  if (!project) return null;
  const primary =
    project.writingSystems.find((ws) => ws.isPrimary) ?? project.writingSystems[0] ?? null;
  return primary?.fontFamily?.trim() || null;
}

async function loadActiveProjectSlice(
  projectId: string | null,
  project?: Project | null
): Promise<{
  entries: LexicalEntry[];
  relations: LexicalRelation[];
  activeProjectFonts: ProjectAssetRecord[];
  activeProjectImages: ProjectAssetRecord[];
}> {
  if (!projectId) {
    resetProjectCustomFont();
    revokeProjectImageUrls();
    return { entries: [], relations: [], activeProjectFonts: [], activeProjectImages: [] };
  }
  const repo = getLexiconRepository();
  const [entries, relations, activeProjectFonts, activeProjectImages, resolvedProject] =
    await Promise.all([
      repo.listEntries(projectId),
      repo.listRelations(projectId),
      repo.listAssets(projectId, 'custom-font'),
      repo.listAssets(projectId, 'image'),
      project !== undefined ? Promise.resolve(project) : repo.getProject(projectId),
    ]);

  try {
    await applyProjectCustomFonts(activeProjectFonts, getPrimaryWsFontFamily(resolvedProject));
  } catch {
    resetProjectCustomFont();
  }

  return { entries, relations, activeProjectFonts, activeProjectImages };
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  initialized: false,
  loading: false,
  error: null,
  driverName: getLexiconRepository().driverName,
  projects: [],
  activeProjectId: null,
  entries: [],
  relations: [],
  activeProjectFonts: [],
  activeProjectImages: [],
  entryCountsByProject: {},

  bootstrap: async (force = false) => {
    if (!force && (get().initialized || get().loading)) {
      return;
    }

    const repo = getLexiconRepository();
    set({ loading: true, error: null, driverName: repo.driverName });

    try {
      const [projects, entryCountsByProject, savedActiveId] = await Promise.all([
        repo.listProjects(),
        repo.countEntriesByProject(),
        repo.getSetting<string>(ACTIVE_PROJECT_SETTING_KEY),
      ]);

      // 严格遵循 DEFAULT_WORKSPACE_INIT_POLICY = 'empty-with-example-cta'：
      // 无数据时保持空白状态，绝不静默写入示例数据。
      if (projects.length === 0) {
        resetProjectCustomFont();
        revokeProjectImageUrls();
        set({
          initialized: true,
          loading: false,
          projects: [],
          activeProjectId: null,
          entries: [],
          relations: [],
          activeProjectFonts: [],
          activeProjectImages: [],
          entryCountsByProject: {},
        });
        return;
      }

      const resolvedActiveId =
        savedActiveId && projects.some((p) => p.id === savedActiveId)
          ? savedActiveId
          : projects[0].id;

      const resolvedProject = projects.find((p) => p.id === resolvedActiveId) ?? null;
      const slice = await loadActiveProjectSlice(resolvedActiveId, resolvedProject);
      set({
        initialized: true,
        loading: false,
        projects,
        activeProjectId: resolvedActiveId,
        entryCountsByProject,
        ...slice,
      });
    } catch (err) {
      set({ initialized: true, loading: false, error: formatError(err) });
    }
  },

  selectProject: async (projectId) => {
    const repo = getLexiconRepository();
    set({ loading: true, error: null });
    try {
      if (!projectId) {
        await repo.deleteSetting(ACTIVE_PROJECT_SETTING_KEY);
        resetProjectCustomFont();
        revokeProjectImageUrls();
        set({
          loading: false,
          activeProjectId: null,
          entries: [],
          relations: [],
          activeProjectFonts: [],
          activeProjectImages: [],
        });
        return;
      }

      const target = get().projects.find((p) => p.id === projectId);
      if (!target) {
        throw new Error(`未找到语言项目：${projectId}`);
      }

      const openedAt = new Date().toISOString();
      await Promise.all([
        repo.setSetting(ACTIVE_PROJECT_SETTING_KEY, projectId),
        repo.touchProjectOpened(projectId, openedAt),
      ]);

      const [projects, slice] = await Promise.all([
        repo.listProjects(),
        loadActiveProjectSlice(projectId),
      ]);

      set({
        loading: false,
        projects,
        activeProjectId: projectId,
        ...slice,
      });
    } catch (err) {
      set({ loading: false, error: formatError(err) });
    }
  },

  createProject: async (input) => {
    const repo = getLexiconRepository();
    set({ loading: true, error: null });
    try {
      const created = await repo.saveProject(createBlankProject(input));
      await repo.setSetting(ACTIVE_PROJECT_SETTING_KEY, created.id);
      const [projects, entryCountsByProject, slice] = await Promise.all([
        repo.listProjects(),
        repo.countEntriesByProject(),
        loadActiveProjectSlice(created.id),
      ]);
      set({
        initialized: true,
        loading: false,
        projects,
        activeProjectId: created.id,
        entryCountsByProject,
        ...slice,
      });
      return created;
    } catch (err) {
      const msg = formatError(err);
      set({ loading: false, error: msg });
      throw err;
    }
  },

  updateProject: async (project) => {
    const repo = getLexiconRepository();
    set({ error: null });
    try {
      const saved = await repo.saveProject({
        ...project,
        updatedAt: new Date().toISOString(),
      });
      set((state) => ({
        projects: state.projects.map((item) => (item.id === saved.id ? saved : item)),
      }));
      if (get().activeProjectId === saved.id) {
        try {
          await applyProjectCustomFonts(get().activeProjectFonts, getPrimaryWsFontFamily(saved));
        } catch {
          // Keep current font state on transient error
        }
      }
      return saved;
    } catch (err) {
      set({ error: formatError(err) });
      throw err;
    }
  },

  deleteProject: async (projectId) => {
    const repo = getLexiconRepository();
    set({ loading: true, error: null });
    try {
      const wasActive = get().activeProjectId === projectId;
      await repo.deleteProject(projectId);
      const [projects, entryCountsByProject] = await Promise.all([
        repo.listProjects(),
        repo.countEntriesByProject(),
      ]);

      const nextActiveId = wasActive ? (projects[0]?.id ?? null) : get().activeProjectId;
      if (nextActiveId) {
        await repo.setSetting(ACTIVE_PROJECT_SETTING_KEY, nextActiveId);
      } else {
        await repo.deleteSetting(ACTIVE_PROJECT_SETTING_KEY);
      }

      const slice = await loadActiveProjectSlice(nextActiveId);
      set({
        loading: false,
        projects,
        activeProjectId: nextActiveId,
        entryCountsByProject,
        ...slice,
      });
    } catch (err) {
      set({ loading: false, error: formatError(err) });
    }
  },

  loadExampleWorkspace: async () => {
    const repo = getLexiconRepository();
    set({ loading: true, error: null });
    try {
      await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'merge');
      const [projects, entryCountsByProject] = await Promise.all([
        repo.listProjects(),
        repo.countEntriesByProject(),
      ]);

      const currentActive = get().activeProjectId;
      const resolvedActiveId =
        currentActive && projects.some((p) => p.id === currentActive)
          ? currentActive
          : projects.some((p) => p.id === 'proj_narvean')
            ? 'proj_narvean'
            : (projects[0]?.id ?? null);

      if (resolvedActiveId) {
        await repo.setSetting(ACTIVE_PROJECT_SETTING_KEY, resolvedActiveId);
      }

      const slice = await loadActiveProjectSlice(resolvedActiveId);
      set({
        initialized: true,
        loading: false,
        projects,
        activeProjectId: resolvedActiveId,
        entryCountsByProject,
        ...slice,
      });
    } catch (err) {
      set({ loading: false, error: formatError(err) });
    }
  },

  removeExampleWorkspace: async () => {
    const repo = getLexiconRepository();
    set({ loading: true, error: null });
    try {
      const existingIds = new Set(get().projects.map((p) => p.id));
      for (const exampleId of EXAMPLE_PROJECT_IDS) {
        if (existingIds.has(exampleId)) {
          await repo.deleteProject(exampleId);
        }
      }

      const [projects, entryCountsByProject] = await Promise.all([
        repo.listProjects(),
        repo.countEntriesByProject(),
      ]);

      const currentActive = get().activeProjectId;
      const nextActiveId =
        currentActive && projects.some((p) => p.id === currentActive)
          ? currentActive
          : (projects[0]?.id ?? null);

      if (nextActiveId) {
        await repo.setSetting(ACTIVE_PROJECT_SETTING_KEY, nextActiveId);
      } else {
        await repo.deleteSetting(ACTIVE_PROJECT_SETTING_KEY);
      }

      const slice = await loadActiveProjectSlice(nextActiveId);
      set({
        initialized: true,
        loading: false,
        projects,
        activeProjectId: nextActiveId,
        entryCountsByProject,
        ...slice,
      });
    } catch (err) {
      set({ loading: false, error: formatError(err) });
    }
  },

  duplicateProject: async (projectId) => {
    const repo = getLexiconRepository();
    set({ loading: true, error: null });
    try {
      const source = await repo.getProject(projectId);
      if (!source) {
        throw new Error(`未找到待复制的项目：${projectId}`);
      }
      const now = new Date().toISOString();
      const clonedProjectId = createId('proj');
      const clonedProject: Project = {
        ...structuredClone(source),
        id: clonedProjectId,
        name: `${source.name}（副本）`,
        code: `${source.code}_COPY`,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: now,
      };

      const sourceEntries = await repo.listEntries(projectId);
      const entryIdMap = new Map<string, string>();
      const clonedEntries: LexicalEntry[] = sourceEntries.map((entry) => {
        const nextEntryId = createId('entry');
        entryIdMap.set(entry.id, nextEntryId);
        return {
          ...structuredClone(entry),
          id: nextEntryId,
          projectId: clonedProjectId,
          createdAt: now,
          updatedAt: now,
        };
      });

      const sourceRelations = await repo.listRelations(projectId);
      const clonedRelations: LexicalRelation[] = sourceRelations
        .filter((rel) => entryIdMap.has(rel.sourceEntryId) && entryIdMap.has(rel.targetEntryId))
        .map((rel) => ({
          ...structuredClone(rel),
          id: createId('rel'),
          projectId: clonedProjectId,
          sourceEntryId: entryIdMap.get(rel.sourceEntryId)!,
          targetEntryId: entryIdMap.get(rel.targetEntryId)!,
          createdAt: now,
        }));

      await repo.importWorkspace(
        {
          schemaVersion: 1,
          exportedAt: now,
          app: 'Konla',
          projects: [clonedProject],
          entries: clonedEntries,
          relations: clonedRelations,
        },
        'merge'
      );

      const sourceAssets = await repo.listAssets(projectId);
      for (const asset of sourceAssets) {
        await repo.saveAsset({
          ...asset,
          id: createId('asset'),
          projectId: clonedProjectId,
          createdAt: now,
          updatedAt: now,
        });
      }

      await repo.setSetting(ACTIVE_PROJECT_SETTING_KEY, clonedProjectId);
      const [projects, entryCountsByProject, slice] = await Promise.all([
        repo.listProjects(),
        repo.countEntriesByProject(),
        loadActiveProjectSlice(clonedProjectId),
      ]);

      set({
        loading: false,
        projects,
        activeProjectId: clonedProjectId,
        entryCountsByProject,
        ...slice,
      });
      return clonedProject;
    } catch (err) {
      set({ loading: false, error: formatError(err) });
      throw err;
    }
  },

  exportWorkspaceData: async (format, projectId) => {
    set({ error: null });
    try {
      return await exportFromRepository(getLexiconRepository(), format, projectId);
    } catch (err) {
      set({ error: formatError(err) });
      throw err;
    }
  },

  importWorkspaceFile: async (file, options) => {
    const repo = getLexiconRepository();
    set({ loading: true, error: null });
    try {
      const bytes = await readFileBytes(file);
      const summary = await importIntoRepository(
        repo,
        { filename: file.name, bytes },
        options
      );
      if (summary.targetProjectId) {
        await repo.setSetting(ACTIVE_PROJECT_SETTING_KEY, summary.targetProjectId);
      }
      await get().bootstrap(true);
      return summary;
    } catch (err) {
      set({ loading: false, error: formatError(err) });
      throw err;
    }
  },

  clearAllData: async () => {
    const repo = getLexiconRepository();
    set({ loading: true, error: null });
    try {
      await repo.clearWorkspace();
      resetProjectCustomFont();
      revokeProjectImageUrls();
      set({
        initialized: true,
        loading: false,
        projects: [],
        activeProjectId: null,
        entries: [],
        relations: [],
        activeProjectFonts: [],
        activeProjectImages: [],
        entryCountsByProject: {},
      });
    } catch (err) {
      set({ loading: false, error: formatError(err) });
    }
  },

  saveEntry: async (entry) => {
    const repo = getLexiconRepository();
    set({ error: null });
    try {
      const saved = await repo.saveEntry({
        ...entry,
        updatedAt: new Date().toISOString(),
      });
      set((state) => {
        const exists = state.entries.some((item) => item.id === saved.id);
        const nextEntries =
          state.activeProjectId === saved.projectId
            ? sortEntries(
                exists
                  ? state.entries.map((item) => (item.id === saved.id ? saved : item))
                  : [...state.entries, saved]
              )
            : state.entries;
        const prevCount = state.entryCountsByProject[saved.projectId] ?? 0;
        return {
          entries: nextEntries,
          entryCountsByProject: {
            ...state.entryCountsByProject,
            [saved.projectId]: exists ? prevCount : prevCount + 1,
          },
        };
      });
      return saved;
    } catch (err) {
      set({ error: formatError(err) });
      throw err;
    }
  },

  deleteEntry: async (entryId) => {
    const repo = getLexiconRepository();
    set({ error: null });
    try {
      const target = get().entries.find((e) => e.id === entryId);
      await repo.deleteEntry(entryId);

      // Clean up any image assets exclusively referenced by the deleted entry
      const remainingEntries = get().entries.filter((item) => item.id !== entryId);
      if (target?.images && target.images.length > 0) {
        const usedByOthers = new Set(
          remainingEntries.flatMap((e) => (e.images ?? []).map((img) => img.assetId))
        );
        const orphanAssetIds = target.images
          .map((img) => img.assetId)
          .filter((id) => !usedByOthers.has(id));
        for (const assetId of orphanAssetIds) {
          await repo.deleteAsset(assetId);
          revokeAssetObjectUrl(assetId);
        }
      }

      set((state) => {
        const nextCounts = { ...state.entryCountsByProject };
        if (target) {
          nextCounts[target.projectId] = Math.max(0, (nextCounts[target.projectId] ?? 1) - 1);
        }
        const remainingIds = new Set(
          remainingEntries.flatMap((e) => (e.images ?? []).map((img) => img.assetId))
        );
        const nextImages =
          target?.images && target.images.length > 0
            ? state.activeProjectImages.filter(
                (asset) =>
                  !target.images.some((img) => img.assetId === asset.id) ||
                  remainingIds.has(asset.id)
              )
            : state.activeProjectImages;
        return {
          entries: remainingEntries,
          relations: state.relations.filter(
            (rel) => rel.sourceEntryId !== entryId && rel.targetEntryId !== entryId
          ),
          activeProjectImages: nextImages,
          entryCountsByProject: nextCounts,
        };
      });
    } catch (err) {
      set({ error: formatError(err) });
    }
  },

  saveRelation: async (relation) => {
    const repo = getLexiconRepository();
    set({ error: null });
    try {
      const saved = await repo.saveRelation(relation);
      set((state) => {
        if (state.activeProjectId !== saved.projectId) {
          return state;
        }
        const exists = state.relations.some((item) => item.id === saved.id);
        return {
          relations: exists
            ? state.relations.map((item) => (item.id === saved.id ? saved : item))
            : [...state.relations, saved],
        };
      });
      return saved;
    } catch (err) {
      set({ error: formatError(err) });
      throw err;
    }
  },

  deleteRelation: async (relationId) => {
    const repo = getLexiconRepository();
    set({ error: null });
    try {
      await repo.deleteRelation(relationId);
      set((state) => ({
        relations: state.relations.filter((item) => item.id !== relationId),
      }));
    } catch (err) {
      set({ error: formatError(err) });
    }
  },

  registerProjectCustomFont: async (projectId, file, fontFamily) => {
    const repo = getLexiconRepository();
    set({ error: null });
    try {
      const now = new Date().toISOString();
      const resolvedFamily = fontFamily?.trim() || file.name.replace(/\.[^.]+$/, '');
      const record: ProjectAssetRecord = {
        id: createId('font'),
        projectId,
        kind: 'custom-font',
        name: file.name,
        mimeType: inferFontMimeType(file.name, file.type),
        fontFamily: resolvedFamily,
        data: file,
        createdAt: now,
        updatedAt: now,
      };
      await repo.saveAsset(record);

      // Auto-bind to primary writing system when none is set yet so upload takes effect immediately
      let currentProject = get().projects.find((p) => p.id === projectId) ?? null;
      if (currentProject && !getPrimaryWsFontFamily(currentProject) && currentProject.writingSystems.length > 0) {
        const primaryIndex = Math.max(
          0,
          currentProject.writingSystems.findIndex((ws) => ws.isPrimary)
        );
        const updatedProject: Project = {
          ...currentProject,
          writingSystems: currentProject.writingSystems.map((ws, idx) =>
            idx === primaryIndex ? { ...ws, fontFamily: resolvedFamily } : ws
          ),
          updatedAt: now,
        };
        currentProject = await repo.saveProject(updatedProject);
        set((state) => ({
          projects: state.projects.map((item) => (item.id === updatedProject.id ? currentProject! : item)),
        }));
      }

      if (get().activeProjectId === projectId) {
        const fonts = await repo.listAssets(projectId, 'custom-font');
        await applyProjectCustomFonts(fonts, getPrimaryWsFontFamily(currentProject));
        set({ activeProjectFonts: fonts });
      }
      return record;
    } catch (err) {
      set({ error: formatError(err) });
      throw err;
    }
  },

  removeProjectCustomFont: async (assetId) => {
    const repo = getLexiconRepository();
    set({ error: null });
    try {
      const targetFont = get().activeProjectFonts.find((f) => f.id === assetId);
      await repo.deleteAsset(assetId);
      const activeId = get().activeProjectId;
      if (activeId) {
        let currentProject = get().projects.find((p) => p.id === activeId) ?? null;
        if (
          currentProject &&
          targetFont?.fontFamily &&
          currentProject.writingSystems.some((ws) => ws.fontFamily === targetFont.fontFamily)
        ) {
          const updatedProject: Project = {
            ...currentProject,
            writingSystems: currentProject.writingSystems.map((ws) =>
              ws.fontFamily === targetFont.fontFamily ? { ...ws, fontFamily: undefined } : ws
            ),
            updatedAt: new Date().toISOString(),
          };
          currentProject = await repo.saveProject(updatedProject);
          set((state) => ({
            projects: state.projects.map((item) =>
              item.id === updatedProject.id ? currentProject! : item
            ),
          }));
        }
        const fonts = await repo.listAssets(activeId, 'custom-font');
        await applyProjectCustomFonts(fonts, getPrimaryWsFontFamily(currentProject));
        set({ activeProjectFonts: fonts });
      }
    } catch (err) {
      set({ error: formatError(err) });
    }
  },

  uploadEntryImage: async (projectId, file) => {
    const repo = getLexiconRepository();
    set({ error: null });
    try {
      const now = new Date().toISOString();
      const processed = await compressImageIfNeeded(file);
      const record: ProjectAssetRecord = {
        id: createId('imgasset'),
        projectId,
        kind: 'image',
        name: processed.name,
        mimeType: processed.mimeType,
        data: processed.blob,
        createdAt: now,
        updatedAt: now,
      };
      await repo.saveAsset(record);
      if (get().activeProjectId === projectId) {
        const images = await repo.listAssets(projectId, 'image');
        set({ activeProjectImages: images });
      }
      return record;
    } catch (err) {
      set({ error: formatError(err) });
      throw err;
    }
  },

  removeProjectImage: async (assetId) => {
    const repo = getLexiconRepository();
    set({ error: null });
    try {
      await repo.deleteAsset(assetId);
      revokeAssetObjectUrl(assetId);
      const activeId = get().activeProjectId;
      if (activeId) {
        const images = await repo.listAssets(activeId, 'image');
        set({ activeProjectImages: images });
      }
    } catch (err) {
      set({ error: formatError(err) });
    }
  },

  clearError: () => set({ error: null }),
}));
