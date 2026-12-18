# Myosotis Palette & Dot-Field CSS Tokens

Extracted verbatim from `src/styles/global.css`. Include both `:root` (Daylight) and `:root[data-theme="dark"]` (Twilight) blocks so all UI surfaces, links, and `--fmn-*` motif variables stay synchronized across themes.

```css
:root {
  color-scheme: light;

  /* === Core Palette (勿忘草色板) === */
  --color-forget-me-not: #89C3EB;   /* 勿忘草蓝：品牌识别、主要图形 */
  --color-sky-tint: #EAF4FB;        /* 晴空浅蓝：辅助背景、局部色块 */
  --color-warm-white: #F8F7F2;      /* 暖白：页面主要背景 */
  --color-ink: #263746;             /* 墨蓝灰：正文、标题、深色文字 */
  --color-mist-blue: #D5E6F0;       /* 雾蓝：辅助色、次级区域 */

  /* === Semantic Ink & Interactive Derivations (Daylight) === */
  --ink-primary: #263746;
  --ink-secondary: #4D6173;
  --ink-muted: #5F7486;
  --link-color: #38719C;
  --link-hover: #245072;

  /* === Surfaces & Structural Rules === */
  --surface-page: var(--color-warm-white);
  --surface-subtle: var(--color-sky-tint);
  --surface-muted: var(--color-mist-blue);
  --surface-hover: rgba(234, 244, 251, 0.65);
  --surface-mist-soft: rgba(213, 230, 240, 0.22);
  --surface-header: rgba(248, 247, 242, 0.74);

  --line-hairline: rgba(38, 55, 70, 0.12);
  --line-subtle: rgba(38, 55, 70, 0.08);
  --line-accent: rgba(137, 195, 235, 0.55);
  --border-tint: rgba(137, 195, 235, 0.36);

  --tooltip-bg: #263746;
  --tooltip-fg: #F8F7F2;
  --dot-color: rgba(137, 195, 235, 0.48);
  --year-stroke: rgba(38, 55, 70, 0.24);
  --selection-bg: #D5E6F0;

  /* === Forget-Me-Not SVG Tokens === */
  --fmn-backdrop: #EAF4FB;
  --fmn-petal-main: #89C3EB;
  --fmn-petal-soft: #D5E6F0;
  --fmn-core-bg: #F8F7F2;
  --fmn-stem-ink: #263746;
}

/* === Night Mode — Same Ink-Blue & Forget-Me-Not Spectrum === */
:root[data-theme="dark"] {
  color-scheme: dark;

  --ink-primary: #E8EFF4;
  --ink-secondary: #B4C5D4;
  --ink-muted: #8BA2B6;
  --link-color: #89C3EB;
  --link-hover: #B4DAF4;

  --surface-page: #16202A;
  --surface-subtle: #1E2C39;
  --surface-muted: #293B4C;
  --surface-hover: rgba(41, 59, 76, 0.54);
  --surface-mist-soft: rgba(41, 59, 76, 0.36);
  --surface-header: rgba(22, 32, 42, 0.72);

  --line-hairline: rgba(213, 230, 240, 0.14);
  --line-subtle: rgba(213, 230, 240, 0.08);
  --line-accent: rgba(137, 195, 235, 0.42);
  --border-tint: rgba(137, 195, 235, 0.26);

  --tooltip-bg: #E8EFF4;
  --tooltip-fg: #16202A;
  --dot-color: rgba(137, 195, 235, 0.32);
  --year-stroke: rgba(213, 230, 240, 0.28);
  --selection-bg: #2D4A63;

  --fmn-backdrop: #1E2C39;
  --fmn-petal-main: #89C3EB;
  --fmn-petal-soft: #3D5972;
  --fmn-core-bg: #16202A;
  --fmn-stem-ink: #D5E6F0;
}

/* Peripheral Low-Contrast Dot Matrix (Strictly peripheral / decorative zones only) */
.dot-field {
  background-image: radial-gradient(var(--dot-color) 1.2px, transparent 1.2px);
  background-size: 16px 16px;
  pointer-events: none;
  user-select: none;
}
```
