import type { ImportWorkspaceMode, ProjectAssetKind } from '@/repositories/lexicon-repository';

export type ExportFormat = 'zip' | 'konla' | 'json' | 'csv' | 'tsv' | 'xlsx' | 'lift' | 'apkg';

export type ImportFormat = 'zip' | 'konla' | 'json' | 'csv' | 'tsv' | 'xlsx' | 'lift' | 'apkg';

export type TabularTargetField =
  | 'ignore'
  | 'headword'
  | 'ipa'
  | 'pos'
  | 'gloss'
  | 'example'
  | 'etymology'
  | 'notes'
  | 'tags';

export interface ExcelSheetInspection {
  name: string;
  rowCount: number;
  headers: string[];
  sampleRows: string[][];
  suggestedMapping: Record<number, TabularTargetField>;
}

export interface ExcelWorkbookInspection {
  sheets: ExcelSheetInspection[];
  suggestedSheetName: string;
}

export interface AnkiModelInspection {
  id: string;
  name: string;
  fields: string[];
  noteCount: number;
  sampleNotes: string[][];
  suggestedMapping: Record<number, TabularTargetField>;
}

export interface AnkiPackageInspection {
  decks: string[];
  models: AnkiModelInspection[];
  suggestedModelId: string;
  totalNotes: number;
  mediaCount: number;
}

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
  /** Excel import options */
  excelSheetName?: string;
  excelColumnMapping?: Record<number, TabularTargetField>;
  autoCreatePos?: boolean;
  /** Anki import options */
  ankiModelId?: string;
  ankiFieldMapping?: Record<number, TabularTargetField>;
  importAnkiImages?: boolean;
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
