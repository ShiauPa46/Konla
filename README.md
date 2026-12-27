# Konla · Conlang Studio

[![Version](https://img.shields.io/badge/version-v0.2.0--alpha-38719C)](#%E7%89%88%E6%9C%AC%E4%B8%8E%E6%9B%B4%E6%96%B0%E6%97%A5%E5%BF%97)
[![License](https://img.shields.io/badge/license-GNU%20AGPL--3.0-5B8A72)](./LICENSE)

面向人造语言创作者（Conlanger）的本地优先（Local-first）离线词典工坊。所有词典数据保存在浏览器本机 IndexedDB 中，可安装为桌面或移动应用（PWA）离线独立运行。如需使用请点击[这里](https://konla.shiaupa.top)。

---

## 核心功能

- **多语言项目管理与词性模板**：支持同时管理多个造语项目与项目复制；内置通用基础、黏着语、印欧语、分析语、复综语、辅音词根语 6 套词性模板，支持新建时选用或在项目设置中追加 / 替换。
- **双视图词典工作台**：提供卡片列表与可排序数据库表格双视图、多维筛选（词头 / IPA / 释义、状态、词性、标签、星标）、5 种排序方式与实时辞书排版预览；桌面端支持拖拽/键盘调节分栏宽度、一键放大编辑区与隐藏/展开编辑区；移动端进入二级编辑页自动隐藏底部导航栏。
- **完整 IPA 2020 输入盘与多文字系统**：内置 2020 修订版国际音标输入盘（肺部辅音、元音、其他辅音、附加符号、超音段与声调），默认隐藏可展开，并集成至项目快捷音标栏；支持多套 LTR / RTL 文字系统与上传自定义 `.woff2` / `.ttf` / `.otf` 字体。
- **莱比锡逐词对齐与思维导图谱系**：支持多语种释义（内置 184 项 ISO 639-1 及常用 BCP-47 / 造语代码选择器）、自动换行文本框、`IPA → 原语词 → 词素标注` 三行对齐例句，以及 SVG 三次贝塞尔曲线绘制的可缩放（75%–125%）思维导图式词根与派生谱系。
- **无损导入 / 导出**：支持 `.konla`（ZIP 语言包）、JSON、CSV / TSV 及 SIL FLEx LIFT 0.13 XML 导入与导出，未知外部栏位无损保留至 `extraFields`。
- **勿忘草（Myosotis）视觉系统与多语言界面**：提供日间暖白 / 夜间暮蓝主题（跟随系统）、`Noto Serif` / `Noto Sans` 词头字体切换、完整 7 字体离线排版栈，以及 `简体中文` / `繁體中文（臺灣）` / `English` 三语界面（臺灣繁體嚴格區分「語言」與「文字 / 書寫系統」）。
- **离线 PWA 与应用内更新**：基于 `vite-plugin-pwa` 预缓存核心资源与字体，配备「发现新版本 · 立即更新」提示条及设置页「检查更新」入口，无需手动清除网页数据。

---

## 快速开始

使用 `pnpm` 管理依赖与脚本：

```bash
# 安装依赖
pnpm install

# 启动本地开发服务器
pnpm dev

# 类型检查
pnpm typecheck

# 运行单元测试（Vitest）
pnpm test

# 构建生产包（含 Service Worker 预缓存）
pnpm build

# 本地预览构建产物
pnpm preview
```

> **提示**：首次打开应用默认保持空白工作区，可在首页点击「载入示例项目（纳尔维语 & 塔尔卡语）」体验完整词典与派生谱系；示例项目随时可在设置或项目管理页一键「取消示例」，不影响自建项目。

---

## 部署

项目已配置 Cloudflare Workers 静态单页应用部署（[wrangler.jsonc](./wrangler.jsonc)，`assets.directory: "./dist"`、`not_found_handling: "single-page-application"`）：

```bash
pnpm build
cf deploy   # 或使用 Wrangler CLI
```

---

## 自定义首页语录

首页大标题会随用户本地时段与节日（元旦、春节、万圣节、圣诞节）每次进入自动随机切换。如需修改或增删语录内容，请直接编辑：

- [src/data/greetings.ts](./src/data/greetings.ts)（`FESTIVAL_GREETINGS` 与 `PERIOD_GREETINGS`）

---

## 相关文档

- [更新日志（CHANGELOG.md）](./CHANGELOG.md)
- [开发路线图（docs/roadmap.md）](./docs/roadmap.md)
- [设计系统与组件规范（docs/design-system.md）](./docs/design-system.md)
- [数据模型说明（docs/data-model.md）](./docs/data-model.md)
- [技术栈说明（docs/tech-stack.md）](./docs/tech-stack.md)

---

## 版本与更新日志

当前版本：**`v0.2.0-alpha`**。完整变更历史请查看 [CHANGELOG.md](./CHANGELOG.md) 或应用内「全局设置 → 关于」。

---

## 作者与开源协议

- **作者主页**：[ShiauPa.top](https://ShiauPa.top)
- **源代码仓库**：[GitHub · ShiauPa46/Konla](https://github.com/ShiauPa46/Konla)
- **开源协议**：[GNU AGPL-3.0](./LICENSE)
