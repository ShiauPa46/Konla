import type { z } from 'zod';
import {
  customFieldDefinitionSchema,
  customFieldTypeSchema,
  customFieldValueSchema,
  entryImageSchema,
  entryStatusSchema,
  exampleSentenceSchema,
  glossLanguageSchema,
  ipaRuleSchema,
  konlaWorkspaceExportSchema,
  lexicalEntrySchema,
  lexicalRelationSchema,
  linguisticToneSchema,
  posCategorySchema,
  projectSchema,
  relationTypeSchema,
  senseSchema,
  tagSchema,
  wordFormSchema,
  writingDirectionSchema,
  writingSystemSchema,
} from './schemas';

export type LinguisticTone = z.infer<typeof linguisticToneSchema>;
export type WritingDirection = z.infer<typeof writingDirectionSchema>;
export type EntryStatus = z.infer<typeof entryStatusSchema>;
export type CustomFieldType = z.infer<typeof customFieldTypeSchema>;
export type CustomFieldValue = z.infer<typeof customFieldValueSchema>;

export type WritingSystem = z.infer<typeof writingSystemSchema>;
export type IpaRule = z.infer<typeof ipaRuleSchema>;
export type EntryImage = z.infer<typeof entryImageSchema>;
export type GlossLanguage = z.infer<typeof glossLanguageSchema>;
export type PosCategory = z.infer<typeof posCategorySchema>;
export type RelationType = z.infer<typeof relationTypeSchema>;
export type Tag = z.infer<typeof tagSchema>;
export type CustomFieldDefinition = z.infer<typeof customFieldDefinitionSchema>;
export type Project = z.infer<typeof projectSchema>;

export type WordForm = z.infer<typeof wordFormSchema>;
export type ExampleSentence = z.infer<typeof exampleSentenceSchema>;
export type Sense = z.infer<typeof senseSchema>;
export type LexicalEntry = z.infer<typeof lexicalEntrySchema>;
export type LexicalRelation = z.infer<typeof lexicalRelationSchema>;
export type KonlaWorkspaceExport = z.infer<typeof konlaWorkspaceExportSchema>;

/**
 * 首次启动初始化契约：
 * 首次进入应用默认保持空白工作区，在空状态与首页提供「一键载入示例项目」引导按钮。
 */
export type WorkspaceInitPolicy = 'empty-with-example-cta';
export const DEFAULT_WORKSPACE_INIT_POLICY: WorkspaceInitPolicy = 'empty-with-example-cta';
