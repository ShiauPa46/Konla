import { triggerBrowserDownload } from '@/services/import-export';
import { isCapacitorNative } from './env';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * 统一跨端文件导出/分享适配器：
 * - Web / PWA：触发浏览器 <a download> 下载
 * - Capacitor Android：写入原生缓存目录并拉起系统 Share Sheet（失败时写入 Documents 目录）
 */
export async function saveOrShareExportFile(
  blob: Blob,
  filename: string,
  mimeType?: string
): Promise<'downloaded' | 'shared' | 'saved'> {
  if (!isCapacitorNative()) {
    triggerBrowserDownload(blob, filename);
    return 'downloaded';
  }

  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);

  const buffer = await blob.arrayBuffer();
  const base64Data = arrayBufferToBase64(buffer);

  try {
    const writeRes = await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache,
      recursive: true,
    });
    await Share.share({
      title: filename,
      url: writeRes.uri,
      dialogTitle: filename,
    });
    return 'shared';
  } catch {
    await Filesystem.writeFile({
      path: `Konla/${filename}`,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });
    void mimeType;
    return 'saved';
  }
}
