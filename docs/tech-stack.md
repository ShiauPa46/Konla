# Konla 技术栈与工程规范（初稿）

> 状态：前端核心栈、设计系统、7 字体离线方案及单测框架已在 Phase 1 落地并验证；仓储与路由壳层将在 Phase 2 接入。

## 1. 核心前端与构建栈

| 领域 | 选型 | 版本 / 细节 | 用途与选型说明 |
| :--- | :--- | :--- | :--- |
| **视图框架** | React + TypeScript | React 19 + `tsc -b` 严格类型检查 | 负责词典工作台与复杂嵌套编辑器渲染 |
| **构建工具** | Vite | Vite 7 + `@tailwindcss/vite` | 快速开发热更新与产物打包 |
| **样式系统** | Tailwind CSS v4 | CSS-first `@theme inline` + 自定义 Token | 基于 Myosotis Daylight（`#F8F7F2`）与 Twilight（`#16202A`）令牌构建，禁止无 `@layer` 全局重置，零循环 CSS 变量 |
| **UI 原语层** | Radix UI + shadcn/ui 模式 | `@radix-ui/react-*`（Dialog / Popover / Select / Tabs / Switch / Checkbox / Collapsible / Tooltip） | 放弃 `mdui` Web Components，避免 Shadow DOM 隔离导致词典嵌套表单、自定义字体与 IPA 输入器样式割裂 |
| **样式工具** | `class-variance-authority` + `clsx` + `tailwind-merge` | — | 统一组件变体与类名合并 |
| **图标库** | `lucide-react` | — | 通用 UI 图标；品牌主标识采用自研 SVG「书脊花序 · Spine Cyme」 |
| **路由** | `react-router-dom` | `BrowserRouter` + `public/_redirects` SPA 回退 | 管理 `/` 应用入口与 `/design-system` 设计工坊（Phase 2 起接入多页面外壳） |
| **PWA 离线能力** | `vite-plugin-pwa` | `globPatterns: ['**/*.{js,css,html,svg,woff2,woff,ttf,json}']`，单文件上限 `5 MiB` | 全字体与核心资源本地预缓存，确保断网与弱网环境离线可用 |

---

## 2. 状态管理、校验与本地持久化

| 模块 | 选型 | 位置 / 规划 | 说明 |
| :--- | :--- | :--- | :--- |
| **UI / 主题状态** | Zustand | `src/stores/theme-store.ts` | 管理三态主题偏好（`system \| light \| dark`）、解析后主题、词头字体（`serif \| sans`）、跨标签页 `storage` 同步及系统主题监听 |
| **契约校验** | Zod | `src/domain/schemas.ts` | 对 `Project`、`LexicalEntry`、`LexicalRelation` 与导入 JSON 进行严格边界校验 |
| **本地数据库** | Dexie.js (`dexie`) | Phase 2 落地于 `src/repositories/` | 依赖已安装；通过抽象 `LexiconRepository` 接口隔离 IndexedDB 细节 |
| **多语言架构** | 结构化词典对象 | `src/i18n/zh-CN.ts` | 默认 `zh-CN`，后续可扩展 `.po` 或多语包 |

---

## 3. 7 字体离线排版体系

Konla 针对造语词典的混合文字系统（拉丁扩展、国际音标 IPA、西里尔扩展、CJK 中文与等宽词源对齐）构建了全本地离线字体栈，定义于 [fonts.css](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/styles/fonts.css) 与 [tokens.css](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/styles/tokens.css)：

1. **官方 `Lato 2.015`（UI 无衬线基础字体）**
   - 放弃 `@fontsource/lato`（仅 241 个拉丁字形，存在西里尔/IPA 缺字回退），改用 `latofonts.com` 官方 `Lato2OFLWeb.zip` 完整字库 `.woff2`（`300/400/500/600/700` 常规与斜体，Regular 含 2,164 码位），置于 `src/assets/fonts/lato/`。
2. **官方未拆分子集 `Noto Sans` & `Noto Serif`（可变 TTF，词头与核心正文字体）**
   - 放弃 `@fontsource-variable/noto-sans` 与 `noto-serif`（子集拆分导致 `қ` `U+049B`、`ү` `U+04AF` 触发 Fallback），改用 Google Fonts 官方未拆分子集 `NotoSans-Variable.ttf`（3,094 码位）与 `NotoSerif-Variable.ttf`（2,965 码位）及斜体，置于 `src/assets/fonts/noto/`。
   - 词头默认 `Noto Serif`，可在个性化设置切换为 `Noto Sans`（通过 `:root[data-headword-font="sans"]` 控制）。
3. **`STIX Two Text`（`@fontsource-variable/stix-two-text`）**：专用于 `/.../` 与 `[...]` 国际音标 IPA 及音系规则文本，确保双唇/边擦/重音附加符精准对齐。
4. **`Roboto Slab`（`@fontsource-variable/roboto-slab`）**：数字统计、KPI 徽章与辅助强调字体。
5. **`Iosevka Charon Mono`（`@fontsource/iosevka-charon-mono`）**：等宽代码、键名与莱比锡逐词对齐标注字体；`--konla-font-mono` 中必须将西文等宽回退（`ui-monospace`, `'Cascadia Mono'`, `'SFMono-Regular'`, `Menlo`, `Consolas`）置于比例 CJK 字体之前，保障等宽网格对齐。
6. **系统 CJK 字体栈**：优先调用系统 `Noto Sans CJK` / `Noto Serif CJK` / 思源字体，避免打包数十 MB 中文字库。
7. **造语自定义字体插槽（`--konla-font-conlang-custom`）**：Phase 2 将开放项目级自定义字库上传与动态 `@font-face` 注入，直接绑定该 CSS 变量。

> **CSS 工程铁律**：`src/styles/fonts.css` 中所有外部 `@import` 语句必须严格排在 `@font-face` 规则之前，否则 Vite / PostCSS 将忽略或报错。

---

## 4. 测试、质量与部署

- **单元测试**：Vitest + `@testing-library/react` + `jsdom`（`vitest.config.ts`，`src/test/setup.ts` 包含 Node 26 `localStorage` 内存 Polyfill 及 `matchMedia`/`ResizeObserver` mock）。
- **端到端测试（规划）**：Playwright（覆盖核心词条增删改查、离线 PWA 行为与响应式双滚动条）。
- **部署兼容性**：纯客户端构建产物（`dist/`）可直接托管于 **Cloudflare Workers / Pages** 与 **腾讯云 EdgeOne Pages**（已配置 `public/_redirects`）；架构保持面向未来 **Tauri** 桌面端打包与可选云同步扩展的兼容性。
- **开源协议**：GNU Affero General Public License v3.0（`LICENSE`）。

### Windows PowerShell 常用开发命令

> 注意：Windows 环境下因 PowerShell 执行策略限制，请始终使用 `.cmd` 后缀调用包管理器。

```powershell
pnpm.cmd run dev        # 启动本地开发服务器
pnpm.cmd run typecheck  # 运行 TypeScript 类型检查 (tsc -b --noEmit)
pnpm.cmd run test       # 运行 Vitest 单元测试
pnpm.cmd run build      # 类型检查并生成生产与 PWA 预缓存产物
```
