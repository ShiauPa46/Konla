import { lexicalEntrySchema, projectSchema } from './schemas';
import type { LexicalEntry, PosCategory, Project } from './types';

export interface CreateBlankProjectInput {
  name: string;
  code: string;
  autonym?: string;
  description?: string;
  posCategories?: PosCategory[];
}

/**
 * 生成局部唯一标识符。
 */
export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${time}${rand}`;
}

/**
 * 创建带完整默认语言学配置的新空白造语项目（经 Zod Schema 校验）。
 */
export function createBlankProject(input: CreateBlankProjectInput): Project {
  const now = new Date().toISOString();
  const normalizedName = input.name.trim();
  const normalizedCode = input.code.trim().replace(/\s+/g, '').toUpperCase();
  const normalizedAutonym = input.autonym?.trim() || undefined;
  const normalizedDescription = input.description?.trim() ?? '';

  return projectSchema.parse({
    id: createId('proj'),
    name: normalizedName,
    autonym: normalizedAutonym,
    code: normalizedCode || 'CON',
    description: normalizedDescription,
    phonologySummary: '',
    ipaQuickBar: ['ˈ', 'ˌ', 'ː', 'ŋ', 'ɲ', 'ɬ', 'θ', 'ʃ', 'ɛ', 'ɔ', 'ə', 'ʔ'],
    ipaRules: [],
    autoGenerateIpa: false,
    writingSystems: [
      {
        id: 'ws_latin',
        name: '拉丁正字法',
        code: 'Latn',
        direction: 'ltr',
        isPrimary: true,
      },
    ],
    glossLanguages: [
      { code: 'zh-CN', label: '简体中文', isPrimary: true },
      { code: 'en', label: 'English', isPrimary: false },
    ],
    posCategories:
      input.posCategories && input.posCategories.length > 0
        ? input.posCategories
        : [
            { id: 'pos_noun', name: '名词', abbr: 'n.', tone: 'sky', order: 0 },
            { id: 'pos_verb', name: '动词', abbr: 'v.', tone: 'mist', order: 1 },
            { id: 'pos_adj', name: '形容词', abbr: 'adj.', tone: 'sage', order: 2 },
            { id: 'pos_root', name: '原始词根', abbr: 'root', tone: 'amber', order: 3 },
            { id: 'pos_aff', name: '构词词缀', abbr: 'aff.', tone: 'ink', order: 4 },
          ],
    relationTypes: [
      {
        id: 'rel_derived_from',
        name: '派生自',
        inverseName: '派生词',
        isSymmetric: false,
        order: 0,
      },
      {
        id: 'rel_synonym',
        name: '同义词',
        inverseName: '同义词',
        isSymmetric: true,
        order: 1,
      },
      {
        id: 'rel_antonym',
        name: '反义词',
        inverseName: '反义词',
        isSymmetric: true,
        order: 2,
      },
      {
        id: 'rel_related',
        name: '语义关联',
        inverseName: '语义关联',
        isSymmetric: true,
        order: 3,
      },
    ],
    tags: [],
    customFields: [],
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  });
}

/**
 * 在指定项目中创建一条新的词典草稿词条。
 */
export function createBlankEntry(
  projectId: string,
  headword: string,
  ipa = ''
): LexicalEntry {
  const now = new Date().toISOString();
  return lexicalEntrySchema.parse({
    id: createId('entry'),
    projectId,
    headword: headword.trim() || '新词条',
    ipa: ipa.trim(),
    forms: [],
    posIds: [],
    senses: [
      {
        id: createId('sense'),
        order: 0,
        glosses: { 'zh-CN': '' },
        examples: [],
      },
    ],
    tagIds: [],
    images: [],
    etymologyNote: '',
    customFieldValues: {},
    status: 'draft',
    starred: false,
    createdAt: now,
    updatedAt: now,
  });
}

/**
 * 创建尚未入库的空白草稿词条，不预填任何词头占位符，供「新建词条」即时编辑。
 */
export function createDraftEntry(projectId: string): LexicalEntry {
  const now = new Date().toISOString();
  return {
    id: createId('entry'),
    projectId,
    headword: '',
    ipa: '',
    forms: [],
    posIds: [],
    senses: [
      {
        id: createId('sense'),
        order: 0,
        glosses: { 'zh-CN': '' },
        examples: [],
      },
    ],
    tagIds: [],
    images: [],
    etymologyNote: '',
    customFieldValues: {},
    status: 'draft',
    starred: false,
    createdAt: now,
    updatedAt: now,
  };
}
