# Konla 技术栈与工程规范

> 状态：`v0.3.0-alpha` 已在 `pre` 分支完成开发（待用户测试后打 Tag 合并至 `main`），通过 **12 个测试文件 / 55 项单元测试**、Web/PWA 预缓存 **221 项资产**（`18088.10 KiB`）、Capacitor 9 Android 同步与只读真实 Anki/Excel 样本校验。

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
| **压缩归档** | `fflate` | `0.8.4` | 零依赖轻量 ZIP 打包与解包，支撑 `.zip`（兼容历史 `.konla`）语言包导入导出 |
| **Excel 互导** | `read-excel-file` + `write-excel-file` | `9.3.32` / `4.1.23` | 浏览器端懒加载 `.xlsx` 双向读写，支持中文表头/词性映射与双工作表导出 |
| **Anki 互导** | `sql.js` + `fzstd` | `1.17.0` / `0.1.1` | 浏览器端/Node 端离线解析与构建 `.apkg` SQLite + Zstd 数据库，惰性 `DOMParser` 提取文本与内嵌图片 |
| **PWA 离线与更新** | `vite-plugin-pwa` + `workbox-window` | `registerType: 'prompt'` + `cleanupOutdatedCaches: true` + `runtimeCaching` | 全本地字体与核心资源预缓存（221 项资源）及 Google Fonts China CDN 离线缓存；原生 Capacitor 构建通过 `pwa-register-noop.ts` 禁用 SW |

---

## 2. 状态管理、校验与本地持久化

| 模块 | 选型 | 位置 / 规划 | 说明 |
| :--- | :--- | :--- | :--- |
| **UI / 主题状态** | Zustand | `src/stores/theme-store.ts` | 管理三态主题偏好（`system \| light \| dark`）、解析后主题、词头字体（默认 `'sans'`，可切换 `'serif'`）、界面缩放（`uiScaleMode` / `uiScale` → `--konla-ui-scale`）、原生状态栏联动与跨标签页同步 |
| **业务工作区状态** | Zustand | `src/stores/workspace-store.ts` | 管理激活项目、词表/关联、项目复制、示例载入与取消（`removeExampleWorkspace`）、自定义字体注册/自动绑定、词条图片上传/清理与导入导出入口 |
| **契约与工厂** | Zod | `src/domain/schemas.ts` / `project-factory.ts` | 对 `Project`（含 `ipaRules` / `autoGenerateIpa`）、`LexicalEntry`（含 `images`）、`LexicalRelation` 与导入数据校验；提供 `createDraftEntry` 创建无占位符空白草稿 |
| **版本与更新日志** | TypeScript 静态数据 | `src/data/changelog.ts` + `CHANGELOG.md` | 向设置页「关于 Konla」提供 `APP_VERSION`（`v0.3.0-alpha`）与三语结构化更新日志（`getChangelogEntries(locale)`） |
| **本地数据库** | Dexie.js / Capacitor SQLite | `src/repositories/` | Web 使用 `DexieLexiconRepository`；原生 Android 使用 `SqliteLexiconRepository`（`konla.db` + 文件系统资产）；对外统一暴露 `LexiconRepository` |
| **UI 交互与节日状态** | Zustand | `src/stores/ui-store.ts` | 管理手机端二级页底栏隐藏（`mobileDetailOpen`）与圣诞季彩蛋/飘雪/问候开关（持久化至 `localStorage`） |
| **多语言架构** | Zustand + 类型安全词典 | `src/i18n/{types,zh-CN,zh-TW,en,index}.ts` + `src/stores/locale-store.ts` | 内置简体中文、臺灣繁體（嚴格區分「語言」與「文字 / 書寫系統」）与 English，持久化至 `konla-locale` 并同步 `<html lang>` 与 `document.title` |

---

## 3. 7 字体离线排版体系

Konla 针对造语词典的混合文字系统（拉丁扩展、国际音标 IPA、西里尔扩展、CJK 中文与等宽词源对齐）构建了全本地离线字体栈，定义于 [fonts.css](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/styles/fonts.css) 与 [tokens.css](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/styles/tokens.css)：

1. **官方 `Lato 2.015`（UI 无衬线基础字体）**
   - 放弃 `@fontsource/lato`（仅 241 个拉丁字形，存在西里尔/IPA 缺字回退），改用 `latofonts.com` 官方 `Lato2OFLWeb.zip` 完整字库 `.woff2`（`300/400/500/600/700` 常规与斜体，Regular 含 2,164 码位），置于 `src/assets/fonts/lato/`。
2. **官方未拆分子集 `Noto Sans` & `Noto Serif`（可变 TTF，词头与核心正文字体）**
   - 放弃 `@fontsource-variable/noto-sans` 与 `noto-serif`（子集拆分导致 `қ` `U+049B`、`ү` `U+04AF` 触发 Fallback），改用 Google Fonts 官方未拆分子集 `NotoSans-Variable.ttf`（3,094 码位）与 `NotoSerif-Variable.ttf`（2,965 码位）及斜体，置于 `src/assets/fonts/noto/`。
   - 词头默认 `Noto Sans`（`v0.3.0-alpha` 起），可在个性化设置切换为 `Noto Serif`（通过 `:root[data-headword-font="serif"]` 控制）。
3. **`STIX Two Text`（`@fontsource-variable/stix-two-text`）**：专用于 `/.../` 与 `[...]` 国际音标 IPA 及音系规则文本，确保双唇/边擦/重音附加符精准对齐。
4. **`Roboto Slab`（`@fontsource-variable/roboto-slab`）**：数字统计、KPI 徽章与辅助强调字体。
5. **`Iosevka Charon Mono`（`@fontsource/iosevka-charon-mono`）**：等宽代码、键名与莱比锡逐词对齐标注字体；`--konla-font-mono` 中必须将西文等宽回退（`ui-monospace`, `'Cascadia Mono'`, `'SFMono-Regular'`, `Menlo`, `Consolas`）置于比例 CJK 字体之前，保障等宽网格对齐。
6. **CJK 思源字体栈（本地优先 + CDN 离线缓存）**：[index.html](file:///c:/Users/Shiau/Documents/codeInGit/Konla/index.html) 通过 `fonts.googleapis.cn` 按需引入 `Noto Sans SC/TC` 与 `Noto Serif SC/TC` 并由 Workbox 运行时缓存（确保手机端一致呈现思源字体）；`:root:lang(zh-TW)` 下自动优先选用 `TC` 台湾字形，同时保留系统思源/苹方/微软雅黑作为回退。
7. **造语自定义字体插槽（`--konla-font-conlang-custom`）**：已在 [custom-font-loader.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/lib/custom-font-loader.ts) 与项目设置页落地，支持上传 `.woff2` / `.ttf` / `.otf` 文件存入 IndexedDB 并动态注入 `FontFace`。

> **CSS 工程铁律**：`src/styles/fonts.css` 中所有外部 `@import` 语句必须严格排在 `@font-face` 规则之前，否则 Vite / PostCSS 将忽略或报错。

---

## 4. 测试、质量与部署

- **单元测试**：Vitest + `@testing-library/react` + `jsdom`（`vitest.config.ts` 通过 `src/test/pwa-register-stub.ts` 别名 stub `virtual:pwa-register`；`src/test/setup.ts` 包含 Node 26 `localStorage` 内存 Polyfill 及 `matchMedia`/`ResizeObserver` mock），当前共 **12 个测试文件 / 55 项单元测试**（含 `v010-alpha.test.tsx`、`v020-ux-i18n.test.tsx`、`sqlite-repository.test.ts` 与 `v030-features.test.tsx`）全部通过。
- **响应式与壳层适配**：根字号采用移动端 `16px` / 桌面端 `14.5px`；桌面端使用全高侧边栏（顶部堆叠 `KonlaLogo` + 卡片式项目切换器 + 底部图标主题开关与圣诞节菜单按钮），主标题使用大号衬线字体并采用舒展 MD3 间距；[device.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/lib/device.ts) 识别手机 UA 并自动隐藏顶部 Toolbar，进入移动端二级词条编辑页时同步隐藏子工具栏与底部 4 栏 Tab Bar。
- **部署分工与 Cloudflare 工具链**：
  - **Cloudflare Workers Static Assets（唯一生产主站）**：使用根目录 [wrangler.jsonc](file:///c:/Users/Shiau/Documents/codeInGit/Konla/wrangler.jsonc)（`assets.directory: "./dist"`、`assets.not_found_handling: "single-page-application"`）处理前端路由回退；未来云同步 API 直接挂载于同一 Worker 的 `/api/*`。
  - **EdgeOne Pages（仅限 `pre` 测试预览）**：接入 `pre` 分支用于验证测试版，不再承担生产级双服务端数据互通要求。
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

---

## 5. 下一阶段演进架构（规划中）

### 5.1 第一阶段（`v0.3.0-alpha` 已落地）：Capacitor 9 Android 原生容器

| 组件 / 插件 | 职责 |
| :--- | :--- |
| `@capacitor/core@9.2.1` / `@capacitor/cli@9.2.1` / `@capacitor/android@9.2.1` | 将 `dist/` 封装为原生 Android App（`compileSdk 37` / `targetSdk 37` / `minSdk 26`，AGP 9 / Gradle 9 / Java 21） |
| `@capacitor-community/sqlite@9.0.0` | 实现 `SqliteLexiconRepository`（独立 `konla.db` 文件存储） |
| `@capacitor/filesystem@9.0.0` + `@capacitor/share@9.0.3` | 替代 WebView 不支持的 `blob:` 下载，支持保存与分享 `.zip` / `.json` / `.xlsx` / `.csv` / `.tsv` / `.apkg` / `.lift` |
| `@capacitor/app@9.0.3` | 监听物理返回键与侧滑返回手势，逐级回退（弹窗 → 编辑未保存确认 → 详情 → 词表 → 回首页 → 双击退出） |
| `@capacitor/status-bar@9.0.3` + `@capacitor/splash-screen@9.0.0` | 适配 Android 15+ Edge-to-Edge 安全区，状态栏图标明暗随 Daylight / Twilight 主题联动 |

- **构建隔离**：通过 `scripts/build-capacitor.mjs` 设置 `CAPACITOR_BUILD=1`，禁用 `VitePWA` Service Worker、仅打包 `.woff2` 字体（剔除冗余 `.woff`）并避免外部 Google Fonts 阻塞离线冷启动；`src/lib/pwa-register-noop.ts` 替换虚拟 PWA 模块。
- **图标与 CI**：配置 Spine Cyme 自适应矢量图标（`android/app/src/main/res/drawable/ic_launcher_foreground.xml`、`values/ic_launcher_background.xml`）及 `.github/workflows/android-apk.yml` 自动构建 APK 工作流。
- **运行时检测**：通过 `src/platform/`（`env` / `file-export` / `status-bar` / `back-handler`）统一封装平台能力。

### 5.2 第二阶段（`v0.4.0`）：Cloudflare Workers + D1 + R2 云同步

- **API 层**：Cloudflare Workers + `Hono`（前后端共享 `src/domain/schemas.ts` Zod 校验）。
- **数据库**：Cloudflare D1（Serverless SQLite），存储用户、会话、项目、词条、关联与增量变更游标。
- **对象存储**：Cloudflare R2，按 `SHA-256` 哈希去重存储自定义字体文件与附件。
- **鉴权**：`Authorization: Bearer <token>` + 邮箱 6 位验证码（主力）+ GitHub OAuth 2.0 PKCE（辅助）。
