# Konla — 人工语言词典工作台

Konla 是一款专为人工语言创作者（Conlanger）打造的 **Local-first PWA 词典制作与构词管理工作台**。  
产品交互架构借鉴 **Material 3 Expressive** 的流畅编排与状态反馈，视觉体系全面遵循 **Myosotis Geometry（Quiet Organic Geometry）**。

## 核心特性

- **多语言项目与独立体系**：每个项目可独立配置文字系统（含本族字体 `.woff2`/`.ttf` 上传及 RTL/LTR 方向）、释义目标语种、自定义词性、词汇关联类型、标签与自定义属性字段。
- **专业词条深度编辑**：内置分门别类 IPA 国际音标键盘与项目常用音位快捷栏；支持多书写变体、多义项、逐词/语素对译例句（Interlinear Gloss）、双向自动维护的词根派生谱系与印刷词典标本实时预览。
- **高效词典工作台**：支持 Unicode 归一化多字段检索、词性/标签/状态/首字索引筛选、名录/表格/卡片三视图切换、即时侧栏速览及批量操作。
- **Local-first 离线优先**：数据默认安全存储于浏览器 IndexedDB（Dexie.js），支持 Zod 校验的 JSON 全量/单项目备份与恢复；首次启动内置「纳尔维语」与「塔尔卡语」示例项目。
- **独立设计系统实验室**：内置 `/design-system` 路由，集中展示色彩 Tokens、五款字体检查、几何图形规范、八大组件状态矩阵与词典组件沙盒。

## 本地开发与验证命令

> Windows PowerShell 环境下若脚本执行策略受限，请使用 `pnpm.cmd`。

```powershell
# 安装依赖
pnpm.cmd install

# 启动本地开发服务器
pnpm.cmd run dev

# TypeScript 严格类型检查
pnpm.cmd exec tsc --noEmit

# 运行 Vitest 单元与组件测试
pnpm.cmd run test

# 构建生产版本与 PWA 资源
pnpm.cmd run build

# 运行 Playwright 端到端测试（需本地已安装浏览器）
pnpm.cmd run test:e2e
```

## 文档导览

- [设计系统规范 (DESIGN_SYSTEM.md)](./docs/DESIGN_SYSTEM.md)
- [产品需求说明 (PRD.MD)](./docs/PRD.MD)
- [数据模型与存储规范 (DATA_MODEL.md)](./docs/DATA_MODEL.md)
- [技术栈与架构说明 (TECH_STACK.md)](./docs/TECH_STACK.md)
- [开发路线图 (ROADMAP.md)](./docs/ROADMAP.md)
