import { unzipSync } from 'fflate';
import { createBlankProject } from '@/domain/project-factory';
import type { LexiconRepository, ProjectAssetRecord } from '@/repositories/lexicon-repository';
import { parseAnkiPackage, serializeProjectToAnkiPackage } from './anki-codec';
import { parseEntriesDelimited, serializeEntriesDelimited } from './csv-codec';
import { parseExcelWorkbook, serializeProjectToXlsx } from './excel-codec';
import { parseWorkspaceJson, serializeWorkspaceJson } from './json-codec';
import { buildKonlaArchive, parseKonlaArchive } from './konla-archive';
import { parseLiftXml, serializeProjectToLiftXml } from './lift-codec';
import type {
  ExportFormat,
  ImportExecutionOptions,
  ImportExecutionSummary,
  ImportFormat,
} from './types';

export * from './anki-codec';
export * from './csv-codec';
export * from './excel-codec';
export * from './json-codec';
export * from './konla-archive';
export * from './lift-codec';
export * from './types';

/**
 * 可靠读取 File 字节（优先 arrayBuffer，失败时回退 FileReader，兼容部分 Android WebView/SAF 句柄）。
 */
export async function readFileBytes(file: File): Promise<Uint8Array> {
  if (typeof file.arrayBuffer === 'function') {
    try {
      const buf = await file.arrayBuffer();
      return new Uint8Array(buf);
    } catch {
      // Fall back to FileReader below
    }
  }
  return new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(new Uint8Array(reader.result));
      } else {
        reject(new Error('无法读取文件内容。'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('无法读取文件内容。'));
    reader.readAsArrayBuffer(file);
  });
}

function sniffZipImportFormat(bytes: Uint8Array): ImportFormat | null {
  if (
    bytes.byteLength < 4 ||
    bytes[0] !== 0x50 ||
    bytes[1] !== 0x4b ||
    (bytes[2] !== 0x03 && bytes[2] !== 0x05 && bytes[2] !== 0x07)
  ) {
    return null;
  }
  try {
    const archive = unzipSync(bytes);
    const names = Object.keys(archive);
    if (names.some((n) => n === 'xl/workbook.xml' || n.startsWith('xl/worksheets/'))) {
      return 'xlsx';
    }
    if (
      names.some(
        (n) => n === 'collection.anki21b' || n === 'collection.anki21' || n === 'collection.anki2'
      )
    ) {
      return 'apkg';
    }
    if (names.some((n) => n === 'project.json' || n === 'manifest.json')) {
      return 'zip';
    }
  } catch {
    return null;
  }
  return null;
}

export function detectImportFormat(filename: string, bytes?: Uint8Array): ImportFormat | null {
  const lower = filename.trim().toLowerCase();
  if (lower.endsWith('.zip')) return 'zip';
  if (lower.endsWith('.konla')) return 'konla';
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.csv')) return 'csv';
  if (lower.endsWith('.tsv')) return 'tsv';
  if (lower.endsWith('.xlsx')) return 'xlsx';
  if (lower.endsWith('.apkg')) return 'apkg';
  if (lower.endsWith('.lift') || lower.endsWith('.xml')) return 'lift';
  if (bytes) return sniffZipImportFormat(bytes);
  return null;
}

function makeExportSlug(label: string): string {
  const cleaned = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff_-]+/g, '-');
  return cleaned.replace(/^-+|-+$/g, '') || 'konla-lexicon';
}

/**
 * 从仓储中导出指定格式的词典数据（支持标准 .zip 归档、JSON、CSV/TSV、Excel .xlsx、Anki .apkg 与 LIFT XML）。
 */
export async function exportFromRepository(
  repo: LexiconRepository,
  format: ExportFormat,
  projectId?: string
): Promise<{ blob: Blob; filename: string; mimeType: string }> {
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === 'json') {
    const workspace = await repo.exportWorkspace(projectId ? [projectId] : undefined);
    const jsonText = serializeWorkspaceJson(workspace);
    const slug =
      projectId && workspace.projects[0]
        ? makeExportSlug(workspace.projects[0].code)
        : 'konla-workspace';
    return {
      blob: new Blob([jsonText], { type: 'application/json;charset=utf-8' }),
      filename: `${slug}-${dateStamp}.json`,
      mimeType: 'application/json',
    };
  }

  if (format === 'zip' || format === 'konla') {
    const workspace = await repo.exportWorkspace(projectId ? [projectId] : undefined);
    const assets: ProjectAssetRecord[] = [];
    for (const project of workspace.projects) {
      const projAssets = await repo.listAssets(project.id);
      assets.push(...projAssets);
    }
    const zipBytes = await buildKonlaArchive(workspace, assets);
    const slug =
      projectId && workspace.projects[0]
        ? makeExportSlug(workspace.projects[0].code)
        : 'konla-workspace';
    return {
      blob: new Blob([zipBytes.slice().buffer], { type: 'application/zip' }),
      filename: `${slug}-${dateStamp}.zip`,
      mimeType: 'application/zip',
    };
  }

  const projects = await repo.listProjects();
  const targetProject =
    (projectId ? projects.find((p) => p.id === projectId) : projects[0]) ?? null;
  if (!targetProject) {
    throw new Error('当前工作区没有可导出的语言项目。');
  }

  const entries = await repo.listEntries(targetProject.id);
  const slug = makeExportSlug(targetProject.code);

  if (format === 'csv' || format === 'tsv') {
    const delimiter = format === 'csv' ? ',' : '\t';
    const content = serializeEntriesDelimited(targetProject, entries, delimiter);
    const mimeType =
      format === 'csv' ? 'text/csv;charset=utf-8' : 'text/tab-separated-values;charset=utf-8';
    return {
      blob: new Blob([`\uFEFF${content}`], { type: mimeType }),
      filename: `${slug}-${dateStamp}.${format}`,
      mimeType,
    };
  }

  if (format === 'xlsx') {
    const blob = await serializeProjectToXlsx(targetProject, entries);
    return {
      blob,
      filename: `${slug}-${dateStamp}.xlsx`,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  if (format === 'apkg') {
    const apkgBytes = await serializeProjectToAnkiPackage(targetProject, entries);
    return {
      blob: new Blob([apkgBytes.slice().buffer], { type: 'application/octet-stream' }),
      filename: `${slug}-${dateStamp}.apkg`,
      mimeType: 'application/octet-stream',
    };
  }

  const relations = await repo.listRelations(targetProject.id);
  const xmlText = serializeProjectToLiftXml(targetProject, entries, relations);
  return {
    blob: new Blob([xmlText], { type: 'application/xml;charset=utf-8' }),
    filename: `${slug}-${dateStamp}.lift`,
    mimeType: 'application/xml',
  };
}

/**
 * 触发浏览器文件下载。
 */
export function triggerBrowserDownload(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return;
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * 执行导入并写入 LexiconRepository，返回结构化摘要（含保留的未知字段列名与资产数）。
 */
export async function importIntoRepository(
  repo: LexiconRepository,
  input: { filename: string; bytes: Uint8Array },
  options: ImportExecutionOptions
): Promise<ImportExecutionSummary> {
  const format = detectImportFormat(input.filename, input.bytes);
  if (!format) {
    throw new Error(
      '不支持的文件后缀，请选择 .zip、.konla、.json、.csv、.tsv、.xlsx、.apkg 或 .lift 文件。'
    );
  }

  const decoder = new TextDecoder('utf-8');

  if (format === 'json') {
    const workspace = parseWorkspaceJson(decoder.decode(input.bytes));
    const result = await repo.importWorkspace(workspace, options.mode);
    return {
      format: 'json',
      ...result,
      assetsImported: 0,
      unknownFieldsPreserved: [],
      warnings: [],
      targetProjectId: workspace.projects[0]?.id,
    };
  }

  if (format === 'zip' || format === 'konla') {
    const { workspace, assets, warnings } = parseKonlaArchive(input.bytes);
    const result = await repo.importWorkspace(workspace, options.mode);
    for (const asset of assets) {
      await repo.saveAsset(asset);
    }
    return {
      format,
      ...result,
      assetsImported: assets.length,
      unknownFieldsPreserved: [],
      warnings,
      targetProjectId: workspace.projects[0]?.id,
    };
  }

  // Target existing project or create a new one for CSV / TSV / XLSX / APKG / LIFT
  let targetProject = options.targetProjectId
    ? await repo.getProject(options.targetProjectId)
    : undefined;
  let projectsImported = 0;

  if (!targetProject) {
    const fallbackName =
      options.newProjectName?.trim() ||
      input.filename.replace(/\.[^.]+$/, '') ||
      '导入语言项目';
    const fallbackCode =
      options.newProjectCode?.trim() ||
      fallbackName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() ||
      'IMP';
    targetProject = await repo.saveProject(
      createBlankProject({ name: fallbackName, code: fallbackCode })
    );
    projectsImported = 1;
  }

  if (format === 'xlsx') {
    const parsed = await parseExcelWorkbook(input.bytes, targetProject, {
      sheetName: options.excelSheetName,
      columnMapping: options.excelColumnMapping,
      autoCreatePos: options.autoCreatePos ?? true,
    });
    if (parsed.addedPosCategories.length > 0) {
      await repo.saveProject({
        ...targetProject,
        posCategories: [...targetProject.posCategories, ...parsed.addedPosCategories],
        updatedAt: new Date().toISOString(),
      });
    }
    await repo.bulkSaveEntries(parsed.entries);
    return {
      format: 'xlsx',
      projectsImported,
      entriesImported: parsed.entries.length,
      relationsImported: 0,
      assetsImported: 0,
      unknownFieldsPreserved: parsed.unknownColumns,
      warnings: parsed.warnings,
      targetProjectId: targetProject.id,
    };
  }

  if (format === 'apkg') {
    const parsed = await parseAnkiPackage(input.bytes, targetProject, {
      modelId: options.ankiModelId,
      fieldMapping: options.ankiFieldMapping,
      importImages: options.importAnkiImages ?? true,
    });
    if (parsed.addedTags.length > 0) {
      await repo.saveProject({
        ...targetProject,
        tags: [...targetProject.tags, ...parsed.addedTags],
        updatedAt: new Date().toISOString(),
      });
    }
    for (const asset of parsed.assets) {
      await repo.saveAsset(asset);
    }
    await repo.bulkSaveEntries(parsed.entries);
    return {
      format: 'apkg',
      projectsImported,
      entriesImported: parsed.entries.length,
      relationsImported: 0,
      assetsImported: parsed.assets.length,
      unknownFieldsPreserved: parsed.unknownFields,
      warnings: parsed.warnings,
      targetProjectId: targetProject.id,
    };
  }

  const text = decoder.decode(input.bytes);
  const parsed =
    format === 'lift'
      ? parseLiftXml(text, targetProject)
      : parseEntriesDelimited(text, format === 'csv' ? ',' : '\t', targetProject);

  await repo.bulkSaveEntries(parsed.entries);

  return {
    format,
    projectsImported,
    entriesImported: parsed.entries.length,
    relationsImported: 0,
    assetsImported: 0,
    unknownFieldsPreserved:
      'unknownColumns' in parsed ? parsed.unknownColumns : parsed.unknownFields,
    warnings: parsed.warnings,
    targetProjectId: targetProject.id,
  };
}
