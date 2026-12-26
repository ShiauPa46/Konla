import { z } from 'zod';

/**
 * 词典领域五色语调枚举，对应 tokens.css 中的 --tone-* 语义令牌。
 */
export const linguisticToneSchema = z.enum(['sky', 'mist', 'sage', 'amber', 'ink']);

export const writingDirectionSchema = z.enum(['ltr', 'rtl']);

export const entryStatusSchema = z.enum(['draft', 'review', 'complete']);

export const customFieldTypeSchema = z.enum(['select', 'text', 'boolean', 'number']);

export const writingSystemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  code: z.string().min(1),
  direction: writingDirectionSchema.default('ltr'),
  isPrimary: z.boolean().default(false),
  fontFamily: z.string().optional(),
  notes: z.string().optional(),
});

export const glossLanguageSchema = z.object({
  code: z.string().min(1),
  label: z.string().min(1),
  isPrimary: z.boolean().default(false),
});

export const posCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  abbr: z.string().min(1),
  tone: linguisticToneSchema.default('sky'),
  order: z.number().int().nonnegative(),
});

export const relationTypeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  inverseName: z.string().min(1),
  isSymmetric: z.boolean().default(false),
  order: z.number().int().nonnegative(),
});

export const tagSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  colorTone: linguisticToneSchema.default('mist'),
});

export const customFieldDefinitionSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  label: z.string().min(1),
  type: customFieldTypeSchema,
  options: z.array(z.string()).default([]),
  placeholder: z.string().optional(),
  required: z.boolean().default(false),
  order: z.number().int().nonnegative(),
});

export const ipaRuleSchema = z.object({
  id: z.string().min(1),
  pattern: z.string(),
  replacement: z.string(),
  flags: z.string().default('g'),
  note: z.string().optional(),
  enabled: z.boolean().default(true),
});

export const entryImageSchema = z.object({
  id: z.string().min(1),
  assetId: z.string().min(1),
  caption: z.string().default(''),
  alt: z.string().default(''),
  createdAt: z.string(),
});

export const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  autonym: z.string().optional(),
  code: z.string().min(1),
  description: z.string().default(''),
  phonologySummary: z.string().default(''),
  ipaQuickBar: z.array(z.string()).default([]),
  ipaRules: z.array(ipaRuleSchema).default([]),
  autoGenerateIpa: z.boolean().default(false),
  writingSystems: z.array(writingSystemSchema).default([]),
  glossLanguages: z.array(glossLanguageSchema).default([]),
  posCategories: z.array(posCategorySchema).default([]),
  relationTypes: z.array(relationTypeSchema).default([]),
  tags: z.array(tagSchema).default([]),
  customFields: z.array(customFieldDefinitionSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastOpenedAt: z.string().optional(),
});

export const wordFormSchema = z.object({
  id: z.string().min(1),
  writingSystemId: z.string().min(1),
  form: z.string().min(1),
  label: z.string().default(''),
  ipa: z.string().optional(),
  isPrimary: z.boolean().default(false),
});

export const exampleSentenceSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  ipa: z.string().optional(),
  morphemeGloss: z.string().optional(),
  translations: z.record(z.string(), z.string()).default({}),
});

export const senseSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative(),
  semanticDomain: z.string().optional(),
  glosses: z.record(z.string(), z.string()).default({}),
  definitionNotes: z.string().optional(),
  examples: z.array(exampleSentenceSchema).default([]),
});

export const customFieldValueSchema = z.union([z.string(), z.boolean(), z.number()]);

export const lexicalEntrySchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  headword: z.string().min(1),
  ipa: z.string().default(''),
  forms: z.array(wordFormSchema).default([]),
  posIds: z.array(z.string()).default([]),
  senses: z.array(senseSchema).default([]),
  tagIds: z.array(z.string()).default([]),
  images: z.array(entryImageSchema).default([]),
  etymologyNote: z.string().default(''),
  customFieldValues: z.record(z.string(), customFieldValueSchema).default({}),
  /** 为外部词表导入保留未知字段，避免无声丢弃用户数据 */
  extraFields: z.record(z.string(), z.unknown()).optional(),
  status: entryStatusSchema.default('draft'),
  starred: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const lexicalRelationSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  sourceEntryId: z.string().min(1),
  targetEntryId: z.string().min(1),
  relationTypeId: z.string().min(1),
  notes: z.string().optional(),
  createdAt: z.string(),
});

export const konlaWorkspaceExportSchema = z.object({
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string(),
  app: z.string(),
  projects: z.array(projectSchema),
  entries: z.array(lexicalEntrySchema),
  relations: z.array(lexicalRelationSchema),
});
