# Konla — 数据模型与存储规范（Data Model）

所有领域模型与运行时校验 Schema 均集中定义于 [src/types/lexicon.ts](../src/types/lexicon.ts)，底层数据库封装于 [src/db/konlaDb.ts](../src/db/konlaDb.ts)。

---

## 一、IndexedDB（Dexie v1）表结构

数据库名称：`konla-lexicon-db`

| 表名 | 主键 | 索引字段 | 存储内容 |
|---|---|---|---|
| `projects` | `id` | `code`, `updatedAt`, `lastOpenedAt` | 语言项目元信息、文字系统（含内嵌字体 DataURL）、释义语种、自定义词性/关系/标签/字段定义 |
| `entries` | `id` | `projectId`, `headword`, `status`, `starred`, `updatedAt`, `createdAt`, `*posIds`, `*tagIds` | 词条主词头、IPA、多词形、多义项、例句、词源备注与自定义字段值 |
| `relations` | `id` | `projectId`, `sourceEntryId`, `targetEntryId`, `relationTypeId` | 词条间的有向或对称语义/构词关系边 |
| `meta` | `key` | `key` | 初始化标记（如 `initialized_v1`），保证示例数据仅首次写入且尊重用户删除 |

---

## 二、核心实体模型概览

### 1. `ConlangProject`（语言项目）
- 基础标识：`id`, `name`, `autonym`, `code`, `description`, `phonologySummary`, `ipaQuickBar`
- 书写系统 `writingSystems[]`：`id`, `name`, `code`, `direction ('ltr' | 'rtl')`, `isPrimary`, `customFontDataUrl?`, `customFontFileName?`
- 释义目标语种 `glossLanguages[]`：`code`, `label`, `isPrimary`
- 自定义分类体系：
  - `posCategories[]`：`id`, `name`, `abbr`, `tone`, `order`
  - `relationTypes[]`：`id`, `name`, `inverseName`, `isSymmetric`, `order`
  - `tags[]`：`id`, `name`, `colorTone`
  - `customFields[]`：`id`, `key`, `label`, `type ('text' | 'textarea' | 'select' | 'multiselect' | 'boolean' | 'number')`, `options[]`, `required`, `order`

### 2. `LexiconEntry`（词条）
- Unicode 归一化：创建与更新词条时，主词头 `headword`、主音标 `ipa` 及 `forms[].form` / `forms[].ipa` 均自动执行 `.normalize('NFC')`；检索时查询关键词同样执行 NFC 归一化，确保 NFD 组合变音符与 NFC 预组字符始终一致命中。
- 结构要点：
  - `forms[]`：多文字系统与屈折变体记录（关联 `writingSystemId`）
  - `posIds[]`：关联项目自定义词性 ID 列表
  - `senses[]`：义项列表，每项包含 `glosses: Record<langCode, string>`、`posIdOverride?`、`semanticDomain?`、`definitionNotes?` 及 `examples[]`（含 `text`、`ipa?`、`morphemeGloss?`、`translations`）
  - `customFieldValues`：以项目自定义字段 `key` 为索引的动态属性值映射

### 3. `EntryRelation`（双向关系解析模型）
- 每条关系以单一记录存储 `sourceEntryId -> targetEntryId` 与 `relationTypeId`。
- 读取时由 `IEntryRepository.listResolvedRelations(entryId, project)` 自动双向归并：
  - 若当前词条为 `sourceEntryId`，展示正向标签（如 `派生自`）；
  - 若当前词条为 `targetEntryId`，若关系 `isSymmetric` 为真则展示同名，否则自动映射反向名称 `inverseName`（如 `派生出`）。
- 删除任一词条或项目时，事务内同步级联清理相关 `relations` 记录，避免孤儿引用。

---

## 三、JSON 备份与恢复格式（`KonlaBackupSchema` v1）

全量导出与单项目导出共用同一 Zod 校验格式：

```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-12-17T00:00:00.000Z",
  "app": "Konla",
  "projects": [ ... ],
  "entries": [ ... ],
  "relations": [ ... ]
}
```

导入支持两种事务模式：
- `merge`（默认推荐）：保留现有数据，按 ID 合并写入或更新。
- `replace`：清空本地数据库后完整还原备份快照。
