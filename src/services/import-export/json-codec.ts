import { konlaWorkspaceExportSchema } from '@/domain/schemas';
import type { KonlaWorkspaceExport } from '@/domain/types';

/**
 * 将工作区导出对象序列化为格式化 JSON（经 Zod schemaVersion 校验并完整保留 extraFields）。
 */
export function serializeWorkspaceJson(workspace: KonlaWorkspaceExport): string {
  const validated = konlaWorkspaceExportSchema.parse(workspace);
  return JSON.stringify(validated, null, 2);
}

/**
 * 解析并校验 Konla JSON 导出文件。
 */
export function parseWorkspaceJson(rawText: string): KonlaWorkspaceExport {
  const parsed: unknown = JSON.parse(rawText);
  return konlaWorkspaceExportSchema.parse(parsed);
}
