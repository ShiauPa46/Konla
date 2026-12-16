import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function formatRelativeTime(isoDate: string): string {
  const target = new Date(isoDate).getTime();
  if (Number.isNaN(target)) return '';
  const diffSec = Math.floor((Date.now() - target) / 1000);
  if (diffSec < 60) return '刚刚';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} 小时前`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} 天前`;
  return new Date(isoDate).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const unicodeCollator = new Intl.Collator(['und', 'zh-CN', 'en'], {
  sensitivity: 'base',
  numeric: true,
});

export function compareUnicodeStrings(a: string, b: string): number {
  return unicodeCollator.compare(a, b);
}

/**
 * 获取词头的首个 Unicode 字素簇（用于首字母索引），支持扩充字符与私用区字形
 */
export function getHeadwordInitial(headword: string): string {
  const trimmed = headword.trim().replace(/^[*~-]/, '');
  if (!trimmed) return '#';
  const chars = Array.from(trimmed);
  const first = chars[0] ?? '#';
  return first.toLocaleUpperCase();
}

/**
 * 动态注册项目自定义字体（用于人工语言本族文字或 PUA 私用区字形）
 */
const registeredFontCache = new Map<string, string>();

export async function registerCustomProjectFont(
  projectId: string,
  writingSystemId: string,
  dataUrl?: string
): Promise<string | null> {
  if (!dataUrl || typeof FontFace === 'undefined') return null;
  const familyName = `KonlaScript_${projectId}_${writingSystemId}`;
  const cached = registeredFontCache.get(familyName);
  if (cached === dataUrl) return familyName;

  try {
    const face = new FontFace(familyName, `url("${dataUrl}")`);
    const loaded = await face.load();
    document.fonts.add(loaded);
    registeredFontCache.set(familyName, dataUrl);
    return familyName;
  } catch {
    return null;
  }
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
