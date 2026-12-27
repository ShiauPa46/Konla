import type { ProjectAssetRecord } from '@/repositories/lexicon-repository';

const ACCEPTED_IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'];
const MAX_IMAGE_DIM = 1600;
const COMPRESS_THRESHOLD_BYTES = 1.5 * 1024 * 1024;

export function inferImageMimeType(filename: string, rawType?: string): string {
  const lower = filename.trim().toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (rawType && rawType.startsWith('image/')) return rawType;
  return 'application/octet-stream';
}

export function isSupportedImageFile(file: Pick<File, 'name' | 'type'>): boolean {
  const lower = file.name.trim().toLowerCase();
  if (ACCEPTED_IMAGE_EXTS.some((ext) => lower.endsWith(ext))) return true;
  return Boolean(file.type && file.type.startsWith('image/'));
}

/**
 * 校验并在需要时压缩过大的光栅图片（>1600px 或 >1.5MB）；
 * SVG、GIF 或无 Canvas 环境（如 JSDOM 单元测试）原样保留。
 */
export async function compressImageIfNeeded(file: File): Promise<{
  blob: Blob;
  mimeType: string;
  name: string;
}> {
  const mimeType = inferImageMimeType(file.name, file.type);
  const canCompress =
    mimeType !== 'image/svg+xml' &&
    mimeType !== 'image/gif' &&
    typeof document !== 'undefined' &&
    typeof createImageBitmap === 'function';

  if (!canCompress) {
    return { blob: file, mimeType, name: file.name };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = Math.max(bitmap.width, bitmap.height);
    if (maxSide <= MAX_IMAGE_DIM && file.size <= COMPRESS_THRESHOLD_BYTES) {
      bitmap.close?.();
      return { blob: file, mimeType, name: file.name };
    }

    const scale = maxSide > MAX_IMAGE_DIM ? MAX_IMAGE_DIM / maxSide : 1;
    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close?.();
      return { blob: file, mimeType, name: file.name };
    }
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close?.();

    const outputType = mimeType === 'image/png' ? 'image/webp' : 'image/jpeg';
    const compressed = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), outputType, 0.86);
    });

    if (compressed && compressed.size > 0 && compressed.size < file.size) {
      const ext = outputType === 'image/webp' ? '.webp' : '.jpg';
      const base = file.name.replace(/\.[^.]+$/, '') || 'image';
      return { blob: compressed, mimeType: outputType, name: `${base}${ext}` };
    }
  } catch {
    // Gracefully fall back to original image bytes
  }

  return { blob: file, mimeType, name: file.name };
}

const urlCache = new Map<string, { url: string; projectId: string }>();

export function getAssetObjectUrl(asset: ProjectAssetRecord): string | null {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return null;
  }
  const existing = urlCache.get(asset.id);
  if (existing) {
    return existing.url;
  }
  const blob =
    asset.data instanceof Blob
      ? asset.data
      : new Blob([asset.data], { type: asset.mimeType || 'image/png' });
  const url = URL.createObjectURL(blob);
  urlCache.set(asset.id, { url, projectId: asset.projectId });
  return url;
}

export function revokeAssetObjectUrl(assetId: string): void {
  const existing = urlCache.get(assetId);
  if (!existing) return;
  if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    try {
      URL.revokeObjectURL(existing.url);
    } catch {
      // Ignore cleanup errors
    }
  }
  urlCache.delete(assetId);
}

export function revokeProjectImageUrls(projectId?: string): void {
  for (const [id, entry] of urlCache.entries()) {
    if (!projectId || entry.projectId === projectId) {
      revokeAssetObjectUrl(id);
    }
  }
}
