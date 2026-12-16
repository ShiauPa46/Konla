# Konla 设计系统规范（Design System）

> 面向人工语言创作者的专业词典工作台视觉与交互系统  
> 交互架构：**Material 3 Expressive (M3E)** × 视觉身份：**Myosotis Geometry（Quiet Organic Geometry）**

在线组件与状态验收入口：`/design-system`（由 [DesignSystemPage.tsx](../src/pages/DesignSystemPage.tsx) 渲染）。

---

## 一、双重设计理念职责分工

| 设计领域 | 主导体系 | 在 Konla 中的具体落地 |
|---|---|---|
| 导航与信息架构 | Material 3 Expressive | 三端自适应导航编排（桌面侧边栏 / 平板 `72px` 导航轨 / 手机顶栏 + 底部固定导航栏）及 `Ctrl/Cmd + K` 全局快速跳转 |
| 组件交互行为 | Material 3 Expressive | Radix UI 语义原语、焦点管理、即时词条侧栏速览抽屉、右键菜单与批量选择浮条 |
| 状态反馈与动效 | Material 3 Expressive | `--ease-expressive-spatial` 空间位移过渡、`--ease-expressive-effects` 微交互反馈、`aria-live` Toast 通知 |
| 响应式布局理念 | Material 3 Expressive | 非对称双栏编排、容器查询（`@container`）自适应表格、触控设备自动放大命中区域至 `44×44px` |
| 色彩系统 | Myosotis Geometry | 暖白纸面 `#F8F7F2`、晴空浅蓝 `#EAF4FB`、勿忘草蓝 `#89C3EB`、墨蓝灰 `#263746`、雾蓝 `#D5E6F0` 与暮色暗调延伸 |
| 组件视觉造型 | Myosotis Geometry | `1px` 细线分割（Hairline）、扁平色调分层、左锚定强调线（`2.5px`）、克制圆角与无阴影常规卡片 |
| 图形与装饰语言 | Myosotis Geometry | `MyosotisMotif` 四变体抽象花瓣与蝎尾聚伞弧线、外围稀疏点阵 `.dot-field` |
| 字体与排版 | Myosotis Geometry | 五款指定字体严格分工、全局禁用 `font-synthesis-weight`、中英拉丁与 IPA 音标精准渲染 |
| 整体品牌气质 | Myosotis Geometry | 静谧、克制、富有编辑感与长期使用舒适度的独立语言工作台 |

---

## 二、色彩 Design Tokens（明暗双主题）

Token 定义文件：[src/styles/tokens.css](../src/styles/tokens.css)，并通过 [tailwind.config.ts](../tailwind.config.ts) 映射为语义化工具类。

### 1. 品牌核心与表面语义色

| 语义角色 | CSS 变量 | 晨光浅色（Light） | 暮色暗色（Dark） | 使用规范 |
|---|---|---|---|---|
| 页面背景 Background | `--color-background` | `#F8F7F2`（暖白） | `#16202A`（深邃暮蓝） | 页面主画布，正文与编辑区保持纯净无纹理 |
| 卡片表面 Surface | `--color-surface` | `#FCFBF8` | `#1B2733` | 常规面板、输入框、编辑器卡片 |
| 辅助表面 Surface Subtle | `--color-surface-subtle` | `#EAF4FB`（晴空浅蓝） | `#1E2C39` | 次级区块、表格表头、统计卡强调底色 |
| 表面变体 Surface Variant | `--color-surface-variant` | `#D5E6F0`（雾蓝） | `#293B4C` | 次按钮、禁用槽位、开关轨道底色 |
| 粘性顶栏 Surface Header | `--color-surface-header` | `rgba(248, 247, 242, 0.78)` | `rgba(22, 32, 42, 0.78)` | 唯一允许 `backdrop-filter: blur(14px)` 的区域 |
| 主强调色 Primary | `--color-primary` | `#89C3EB`（勿忘草蓝） | `#89C3EB` | 主操作按钮填充、激活指示条、边框锚点 |
| 主按钮文字 On Primary | `--color-on-primary` | `#162430` | `#101B24` | 主按钮上的高对比深墨字色（对比度 > 7.8:1） |
| 交互文字色 Primary Text | `--color-primary-text` | `#2F6690`（加深勿忘草蓝） | `#89C3EB` | **浅色模式小字、链接、IPA 强调必须使用此深蓝**，禁止直接将 `#89C3EB` 置于 `#F8F7F2` 之上 |
| 次级组合 Secondary | `--color-secondary` / `--color-on-secondary` | `#D5E6F0` / `#263746` | `#293B4C` / `#E8EFF4` | 辅助按钮、词性雾蓝标签 |
| 第三色调 Tertiary | `--color-tertiary` / `--color-on-tertiary` | `#E3ECE8` / `#2C4A3E` | `#223530` / `#B0D4C5` | 勿忘草花萼鼠尾草灰绿，用于静态谓词与植物语义标签 |
| 主要文字 On Surface | `--color-on-surface` | `#263746`（墨蓝灰） | `#E8EFF4` | 标题、词头、正文字体（对比度 > 11:1） |
| 次要文字 Secondary Ink | `--color-on-surface-secondary` | `#4D6173` | `#B4C5D4` | 释义说明、副标题 |
| 弱化文字 Muted Ink | `--color-on-surface-muted` | `#5F7486` | `#8BA2B6` | 时间戳、占位说明、辅助提示 |

### 2. 分割线、状态层与反馈语义色

- **分割线与边框**：`--color-divider`（12%/14% 透明度墨蓝或雾蓝）、`--color-divider-subtle`、`--color-outline`、`--color-outline-accent`。
- **反馈色（低饱和编辑色调）**：
  - **Success（已完备）**：浅 `#2A6447`（底 `#EBF4EF`）/ 暗 `#8CD1AC`（底 `#1A2F26`）
  - **Warning（待校订 · 花蕊琥珀）**：浅 `#8A5A19`（底 `#FAF2E4`）/ 暗 `#E8BE7B`（底 `#31281B`）
  - **Error（错误校验）**：浅 `#A63A3A`（底 `#FBECEC`）/ 暗 `#F09898`（底 `#331F22`）
  - **Info（信息提示）**：浅 `#2B628B`（底 `#EAF4FB`）/ 暗 `#89C3EB`（底 `#1E2C39`）
- **交互状态层**：`--state-hover`、`--state-active`、`--state-selected`、`--state-focus-ring`、`--state-disabled-bg`、`--state-disabled-fg`。

---

## 三、五款指定字体检查与排版层级规范

Konla 严格保留指定的五款字体原名称，并在 [src/lib/fontDiagnostics.ts](../src/lib/fontDiagnostics.ts) 中提供运行时检测工具（可在 `/design-system` 实时检查加载与覆盖情况）：

| 字体名称 | CSS 变量映射 | Unicode / IPA 检查结论 | 在 Konla 中的职责 |
|---|---|---|---|
| **Lato** | `--font-sans` 首选西文字体 | 覆盖标准与扩展拉丁字符、核心 IPA；无汉字 | 界面正文、导航栏、释义内容、表单输入框、搜索与辅助说明 |
| **Noto Sans CJK** | `--font-sans` 中日韩回退栈 | 完整覆盖简体/繁日韩统一汉字与全角标点 | 中文界面主文字、按钮、标签与中文释义，与 Lato 基线齐平 |
| **Noto Serif** | `--font-display` 与 `--font-phonetic` | **完整覆盖** IPA Extensions (`U+0250–02AF`)、Phonetic Extensions、修饰字母与组合变音符 | **页面主标题、词头（Headword）与全部 IPA 国际音标**，精准区分易混淆音标符号 |
| **Noto Serif CJK** | `--font-display` 中文衬线回退 | 完整覆盖中文衬线字重 `400–700` | 语言项目中文标题、页面 `<h1>/<h2>` 区块标题，搭配 `font-synthesis-weight: none` 杜绝伪粗体 |
| **Roboto Slab** | `--font-slab` | 仅建议用于西文/数字；**IPA 扩展块不完整，禁止用于音标或任意人工语言词形** | 开启 `tabular-nums`，专用于词条序号、统计卡片大数字、词性缩写（`n.anim.`）、语素对译标签、键盘快捷键提示 |
| *项目自定义字体槽* | `--font-conlang` | 由项目上传的 `.woff2`/`.ttf` 动态注册 | 渲染项目自定义人工语言本族文字及 Unicode 私用区（PUA）字形，回退至 `Noto Serif` + `Noto Sans CJK` |

### 排版约束
- 全局 `html` 设置 `font-synthesis-weight: none`。
- 标题与品牌名称一律正体（`font-style: normal`），斜体仅用于例句原文（`ExamplesEditor` / `EntryPrintSpecimen`）与行内强调。

---

## 四、几何图形与装饰规范

### 1. Myosotis 抽象几何组件（[MyosotisMotif.tsx](../src/components/brand/MyosotisMotif.tsx)）
全部图形均绑定主题感知变量（`--fmn-backdrop`、`--fmn-petal-main`、`--fmn-petal-soft`、`--fmn-core-bg`、`--fmn-stem-ink`），随明暗主题自动切换：
- `hero`（`viewBox="0 0 420 420"`）：仅用于首页概览右上角与 `/design-system` 展示区，悬停时围绕花蕊微旋 `4deg`。
- `mark`（`viewBox="0 0 32 32"`）：`16–24px` 品牌紧凑徽标，用于侧边栏顶部、移动端顶栏与状态条。
- `petal`（`viewBox="0 0 64 42"`）：双瓣弧线微图形，用于 `EmptyState` 空状态与章节局部呼应。
- `stem`（`viewBox="0 0 120 24"`）：花茎与渐进花苞轨迹，用于 `SectionHeader` 标题尾部。

### 2. 外围点阵（[DotField.tsx](../src/components/brand/DotField.tsx)）与严格视觉禁令
- `.dot-field`（`radial-gradient(var(--dot-color) 1.2px, transparent 1.2px)`，间距 `16px`）**仅允许放置于页面外围角落装饰区**，严禁铺设在正文阅读区、词典列表、数据表格或词条表单下方。
- **严禁使用**：蓝紫科技渐变、霓虹荧光、发光阴影、卡片级玻璃拟态（Glassmorphism）、拟物纸张/皮革纹理、卡通植物插画。

---

## 五、组件库架构与使用说明

### 1. 通用基础组件（`src/components/ui/`）

| 类别 | 组件 | 实现文件 | 核心能力 |
|---|---|---|---|
| 导航辅助 | `Breadcrumbs`、`Tabs` | [Overlays.tsx](../src/components/ui/Overlays.tsx) | 语义化面包屑与底部滑线指示标签页 |
| 应用框架 | `AppShell`、`SidebarNav`、`TopBar`、`MobileBottomNav`、`ProjectSwitcher`、`QuickJumpDialog` | `src/components/navigation/` | 三端自适应导航、语言项目切换与 `Ctrl/Cmd+K` 全局检索 |
| 数据展示 | `Card`、`RuledList`、`DataTable`、`StatCard`、`EmptyState`、`Skeleton`、`SectionHeader`、`CollapsibleSection`、`Badge` | [DataDisplay.tsx](../src/components/ui/DataDisplay.tsx) / [Badge.tsx](../src/components/ui/Badge.tsx) | `RuledList` 细线名录、带粘性表头与列排序的容器自适应 `DataTable`、可折叠分组 |
| 输入编辑 | `Button`、`Input`、`Textarea`、`SearchInput`、`Select`、`MultiSelect`、`TagInput`、`Autocomplete`、`Switch`、`Checkbox`、`RadioGroup`、`FileDropzone` | [Button.tsx](../src/components/ui/Button.tsx) / [Input.tsx](../src/components/ui/Input.tsx) / [Select.tsx](../src/components/ui/Select.tsx) / [MultiSelect.tsx](../src/components/ui/MultiSelect.tsx) / [Controls.tsx](../src/components/ui/Controls.tsx) | 自动绑定 `<label>` / `aria-describedby` / `aria-invalid`，完整支持 Default/Hover/Focus/Active/Selected/Disabled/Error/Loading |
| 覆盖层 | `Dialog`、`Drawer`、`Popover`、`Tooltip`、`ContextMenu`、`DropdownMenu` | [Overlays.tsx](../src/components/ui/Overlays.tsx) | 基于 Radix UI 原语，支持键盘导航、`Esc` 关闭与焦点归还 |
| 反馈组件 | `Alert`、`Progress`、`ToastViewport`、`ThemeToggle` | [Feedback.tsx](../src/components/ui/Feedback.tsx) / [ThemeToggle.tsx](../src/components/ui/ThemeToggle.tsx) | `aria-live="polite"` 播报通知队列与三态主题切换 |

### 2. 人工语言词典专属组件（`src/components/lexicon/`）

| 组件名称 | 文件路径 | 核心设计用途 |
|---|---|---|
| `IpaInput` | [LexicalCoreInputs.tsx](../src/components/lexicon/LexicalCoreInputs.tsx) | 内置项目音系快捷符号栏与五分类 IPA 软键盘（辅音/元音/塞擦音/超音段/变音符），支持在光标处精确插入 |
| `WordFormsEditor` | [LexicalCoreInputs.tsx](../src/components/lexicon/LexicalCoreInputs.tsx) | 管理同一词条的多文字系统写法（转写、本族体）、独立音标、屈折词干及主词形标记，自动应用上传字体与 RTL/LTR 方向 |
| `PosSelector` | [LexicalCoreInputs.tsx](../src/components/lexicon/LexicalCoreInputs.tsx) | 多选项目自定义词性胶囊，支持行内即时创建新词性并写入项目配置 |
| `TagSelector` | [LexicalCoreInputs.tsx](../src/components/lexicon/LexicalCoreInputs.tsx) | 标签选择与行内快捷新建标签 |
| `SensesEditor` & `MultilingualGlossEditor` & `ExamplesEditor` | [SensesEditor.tsx](../src/components/lexicon/SensesEditor.tsx) | 多义项动态排序与编辑、单义项词性覆盖、语义域标注、多目标语言平行释义、逐词/语素对译（Interlinear Gloss）与例句多语译文 |
| `EtymologyRelationsEditor` & `RelationsGraphCard` | [EntryViewsAndFields.tsx](../src/components/lexicon/EntryViewsAndFields.tsx) | 基于 `Autocomplete` 搜索关联项目词条，自动展示并跳转上游词源（`派生自`）与下游派生（`派生出`）双向谱系 |
| `CustomFieldsEditor` | [EntryViewsAndFields.tsx](../src/components/lexicon/EntryViewsAndFields.tsx) | 根据项目设置动态渲染文本、多行备注、单选、多选、开关、数字等自定义字段 |
| `EntryCard` & `EntryPrintSpecimen` | [EntryViewsAndFields.tsx](../src/components/lexicon/EntryViewsAndFields.tsx) | 词条网格卡片视图与经典印刷词典体例实时标本预览 |

---

## 六、响应式断点与无障碍规范

- **三端断点**：
  - **Desktop (`>= 1024px`)**：`244px` 可折叠侧边栏 + 多栏生产力布局（词典页支持右侧即时速览分栏，编辑器采用 7:5 桌面双栏）。
  - **Tablet (`768px – 1023px`)**：自动收缩为 `72px` 紧凑导航轨（Navigation Rail），支持点击展开；词条速览改为右滑出 `Drawer`。
  - **Mobile (`< 768px`)**：隐藏侧栏，顶部显示汉堡抽屉入口与紧凑项目切换胶囊，底部固定安全区导航栏（含突出的新建词条入口）；词条编辑器自动切换为“词形与释义 / 词源·字段·预览”标签页，杜绝冗长单列堆砌。
- **无障碍保障**：提供页面首焦点的“跳到主要内容”链接；粗指针触控设备（`@media (pointer: coarse)`）控件命中区自动放大至 `44×44px`；全部动效遵循 `@media (prefers-reduced-motion: reduce)` 降级策略。
