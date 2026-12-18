import rawExampleJson from '../../konla-example.json';
import { konlaWorkspaceExportSchema } from './schemas';
import type { KonlaWorkspaceExport, LexicalEntry, LexicalRelation, Project } from './types';

/**
 * 经过 Zod 强校验的 Konla 内置示例数据集（纳尔维语 Narvëa & 塔尔卡语 Тарха）。
 * 用于空状态「一键载入示例项目」以及 /design-system 中的真实语料组件预览。
 */
export const KONLA_EXAMPLE_DATASET: KonlaWorkspaceExport =
  konlaWorkspaceExportSchema.parse(rawExampleJson);

export const EXAMPLE_PROJECT_IDS: string[] = KONLA_EXAMPLE_DATASET.projects.map(
  (project) => project.id
);

export function getExampleProjectById(projectId: string): Project | undefined {
  return KONLA_EXAMPLE_DATASET.projects.find((project) => project.id === projectId);
}

export function getExampleEntriesByProject(projectId: string): LexicalEntry[] {
  return KONLA_EXAMPLE_DATASET.entries.filter((entry) => entry.projectId === projectId);
}

export function getExampleRelationsByProject(projectId: string): LexicalRelation[] {
  return KONLA_EXAMPLE_DATASET.relations.filter((rel) => rel.projectId === projectId);
}

export function getExampleEntryById(entryId: string): LexicalEntry | undefined {
  return KONLA_EXAMPLE_DATASET.entries.find((entry) => entry.id === entryId);
}
