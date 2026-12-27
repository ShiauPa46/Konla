import type { ProjectAssetRecord } from '@/repositories/lexicon-repository';

export const DEFAULT_CONLANG_FONT_STACK = '"Noto Sans", "Noto Sans SC", "Noto Sans CJK SC", sans-serif';

const activeFontFaces = new Map<string, FontFace>();

export function sanitizeFontFamilyName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-\u4e00-\u9fff ]/g, '').trim();
  return cleaned || 'KonlaConlangCustom';
}

/**
 * 根据字体文件扩展名准确推断 MIME 类型，避免将 .ttf / .otf 错误标为 font/woff2。
 */
export function inferFontMimeType(filename: string, rawType?: string): string {
  const lower = filename.trim().toLowerCase();
  if (lower.endsWith('.woff2')) return 'font/woff2';
  if (lower.endsWith('.woff')) return 'font/woff';
  if (lower.endsWith('.ttf')) return 'font/ttf';
  if (lower.endsWith('.otf')) return 'font/otf';
  if (rawType && rawType.startsWith('font/')) return rawType;
  return 'application/octet-stream';
}

function detachAllFontFaces(): void {
  if (
    typeof document !== 'undefined' &&
    'fonts' in document &&
    typeof document.fonts?.delete === 'function'
  ) {
    for (const face of activeFontFaces.values()) {
      try {
        document.fonts.delete(face);
      } catch {
        // Ignore cleanup errors if the browser already discarded the FontFace
      }
    }
  }
  activeFontFaces.clear();
}

/**
 * 批量加载当前项目的全部自定义字体至 document.fonts，
 * 并联动更新 --konla-font-conlang-custom 与 --konla-font-project-headword。
 */
export async function applyProjectCustomFonts(
  assets: ProjectAssetRecord[],
  primaryWritingSystemFont?: string | null
): Promise<string[]> {
  detachAllFontFaces();

  if (typeof document === 'undefined') {
    return [];
  }

  const rootStyle = document.documentElement.style;
  if (assets.length === 0) {
    rootStyle.setProperty('--konla-font-conlang-custom', DEFAULT_CONLANG_FONT_STACK);
    if (primaryWritingSystemFont?.trim()) {
      const sanitizedPrimary = sanitizeFontFamilyName(primaryWritingSystemFont);
      rootStyle.setProperty(
        '--konla-font-project-headword',
        `"${sanitizedPrimary}", var(--konla-font-headword)`
      );
    } else {
      rootStyle.removeProperty('--konla-font-project-headword');
    }
    return [];
  }

  const loadedFamilies: string[] = [];
  for (const asset of assets) {
    const familyName = sanitizeFontFamilyName(
      asset.fontFamily ?? asset.name.replace(/\.[^.]+$/, '')
    );

    if (typeof FontFace !== 'undefined' && 'fonts' in document) {
      try {
        const buffer =
          asset.data instanceof ArrayBuffer ? asset.data.slice(0) : await asset.data.arrayBuffer();
        const face = new FontFace(familyName, buffer);
        await face.load();
        document.fonts.add(face);
        activeFontFaces.set(asset.id, face);
      } catch {
        // Continue registering remaining fonts if one font file is corrupt
      }
    }
    if (!loadedFamilies.includes(familyName)) {
      loadedFamilies.push(familyName);
    }
  }

  const primaryCustomStack = loadedFamilies.map((f) => `"${f}"`).join(', ');
  rootStyle.setProperty(
    '--konla-font-conlang-custom',
    primaryCustomStack ? `${primaryCustomStack}, ${DEFAULT_CONLANG_FONT_STACK}` : DEFAULT_CONLANG_FONT_STACK
  );

  if (primaryWritingSystemFont?.trim()) {
    const sanitizedPrimary = sanitizeFontFamilyName(primaryWritingSystemFont);
    rootStyle.setProperty(
      '--konla-font-project-headword',
      `"${sanitizedPrimary}", var(--konla-font-headword)`
    );
  } else {
    rootStyle.removeProperty('--konla-font-project-headword');
  }

  return loadedFamilies;
}

/**
 * 兼容旧单字体调用签名。
 */
export async function applyProjectCustomFont(
  asset: ProjectAssetRecord | null,
  applyAsHeadword = false
): Promise<string | null> {
  const family = asset
    ? sanitizeFontFamilyName(asset.fontFamily ?? asset.name.replace(/\.[^.]+$/, ''))
    : null;
  const loaded = await applyProjectCustomFonts(
    asset ? [asset] : [],
    applyAsHeadword ? family : null
  );
  return loaded[0] ?? null;
}

/**
 * 重置造语自定义字体槽位与主词头字体覆盖。
 */
export function resetProjectCustomFont(): void {
  detachAllFontFaces();
  if (typeof document !== 'undefined') {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--konla-font-conlang-custom', DEFAULT_CONLANG_FONT_STACK);
    rootStyle.removeProperty('--konla-font-project-headword');
  }
}
