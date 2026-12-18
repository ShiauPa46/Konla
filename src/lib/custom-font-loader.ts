import type { ProjectAssetRecord } from '@/repositories/lexicon-repository';

export const DEFAULT_CONLANG_FONT_STACK = '"Noto Sans", "Noto Sans CJK SC", sans-serif';

let activeFontFace: FontFace | null = null;

function sanitizeFontFamilyName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-\u4e00-\u9fff ]/g, '').trim();
  return cleaned || 'KonlaConlangCustom';
}

function detachActiveFontFace(): void {
  if (
    activeFontFace &&
    typeof document !== 'undefined' &&
    'fonts' in document &&
    typeof document.fonts?.delete === 'function'
  ) {
    try {
      document.fonts.delete(activeFontFace);
    } catch {
      // Ignore cleanup errors if the browser already discarded the FontFace
    }
  }
  activeFontFace = null;
}

/**
 * 将项目自定义造语字库绑定到 CSS 变量 --konla-font-conlang-custom，
 * 供文字系统变体词形与 .font-conlang 场景实时渲染。
 */
export async function applyProjectCustomFont(
  asset: ProjectAssetRecord | null
): Promise<string | null> {
  detachActiveFontFace();

  if (typeof document === 'undefined') {
    return null;
  }

  const rootStyle = document.documentElement.style;
  if (!asset) {
    rootStyle.setProperty('--konla-font-conlang-custom', DEFAULT_CONLANG_FONT_STACK);
    return null;
  }

  const familyName = sanitizeFontFamilyName(asset.fontFamily ?? asset.name.replace(/\.[^.]+$/, ''));

  if (typeof FontFace !== 'undefined' && 'fonts' in document) {
    const buffer =
      asset.data instanceof ArrayBuffer ? asset.data : await asset.data.arrayBuffer();
    const face = new FontFace(familyName, buffer);
    await face.load();
    document.fonts.add(face);
    activeFontFace = face;
  }

  rootStyle.setProperty(
    '--konla-font-conlang-custom',
    `"${familyName}", ${DEFAULT_CONLANG_FONT_STACK}`
  );
  return familyName;
}

/**
 * 重置造语自定义字体槽位至默认字体栈。
 */
export function resetProjectCustomFont(): void {
  detachActiveFontFace();
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty(
      '--konla-font-conlang-custom',
      DEFAULT_CONLANG_FONT_STACK
    );
  }
}
