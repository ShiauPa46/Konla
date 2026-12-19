import type { AppLocale } from '@/i18n/types';

export interface IsoLanguageEntry {
  code: string;
  names?: Partial<Record<AppLocale, string>>;
}

/**
 * ISO 639-1 完整 184 项语言代码 + 常用 BCP-47 / 造语与汉语文白分支代码。
 * 主要语言提供 zh-CN / zh-TW / en 译名（zh-TW 严格区分语言与文字，如「中文（繁體字）」），
 * 其余语言默认显示 ISO 代码。
 */
export const ISO_LANGUAGES: IsoLanguageEntry[] = [
  // Common BCP-47 & major languages with translations
  { code: 'zh-CN', names: { 'zh-CN': '中文（简体字）', 'zh-TW': '中文（簡體字）', en: 'Chinese (Simplified script)' } },
  { code: 'zh-TW', names: { 'zh-CN': '中文（台湾繁体字）', 'zh-TW': '中文（臺灣繁體字）', en: 'Chinese (Taiwan Traditional script)' } },
  { code: 'zh-HK', names: { 'zh-CN': '中文（香港繁体字）', 'zh-TW': '中文（香港繁體字）', en: 'Chinese (Hong Kong Traditional script)' } },
  { code: 'en', names: { 'zh-CN': '英语', 'zh-TW': '英語', en: 'English' } },
  { code: 'ja', names: { 'zh-CN': '日语', 'zh-TW': '日語', en: 'Japanese' } },
  { code: 'ko', names: { 'zh-CN': '韩语', 'zh-TW': '韓語', en: 'Korean' } },
  { code: 'fr', names: { 'zh-CN': '法语', 'zh-TW': '法語', en: 'French' } },
  { code: 'de', names: { 'zh-CN': '德语', 'zh-TW': '德語', en: 'German' } },
  { code: 'es', names: { 'zh-CN': '西班牙语', 'zh-TW': '西班牙語', en: 'Spanish' } },
  { code: 'es-419', names: { 'zh-CN': '西班牙语（拉美）', 'zh-TW': '西班牙語（拉美）', en: 'Spanish (Latin America)' } },
  { code: 'pt', names: { 'zh-CN': '葡萄牙语', 'zh-TW': '葡萄牙語', en: 'Portuguese' } },
  { code: 'pt-BR', names: { 'zh-CN': '葡萄牙语（巴西）', 'zh-TW': '葡萄牙語（巴西）', en: 'Portuguese (Brazil)' } },
  { code: 'ru', names: { 'zh-CN': '俄语', 'zh-TW': '俄語', en: 'Russian' } },
  { code: 'it', names: { 'zh-CN': '意大利语', 'zh-TW': '義大利語', en: 'Italian' } },
  { code: 'ar', names: { 'zh-CN': '阿拉伯语', 'zh-TW': '阿拉伯語', en: 'Arabic' } },
  { code: 'hi', names: { 'zh-CN': '印地语', 'zh-TW': '印地語', en: 'Hindi' } },
  { code: 'bn', names: { 'zh-CN': '孟加拉语', 'zh-TW': '孟加拉語', en: 'Bengali' } },
  { code: 'vi', names: { 'zh-CN': '越南语', 'zh-TW': '越南語', en: 'Vietnamese' } },
  { code: 'th', names: { 'zh-CN': '泰语', 'zh-TW': '泰語', en: 'Thai' } },
  { code: 'id', names: { 'zh-CN': '印度尼西亚语', 'zh-TW': '印尼語', en: 'Indonesian' } },
  { code: 'ms', names: { 'zh-CN': '马来语', 'zh-TW': '馬來語', en: 'Malay' } },
  { code: 'tr', names: { 'zh-CN': '土耳其语', 'zh-TW': '土耳其語', en: 'Turkish' } },
  { code: 'fa', names: { 'zh-CN': '波斯语', 'zh-TW': '波斯語', en: 'Persian' } },
  { code: 'he', names: { 'zh-CN': '希伯来语', 'zh-TW': '希伯來語', en: 'Hebrew' } },
  { code: 'el', names: { 'zh-CN': '希腊语', 'zh-TW': '希臘語', en: 'Greek' } },
  { code: 'la', names: { 'zh-CN': '拉丁语', 'zh-TW': '拉丁語', en: 'Latin' } },
  { code: 'nl', names: { 'zh-CN': '荷兰语', 'zh-TW': '荷蘭語', en: 'Dutch' } },
  { code: 'pl', names: { 'zh-CN': '波兰语', 'zh-TW': '波蘭語', en: 'Polish' } },
  { code: 'uk', names: { 'zh-CN': '乌克兰语', 'zh-TW': '烏克蘭語', en: 'Ukrainian' } },
  { code: 'cs', names: { 'zh-CN': '捷克语', 'zh-TW': '捷克語', en: 'Czech' } },
  { code: 'sv', names: { 'zh-CN': '瑞典语', 'zh-TW': '瑞典語', en: 'Swedish' } },
  { code: 'da', names: { 'zh-CN': '丹麦语', 'zh-TW': '丹麥語', en: 'Danish' } },
  { code: 'no', names: { 'zh-CN': '挪威语', 'zh-TW': '挪威語', en: 'Norwegian' } },
  { code: 'fi', names: { 'zh-CN': '芬兰语', 'zh-TW': '芬蘭語', en: 'Finnish' } },
  { code: 'hu', names: { 'zh-CN': '匈牙利语', 'zh-TW': '匈牙利語', en: 'Hungarian' } },
  { code: 'ro', names: { 'zh-CN': '罗马尼亚语', 'zh-TW': '羅馬尼亞語', en: 'Romanian' } },
  { code: 'bg', names: { 'zh-CN': '保加利亚语', 'zh-TW': '保加利亞語', en: 'Bulgarian' } },
  { code: 'sr', names: { 'zh-CN': '塞尔维亚语', 'zh-TW': '塞爾維亞語', en: 'Serbian' } },
  { code: 'hr', names: { 'zh-CN': '克罗地亚语', 'zh-TW': '克羅埃西亞語', en: 'Croatian' } },
  { code: 'sk', names: { 'zh-CN': '斯洛伐克语', 'zh-TW': '斯洛伐克語', en: 'Slovak' } },
  { code: 'ca', names: { 'zh-CN': '加泰罗尼亚语', 'zh-TW': '加泰隆尼亞語', en: 'Catalan' } },
  { code: 'et', names: { 'zh-CN': '爱沙尼亚语', 'zh-TW': '愛沙尼亞語', en: 'Estonian' } },
  { code: 'lt', names: { 'zh-CN': '立陶宛语', 'zh-TW': '立陶宛語', en: 'Lithuanian' } },
  { code: 'lv', names: { 'zh-CN': '拉脱维亚语', 'zh-TW': '拉脫維亞語', en: 'Latvian' } },
  { code: 'is', names: { 'zh-CN': '冰岛语', 'zh-TW': '冰島語', en: 'Icelandic' } },
  { code: 'ga', names: { 'zh-CN': '爱尔兰语', 'zh-TW': '愛爾蘭語', en: 'Irish' } },
  { code: 'cy', names: { 'zh-CN': '威尔士语', 'zh-TW': '威爾斯語', en: 'Welsh' } },
  { code: 'mn', names: { 'zh-CN': '蒙古语', 'zh-TW': '蒙古語', en: 'Mongolian' } },
  { code: 'bo', names: { 'zh-CN': '藏语', 'zh-TW': '藏語', en: 'Tibetan' } },
  { code: 'ug', names: { 'zh-CN': '维吾尔语', 'zh-TW': '維吾爾語', en: 'Uyghur' } },
  { code: 'kk', names: { 'zh-CN': '哈萨克语', 'zh-TW': '哈薩克語', en: 'Kazakh' } },
  { code: 'sw', names: { 'zh-CN': '斯瓦希里语', 'zh-TW': '斯瓦希里語', en: 'Swahili' } },
  { code: 'ta', names: { 'zh-CN': '泰米尔语', 'zh-TW': '坦米爾語', en: 'Tamil' } },
  { code: 'ur', names: { 'zh-CN': '乌尔都语', 'zh-TW': '烏都語', en: 'Urdu' } },
  { code: 'tl', names: { 'zh-CN': '他加禄语', 'zh-TW': '他加祿語', en: 'Tagalog' } },
  { code: 'eo', names: { 'zh-CN': '世界语', 'zh-TW': '世界語', en: 'Esperanto' } },
  { code: 'zh', names: { 'zh-CN': '中文', 'zh-TW': '中文', en: 'Chinese' } },
  { code: 'yue', names: { 'zh-CN': '粤语', 'zh-TW': '粵語', en: 'Cantonese' } },
  { code: 'nan', names: { 'zh-CN': '闽南语', 'zh-TW': '閩南語', en: 'Southern Min' } },
  // Common constructed languages (ISO 639-3)
  { code: 'tok', names: { 'zh-CN': '道本语', 'zh-TW': '道本語', en: 'Toki Pona' } },
  { code: 'tlh', names: { 'zh-CN': '克林贡语', 'zh-TW': '克林貢語', en: 'Klingon' } },
  { code: 'qya', names: { 'zh-CN': '昆雅语', 'zh-TW': '昆雅語', en: 'Quenya' } },
  { code: 'sjn', names: { 'zh-CN': '辛达林语', 'zh-TW': '辛達林語', en: 'Sindarin' } },
  // Remaining ISO 639-1 codes (displayed by ISO code)
  { code: 'aa' }, { code: 'ab' }, { code: 'ae' }, { code: 'af' }, { code: 'ak' },
  { code: 'am' }, { code: 'an' }, { code: 'as' }, { code: 'av' }, { code: 'ay' },
  { code: 'az' }, { code: 'ba' }, { code: 'be' }, { code: 'bi' }, { code: 'bm' },
  { code: 'br' }, { code: 'bs' }, { code: 'ce' }, { code: 'ch' }, { code: 'co' },
  { code: 'cr' }, { code: 'cu' }, { code: 'cv' }, { code: 'dv' }, { code: 'dz' },
  { code: 'ee' }, { code: 'eu' }, { code: 'ff' }, { code: 'fj' }, { code: 'fo' },
  { code: 'fy' }, { code: 'gd' }, { code: 'gl' }, { code: 'gn' }, { code: 'gu' },
  { code: 'gv' }, { code: 'ha' }, { code: 'ho' }, { code: 'ht' }, { code: 'hy' },
  { code: 'hz' }, { code: 'ia' }, { code: 'ie' }, { code: 'ig' }, { code: 'ii' },
  { code: 'ik' }, { code: 'io' }, { code: 'iu' }, { code: 'jv' }, { code: 'ka' },
  { code: 'kg' }, { code: 'ki' }, { code: 'kj' }, { code: 'kl' }, { code: 'km' },
  { code: 'kn' }, { code: 'kr' }, { code: 'ks' }, { code: 'ku' }, { code: 'kv' },
  { code: 'kw' }, { code: 'ky' }, { code: 'lb' }, { code: 'lg' }, { code: 'li' },
  { code: 'ln' }, { code: 'lo' }, { code: 'lu' }, { code: 'mg' }, { code: 'mh' },
  { code: 'mi' }, { code: 'mk' }, { code: 'ml' }, { code: 'mr' }, { code: 'mt' },
  { code: 'my' }, { code: 'na' }, { code: 'nb' }, { code: 'nd' }, { code: 'ne' },
  { code: 'ng' }, { code: 'nn' }, { code: 'nr' }, { code: 'nv' }, { code: 'ny' },
  { code: 'oc' }, { code: 'oj' }, { code: 'om' }, { code: 'or' }, { code: 'os' },
  { code: 'pa' }, { code: 'pi' }, { code: 'ps' }, { code: 'qu' }, { code: 'rm' },
  { code: 'rn' }, { code: 'rw' }, { code: 'sa' }, { code: 'sc' }, { code: 'sd' },
  { code: 'se' }, { code: 'sg' }, { code: 'si' }, { code: 'sl' }, { code: 'sm' },
  { code: 'sn' }, { code: 'so' }, { code: 'sq' }, { code: 'ss' }, { code: 'st' },
  { code: 'su' }, { code: 'te' }, { code: 'tg' }, { code: 'ti' }, { code: 'tk' },
  { code: 'tn' }, { code: 'to' }, { code: 'ts' }, { code: 'tt' }, { code: 'tw' },
  { code: 'ty' }, { code: 'uz' }, { code: 've' }, { code: 'vo' }, { code: 'wa' },
  { code: 'wo' }, { code: 'xh' }, { code: 'yi' }, { code: 'yo' }, { code: 'za' },
  { code: 'zu' },
];

const ISO_MAP = new Map(ISO_LANGUAGES.map((item) => [item.code.toLowerCase(), item]));

/**
 * 返回指定 ISO 代码在当前界面语言下的展示名；未收录译名的语种直接返回 ISO 代码。
 */
export function getIsoLanguageLabel(code: string, locale: AppLocale): string {
  const found = ISO_MAP.get(code.trim().toLowerCase());
  if (!found) return code;
  return found.names?.[locale] ?? found.code;
}

/**
 * 根据关键字检索 ISO 639 语言表（支持匹配 ISO 代码与任意译名）。
 */
export function searchIsoLanguages(query: string, locale: AppLocale, limit = 60): IsoLanguageEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return ISO_LANGUAGES.slice(0, limit);
  }
  const matches = ISO_LANGUAGES.filter((entry) => {
    if (entry.code.toLowerCase().includes(q)) return true;
    const names = entry.names;
    if (!names) return false;
    return (
      (names['zh-CN']?.toLowerCase().includes(q) ?? false) ||
      (names['zh-TW']?.toLowerCase().includes(q) ?? false) ||
      (names.en?.toLowerCase().includes(q) ?? false) ||
      (names[locale]?.toLowerCase().includes(q) ?? false)
    );
  });
  return matches.slice(0, limit);
}
