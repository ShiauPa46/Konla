---
name: myosotis-geometry-design
description: >-
  Applies the Myosotis Geometry Design system (Quiet Organic Geometry) when designing,
  building, or refactoring personal websites, editorial blogs, portfolios, or UI components.
  Use when the user asks to design or style a page, component, or site in the Myosotis
  Geometry Design style, maintain visual consistency on shiaupa.top, or create quiet,
  editorial, organic-geometric light/dark interfaces.
---

# Myosotis Geometry Design

**Myosotis Geometry Design** (*Quiet Organic Geometry* — Contemporary Editorial Minimalism + Organic Geometric Graphic Design) is a calm, airy, personal publication design language anchored in the Forget-Me-Not (*Myosotis*) blossom, early-summer sky blues, warm paper surfaces, disciplined bilingual typography, and asymmetric editorial composition.

## Core Design Principles

1. **Graphic freedom, typographic clarity** — Organic geometric shapes may float or crop asymmetrically, but information hierarchy and reading comfort always come first.
2. **Whitespace as material** — Generous margins and open breathing room create rhythm; never fill space with decorative clutter.
3. **Form over effects** — Rely on hairline rules (`1px`), flat tonal layers, proportion, and organic SVG geometry rather than drop shadows, gradients, or glows.
4. **Quiet personal sensibility** — Design like an independent print/digital notebook or personal collection, never a SaaS landing page or generic AI template.
5. **Coherent Day & Twilight parity** — Dark mode is the twilight extension of the exact same ink-blue and forget-me-not spectrum, never generic pitch-black or neon dark UI.

## Strict Prohibitions

Never introduce any of the following:
- Blue-purple AI/SaaS gradients, neon accents, glowing elements, or heavy elevation shadows.
- Card-heavy glassmorphism / Liquid Glass UI (a subtle translucent Gaussian blur is allowed **only** on the sticky top navigation bar for scroll legibility—never on cards or content panels).
- Skeuomorphic textures (realistic paper grain, leather, wood, spiral rings, crinkled masking tape, 3D buttons).
- Pill-button/card stacking everywhere; prefer hairline-ruled editorial lists and flat tonal blocks.
- Continuous spinning graphics, floating particle backgrounds, heavy scroll parallax, or cute/cartoonish floral clip-art.
- Overuse of `font-style: italic` — reserve italic strictly for actual quotations (`<blockquote>`) and inline emphasis (`<em>`); display titles, English brand names, and headings remain upright.
- Background patterns or dot matrices behind body copy or article reading areas.

## Quick Reference

### 1. Color Palette (Light & Dark)

| Role | Light Mode (Daylight) | Dark Mode (Twilight) | Usage |
|---|---|---|---|
| **Forget-Me-Not Blue** | `#89C3EB` | `#89C3EB` | Brand motifs, active borders, progress fill, dark-mode links |
| **Sky Tint** | `#EAF4FB` | `#1E2C39` | Secondary panels, code/quote fills, subtle hover wash |
| **Paper Canvas** | `#F8F7F2` | `#16202A` | Primary page background (pure & clean in reading views) |
| **Primary Ink** | `#263746` | `#E8EFF4` | Headings, body copy, strong structural accents |
| **Mist Blue** | `#D5E6F0` | `#293B4C` | Secondary petals, subtle dividers, muted backdrops |
| **Interactive Link** | `#38719C` (hover `#245072`) | `#89C3EB` (hover `#B4DAF4`) | Accessible links & active small text (WCAG AA+) |

> Never place `#89C3EB` directly on `#F8F7F2` for small body or link text; always use deepened `#38719C` in light mode. Full token sheet & FOUC-free theme script: [tokens-and-themes.md](./references/tokens-and-themes.md).

### 2. Three-Group Bilingual Typography

Latin faces precede CJK faces so English uses the designated Latin typeface and Chinese falls back cleanly to the designated CJK typeface. Set `font-synthesis-weight: none` on `html`.

| Group | CSS Variable | Font Stack | Weight & Semantic Role |
|---|---|---|---|
| **Display / Headings** | `--font-display` | `'Libre Baskerville', 'Noto Serif SC', serif` | `font-weight: 500` — Chinese hits Noto Serif SC Medium 500; Latin Libre Baskerville maps naturally to 400 Regular without faux bold. Used for site titles, English brand titles, page/article headings, archive years. |
| **Body / UI** | `--font-body` | `'Lato', 'Noto Sans SC', sans-serif` | `font-weight: 400` — Body prose, navigation, buttons, tags, descriptions, copyright. |
| **Mono / Metadata** | `--font-mono` | `'M PLUS Code Latin', 'Noto Sans SC', monospace` | `font-weight: 400` — Strictly semantic: code blocks, dates, index/track numbers, reading time, domain/host labels, counts. |

### 3. Forget-Me-Not Symbol Hierarchy

Keep graphic density sparse. Use theme-aware CSS variables (`--fmn-*`) inside every SVG so motifs blend seamlessly into both light and dark canvases:
- **Primary (`hero`)**: Low-frequency asymmetric 5-petal organic blossom with negative-space core, scorpioid cyme arc, and cropped sky backdrop (Homepage hero only).
- **Brand Mark (`mark`)**: Compact `16–22px` abstract 5-petal emblem (Navbar & Footer).
- **Secondary (`petal`)**: Detached 1–2 organic petals + thin arc (Section headers, article colophon end-mark, 404).
- **Auxiliary (`stem`)**: Slender curved bud-and-dot trajectory (Page header accents, subtle margin ornaments).
- **Dot Matrix (`.dot-field`)**: Sparse, low-contrast radial dots allowed **only** in peripheral outer corners (Hero, About, Notebook header margin)—never behind prose.

Detailed SVG construction rules and component patterns (frosted navbar with collapsing title, ruled lists, reading view, taped-cover notebook spread, vector CC badge): [motif-and-patterns.md](./references/motif-and-patterns.md).

## Implementation Workflow

When applying Myosotis Geometry Design to a new page or component:

1. **Anchor to existing tokens**: Read [tokens-and-themes.md](./references/tokens-and-themes.md) and reuse CSS custom properties (`--surface-*`, `--ink-*`, `--line-*`, `--fmn-*`) instead of hardcoding hex colors.
2. **Compose with editorial structure**:
   - Use wide (`1080px`), editorial (`920px`), and reading (`700px`) containers with generous fluid gutters (`clamp(1.25rem, 3.5vw, 2.5rem)`).
   - Prefer asymmetric 2-column splits on desktop that re-compose (not shrink) into clean single-column flows on mobile.
   - Replace card grids with hairline-ruled lists whenever presenting articles, tracks, or index items.
3. **Apply subtle, quiet motion**: Use `--ease-quiet: cubic-bezier(0.22, 1, 0.36, 1)` for underline extensions, gentle background washes, subtle hover shifts (`1–2px`), and slight blossom rotation. Always honor `@media (prefers-reduced-motion: reduce)`.
4. **Verify before finishing**:
   - Check both **Light** and **Dark** themes for color harmony, SVG integration, and WCAG AA contrast (`>= 4.5:1` for normal text/links).
   - Confirm zero horizontal overflow on narrow mobile viewports (`<= 600px`) and clean `white-space: nowrap` protection on navigation controls.
   - Confirm clear keyboard `:focus-visible` outlines and clean build output with zero broken assets or links.
