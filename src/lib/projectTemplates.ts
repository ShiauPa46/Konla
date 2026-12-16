import type { ConlangProject } from '@/types/lexicon';

export type ProjectTemplateKind = 'blank' | 'root-analytical' | 'agglutinative';

export function buildProjectFromTemplate(
  kind: ProjectTemplateKind,
  basics: {
    name: string;
    autonym: string;
    code: string;
    description: string;
    phonologySummary: string;
  }
): Omit<ConlangProject, 'id' | 'createdAt' | 'updatedAt' | 'lastOpenedAt'> {
  const baseWritingSystems = [
    {
      id: 'ws_primary',
      name: '标准拉丁转写',
      code: 'Latn',
      direction: 'ltr' as const,
      isPrimary: true,
    },
  ];
  const baseGlossLangs = [
    { code: 'zh-CN', label: '简体中文', isPrimary: true },
    { code: 'en', label: 'English', isPrimary: false },
  ];

  if (kind === 'blank') {
    return {
      ...basics,
      ipaQuickBar: ['ˈ', 'ː', 'ə', 'ʃ', 'ŋ', 'ʔ'],
      writingSystems: baseWritingSystems,
      glossLanguages: baseGlossLangs,
      posCategories: [
        { id: 'pos_n', name: '实体词', abbr: 'N', tone: 'sky', order: 0 },
        { id: 'pos_v', name: '谓词', abbr: 'V', tone: 'sage', order: 1 },
        { id: 'pos_ptc', name: '助词', abbr: 'PTC', tone: 'mist', order: 2 },
      ],
      relationTypes: [
        { id: 'rt_der', name: '派生自', inverseName: '派生出', isSymmetric: false, order: 0 },
        { id: 'rt_syn', name: '语义关联', inverseName: '语义关联', isSymmetric: true, order: 1 },
      ],
      tags: [{ id: 'tag_core', name: '核心词', colorTone: 'mist' }],
      customFields: [],
    };
  }

  if (kind === 'agglutinative') {
    return {
      ...basics,
      ipaQuickBar: ['ˈ', 'ː', 'q', 'χ', 'ŋ', 'ɯ', 'ø', 'y', 'ɾ'],
      writingSystems: [
        ...baseWritingSystems,
        {
          id: 'ws_native',
          name: '本族文字',
          code: 'Natv',
          direction: 'ltr',
          isPrimary: false,
        },
      ],
      glossLanguages: baseGlossLangs,
      posCategories: [
        { id: 'pos_n', name: '体词词根', abbr: 'N', tone: 'sky', order: 0 },
        { id: 'pos_erg', name: '作格动词', abbr: 'V.ERG', tone: 'amber', order: 1 },
        { id: 'pos_abs', name: '通格动词', abbr: 'V.ABS', tone: 'sage', order: 2 },
        { id: 'pos_aff', name: '格位后缀', abbr: '-CASE', tone: 'ink', order: 3 },
      ],
      relationTypes: [
        { id: 'rt_der', name: '派生自', inverseName: '派生出', isSymmetric: false, order: 0 },
        { id: 'rt_comp', name: '复合成分', inverseName: '构成复合词', isSymmetric: false, order: 1 },
        { id: 'rt_syn', name: '近义', inverseName: '近义', isSymmetric: true, order: 2 },
      ],
      tags: [
        { id: 'tag_grammar', name: '语法词素', colorTone: 'mist' },
        { id: 'tag_core', name: '核心词', colorTone: 'sky' },
      ],
      customFields: [
        {
          id: 'cf_harmony',
          key: 'vowelHarmony',
          label: '元音和谐类',
          type: 'select',
          options: ['前元音组', '后元音组', '中性词干'],
          required: false,
          order: 0,
        },
      ],
    };
  }

  // root-analytical
  return {
    ...basics,
    ipaQuickBar: ['ˈ', 'ː', 'ŋ', 'ɲ', 'ɬ', 'ʃ', 'ɛ', 'ɔ', 'ə', 'ʔ'],
    writingSystems: [
      ...baseWritingSystems,
      {
        id: 'ws_native',
        name: '本族文字',
        code: 'Orig',
        direction: 'ltr',
        isPrimary: false,
      },
    ],
    glossLanguages: baseGlossLangs,
    posCategories: [
      { id: 'pos_anim', name: '有生名词', abbr: 'n.anim.', tone: 'sky', order: 0 },
      { id: 'pos_inan', name: '无生名词', abbr: 'n.inan.', tone: 'mist', order: 1 },
      { id: 'pos_v', name: '动词/谓词', abbr: 'v.', tone: 'sage', order: 2 },
      { id: 'pos_root', name: '原始词根', abbr: 'root', tone: 'amber', order: 3 },
      { id: 'pos_aff', name: '词缀', abbr: 'aff.', tone: 'ink', order: 4 },
    ],
    relationTypes: [
      { id: 'rt_der', name: '派生自', inverseName: '派生出', isSymmetric: false, order: 0 },
      { id: 'rt_root', name: '包含词根', inverseName: '构成词汇', isSymmetric: false, order: 1 },
      { id: 'rt_syn', name: '语义关联', inverseName: '语义关联', isSymmetric: true, order: 2 },
    ],
    tags: [
      { id: 'tag_core', name: '核心词', colorTone: 'mist' },
      { id: 'tag_poet', name: '诗语', colorTone: 'sky' },
    ],
    customFields: [
      {
        id: 'cf_register',
        key: 'register',
        label: '语域',
        type: 'select',
        options: ['日常口语', '文献雅言', '古语存留'],
        required: false,
        order: 0,
      },
    ],
  };
}
