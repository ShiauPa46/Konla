# Myosotis Geometry Design — Tokens, Themes & Typography

## Complete CSS Custom Properties

```css
:root {
  color-scheme: light;

  /* Core Forget-Me-Not Palette */
  --color-forget-me-not: #89C3EB;
  --color-sky-tint: #EAF4FB;
  --color-warm-white: #F8F7F2;
  --color-ink: #263746;
  --color-mist-blue: #D5E6F0;

  /* Semantic Ink & Links (Daylight — Verified WCAG AA/AAA) */
  --ink-primary: #263746;      /* 11.40:1 on #F8F7F2 */
  --ink-secondary: #4D6173;    /*  5.98:1 on #F8F7F2 */
  --ink-muted: #5F7486;        /*  4.52:1 on #F8F7F2 */
  --link-color: #38719C;       /*  4.88:1 on #F8F7F2, 4.70:1 on #EAF4FB */
  --link-hover: #245072;       /*  7.94:1 on #F8F7F2 */

  /* Surfaces & Structural Hairlines */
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

  /* Forget-Me-Not SVG Theme Tokens */
  --fmn-backdrop: #EAF4FB;
  --fmn-petal-main: #89C3EB;
  --fmn-petal-soft: #D5E6F0;
  --fmn-core-bg: #F8F7F2;
  --fmn-stem-ink: #263746;

  /* Three-Group Bilingual Typography */
  --font-display: 'Libre Baskerville', 'Noto Serif SC', serif;
  --font-body: 'Lato', 'Noto Sans SC', sans-serif;
  --font-mono: 'M PLUS Code Latin', 'Noto Sans SC', monospace;
  --weight-display: 500;

  /* Layout Measure & Fluid Gutter */
  --container-wide: 1080px;
  --container-editorial: 920px;
  --container-reading: 700px;
  --gutter: clamp(1.25rem, 3.5vw, 2.5rem);

  /* Editorial Restraint Radii */
  --radius-xs: 2px;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-full: 9999px;

  /* Quiet Motion Curves */
  --ease-quiet: cubic-bezier(0.22, 1, 0.36, 1);
  --duration-fast: 180ms;
  --duration-base: 300ms;
  --duration-slow: 520ms;
}

/* Harmonized Twilight Dark Mode */
:root[data-theme="dark"] {
  color-scheme: dark;

  --ink-primary: #E8EFF4;      /* 14.19:1 on #16202A */
  --ink-secondary: #B4C5D4;    /*  9.32:1 on #16202A */
  --ink-muted: #8BA2B6;        /*  6.23:1 on #16202A */
  --link-color: #89C3EB;       /*  8.69:1 on #16202A, 7.51:1 on #1E2C39 */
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
```

## Google Fonts Import

Load all five faces in a single CSS2 request:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,300;0,400;0,700;1,400&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=M+PLUS+Code+Latin:wght@400;500;600&family=Noto+Sans+SC:wght@400;700&family=Noto+Serif+SC:wght@500&display=swap"
  rel="stylesheet"
/>
```

### Typography Mechanics
- Always set `font-synthesis-weight: none;` on `html`.
- When display headings use `font-family: var(--font-display); font-weight: 500;`, CSS Fonts Level 4 weight matching maps `500` to `Libre Baskerville 400` (since Libre Baskerville has only 400/700) while matching `Noto Serif SC 500` (Medium) exactly.
- Keep English titles and brand names upright (`font-style: normal`). Reserve italic exclusively for quotes (`<blockquote>`) and prose emphasis (`<em>`).

## FOUC-Free Theme Initialization

Place an inline blocking script inside `<head>` before styles paint so returning visitors and system-dark users never see a light flash:

```html
<meta name="theme-color" content="#F8F7F2" id="theme-color-meta" />
<script>
  (function () {
    try {
      var stored = localStorage.getItem("theme");
      var prefersDark =
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;
      var theme = stored === "dark" || stored === "light"
        ? stored
        : prefersDark ? "dark" : "light";
      document.documentElement.dataset.theme = theme;
      var meta = document.getElementById("theme-color-meta");
      if (meta) meta.setAttribute("content", theme === "dark" ? "#16202A" : "#F8F7F2");
    } catch (e) {}
  })();
</script>
```
