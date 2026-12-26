# Konla 数据模型设计

> 状态：`v0.3.0-alpha` 已在 `pre` 分支实现（待测试后打 Tag 合并至 `main`）。新增自动 IPA 正则规则（`ipaRules` / `autoGenerateIpa`）、词条图片附件（`entry.images`）、原生 SQLite 仓储（`SqliteLexiconRepository`）、标准 `.zip` 导出与 Excel（`.xlsx`）/ Anki（`.apkg`）双向导入导出。

## 1. 核心架构原则

1. **本地优先与仓储抽象（Local-First & Repository Abstraction）**
   - 所有词典数据默认持久化在浏览器本地 IndexedDB（`DexieLexiconRepository`，数据库实例 `konla-workspace-v1`）。
   - UI 与 Zustand 状态层严格通过 `src/repositories/index.ts` 暴露的 `LexiconRepository` 接口读写数据，不直接依赖 Dexie API（测试与无 IndexedDB 环境自动使用 `InMemoryLexiconRepository`），为未来扩展至 Cloudflare Workers / EdgeOne Pages 云端同步或 Tauri 桌面端保留清晰边界。
2. **空白启动契约与示例数据管理（Workspace Init Policy）**
   - 在 `src/domain/types.ts` 中定义 `DEFAULT_WORKSPACE_INIT_POLICY = 'empty-with-example-cta'`。
   - 首次启动应用默认保持空白工作区，不自动静默写入示例数据，仅在空状态和首页提供「一键载入示例项目（纳尔维语 Narvëa + 塔尔卡语 Тарха）」引导入口。
   - [example-data.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/domain/example-data.ts) 导出 `EXAMPLE_PROJECT_IDS`，配合 `useWorkspaceStore.removeExampleWorkspace()` 支持在已载入示例时一键切换为「取消示例」（仅清理内置示例项目并保留用户自建项目，示例数据明确用于教学体验与开发调试）。
3. **无损外部导入与结构化校验**
   - 运行时与导入/导出边界统一使用 `src/domain/schemas.ts` 中的 Zod Schema 校验。
   - `LexicalEntry.extraFields`（`Record<string, unknown>`）专门用于保留从外部工具（如 FLEx、ConWorkShop、CSV/TSV、LIFT XML）导入时未被 Konla 原生字段覆盖的未知字段，防止静默丢弃用户数据。

---

## 2. 枚举与基础值类型

| 类型名称 | Zod Schema | 可选值 / 联合类型 | 说明 |
| :--- | :--- | :--- | :--- |
| `LinguisticTone` | `linguisticToneSchema` | `'sky' \| 'mist' \| 'sage' \| 'amber' \| 'ink'` | 词典领域五色语义令牌，对应 `tokens.css` 中的 `--tone-*` |
| `WritingDirection` | `writingDirectionSchema` | `'ltr' \| 'rtl'` | 文字系统书写方向（支持左至右与右至左混排） |
| `EntryStatus` | `entryStatusSchema` | `'draft' \| 'review' \| 'complete'` | 词条编纂状态（草稿 / 待校订 / 已完稿） |
| `CustomFieldType` | `customFieldTypeSchema` | `'select' \| 'text' \| 'boolean' \| 'number'` | 项目自定义语言学字段类型 |
| `CustomFieldValue` | `customFieldValueSchema` | `string \| boolean \| number` | 自定义字段值联合类型 |

---

## 3. 核心实体契约

### 3.1 `Project`（语言项目）

单个造语项目的元数据及其词典规则配置。

| 字段 | 类型 | 默认值 / 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `id` | `string` | 必填（非空） | 项目唯一标识（如 `proj_narvean`） |
| `name` | `string` | 必填（非空） | 项目显示名称（如 `纳尔维语 (Narvëa)`） |
| `autonym` | `string` | 可选 | 自称 / 原语写法 |
| `code` | `string` | 必填（非空） | 语言代码 / 缩写 |
| `description` | `string` | `''` | 项目简介与背景说明 |
| `phonologySummary` | `string` | `''` | 音系与重音概览文本 |
| `ipaQuickBar` | `string[]` | `[]` | 项目专属快捷 IPA 音标栏字符序列 |
| `ipaRules` | `IpaRule[]` | `[]` | 自动 IPA 正则替换规则链（`id`, `pattern`, `replacement`, `flags`, `note?`, `enabled`） |
| `autoGenerateIpa` | `boolean` | `false` | 新建/编辑词头时是否默认自动生成 IPA 音标 |
| `writingSystems` | `WritingSystem[]` | `[]` | 多套文字系统与正字法配置 |
| `glossLanguages` | `GlossLanguage[]` | `[]` | 释义与例句翻译的目标语言列表 |
| `posCategories` | `PosCategory[]` | `[]` | 词性分类体系（带语调色与排序） |
| `relationTypes` | `RelationType[]` | `[]` | 词条关联关系类型定义 |
| `tags` | `Tag[]` | `[]` | 语义域 / 用法标签定义 |
| `customFields` | `CustomFieldDefinition[]` | `[]` | 项目自定义语言学字段架构 |
| `createdAt` | `string` | 必填 | ISO 时间戳 |
| `updatedAt` | `string` | 必填 | ISO 时间戳 |
| `lastOpenedAt` | `string` | 可选 | 最近打开时间戳 |

#### 项目内嵌子结构
- **`WritingSystem`**：`id`、`name`、`code`、`direction`（默认 `'ltr'`）、`isPrimary`（默认 `false`）、`fontFamily?`、`notes?`
- **`GlossLanguage`**：`code`、`label`、`isPrimary`（默认 `false`）
- **`PosCategory`**：`id`、`name`、`abbr`、`tone`（默认 `'sky'`）、`order`（非负整数）
- **`RelationType`**：`id`、`name`、`inverseName`、`isSymmetric`（默认 `false`）、`order`（非负整数）
- **`Tag`**：`id`、`name`、`colorTone`（默认 `'mist'`）
- **`CustomFieldDefinition`**：`id`、`key`、`label`、`type`（`CustomFieldType`）、`options`（默认 `[]`）、`placeholder?`、`required`（默认 `false`）、`order`（非负整数）

---

### 3.2 `LexicalEntry`（词条）

| 字段 | 类型 | 默认值 / 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `id` | `string` | 必填（非空） | 词条唯一标识 |
| `projectId` | `string` | 必填（非空） | 所属项目 ID |
| `headword` | `string` | 必填（非空） | 主词头（支持拉丁扩展、西里尔等全 Unicode 字符） |
| `ipa` | `string` | `''` | 国际音标转写 |
| `forms` | `WordForm[]` | `[]` | 异体文字系统、铭刻体或屈折词形列表 |
| `posIds` | `string[]` | `[]` | 关联的 `PosCategory.id` 列表 |
| `senses` | `Sense[]` | `[]` | 多义项与多语释义、例句列表 |
| `tagIds` | `string[]` | `[]` | 关联的 `Tag.id` 列表 |
| `etymologyNote` | `string` | `''` | 词源与派生构词笔记 |
| `images` | `EntryImage[]` | `[]` | 词条关联图片附件列表（`id`, `assetId`, `caption`, `alt`, `createdAt`） |
| `customFieldValues` | `Record<string, CustomFieldValue>` | `{}` | 以 `CustomFieldDefinition.key` 为键的字段值映射 |
| `extraFields` | `Record<string, unknown>` | 可选 | 外部导入未知字段保留区 |
| `status` | `EntryStatus` | `'draft'` | 编纂状态 |
| `starred` | `boolean` | `false` | 星标收藏状态 |
| `createdAt` | `string` | 必填 | ISO 时间戳 |
| `updatedAt` | `string` | 必填 | ISO 时间戳 |

#### 词条内嵌子结构
- **`WordForm`**：`id`、`writingSystemId`、`form`、`label`（默认 `''`）、`ipa?`、`isPrimary`（默认 `false`）
- **`Sense`**：`id`、`order`（非负整数）、`semanticDomain?`、`glosses`（`Record<string, string>`，按语言代码映射释义）、`definitionNotes?`、`examples`（`ExampleSentence[]`）
- **`ExampleSentence`**：`id`、`text`、`ipa?`、`morphemeGloss?`（支持莱比锡逐词对齐标注 Interlinear Gloss）、`translations`（`Record<string, string>`）

#### 草稿与入库工厂（`src/domain/project-factory.ts`）
- **`createBlankProject(input)`**：生成带默认拉丁正字法、释义语、词性体系与关系类型的空白项目（经 `projectSchema.parse` 校验）。
- **`createBlankEntry(projectId, headword, ipa?)`**：生成可直接入库的完整词条记录（经 `lexicalEntrySchema.parse` 校验，用于测试或明确带词头的创建）。
- **`createDraftEntry(projectId)`**：生成未入库的内存空白草稿（`headword: ''`、`ipa: ''`、空义项，不预填「新词条」占位符，跳过非空 Schema 校验）；待用户输入词头并点击保存时才经 `saveEntry` 与 Zod 校验写入 IndexedDB。

---

### 3.3 `LexicalRelation`（词条语义与构词关联）

独立存储项目内词条间的有向或对称关系（同源、派生、包含词根、同义/反义等），供构词谱系树与关联面板使用。

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `id` | `string` | 关联记录唯一标识 |
| `projectId` | `string` | 所属项目 ID |
| `sourceEntryId` | `string` | 源词条 ID |
| `targetEntryId` | `string` | 目标词条 ID |
| `relationTypeId` | `string` | 对应 `Project.relationTypes` 中的关系 ID |
| `notes` | `string?` | 关系附注（如音变或语境说明） |
| `createdAt` | `string` | ISO 时间戳 |

---

### 3.4 `KonlaWorkspaceExport`（工作区导入导出封套）

用于 JSON 全量导出及示例语料 `konla-example.json`（当前包含 2 个示例项目：`proj_narvean` 15 词条、`proj_tarkha` 4 词条，共 19 词条、8 条关联关系）。

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `schemaVersion` | `number` | 正整数，v1 固定为 `1` |
| `exportedAt` | `string` | 导出 ISO 时间戳 |
| `app` | `string` | 应用标识（如 `Konla`） |
| `projects` | `Project[]` | 项目数组 |
| `entries` | `LexicalEntry[]` | 词条数组 |
| `relations` | `LexicalRelation[]` | 词条关联数组 |

---

## 4. IndexedDB（Dexie.js）表结构与仓储实现

本地数据库 `konla-workspace-v1` 已在 [dexie-lexicon-repository.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/repositories/dexie-lexicon-repository.ts) 中建立以下 5 张表及索引（所有读写均在仓储事务内执行 Zod 校验与级联清理）：

| 表名 | 主键与索引 | 用途说明 |
| :--- | :--- | :--- |
| `projects` | `id, code, updatedAt, lastOpenedAt` | 存储造语项目及其配置规则 |
| `entries` | `id, projectId, headword, status, starred, updatedAt, *posIds, *tagIds` | 存储词条主数据；利用多值索引支持按词性/标签筛选 |
| `relations` | `id, projectId, sourceEntryId, targetEntryId, relationTypeId` | 支持按源词条或目标词条双向查询构词与语义谱系，删除词条时自动级联清理 |
| `settings` | `key` | 存储工作区偏好（如 `workspace.activeProjectId`） |
| `assets` | `id, projectId, kind` | 存储造语自定义字体文件（`'custom-font'`，动态绑定至 `--konla-font-conlang-custom` 与 `--konla-font-project-headword`）、词条图片（`'image'`）及附件（`'attachment'`） |

---

## 5. v1 导入与导出引擎（`src/services/import-export/`）

1. **JSON（`KonlaWorkspaceExport`）**：[json-codec.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/services/import-export/json-codec.ts)，`schemaVersion: 1`，支持单项目或全工作区导出、合并/覆盖导入，完整保留 `extraFields`。
2. **`.zip` 语言包归档（向下兼容 `.konla`）**：基于 `fflate` 实现于 [konla-archive.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/services/import-export/konla-archive.ts)。自 `v0.3.0` 起导出格式统一改为标准 `.zip`（导入端继续兼容历史 `.konla` 后缀），内部包含：
   - `manifest.json`（`KonlaArchiveManifest`，含版本、项目清单、统计计数与资产索引）
   - `project.json`（完整项目、词条与关联数据）
   - `assets/`（自定义字体等二进制资产）
   - `README.md`（人类可读的项目摘要）
3. **CSV / TSV 与 LIFT 0.13 XML**：分别实现于 [csv-codec.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/services/import-export/csv-codec.ts) 与 [lift-codec.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/services/import-export/lift-codec.ts)，兼容 Excel 与 SIL FLEx；超出标准映射的未知列或 `<trait>` / `<field>` 节点自动无损写入 `LexicalEntry.extraFields`。

---

## 6. 版本与更新日志元数据（`src/data/changelog.ts`）

应用内置结构化版本与更新日志数据源，与根目录 [CHANGELOG.md](file:///c:/Users/Shiau/Documents/codeInGit/Konla/CHANGELOG.md) 保持同步，供「全局设置 > 关于 Konla」直接渲染：

- `APP_VERSION`：当前发布版本字符串（`'v0.3.0-alpha'`，与 `package.json` 的 `0.3.0-alpha` 对应）。
- `ChangelogRelease`：`{ version, date, summary, sections: Array<{ title, items }> }`。
- `getChangelogEntries(locale)`：按 `zh-CN` / `zh-TW` / `en` 返回本地化的倒序更新日志列表。

---

## 7. 静态语言学数据集与前端偏好状态（`v0.2.0-alpha`）

除持久化至 IndexedDB 的核心业务实体外，应用在本地模块与 `localStorage` 中维护以下辅助数据与界面偏好：

1. **ISO 639 释义语言目录**（[iso-languages.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/data/iso-languages.ts)）
   - `IsoLanguageEntry`：`{ code: string; names?: Partial<Record<AppLocale, string>> }`，覆盖完整 **184 项 ISO 639-1** 代码及常用 BCP-47 / 造语代码（`zh-CN`、`zh-TW`、`zh-HK`、`pt-BR`、`es-419`、`yue`、`nan`、`tok`、`tlh`、`qya`、`sjn`）。
   - 主要语言提供 `zh-CN`、`zh-TW`（严格区分语言与文字，如「中文（簡體字）」/「中文（臺灣繁體字）」）、`en` 本地化译名；其余语种直接返回 ISO 代码。
   - 辅助函数：`getIsoLanguageLabel(code, locale)`、`searchIsoLanguages(query, locale, limit?)`。
2. **国际音标表（2020 修订版）数据集**（[ipa-2020.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/data/ipa-2020.ts)）
   - 收录肺部气流辅音 `11 × 8` 矩阵（含不可能格标记与清/浊配对）、非肺部气流辅音（搭嘴音、内爆音、挤喉音）、其他符号与连音弧、元音矩阵、全部附加符号（虚线圆 `◌` 展示与纯组合字符插入值分离）、超音段与声调符号。
3. **本地时区与节日问候语**（[greetings.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/data/greetings.ts)）
   - `FestivalKey`：`'new-year' | 'spring-festival' | 'halloween' | 'christmas'`（含 2024–2035 农历春节日期表与 `Intl` 回退）。
   - `DayPeriod`：`'late-night' | 'morning' | 'noon' | 'afternoon' | 'evening' | 'night'`。
   - `isChristmasSeason(date)`：覆盖圣诞节前后一周（12 月 18 日～次年 1 月 1 日），驱动圣诞节菜单与飘雪动效触发窗口。
4. **前端偏好 Store（`localStorage`）**
   - `src/stores/locale-store.ts`：`konla-locale`（`'zh-CN' | 'zh-TW' | 'en'`，默认 `'zh-CN'`），同步更新 `<html lang>` 与 `document.title`。
   - `src/stores/ui-store.ts`：`mobileDetailOpen`（内存态，控制手机端二级页隐藏子工具栏与底栏）及圣诞季开关 `konla-christmas-enabled`、`konla-christmas-snow`、`konla-christmas-greeting`（默认 `'1'`）。
5. **语言学词性模板**（[pos-templates.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/data/pos-templates.ts)）
   - 内置 6 套预设模板：`standard`（通用基础）、`agglutinative`（黏着语）、`indo-european`（印欧语）、`analytic`（分析语）、`polysynthetic`（复综语）、`semitic-root`（辅音词根语），供新建项目预置及项目设置「追加 / 替换」。

---

## 8. 原生 SQLite 仓储与云同步元数据（`v0.3.0-alpha` 已落地 / `v0.4.0` 规划）

1. **Capacitor 原生 SQLite 仓储（`v0.3.0-alpha` 已实现）**：[sqlite-lexicon-repository.ts](file:///c:/Users/Shiau/Documents/codeInGit/Konla/src/repositories/sqlite-lexicon-repository.ts) 实现既有 `LexiconRepository` 接口，基于 `@capacitor-community/sqlite` 将 `projects`、`entries`、`relations`、`settings`、`assets` 五张表落地至独立 `konla.db` 文件；自定义字体与词条图片通过 `@capacitor/filesystem` 写入原生文件目录，SQLite 仅保存文件路径元数据。
2. **云同步元数据预留（`v0.4.0`）**：
   - 软删除墓碑：`deletedAt?: string`（防止多端离线删除后被旧端重新推回）；
   - 增量同步游标：服务端 D1 维护单调递增 `serverSeq`，客户端记录 `lastPulledSeq`；
   - 本地待推送队列：`sync_outbox` 表记录幂等变更批次（支持断网重试）；
   - 资产去重：R2 对象存储以二进制内容 `SHA-256` 为对象键，避免重复上传大字体；
   - 冲突快照：双端离线修改同一词条时保留 `entry_revisions` 历史快照供用户恢复；
   - 示例项目隔离：同步层默认跳过 `EXAMPLE_PROJECT_IDS`（`proj_narvean`、`proj_tarkha`）。
