# Konla — 开发路线图（Roadmap）

## 第一版交付里程碑（已全部完成）

### 阶段一：Design System（设计系统基础）
- 建立明暗协调双主题 Design Tokens（[tokens.css](../src/styles/tokens.css)）与排版基线（[globals.css](../src/styles/globals.css)）。
- 完成 `MyosotisMotif` 几何图形、`DotField` 外围点阵、通用基础组件库与人工语言词典专属组件库。
- 建成独立验收页面 `/design-system` 并验证五款指定字体渲染、八大交互状态与对比度。

### 阶段二：Application Shell（应用框架）
- 完成基于 Material 3 Expressive 编排的自适应导航框架（桌面侧边栏、平板 `72px` 自动导航轨、手机安全区底部导航栏）。
- 实现语言项目切换器、`Ctrl/Cmd + K` 全局快速检索面板、平滑视图入场及无闪烁主题切换。

### 阶段三：Core Screens & Local-first Data Layer（核心工作流）
- 构建基于 Dexie.js 的 Repository 抽象层与首次启动示例项目初始化（纳尔维语 + 塔尔卡语）。
- 完整交付 **Dashboard**、**Projects**、**Lexicon**（三视图 + 即时速览 + 批量操作）、**Entry Editor**（词形、IPA 音标盘、多义项例句、双向词根关系、自定义字段、印刷标本预览）与 **Project Settings**（含自定义字体上传与 JSON 备份恢复）。

### 阶段四：Refinement & Verification（打磨与验证）
- 完成 Unicode NFC 检索归一化、平板断点侧栏自适应修复、无障碍标注与空状态打磨。
- 补全 Vitest 单元/组件测试、Playwright 端到端测试配置、中文工程与设计系统文档。

---

## 后续演进方向（v0.2+ 规划）

1. **完整界面多语言切换**：扩展 `src/i18n/en.ts` 与界面切换入口，支持中/英完整 UI 切换。
2. **音变规律模拟器（Sound Change Applier）**：结合项目音系与词根派生关系，批量推导历史音变或姊妹语言同源词。
3. **词表批量导入与出版级导出**：支持 CSV/TSV 词表映射导入，以及 Markdown / LaTeX / 可打印 PDF 词典编排导出。
4. **可选云同步适配器**：基于现有 `IProjectRepository` / `IEntryRepository` 接口接入端到端加密云备份或多端同步。
5. **词汇统计与覆盖分析**：提供音素出现频率分布、Swadesh 核心词覆盖检查与孤立词根诊断。
