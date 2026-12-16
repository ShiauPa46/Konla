# Myosotis Geometry Design — Motifs & Component Patterns

## 1. Forget-Me-Not (*Myosotis*) Geometric Motif System

Extract organic geometry from the Forget-Me-Not rather than using realistic botanical photos or childish 5-petal clip-art:
- **Petals**: Soft ellipses / teardrops with slight natural asymmetry (4 primary petals in `var(--fmn-petal-main)` at varied opacities `0.86–1.0`, 1 softer petal in `var(--fmn-petal-soft)`).
- **Core**: Negative-space circle filled with `var(--fmn-core-bg)` (matches the canvas in both light and dark modes) + small inner blue halo + crisp ink seed dot (`var(--fmn-stem-ink)`).
- **Inflorescence**: Scorpioid cyme arc (`stroke-width: 1–1.2px`, low-opacity `var(--fmn-stem-ink)`) with 2–3 graduated drifting buds/petals.

### Four Disciplined Variants
1. **`hero`** (`viewBox="0 0 420 420"`): Full asymmetric blossom + large cropped sky backdrop + mist-blue overlapping oval + cyme stem + dashed registration arc. Appears **once** on the homepage hero; rotates gently `4deg` on hover around its core `(0, 0)`.
2. **`mark`** (`16–22px`, `viewBox="0 0 32 32"`): Minimal brand emblem for Navbar and Footer; rotates `12deg` when parent link hovers.
3. **`petal`** (`38–76px`, `viewBox="0 0 64 42"`): Detached pair of soft petals along a slender arc. Used for section kickers, article colophon end-marks, and 404 pages.
4. **`stem`** (`76–112px`, `viewBox="0 0 120 24"`): Horizontal curved bud trajectory for archive/directory headers and article top dividers.

### Peripheral Dot Matrix Rule
```css
.dot-field {
  background-image: radial-gradient(var(--dot-color) 1.2px, transparent 1.2px);
  background-size: 16px 16px;
  pointer-events: none;
  user-select: none;
}
```
Restrict `.dot-field` strictly to outer corner margins (e.g., upper-right behind the hero graphic, about opening corner, or notebook spread corner). **Never** place dot patterns behind prose, lists, or lyrics.

---

## 2. Core Component Patterns

### Frosted Minimalist Sticky Navbar
- Full-width `sticky` bar (`top: 0`) with `background-color: var(--surface-header)`, `backdrop-filter: blur(14px) saturate(1.15)`, and `1px solid var(--line-hairline)` bottom border.
- **No redundant "Home" link**: Clicking the brand emblem/title returns to `/`.
- **Collapsible Intro Brand Title**: On entry, display full site title for `1000ms`, then smoothly collapse intermediate characters (`max-width`, `opacity`, subtle `2.5px` blur, `-2px` Y-shift). Re-expand on `:hover` / `:focusin`. On narrow viewports (`<= 600px`), hide the right navigation controls via `.brand:not(.is-collapsed) + .header-right` while the full title is expanded so nav text (`white-space: nowrap`) never wraps vertically.
- **Underline Hover**: Nav links use a `1.5px` pseudo-element scaling horizontally from left (`scaleX(0)` → `scaleX(1)`).

### Editorial Ruled Lists (Anti-Card Pattern)
- Used for homepage recent writing, year-grouped archives, tag pages, and playlists.
- Desktop grid: `mono index + date` | `Display title + body subtitle` | `inline hairline tags`.
- Separated by `1px solid var(--line-hairline)`, subtle `var(--surface-hover)` tint on hover, and a right-gliding arrow (`translateX(-4px)` → `0`).
- **Year-Grouped Archives**: Asymmetric 2-column grid (`11rem` sticky Display year numeral stroked subtly in `var(--year-stroke)` + post count on left; ruled post list on right).

### Pure Reading Surface (Article Page)
- Centered reading column (`--container-reading: 700px`), warm-white / twilight solid canvas with zero background textures.
- `1.05rem` body size, `1.92` line-height.
- `h2` anchored with a `2.5px solid var(--color-forget-me-not)` left bar; `blockquote` uses `2.5px` forget-me-not left rule + `var(--surface-subtle)` wash; `code` / `pre` use `--font-mono` over `var(--surface-subtle)` with hairline border.
- Conclude articles with a centered hairline + `ForgetMeNot` `petal` end-mark, followed by Prev/Next navigation.

### Notebook Spread Pattern (e.g. Listening Notes Music Player)
- Evokes *"pasting an album cover into a quiet notebook"* without skeuomorphic textures:
  - Asymmetric 2-column open spread framed by `1px solid var(--line-hairline)`: left specimen page in `var(--surface-subtle)` + right reading/index page in `var(--surface-page)`.
  - **Taped Cover Mount**: Uncropped `1:1` square cover inside a `7px` paper mat (`border: 1px solid var(--line-hairline)`), tilted `-0.8deg` at rest (levels to `0deg` + `-2px` lift on hover), secured by two flat translucent forget-me-not blue geometric strips (`rgba(137, 195, 235, 0.42)` light / `0.25` dark) angled `-32deg` at opposite corners.
  - **Scrollable Lyrics / Notes Viewport**: Clean vertical scroll with soft top/bottom CSS `mask-image` gradient fade, active line marked with `2px` forget-me-not left accent + inner-container `scrollTo` (never hijacking window scroll).

### Quiet Colophon Footer & Harmonized Vector Badges
- Keep footer minimal and free of duplicate top-nav links: Brand identity, legal/ICP + copyright (`--font-body`, Lato) and concise license notice stacked cleanly via line breaks (no internal divider lines).
- Any external emblem (such as a `CC BY-NC-ND 4.0` badge) should be redrawn as crisp inline SVG mapped to the site's exact light/dark surface and ink variables (`var(--surface-muted)`, `var(--ink-primary)`, `var(--surface-page)`).

---

## 3. Interaction & Accessibility Checklist

- **Motion**: Use `--ease-quiet` (`cubic-bezier(0.22, 1, 0.36, 1)`) and short durations (`180ms`–`520ms`). Always include a global `@media (prefers-reduced-motion: reduce)` rule disabling animations and transitions.
- **Focus**: Global `:focus-visible { outline: 2px solid var(--link-color); outline-offset: 3px; border-radius: 2px; }`.
- **Responsive**: Re-arrange grids into comfortable vertical stacks on `<= 860px` / `<= 600px`; set `overflow-x: clip` on `html, body` and verify zero horizontal scroll.
