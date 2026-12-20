# Konla 设计系统与组件使用文档

> 本规范面向 **Konla — 人造语言创作者一站式词典制作工具（Local-first PWA）**，将 **Google Material 3 Expressive** 的交互框架与 **Myosotis Geometry（Quiet Organic Geometry）** 的色彩及有机几何视觉语言有机融合，并参考 **LingoCon / ConWorkShop / Notion / SIL FLEx** 的桌面工作台与移动原生应用交互范式。

---

## 一、品牌标识（已定稿：书脊花序 · Spine Cyme）

- **正式 Logo**：已选定 **`spine-cyme`（书脊花序）** 作为 Konla 主品牌徽标与站点图标（[KonlaLogo.tsx](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/components/brand/KonlaLogo.tsx)、[favicon.svg](file:///c:/Users/Shiau/Documents/codeInGit/Konla/public/favicon.svg)）。
- **勿忘草四级符号**（[ForgetMeNot.tsx](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/components/brand/ForgetMeNot.tsx)）：`hero` / `mark` / `petal` / `stem` 全数绑定 `--fmn-*` 语义变量。
- **外围装饰约束**（[PeripheralMotif.tsx](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/components/brand/PeripheralMotif.tsx)）：`.dot-field` 与 `.halftone-edge` 仅可放置于角落或空状态边缘，词典列表、表格、检查器与编辑器正文保持绝对纯净画布。

---

## 二、色彩系统与无循环 Design Tokens（`src/styles/tokens.css`）

1. **核心五色**：勿忘草蓝 `#89C3EB`、晴空浅蓝 `#EAF4FB`（夜 `#1E2C39`）、暖白 `#F8F7F2`（夜 `#16202A`）、墨蓝灰 `#263746`（月白 `#E8EFF4`）、雾蓝 `#D5E6F0`（夜 `#293B4C`）。
2. **对比度约束**：日间主行动色与文本链接强制使用加深后的 `#38719C`（对暖白 4.88:1），禁止日间小字滥用浅蓝 `#89C3EB`；夜间主交互色使用 `#89C3EB`（对夜纸面 8.69:1）。
3. **主题控制**：支持 `system | light | dark` 三态，持久化至 `localStorage['konla-color-scheme']` 并实时映射 `<meta name="color-scheme">` 与 `html[data-theme]`。
4. **无循环令牌约束**：底层字体栈统一使用 `--konla-font-*` 命名，Tailwind v4 `@theme inline` 映射别名时严禁声明同名自引用变量（如 `--font-mono: var(--font-mono)`）。

---

## 三、字体体系与零 Fallback 分工（`src/styles/fonts.css`）

全部 7 款指定字体均保留原始名称，其中 `Lato` 直接打包自 **latofonts.com 官方 Lato 2.015（SIL OFL 1.1）** 完整全字符集，`Noto Sans` 与 `Noto Serif` 直接打包自 **Google Fonts 官方未裁剪全量可变 TTF**（彻底解决子集拆分导致的西里尔扩展字符 `қ`/`ү` Fallback 问题），其余 IPA/标引/等宽字体通过 Fontsource 静态打包 `.woff2`：

| 排版角色 | CSS 变量 | 字体与来源 | 核心职责与字符边界 |
|---|---|---|---|
| 界面主西文 | `--konla-font-ui` | **Lato 2.015 官网源** (`300/400/500/600/700`) + Noto Sans + Noto Sans CJK | 界面控件、标签、导航；单文件 2,164 字形原生覆盖拉丁扩展、希腊与西里尔扩展 |
| 可切换词头（衬线） | `--konla-font-lexicon-serif` | **Noto Serif 官方全量 TTF** + Noto Serif CJK | 默认词头主字体，单文件 2,965 字形完整覆盖拉丁扩展、希腊与西里尔扩展（`қ`/`ү`） |
| 可切换词头（无衬线）& 西文 Fallback | `--konla-font-lexicon-sans` | **Noto Sans 官方全量 TTF（非 CJK）** + Noto Sans CJK | 单文件 3,094 字形完整覆盖 `қ`/`ү`，供用户在个性化设置替代 `Noto Serif` 作为无衬线词头；并在 UI 栈中担任西文 Fallback |
| 当前词头动态变量 | `--konla-font-headword` | 默认 `Serif`，`[data-headword-font="sans"]` 切为 `Sans` | 驱动所有词条卡片、辞书预览条、例句与构词关系谱系 |
| IPA 音标专用 | `--konla-font-ipa` | **STIX Two Text** (`400–700 Variable`) | `/.../`、`[...]` 及 `<PhonologyText>` 中的音标片段，禁用误连字并启用音标标定位 |
| 标引与数值 | `--konla-font-display` | **Roboto Slab** (`100–900 Variable`) | 义项序号、统计计量与索引数字 |
| 等宽与词素对齐 | `--konla-font-mono` | **Iosevka Charon Mono** (`300/400/500/700`) | 严格等宽；所有西文等宽回退必须排在任何比例 CJK 字体之前，用于词性缩写、音变公式与莱比锡逐词对齐 |
| 自定义文字系统 | `--konla-font-conlang-custom` | 默认回退 `var(--konla-font-headword)` | 为后续用户上传自定义人造文字字体文件预留插槽 |

---

## 四、Conlang Studio 工具架构与移动端规范

- **取消「宽屏紧凑」切换**：桌面与平板统一采用单一、比例克制的专业生产力工具密度（移动端根字号 `16px`，桌面端 `14.5px`），触屏端（`pointer: coarse`）自动放宽控件触控高度。
- **去博客化 Conlang Studio 壳层**：工作区采用固定视口（`h-dvh`、`overscroll-behavior: none`），首页大标题为随本地时段/节日每次进入随机切换的语录（`src/data/greetings.ts`，移动端左对齐、桌面端居中）；三态主题与词头主字体切换统一收归「全局设置」；桌面端采用左侧可折叠侧边栏（语言代码统一大写）+ 词表/编辑区**双独立滚动且支持拖拽调节宽度、放大编辑区、隐藏编辑区**的分屏交互；手机端采用底部原生 4-Tab Bar + 词表点进编辑（隐藏底部导航与子工具栏）与返回列表的单屏推入交互。
- **间距与弹窗约束**：Tailwind v4 中避免在带 `m-0` 子元素的纵向容器使用 `space-y-*`，统一采用 `flex flex-col gap-*`；弹窗（`Dialog`）使用 `fixed inset-0 m-auto h-fit` 居中，避免与进场动画 `transform` 叠加偏移。
- **FLEx × Notion × ConWorkShop 协同组件**：
  - 词表支持 **卡片列表 / 数据库表格** 双视图切换及 5 种排序方式。
  - 词条检查器顶部嵌入 [DictionaryPreviewStrip.tsx](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/components/lexicon/DictionaryPreviewStrip.tsx) 实时合成辞书排版预览。
  - [IpaChartPad.tsx](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/components/lexicon/IpaChartPad.tsx) 提供完整 2020 修订版国际音标输入盘（肺部辅音、元音、其他辅音、附加符号、超音段与声调）。
  - [MorphologyRelationPanel.tsx](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/components/lexicon/MorphologyRelationPanel.tsx) 采用思维导图式左右递归谱系（SVG 三次贝塞尔曲线 + 可点击词条卡片 + 75%–125% 缩放）。
  - 音系描述统一经由 [PhonologyText.tsx](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/components/lexicon/PhonologyText.tsx) 将 `/.../` 片段自动切入 `STIX Two Text`，消除混合语段中的 Fallback 断层。
  - 新建项目与项目设置均支持选用 [pos-templates.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/data/pos-templates.ts) 中的 6 套语言学词性模板（支持追加/替换）。
