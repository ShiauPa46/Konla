import { z } from 'zod';

/**
 * 书写系统 / 文字系统配置
 */
export const WritingSystemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, '请填写文字系统名称'),
  code: z.string().min(1),
  direction: z.enum(['ltr', 'rtl']).default('ltr'),
  isPrimary: z.boolean().default(false),
  fontFamily: z.string().optional(),
  customFontDataUrl: z.string().optional(),
  customFontFileName: z.string().optional(),
  notes: z.string().optional(),
});
export type WritingSystem = z.infer<typeof WritingSystemSchema>;

/**
 * 释义目标语言定义（如简体中文、英文等）
 */
export const GlossLanguageSchema = z.object({
  code: z.string().min(1),
  label: z.string().min(1),
  isPrimary: z.boolean().default(false),
});
export type GlossLanguage = z.infer<typeof GlossLanguageSchema>;

/**
 * 自定义词性定义（不预设固定自然语言词性体系）
 */
export const PosCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  abbr: z.string().min(1),
  description: z.string().optional(),
  tone: z.enum(['sky', 'mist', 'sage', 'amber', 'ink']).default('sky'),
  order: z.number().int().default(0),
});
export type PosCategory = z.infer<typeof PosCategorySchema>;

/**
 * 自定义词条关联关系类型（如派生自/词根/同源词）
 */
export const RelationTypeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  inverseName: z.string().min(1),
  isSymmetric: z.boolean().default(false),
  order: z.number().int().default(0),
});
export type RelationType = z.infer<typeof RelationTypeSchema>;

/**
 * 项目标签定义
 */
export const TagDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  colorTone: z.enum(['sky', 'mist', 'sage', 'amber']).default('mist'),
});
export type TagDefinition = z.infer<typeof TagDefinitionSchema>;

/**
 * 项目级自定义字段定义
 */
export const CustomFieldTypeSchema = z.enum([
  'text',
  'textarea',
  'select',
  'multiselect',
  'boolean',
  'number',
]);
export type CustomFieldType = z.infer<typeof CustomFieldTypeSchema>;

export const CustomFieldDefinitionSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  label: z.string().min(1),
  type: CustomFieldTypeSchema,
  options: z.array(z.string()).default([]),
  placeholder: z.string().optional(),
  helpText: z.string().optional(),
  required: z.boolean().default(false),
  order: z.number().int().default(0),
});
export type CustomFieldDefinition = z.infer<typeof CustomFieldDefinitionSchema>;

/**
 * 人工语言项目实体
 */
export const ConlangProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, '语言名称不能为空'),
  autonym: z.string().default(''),
  code: z.string().min(1).max(16),
  description: z.string().default(''),
  phonologySummary: z.string().default(''),
  ipaQuickBar: z.array(z.string()).default([]),
  writingSystems: z.array(WritingSystemSchema).min(1),
  glossLanguages: z.array(GlossLanguageSchema).min(1),
  posCategories: z.array(PosCategorySchema).default([]),
  relationTypes: z.array(RelationTypeSchema).default([]),
  tags: z.array(TagDefinitionSchema).default([]),
  customFields: z.array(CustomFieldDefinitionSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastOpenedAt: z.string(),
});
export type ConlangProject = z.infer<typeof ConlangProjectSchema>;

/**
 * 词形 / 书写变体
 */
export const WordFormSchema = z.object({
  id: z.string().min(1),
  writingSystemId: z.string().min(1),
  form: z.string().min(1, '词形文本不能为空'),
  label: z.string().default('标准写法'),
  ipa: z.string().optional(),
  isPrimary: z.boolean().default(false),
  notes: z.string().optional(),
});
export type WordForm = z.infer<typeof WordFormSchema>;

/**
 * 例句（含语素分析与多语翻译）
 */
export const ExampleSentenceSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1, '例句原文不能为空'),
  ipa: z.string().optional(),
  morphemeGloss: z.string().optional(),
  translations: z.record(z.string(), z.string()).default({}),
  notes: z.string().optional(),
});
export type ExampleSentence = z.infer<typeof ExampleSentenceSchema>;

/**
 * 词义与多语释义
 */
export const LexiconSenseSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().default(0),
  posIdOverride: z.string().optional(),
  semanticDomain: z.string().optional(),
  glosses: z.record(z.string(), z.string()).default({}),
  definitionNotes: z.string().optional(),
  examples: z.array(ExampleSentenceSchema).default([]),
});
export type LexiconSense = z.infer<typeof LexiconSenseSchema>;

export const EntryStatusSchema = z.enum(['draft', 'review', 'complete']);
export type EntryStatus = z.infer<typeof EntryStatusSchema>;

/**
 * 词条实体
 */
export const LexiconEntrySchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  headword: z.string().min(1, '主词头不能为空'),
  ipa: z.string().default(''),
  forms: z.array(WordFormSchema).default([]),
  posIds: z.array(z.string()).default([]),
  senses: z.array(LexiconSenseSchema).default([]),
  tagIds: z.array(z.string()).default([]),
  etymologyNote: z.string().default(''),
  customFieldValues: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]))
    .default({}),
  status: EntryStatusSchema.default('draft'),
  starred: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type LexiconEntry = z.infer<typeof LexiconEntrySchema>;

/**
 * 词条间有向/对称语义与词源关系
 */
export const EntryRelationSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  sourceEntryId: z.string().min(1),
  targetEntryId: z.string().min(1),
  relationTypeId: z.string().min(1),
  notes: z.string().optional(),
  createdAt: z.string(),
});
export type EntryRelation = z.infer<typeof EntryRelationSchema>;

/**
 * 完整备份 JSON 数据格式（单项目或全库）
 */
export const KonlaBackupSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  app: z.literal('Konla'),
  projects: z.array(ConlangProjectSchema),
  entries: z.array(LexiconEntrySchema),
  relations: z.array(EntryRelationSchema),
});
export type KonlaBackup = z.infer<typeof KonlaBackupSchema>;

/**
 * 带方向的关联视图对象（用于编辑器与详情展示）
 */
export interface ResolvedEntryRelation {
  relation: EntryRelation;
  relationType: RelationType | undefined;
  direction: 'outgoing' | 'incoming';
  displayLabel: string;
  otherEntry: LexiconEntry;
}
