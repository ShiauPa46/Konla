/**
 * 默认简体中文文案字典（zh-CN）
 * 预留键名映射结构，便于后续阶段二～四直接扩展为多语言 / .po 文件提取。
 */
export const zhCN = {
  app: {
    name: 'Konla',
    subtitle: '人造语言词典工坊',
    tagline: '为 Conlanger 而生 · 离线优先 · 个人出版物般的安静词典工作台',
  },
  nav: {
    dashboard: '工作台',
    projects: '语言项目',
    lexicon: '词典工作台',
    projectSettings: '项目设置',
    settings: '全局设置',
    designSystem: '设计规范工坊',
    skipToMain: '跳至主内容',
    collapseSidebar: '收起侧边栏',
    expandSidebar: '展开侧边栏',
  },
  shell: {
    switchProjectAria: '切换当前语言项目',
    noProjectPlaceholder: '尚未选择项目',
    localStorageBadge: '本地 IndexedDB',
    openLexicon: '打开词典工作台',
    newProject: '新建语言项目',
    backToList: '返回词表',
  },
  theme: {
    label: '界面主题',
    system: '跟随系统',
    systemLightHint: '当前为日间',
    systemDarkHint: '当前为夜间',
    light: '日间（暖白）',
    dark: '夜间（暮蓝）',
    toggleToDark: '切换至夜间模式',
    toggleToLight: '切换至日间模式',
  },
  workspace: {
    emptyTitle: '还没有语言项目',
    emptyDescription: '词典数据保存在当前设备，离线可用。你可以新建项目，或载入示例语言体验。',
    createBlankProject: '新建语言项目',
    loadExampleButton: '载入示例项目（纳尔维语 & 塔尔卡语）',
    loadExampleShort: '载入示例',
    removeExampleButton: '取消示例',
    examplePurposeHint: '示例数据仅用于教学体验与开发调试',
    loadExampleMeta: '含 2 个示例语言、19 条词条与 8 组词汇关联',
    exampleLoadedNotice: '已载入纳尔维语（Narvëa）与塔尔卡语（Тарха）',
  },
  entryStatus: {
    complete: '已完稿',
    review: '待校订',
    draft: '草稿',
  },
  lexicon: {
    ipaInputPlaceholder: '输入IPA音标',
    ipaQuickBarLabel: '项目快捷音标',
    ipaMoreSymbols: '常用音标表',
    wordFormsTitle: '词形与文字系统',
    addWordForm: '新增词形变体',
    posLabel: '词性分类',
    sensesTitle: '词义与多语释义',
    addSense: '新增词义',
    examplesTitle: '例句与词素对齐',
    addExample: '添加例句',
    tagsTitle: '词条标签',
    addTagPlaceholder: '检索或新建标签…',
    morphologyTitle: '词源与构词派生',
    relationsTitle: '词条语义关联',
    customFieldsTitle: '自定义字段',
  },
} as const;

export type LocaleMessages = typeof zhCN;

export function t(path: string): string {
  const parts = path.split('.');
  let current: unknown = zhCN;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof current === 'string' ? current : path;
}
