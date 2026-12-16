# Konla — 技术栈与架构说明（Tech Stack）

## 一、核心技术栈

| 层次 | 选型 | 版本/说明 |
|---|---|---|
| 前端框架 | React + TypeScript | React `^18.3.1` + TypeScript `strict: true` |
| 构建与 PWA | Vite + `vite-plugin-pwa` | Vite `^6.0.0` + Workbox 自动生成离线 Service Worker 与 Web Manifest |
| 样式与排版 | Tailwind CSS + CSS Variables + `@tailwindcss/container-queries` | `@fontsource/{lato,noto-serif,roboto-slab}` 本地离线字体打包 + CJK 本地/Google Fonts 回退 |
| 无障碍原语 | Radix UI + Lucide Icons | Dialog / Select / Tabs / Popover / Tooltip / ContextMenu / DropdownMenu / Collapsible / Switch / Checkbox |
| 状态管理 | Zustand | 主题（`useThemeStore`）、应用上下文（`useAppStore`）、词典查询（`useLexiconStore`）、通知（`useToastStore`） |
| 本地持久化与校验 | Dexie.js (IndexedDB) + Zod | Local-first 零后端存储与导入备份强类型结构校验 |
| 路由与部署 | React Router + Vercel | 客户端路由配合 [vercel.json](../vercel.json) SPA Rewrite 规则 |
| 质量验证 | Vitest + Testing Library + `fake-indexeddb` + Playwright | 单元测试、组件交互测试与多视口端到端测试 |

---

## 二、Repository 数据抽象层设计

UI 页面与 Zustand Store **严禁直接导入 `src/db/konlaDb.ts`**，所有数据读写均经由 [src/repositories/interfaces.ts](../src/repositories/interfaces.ts) 声明的三组接口调用：

- `IProjectRepository`（当前实现：[DexieProjectRepository](../src/repositories/dexieProjectRepo.ts)）
- `IEntryRepository`（当前实现：[DexieEntryRepository](../src/repositories/dexieEntryRepo.ts)）
- `IBackupRepository`（当前实现：[DexieBackupRepository](../src/repositories/dexieBackupRepo.ts)）

通过 [src/repositories/index.ts](../src/repositories/index.ts) 统一暴露单例，未来扩展云端账户、CRDT 同步或远端 API 时，只需替换或包装 Repository 实现层，无需修改界面组件。

---

## 三、PWA 离线能力与国际化预留

- **离线缓存（[vite.config.ts](../vite.config.ts)）**：预缓存全部构建产物（`js`, `css`, `html`, `svg`, `woff`, `woff2`, `json`），并对 Google Fonts CSS/Woff2 分片配置 `StaleWhileRevalidate` 与 `CacheFirst` 策略。
- **自定义字体离线持久化**：用户在「项目设置 → 文字系统与释义语种」上传的 `.woff2`/`.ttf` 字体文件以 DataURL 形式存储在 IndexedDB，并在应用启动及切换项目时通过浏览器的 `FontFace` API 动态注入，离线亦可渲染人工语言本族字形。
- **国际化架构（`src/i18n/`）**：已将界面字典抽离为 [zh-CN.ts](../src/i18n/zh-CN.ts)（默认简体中文）与 [en.ts](../src/i18n/en.ts)（英文对照结构），通过 `useI18n()` Hook 供后续全界面多语言扩展使用。
