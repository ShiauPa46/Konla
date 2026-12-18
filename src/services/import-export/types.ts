import type { ImportWorkspaceMode, ProjectAssetKind } from '@/repositories/lexicon-repository';

export type ExportFormat = 'konla' | 'json' | 'csv' | 'tsv' | 'lift';

export type ImportFormat = 'konla' | 'json' | 'csv' | 'tsv' | 'lift';

export interface KonlaArchiveAssetMeta {
  id: string;
  projectId: string;
  kind: ProjectAssetKind;
  name: string;
  mimeType: string;
  fontFamily?: string;
  path: string;
}

export interface KonlaArchiveManifest {
  format: 'konla-archive';
  archiveVersion: 1;
  schemaVersion: 1;
  exportedAt: string;
  app: 'Konla';
  projectIds: string[];
  projectNames: string[];
  counts: {
    projects: number;
    entries: number;
    relations: number;
    assets: number;
  };
  assets: KonlaArchiveAssetMeta[];
}

export interface ImportExecutionOptions {
  mode: ImportWorkspaceMode;
  targetProjectId?: string;
  newProjectName?: string;
  newProjectCode?: string;
}

export interface ImportExecutionSummary {
  format: ImportFormat;
  projectsImported: number;
  entriesImported: number;
  relationsImported: number;
  assetsImported: number;
  unknownFieldsPreserved: string[];
  warnings: string[];
  targetProjectId?: string;
}
