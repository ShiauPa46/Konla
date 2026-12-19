# Konla 开发路线图

本文档记录 Konla 四阶段渐进式交付进度、`v0.1.0-alpha` 首发内容与后续演进方向。

---

## Phase 1：设计系统与 Conlang Studio 规范工坊（已完成 ✅）

- **工程与离线基建**：Vite 7 + React + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` 离线预缓存，配备防主题闪烁内联脚本。
- **Myosotis 视觉体系与品牌**：确立 **「书脊花序 · Spine Cyme」** 为官方主 Logo 与自适应 `favicon.svg`；落地 Daylight（暖白 `#F8F7F2`）与 Twilight（暮蓝 `#16202A`）双主题及五色语调令牌。
- **7 字体离线排版栈**：接入官方 `Lato 2.015`、未拆分子集 `Noto Sans` / `Noto Serif` 可变 TTF、`STIX Two Text`、`Roboto Slab` 与 `Iosevka Charon Mono`。
- **专用词典组件**：`IpaInput`、`DictionaryPreviewStrip`、`EntryCard`、`WordFormList`、`PosSelector`、`SenseEditor`、`ExampleEditor`（莱比锡逐词对齐）、`MorphologyRelationPanel`、`LexicalRelationList`、`TagEditor`、`CustomFieldEditor`。

---

## Phase 2：应用主壳层与本地仓储层（已完成 ✅）

- **仓储抽象层**：定义 `LexiconRepository` 接口与 `DexieLexiconRepository`（`konla-workspace-v1`），UI 与 Zustand Store 全程隔离底层存储细节。
- **空白起步契约**：遵循 `empty-with-example-cta`，首次打开保持空白工作区并提供「载入示例项目」按钮。
- **响应式应用壳层**：桌面端采用全高可折叠侧边栏（顶部品牌 + 卡片式项目切换器 + 底部日夜图标开关）；平板与非手机 UA 移动端保留精简顶栏（手机 UA 自动隐藏顶栏呈现原生应用视野）；移动端固定底部 4 栏 Tab Bar 与词表/编辑页 Push/Back 单屏交互。

---

## Phase 3：核心业务页面与 v1 导入/导出引擎（已完成 ✅）

- **词典工作台完整版（FLEx × Notion × ConWorkShop）**：
  - 列表 / 无障碍可排序数据表（`aria-sort` + `Intl.Collator`）双视图；
  - 多维筛选（词头/IPA/释义、状态、词性、标签、星标）；
  - 全套可折叠词条编辑器接入本地保存与派生关系管理。
- **项目规则设置**：4 分页完整配置基本信息、快捷 IPA 栏、自定义文字字体、LTR/RTL 文字系统、释义语言、词性、关联类型、标签与自定义字段；支持项目复制。
- **v1 无损导入导出**：支持 `.konla` ZIP 语言包（`manifest.json` / `project.json` / `assets/` / `README.md`）、JSON、CSV/TSV 与 SIL FLEx LIFT 0.13 XML，未知外部栏位无损保留至 `extraFields`。

---

## Phase 4：交互精修、无障碍与性能优化（已完成 ✅）

- **细节交互与防误触**：
  - 词条未保存修改检测（切词确认弹窗 + 浏览器关闭拦截提示）；
  - 快捷键支持（`/` 或 `Ctrl/Cmd + K` 聚焦检索、`Alt + N` 新建词条、`Ctrl/Cmd + S` 保存词条）；
  - 全局渲染 `ErrorBoundary` 故障兜底。
- **界面去噪与开发者收敛**：
  - 手机 UA 自动隐藏顶部 Toolbar，桌面侧边栏与全局设置统一精简非语言学工程术语；
  - 设计规范工坊（`/design-system`）收纳至「全局设置 > 开发者设置」；
  - 关于页指向 `ShiauPa.top`、`https://github.com/ShiauPa46/Konla` 与 GNU AGPL-3.0 `LICENSE`。
- **性能与构建分包**：
  - 词表启用 `useDeferredValue` 检索防抖与 100 条分批加载；
  - Vite 配置 `react-vendor` / `ui-vendor` / `data-vendor` 拆包优化离线缓存命中率。

---

## `v0.1.0-alpha`：首个公开测试版与交互精修（已完成 ✅ · 2026-12-18）

- **词条交互与长词防溢出**：
  - 修复 `EntryCard` 点击正文无反应的问题（整张卡片可点击，星标按钮独立阻止冒泡）；
  - 词条卡片、数据库表格（`table-fixed` + `truncate`）、辞书实时排版预览、编辑器顶栏、`MorphologyRelationPanel` 构词谱系与移动端工作台均补全折行/截断保护，避免超长词头撑破版式；
  - 修复浏览器按 `/` 快捷键聚焦搜索框时误键入 `/` 字符的问题。
- **空白草稿与示例管理**：
  - 新增 `createDraftEntry`，点击「新建词条」进入无占位符空白草稿（不预填「新词条」），保存后再写入 IndexedDB，支持「放弃新建」；
  - IPA 输入框占位提示简化为「输入IPA音标」；
  - 导出 `EXAMPLE_PROJECT_IDS` 并新增 `removeExampleWorkspace()`，在项目管理与全局设置中支持「载入示例 / 取消示例」一键切换（仅移除示例项目，保留自建项目）。
- **MD3 舒展视觉改版与 PWA 安装提示**：
  - 桌面侧边栏重构为顶部堆叠 `KonlaLogo`（`Conlang Studio`）+ Popover 卡片式项目切换器 + 底部图标主题开关；
  - 全局主标题升级为大号衬线字体并扩大容器/卡片留白，统一 `Card` 与 `CollapsibleSection` 水平内边距修复设置页错位；
  - 工作台「当前词表速览」升级为按 `updatedAt` 倒序排列的 **「最近编辑的词条」**；
  - 新增 `usePwaInstall`（`src/lib/pwa-install.ts`），支持应用安装横幅与 iOS Safari 添加主屏幕引导；
  - 新增根目录 `CHANGELOG.md` 与 `src/data/changelog.ts`，并在全局设置「关于 Konla」卡片内直接展示 `v0.1.0-alpha` 更新日志。
- **发布记录**：版本更新为 `0.1.0-alpha`，已打附注标签 `v0.1.0-alpha`（提交 `2e8d32c`）。

---

## `[Unreleased]`：移动端原生体验、完整 IPA 2020 输入盘、三语国际化与节日彩蛋（已落地待发布 ✅）

- **移动端体验、字号与视觉动效**：
  - 根字号调整为移动端 `16px` / 桌面端 `14.5px`，拉齐原生应用阅读与触控比例；
  - 移动端通过 `fonts.googleapis.cn` 引入 `Noto Sans SC/TC` 与 `Noto Serif SC/TC`（搭配 Workbox 运行时离线缓存与 `:lang(zh-TW)` 台湾字形优先）；
  - 移动端「界面主题」三态开关改为三等分单行网格（`跟随系统` | `日间` | `夜间`），修复换行挤压；
  - 修复全局设置页「外观与字体」内部间距不对称问题（等距 `divide-y` 行布局，标签精准垂直居中）；
  - 补齐 `--duration-normal` / `--ease-standard` 变量，完善页面进场、移动端二级页滑入（`.konla-mobile-push`）、`Dialog` / `Popover` 缩放淡入与 `CollapsibleSection` 高度展开收起动效（遵循 `prefers-reduced-motion`）。
- **词典工作台与完整 IPA 2020 输入盘**：
  - 新增完整 2020 修订版国际音标输入盘（`src/data/ipa-2020.ts` + `IpaChartPad`），移除多余字体名标注，默认隐藏可展开，并同步集成至项目设置的快捷 IPA 音标栏（`toggle` 勾选模式）；
  - 多语言释义、用法附注、例句与译文升级为自动换行全宽文本框（`Textarea autoResize`，基于 `field-sizing: content` + `scrollHeight` 回退），修复长文本截断与桌面窄分栏挤压；
  - 例句逐词对齐预览将 IPA 音标置于词汇上方（分词数一致时实现 `IPA → 原语词 → 词素标注` 三行垂直对齐）；
  - 词表新增排序选择器（词头 A→Z / 词头 Z→A / 最近更新 / 最早创建 / 按编纂状态）；
  - 全站按钮统一将「互导」改为「导入/导出」；手机端进入二级词条编辑页时自动隐藏词典子工具栏与底部 4 栏导航栏。
- **PWA 应用内即时更新**：
  - `vite-plugin-pwa` 切换为 `registerType: 'prompt'` + `cleanupOutdatedCaches: true` 并接入 `workbox-window`（`src/lib/pwa-update.ts`），顶栏支持「发现新版本 · 立即更新」横幅，设置页「关于 Konla」提供「检查更新」按钮，无需手动清除网页数据。
- **ISO 639 语言表、三语国际化与节日彩蛋**：
  - 新增 `src/data/iso-languages.ts`（完整 ISO 639-1 184 项代码及常用 BCP-47/造语代码，主要语言附 `zh-CN` / `zh-TW` / `en` 译名，其余展示 ISO 代码）及项目设置页可搜索「从 ISO 语言表添加」选择器；
  - 新增 `zh-TW`（臺灣繁體，嚴格區分「語言」與「文字 / 書寫系統」）与 `en`（English）完整界面翻译（`src/i18n/` + `src/stores/locale-store.ts`）；
  - 新增首页本地时区与节日（元旦、春节、万圣节、圣诞节）随机问候语（`src/data/greetings.ts`），并支持圣诞节前后一周（12/18–1/1）可开关的圣诞节菜单、节日问候与轻柔飘雪（`ChristmasSeasonalMenu`）。

---

## 远期演进（v2+ 探索方向 🔭）

- 基于既有三语字典（`zh-CN` / `zh-TW` / `en`）扩展 `.po` 社区译文管线与更多界面语言；
- 音变规则推演器（Sound Change Applier）与词形变位表生成；
- 基于 `LexiconRepository` 的可选云同步适配器（Cloudflare Workers / EdgeOne Pages）与 Tauri 桌面端封装。
