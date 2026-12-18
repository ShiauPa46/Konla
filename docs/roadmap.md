# Konla 开发路线图

本文档记录 Konla 四阶段渐进式交付进度与已落地的能力。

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
- **响应式应用壳层**：桌面端可折叠侧边栏 + 极简 48px 顶栏（手机 UA 自动隐藏顶栏呈现原生应用视野）；移动端固定底部 4 栏 Tab Bar 与词表/编辑页 Push/Back 单屏交互。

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

## 远期演进（v2+ 探索方向 🔭）

- `.po` 国际化文件与多语言界面支持；
- 音变规则推演器（Sound Change Applier）与词形变位表生成；
- 基于 `LexiconRepository` 的可选云同步适配器（Cloudflare Workers / EdgeOne Pages）与 Tauri 桌面端封装。
