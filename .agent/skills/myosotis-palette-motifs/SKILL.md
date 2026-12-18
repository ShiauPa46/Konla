---
name: myosotis-palette-motifs
description: >-
  Provides the Myosotis color palette (light Daylight + dark Twilight tokens) and the
  Forget-Me-Not (勿忘草) organic geometric motif series (hero, mark, petal, stem, dot-field,
  favicon). Use when the user asks to apply the Myosotis / 勿忘草 colors, add forget-me-not
  decorative graphics, icons or favicons, or keep palette and motifs consistent on any page or project.
---

# Myosotis Palette & Motifs

专注 **勿忘草色彩体系（日间 / 同色系夜间）** 与 **勿忘草有机几何装饰图案系列**，可独立复用至任意页面或项目，保持清新、安静、克制的视觉辨识度。

## 色彩体系

### 核心五色与夜间映射

| 名称 / 职责 | 日间模式 (Daylight) | 夜间模式 (Twilight) | 使用场景 |
|---|---|---|---|
| **勿忘草蓝** (`--color-forget-me-not`) | `#89C3EB` | `#89C3EB` | 品牌图形主花瓣、进度条、边框强调、夜间链接 |
| **晴空浅蓝** (`--color-sky-tint`) | `#EAF4FB` | `#1E2C39` | 辅助背景、引用/代码块填充、轻度悬停底色 |
| **暖白 / 夜纸面** (`--color-warm-white`) | `#F8F7F2` | `#16202A` | 页面主背景画布（正文阅读区保持纯净无底纹） |
| **墨蓝灰 / 月白** (`--color-ink`) | `#263746` | `#E8EFF4` | 标题、正文主文字、结构线基准色 |
| **雾蓝** (`--color-mist-blue`) | `#D5E6F0` | `#293B4C` | 次级花瓣、次级容器、分割与过渡底色 |
| **交互链接色** (`--link-color`) | `#38719C`（悬停 `#245072`） | `#89C3EB`（悬停 `#B4DAF4`） | 链接与高亮小字（保证 WCAG AA+ 可读性） |

### 色彩使用规范与实测对比度

1. **主背景锚定**：日间以暖白 `#F8F7F2` 为主画布，夜间切换至同墨蓝系 `#16202A`，不偏移至纯黑或冷灰。
2. **禁止小字滥用浅蓝**：勿忘草蓝 `#89C3EB` 仅用于图形、装饰线或夜间链接；日间小字号文本与链接必须使用加深后的 `#38719C`。
3. **克制色相与特效**：不引入橙色或其他无关高饱和色相；不使用霓虹、发光、重渐变或拟物材质模拟。
4. **WCAG 对比度基准**：
   - 日间（对 `#F8F7F2`）：主墨 `#263746` **11.40:1** · 次级 `#4D6173` **5.98:1** · 辅助 `#5F7486` **4.52:1** · 链接 `#38719C` **4.88:1**
   - 夜间（对 `#16202A`）：主墨 `#E8EFF4` **14.19:1** · 次级 `#B4C5D4` **9.32:1** · 辅助 `#8BA2B6` **6.23:1** · 链接 `#89C3EB` **8.69:1**

完整 CSS 变量与 `.dot-field` 规则见 [palette-tokens.md](./references/palette-tokens.md)。

## 勿忘草装饰图案系列

采用稀疏图形密度：几何形态柔和有机，完整花朵低频出现，通过局部花瓣与花序弧线建立整体联系。**所有装饰矢量必须使用 `--fmn-*` CSS 变量**，以实现日/夜间自动融色。

### 1. 四级符号变体

| 变体 | ViewBox / 默认尺寸 | 形态构成 | 适用位置与频率 |
|---|---|---|---|
| **主符号 (`hero`)** | `0 0 420 420` | 抽象五瓣勿忘草 + 负空间花心 + 卷尾花序弧线 + 裁切感晴空浅蓝底块 + 虚线标定弧 | **仅首页主视觉**（全站低频出现，仅此一处） |
| **品牌微标 (`mark`)** | `0 0 32 32` (`22×22`) | 极简抽象五瓣花形，无花茎与外围色块 | 顶部导航栏、页脚及站点图标 (`favicon.svg`) |
| **次级符号 (`petal`)** | `0 0 64 42` (`44×28`) | 1–2 片分离的柔和椭圆花瓣 + 细弧线与花苞点 | 栏目眉标、文章末尾收尾花标、404 页面 |
| **辅助符号 (`stem`)** | `0 0 120 24` (`96×24`) | 舒展的细弧线与小圆点、小花苞轨迹 | 归档/友链页眉装饰、文章页眉边注 |

### 2. 花朵绘制规范与动态

- **花瓣构造**：5 片带轻微角度/长宽不对称的柔和椭圆；4 片主瓣使用 `var(--fmn-petal-main)`（透明度 `0.86–1.0` 错落），1 片左上瓣使用 `var(--fmn-petal-soft)` 制造自然层次。
- **花心负空间**：外环填充 `var(--fmn-core-bg)`（与画布同色形成镂空感），中心叠小浅蓝点与 `var(--fmn-stem-ink)` 细籽点。
- **外围点阵 (`.dot-field`)**：`1.2px` 低对比径向圆点（`16px` 间距），**仅允许**出现在页面外围角落或主视觉局部留白边缘，**严禁**铺在正文、歌词或列表背景之后。
- **克制动效**：仅允许鼠标悬停时轻微旋转（`hero` 约 `4deg`，`mark` 约 `12deg`，使用 `cubic-bezier(0.22, 1, 0.36, 1)`），严禁持续自转，并遵守 `prefers-reduced-motion: reduce`。

## 使用与资源文件

- **CSS 变量定义**：从 [references/palette-tokens.md](./references/palette-tokens.md) 复制日间 `:root`、夜间 `:root[data-theme="dark"]` 变量与 `.dot-field`。
- **Astro 组件**：直接复用 [resources/ForgetMeNot.astro](./resources/ForgetMeNot.astro)（支持 `variant="hero" | "mark" | "petal" | "stem"` 与 `size` 属性）。
- **网页图标**：[resources/favicon.svg](./resources/favicon.svg) 已内置 `prefers-color-scheme: dark` 自适应配色。
- **独立 SVG 矢量文件**（已内置日间色 fallback，可在任意 HTML/CSS/设计工具中使用，若宿主定义 `--fmn-*` 变量仍会自动跟随主题）：
  - [fmn-hero.svg](./resources/svg/fmn-hero.svg)
  - [fmn-mark.svg](./resources/svg/fmn-mark.svg)
  - [fmn-petal.svg](./resources/svg/fmn-petal.svg)
  - [fmn-stem.svg](./resources/svg/fmn-stem.svg)
