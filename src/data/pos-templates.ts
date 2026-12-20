import type { LinguisticTone, PosCategory } from '@/domain/types';
import type { AppLocale } from '@/i18n/types';

export type PosTemplateId =
  | 'standard'
  | 'agglutinative'
  | 'indo-european'
  | 'analytic'
  | 'polysynthetic'
  | 'semitic-root';

export interface PosTemplateItem {
  key: string;
  abbr: string;
  tone: LinguisticTone;
  names: Record<AppLocale, string>;
}

export interface PosTemplate {
  id: PosTemplateId;
  names: Record<AppLocale, string>;
  descriptions: Record<AppLocale, string>;
  items: PosTemplateItem[];
}

export const POS_TEMPLATES: PosTemplate[] = [
  {
    id: 'standard',
    names: {
      'zh-CN': '通用基础模板',
      'zh-TW': '通用基礎範本',
      en: 'Standard Starter',
    },
    descriptions: {
      'zh-CN': '包含名词、动词、形容词、原始词根与构词词缀，适合快速起步。',
      'zh-TW': '包含名詞、動詞、形容詞、原始詞根與構詞詞綴，適合快速起步。',
      en: 'Core categories: noun, verb, adjective, root, and affix.',
    },
    items: [
      { key: 'noun', abbr: 'n.', tone: 'sky', names: { 'zh-CN': '名词', 'zh-TW': '名詞', en: 'Noun' } },
      { key: 'verb', abbr: 'v.', tone: 'mist', names: { 'zh-CN': '动词', 'zh-TW': '動詞', en: 'Verb' } },
      { key: 'adj', abbr: 'adj.', tone: 'sage', names: { 'zh-CN': '形容词', 'zh-TW': '形容詞', en: 'Adjective' } },
      { key: 'root', abbr: 'root', tone: 'amber', names: { 'zh-CN': '原始词根', 'zh-TW': '原始詞根', en: 'Root' } },
      { key: 'aff', abbr: 'aff.', tone: 'ink', names: { 'zh-CN': '构词词缀', 'zh-TW': '構詞詞綴', en: 'Affix' } },
    ],
  },
  {
    id: 'agglutinative',
    names: {
      'zh-CN': '黏着语模板',
      'zh-TW': '黏著語範本',
      en: 'Agglutinative',
    },
    descriptions: {
      'zh-CN': '覆盖后置词、格标/词缀、副动词、附着词素与助词等黏着形态特征。',
      'zh-TW': '涵蓋後置詞、格標/詞綴、副動詞、附著詞素與助詞等黏著形態特徵。',
      en: 'Includes postpositions, converbs, suffixes, clitics, and particles.',
    },
    items: [
      { key: 'n', abbr: 'n.', tone: 'sky', names: { 'zh-CN': '名词', 'zh-TW': '名詞', en: 'Noun' } },
      { key: 'v', abbr: 'v.', tone: 'mist', names: { 'zh-CN': '动词', 'zh-TW': '動詞', en: 'Verb' } },
      { key: 'adj', abbr: 'adj.', tone: 'sage', names: { 'zh-CN': '形容词', 'zh-TW': '形容詞', en: 'Adjective' } },
      { key: 'adv', abbr: 'adv.', tone: 'sage', names: { 'zh-CN': '副词', 'zh-TW': '副詞', en: 'Adverb' } },
      { key: 'postp', abbr: 'postp.', tone: 'mist', names: { 'zh-CN': '后置词', 'zh-TW': '後置詞', en: 'Postposition' } },
      { key: 'cvb', abbr: 'cvb.', tone: 'amber', names: { 'zh-CN': '副动词', 'zh-TW': '副動詞', en: 'Converb' } },
      { key: 'ptcp', abbr: 'ptcp.', tone: 'amber', names: { 'zh-CN': '分词', 'zh-TW': '分詞', en: 'Participle' } },
      { key: 'suff', abbr: 'suff.', tone: 'ink', names: { 'zh-CN': '后缀', 'zh-TW': '後綴', en: 'Suffix' } },
      { key: 'clit', abbr: 'clit.', tone: 'ink', names: { 'zh-CN': '附着词素', 'zh-TW': '附著詞素', en: 'Clitic' } },
      { key: 'ptc', abbr: 'ptc.', tone: 'ink', names: { 'zh-CN': '助词', 'zh-TW': '助詞', en: 'Particle' } },
    ],
  },
  {
    id: 'indo-european',
    names: {
      'zh-CN': '印欧语模板',
      'zh-TW': '印歐語範本',
      en: 'Indo-European',
    },
    descriptions: {
      'zh-CN': '涵盖传统屈折词类：代词、介词、限定词/冠词、连词、数词与叹词。',
      'zh-TW': '涵蓋傳統屈折詞類：代詞、介詞、限定詞/冠詞、連詞、數詞與嘆詞。',
      en: 'Classic fusional inventory with pronouns, prepositions, determiners, and numerals.',
    },
    items: [
      { key: 'n', abbr: 'n.', tone: 'sky', names: { 'zh-CN': '名词', 'zh-TW': '名詞', en: 'Noun' } },
      { key: 'v', abbr: 'v.', tone: 'mist', names: { 'zh-CN': '动词', 'zh-TW': '動詞', en: 'Verb' } },
      { key: 'adj', abbr: 'adj.', tone: 'sage', names: { 'zh-CN': '形容词', 'zh-TW': '形容詞', en: 'Adjective' } },
      { key: 'adv', abbr: 'adv.', tone: 'sage', names: { 'zh-CN': '副词', 'zh-TW': '副詞', en: 'Adverb' } },
      { key: 'pron', abbr: 'pron.', tone: 'sky', names: { 'zh-CN': '代词', 'zh-TW': '代詞', en: 'Pronoun' } },
      { key: 'det', abbr: 'det.', tone: 'mist', names: { 'zh-CN': '限定词/冠词', 'zh-TW': '限定詞/冠詞', en: 'Determiner' } },
      { key: 'prep', abbr: 'prep.', tone: 'mist', names: { 'zh-CN': '介词', 'zh-TW': '介詞', en: 'Preposition' } },
      { key: 'conj', abbr: 'conj.', tone: 'ink', names: { 'zh-CN': '连词', 'zh-TW': '連詞', en: 'Conjunction' } },
      { key: 'num', abbr: 'num.', tone: 'amber', names: { 'zh-CN': '数词', 'zh-TW': '數詞', en: 'Numeral' } },
      { key: 'interj', abbr: 'interj.', tone: 'amber', names: { 'zh-CN': '感叹词', 'zh-TW': '感嘆詞', en: 'Interjection' } },
    ],
  },
  {
    id: 'analytic',
    names: {
      'zh-CN': '分析语模板',
      'zh-TW': '分析語範本',
      en: 'Analytic / Isolating',
    },
    descriptions: {
      'zh-CN': '适合孤立语与声调分析语，含动态/静态谓词、量词、介词与体貌/语气助词。',
      'zh-TW': '適合孤立語與聲調分析語，含動態/靜態謂詞、量詞、介詞與體貌/語氣助詞。',
      en: 'Suited for isolating languages with classifiers, stative verbs, and aspect particles.',
    },
    items: [
      { key: 'n', abbr: 'n.', tone: 'sky', names: { 'zh-CN': '名词', 'zh-TW': '名詞', en: 'Noun' } },
      { key: 'v', abbr: 'v.', tone: 'mist', names: { 'zh-CN': '动词', 'zh-TW': '動詞', en: 'Verb' } },
      { key: 'vstat', abbr: 'v.stat.', tone: 'sage', names: { 'zh-CN': '静态谓词', 'zh-TW': '靜態謂詞', en: 'Stative Verb' } },
      { key: 'clf', abbr: 'clf.', tone: 'amber', names: { 'zh-CN': '量词/分类词', 'zh-TW': '量詞/分類詞', en: 'Classifier' } },
      { key: 'adv', abbr: 'adv.', tone: 'sage', names: { 'zh-CN': '副词', 'zh-TW': '副詞', en: 'Adverb' } },
      { key: 'prep', abbr: 'prep.', tone: 'mist', names: { 'zh-CN': '介词', 'zh-TW': '介詞', en: 'Preposition' } },
      { key: 'ptc', abbr: 'ptc.', tone: 'ink', names: { 'zh-CN': '体貌/语气助词', 'zh-TW': '體貌/語氣助詞', en: 'Particle' } },
      { key: 'conj', abbr: 'conj.', tone: 'ink', names: { 'zh-CN': '连词', 'zh-TW': '連詞', en: 'Conjunction' } },
      { key: 'num', abbr: 'num.', tone: 'amber', names: { 'zh-CN': '数词', 'zh-TW': '數詞', en: 'Numeral' } },
    ],
  },
  {
    id: 'polysynthetic',
    names: {
      'zh-CN': '复综语模板',
      'zh-TW': '複綜語範本',
      en: 'Polysynthetic',
    },
    descriptions: {
      'zh-CN': '强调词根/词干组合、体貌与示证标记、并入名词词干及关系小品词。',
      'zh-TW': '強調詞根/詞幹組合、體貌與示證標記、併入名詞詞幹及關係小品詞。',
      en: 'Designed for incorporating roots, stems, derivational/inflectional affixes, and evidentials.',
    },
    items: [
      { key: 'root', abbr: 'root', tone: 'amber', names: { 'zh-CN': '核心词根', 'zh-TW': '核心詞根', en: 'Root' } },
      { key: 'stem', abbr: 'stem', tone: 'sky', names: { 'zh-CN': '复合词干', 'zh-TW': '複合詞幹', en: 'Stem' } },
      { key: 'v', abbr: 'v.', tone: 'mist', names: { 'zh-CN': '多合动词', 'zh-TW': '多合動詞', en: 'Verb' } },
      { key: 'n', abbr: 'n.', tone: 'sky', names: { 'zh-CN': '名词', 'zh-TW': '名詞', en: 'Noun' } },
      { key: 'ninc', abbr: 'n.inc.', tone: 'sage', names: { 'zh-CN': '并入名词干', 'zh-TW': '併入名詞幹', en: 'Incorporating Noun' } },
      { key: 'pref', abbr: 'pref.', tone: 'ink', names: { 'zh-CN': '前缀', 'zh-TW': '前綴', en: 'Prefix' } },
      { key: 'suff', abbr: 'suff.', tone: 'ink', names: { 'zh-CN': '后缀', 'zh-TW': '後綴', en: 'Suffix' } },
      { key: 'evid', abbr: 'evid.', tone: 'amber', names: { 'zh-CN': '示证词素', 'zh-TW': '示證詞素', en: 'Evidential' } },
      { key: 'ptc', abbr: 'ptc.', tone: 'mist', names: { 'zh-CN': '小品词', 'zh-TW': '小品詞', en: 'Particle' } },
    ],
  },
  {
    id: 'semitic-root',
    names: {
      'zh-CN': '辅音词根语模板',
      'zh-TW': '輔音詞根語範本',
      en: 'Consonantal Root (Semitic-style)',
    },
    descriptions: {
      'zh-CN': '面向非串联构词（如三辅音词根），含词根、词型模板、主动/被动分词与前置词。',
      'zh-TW': '面向非串聯構詞（如三輔音詞根），含詞根、詞型範式、主動/被動分詞與前置詞。',
      en: 'Built for non-concatenative languages with roots, patterns/bina, participles, and prepositions.',
    },
    items: [
      { key: 'root', abbr: 'root', tone: 'amber', names: { 'zh-CN': '辅音词根', 'zh-TW': '輔音詞根', en: 'Consonantal Root' } },
      { key: 'pat', abbr: 'pat.', tone: 'amber', names: { 'zh-CN': '词型模板', 'zh-TW': '詞型範式', en: 'Pattern / Template' } },
      { key: 'n', abbr: 'n.', tone: 'sky', names: { 'zh-CN': '名词', 'zh-TW': '名詞', en: 'Noun' } },
      { key: 'v', abbr: 'v.', tone: 'mist', names: { 'zh-CN': '动词', 'zh-TW': '動詞', en: 'Verb' } },
      { key: 'adj', abbr: 'adj.', tone: 'sage', names: { 'zh-CN': '形容词', 'zh-TW': '形容詞', en: 'Adjective' } },
      { key: 'ptcp', abbr: 'ptcp.', tone: 'sage', names: { 'zh-CN': '分词', 'zh-TW': '分詞', en: 'Participle' } },
      { key: 'prep', abbr: 'prep.', tone: 'mist', names: { 'zh-CN': '前置词', 'zh-TW': '前置詞', en: 'Preposition' } },
      { key: 'ptc', abbr: 'ptc.', tone: 'ink', names: { 'zh-CN': '助词', 'zh-TW': '助詞', en: 'Particle' } },
    ],
  },
];

export function getPosTemplate(id: PosTemplateId): PosTemplate {
  return POS_TEMPLATES.find((tpl) => tpl.id === id) ?? POS_TEMPLATES[0]!;
}

export function buildPosCategoriesFromTemplate(
  templateId: PosTemplateId,
  locale: AppLocale
): PosCategory[] {
  const template = getPosTemplate(templateId);
  return template.items.map((item, idx) => ({
    id: `pos_${template.id}_${item.key}`,
    name: item.names[locale],
    abbr: item.abbr,
    tone: item.tone,
    order: idx,
  }));
}
