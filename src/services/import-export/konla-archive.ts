import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { konlaWorkspaceExportSchema } from '@/domain/schemas';
import type { KonlaWorkspaceExport } from '@/domain/types';
import type { ProjectAssetRecord } from '@/repositories/lexicon-repository';
import { serializeWorkspaceJson } from './json-codec';
import type { KonlaArchiveAssetMeta, KonlaArchiveManifest } from './types';

function sanitizeAssetFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._\-\u4e00-\u9fff]/g, '_') || 'asset.bin';
}

async function readAssetBytes(data: Blob | ArrayBuffer): Promise<Uint8Array> {
  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data);
  }
  const buffer = await data.arrayBuffer();
  return new Uint8Array(buffer);
}

function buildArchiveReadme(workspace: KonlaWorkspaceExport, assetCount: number): string {
  const lines: string[] = [
    '# Konla 语言归档包（.konla Archive）',
    '',
    `- 导出时间：${workspace.exportedAt}`,
    `- 架构版本：v${workspace.schemaVersion}`,
    `- 项目数量：${workspace.projects.length}`,
    `- 词条总数：${workspace.entries.length}`,
    `- 语义/构词关联：${workspace.relations.length}`,
    `- 附属资产（含自定义字体）：${assetCount}`,
    '',
    '## 包含语言项目',
    '',
  ];

  for (const project of workspace.projects) {
    const entryCount = workspace.entries.filter((e) => e.projectId === project.id).length;
    lines.push(`### ${project.name} (${project.code})`);
    if (project.autonym) lines.push(`- 自称：${project.autonym}`);
    if (project.description) lines.push(`- 简介：${project.description}`);
    if (project.phonologySummary) lines.push(`- 音系：${project.phonologySummary}`);
    lines.push(`- 词条数量：${entryCount}`);
    lines.push('');
  }

  lines.push('---');
  lines.push('由 Konla · 人造语言词典工坊生成（GNU AGPL-3.0）。');
  return lines.join('\n');
}

/**
 * 打包标准 .konla ZIP 归档（含 manifest.json、project.json、assets/ 与 README.md）。
 */
export async function buildKonlaArchive(
  workspace: KonlaWorkspaceExport,
  assets: ProjectAssetRecord[]
): Promise<Uint8Array> {
  const validated = konlaWorkspaceExportSchema.parse(workspace);
  const files: Record<string, Uint8Array> = {};
  const assetMetas: KonlaArchiveAssetMeta[] = [];

  for (const asset of assets) {
    const safeName = sanitizeAssetFilename(asset.name);
    const path = `assets/${asset.projectId}/${asset.id}_${safeName}`;
    files[path] = await readAssetBytes(asset.data);
    assetMetas.push({
      id: asset.id,
      projectId: asset.projectId,
      kind: asset.kind,
      name: asset.name,
      mimeType: asset.mimeType,
      fontFamily: asset.fontFamily,
      path,
    });
  }

  const manifest: KonlaArchiveManifest = {
    format: 'konla-archive',
    archiveVersion: 1,
    schemaVersion: 1,
    exportedAt: validated.exportedAt,
    app: 'Konla',
    projectIds: validated.projects.map((p) => p.id),
    projectNames: validated.projects.map((p) => p.name),
    counts: {
      projects: validated.projects.length,
      entries: validated.entries.length,
      relations: validated.relations.length,
      assets: assetMetas.length,
    },
    assets: assetMetas,
  };

  files['manifest.json'] = strToU8(JSON.stringify(manifest, null, 2));
  files['project.json'] = strToU8(serializeWorkspaceJson(validated));
  files['README.md'] = strToU8(buildArchiveReadme(validated, assetMetas.length));

  return zipSync(files, { level: 6 });
}

/**
 * 解包并校验 .konla ZIP 归档。
 */
export function parseKonlaArchive(bytes: Uint8Array): {
  manifest: KonlaArchiveManifest;
  workspace: KonlaWorkspaceExport;
  assets: ProjectAssetRecord[];
  warnings: string[];
} {
  const entries = unzipSync(bytes);
  const projectFile = entries['project.json'];
  if (!projectFile) {
    throw new Error('.konla 归档包损坏：缺少 project.json。');
  }

  const workspace = konlaWorkspaceExportSchema.parse(JSON.parse(strFromU8(projectFile)));
  const warnings: string[] = [];

  let manifest: KonlaArchiveManifest;
  const manifestFile = entries['manifest.json'];
  if (manifestFile) {
    manifest = JSON.parse(strFromU8(manifestFile)) as KonlaArchiveManifest;
  } else {
    warnings.push('归档包缺少 manifest.json，已根据 project.json 自动重建清单。');
    manifest = {
      format: 'konla-archive',
      archiveVersion: 1,
      schemaVersion: 1,
      exportedAt: workspace.exportedAt,
      app: 'Konla',
      projectIds: workspace.projects.map((p) => p.id),
      projectNames: workspace.projects.map((p) => p.name),
      counts: {
        projects: workspace.projects.length,
        entries: workspace.entries.length,
        relations: workspace.relations.length,
        assets: 0,
      },
      assets: [],
    };
  }

  const now = new Date().toISOString();
  const assets: ProjectAssetRecord[] = [];
  for (const meta of manifest.assets ?? []) {
    const raw = entries[meta.path];
    if (!raw) {
      warnings.push(`未在归档中找到资产文件：${meta.path}`);
      continue;
    }
    const copy = new Uint8Array(raw.byteLength);
    copy.set(raw);
    assets.push({
      id: meta.id,
      projectId: meta.projectId,
      kind: meta.kind,
      name: meta.name,
      mimeType: meta.mimeType,
      fontFamily: meta.fontFamily,
      data: copy.buffer,
      createdAt: now,
      updatedAt: now,
    });
  }

  return {
    manifest,
    workspace,
    assets,
    warnings,
  };
}
