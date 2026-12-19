# Konla 技术栈与工程规范

> 状态：`v0.1.0-alpha` 已发布；`[Unreleased]`（移动端体验精修、完整 IPA 2020 输入盘、三语国际化、PWA 应用内更新与节日彩蛋）已落地并通过 **10 个测试文件 / 42 项单元测试**、PWA 预缓存 **209 项资产**与桌面/移动双端实测。

## 1. 核心前端与构建栈

| 领域 | 选型 | 版本 / 细节 | 用途与选型说明 |
| :--- | :--- | :--- | :--- |
| **视图框架** | React + TypeScript | React 19 + `tsc -b` 严格类型检查 | 负责词典工作台与复杂嵌套编辑器渲染 |
| **构建工具** | Vite | Vite 7 + `@tailwindcss/vite` + Rollup `manualChunks` | 拆分为 `react-vendor`、`ui-vendor`、`data-vendor` 与业务包，消除单包体积告警并提升缓存命中 |
| **样式系统** | Tailwind CSS v4 | CSS-first `@theme inline` + 自定义 Token + `field-sizing` | 基于 Myosotis Daylight（`#F8F7F2`）与 Twilight（`#16202A`）令牌构建；移动端根字号 `16px` / 桌面端 `14.5px`；支持 `field-sizing: content` 自动换行输入（含 `scrollHeight` 回退）、`interpolate-size: allow-keywords` 与 Radix 进退场动效 |
| **UI 原语层** | Radix UI + shadcn/ui 模式 | `@radix-ui/react-*`（Dialog / Popover / Select / Tabs / Switch / Checkbox / Collapsible / Tooltip） | 放弃 `mdui` Web Components，避免 Shadow DOM 隔离导致词典嵌套表单、自定义字体与 IPA 输入器样式割裂 |
| **样式工具** | `class-variance-authority` + `clsx` + `tailwind-merge` | — | 统一组件变体与类名合并 |
| **图标库** | `lucide-react` | — | 通用 UI 图标；品牌主标识采用自研 SVG「书脊花序 · Spine Cyme」 |
| **路由与容错** | `react-router-dom` + `ErrorBoundary` | `BrowserRouter` + SPA 回退 | 管理 `/` 工作台、`/projects`、`/lexicon`、`/project-settings`、`/settings` 与 `/design-system`（收纳于开发者设置） |
| **压缩归档** | `fflate` | `0.8.4` | 零依赖轻量 ZIP 打包与解包，支撑 `.konla` 语言包导入导出 |
| **PWA 离线与更新** | `vite-plugin-pwa` + `workbox-window` | `registerType: 'prompt'` + `cleanupOutdatedCaches: true` + `runtimeCaching` | 全本地字体与核心资源预缓存（209 项资源）及 Google Fonts China CDN 离线缓存；[pwa-update.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/lib/pwa-update.ts) 提供应用内更新提示条与「检查更新」按钮，无需手动清除浏览器数据 |

---

## 2. 状态管理、校验与本地持久化

| 模块 | 选型 | 位置 / 规划 | 说明 |
| :--- | :--- | :--- | :--- |
| **UI / 主题状态** | Zustand | `src/stores/theme-store.ts` | 管理三态主题偏好（`system \| light \| dark`）、解析后主题、词头字体（`serif \| sans`）、跨标签页 `storage` 同步及系统主题监听 |
| **业务工作区状态** | Zustand | `src/stores/workspace-store.ts` | 管理激活项目、词表/关联、项目复制、示例载入与取消（`removeExampleWorkspace`）、自定义字体注册与互导入口（不直接耦合 Dexie） |
| **契约与工厂** | Zod | `src/domain/schemas.ts` / `project-factory.ts` | 对 `Project`、`LexicalEntry`、`LexicalRelation` 与导入 JSON 进行边界校验；提供 `createDraftEntry` 创建无占位符空白草稿 |
| **版本与更新日志** | TypeScript 静态数据 | `src/data/changelog.ts` + `CHANGELOG.md` | 向设置页「关于 Konla」提供 `APP_VERSION`（`v0.1.0-alpha`）与结构化更新日志 |
| **本地数据库** | Dexie.js (`dexie`) | `src/repositories/` | 封装于 `DexieLexiconRepository` 内，对外仅暴露 `LexiconRepository` 抽象接口 |
| **UI 交互与节日状态** | Zustand | `src/stores/ui-store.ts` | 管理手机端二级页底栏隐藏（`mobileDetailOpen`）与圣诞季彩蛋/飘雪/问候开关（持久化至 `localStorage`） |
| **多语言架构** | Zustand + 类型安全词典 | `src/i18n/{types,zh-CN,zh-TW,en,index}.ts` + `src/stores/locale-store.ts` | 内置简体中文、臺灣繁體（嚴格區分「語言」與「文字 / 書寫系統」）与 English，持久化至 `konla-locale` 并同步 `<html lang>` 与 `document.title` |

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
6. **CJK 思源字体栈（本地优先 + CDN 离线缓存）**：[index.html](file:///c:/Users/Shiau/Documents/codeInGit/Konla/index.html) 通过 `fonts.googleapis.cn` 按需引入 `Noto Sans SC/TC` 与 `Noto Serif SC/TC` 并由 Workbox 运行时缓存（确保手机端一致呈现思源字体）；`:root:lang(zh-TW)` 下自动优先选用 `TC` 台湾字形，同时保留系统思源/苹方/微软雅黑作为回退。
7. **造语自定义字体插槽（`--konla-font-conlang-custom`）**：已在 [custom-font-loader.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/lib/custom-font-loader.ts) 与项目设置页落地，支持上传 `.woff2` / `.ttf` / `.otf` 文件存入 IndexedDB 并动态注入 `FontFace`。

> **CSS 工程铁律**：`src/styles/fonts.css` 中所有外部 `@import` 语句必须严格排在 `@font-face` 规则之前，否则 Vite / PostCSS 将忽略或报错。

---

## 4. 测试、质量与部署

- **单元测试**：Vitest + `@testing-library/react` + `jsdom`（`vitest.config.ts` 通过 `src/test/pwa-register-stub.ts` 别名 stub `virtual:pwa-register`；`src/test/setup.ts` 包含 Node 26 `localStorage` 内存 Polyfill 及 `matchMedia`/`ResizeObserver` mock），当前共 **10 个测试文件 / 42 项单元测试**（含 `v010-alpha.test.tsx` 与 `v020-ux-i18n.test.tsx`）全部通过。
- **响应式与壳层适配**：根字号采用移动端 `16px` / 桌面端 `14.5px`；桌面端使用全高侧边栏（顶部堆叠 `KonlaLogo` + 卡片式项目切换器 + 底部图标主题开关与圣诞节菜单按钮），主标题使用大号衬线字体并采用舒展 MD3 间距；[device.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/lib/device.ts) 识别手机 UA 并自动隐藏顶部 Toolbar，进入移动端二级词条编辑页时同步隐藏子工具栏与底部 4 栏 Tab Bar。
- **部署兼容性与 Cloudflare 工具链**：
  - 纯客户端构建产物（`dist/`）可托管于 **Cloudflare Workers Static Assets** 或 **腾讯云 EdgeOne Pages**；架构保持面向未来 **Tauri** 桌面端打包与可选云同步扩展的兼容性。
  - **SPA 路由配置**：已移除触发 Cloudflare API 错误 `100324` 的 `public/_redirects`，改用根目录 [wrangler.jsonc](file:///c:/Users/Shiau/Documents/codeInGit/Konla/wrangler.jsonc)（`assets.directory: "./dist"`、`assets.not_found_handling: "single-page-application"`）处理前端路由回退。
  - 本机环境已安装 **Cloudflare CLI（`cf` `1.2.0`）**（Windows PowerShell 需使用 `cf.cmd` 调用）及 Antigravity 官方 **Cloudflare 插件**。
- **开源仓库与协议**：`https://github.com/ShiauPa46/Konla` · GNU Affero General Public License v3.0（`LICENSE`）。

### Windows PowerShell 常用开发命令

> 注意：Windows 环境下因 PowerShell 执行策略限制，请始终使用 `.cmd` 后缀调用包管理器。

```powershell
pnpm.cmd run dev        # 启动本地开发服务器
pnpm.cmd run typecheck  # 运行 TypeScript 类型检查 (tsc -b --noEmit)
pnpm.cmd run test       # 运行 Vitest 单元测试
pnpm.cmd run build      # 类型检查并生成生产与 PWA 预缓存产物
```
