/**
 * 国际音标表（2020 修订版，The International Phonetic Alphabet, revised to 2020）
 * 完整收录肺部气流辅音矩阵、非肺部气流辅音、其他符号、元音、附加符号、超音段与声调符号。
 */

export interface IpaSymbolItem {
  value: string;
  display?: string;
  title?: string;
}

export interface IpaPulmonicCell {
  voiceless?: string;
  voiced?: string;
  impossible?: boolean;
}

export const IPA_PLACES = [
  { key: 'bilabial', zhCN: '双唇', zhTW: '雙唇', en: 'Bilabial' },
  { key: 'labiodental', zhCN: '唇齿', zhTW: '唇齒', en: 'Labiodental' },
  { key: 'dental', zhCN: '齿', zhTW: '齒', en: 'Dental' },
  { key: 'alveolar', zhCN: '齿龈', zhTW: '齒齦', en: 'Alveolar' },
  { key: 'postalveolar', zhCN: '龈后', zhTW: '齦後', en: 'Postalveolar' },
  { key: 'retroflex', zhCN: '卷舌', zhTW: '捲舌', en: 'Retroflex' },
  { key: 'palatal', zhCN: '硬腭', zhTW: '硬腭', en: 'Palatal' },
  { key: 'velar', zhCN: '软腭', zhTW: '軟腭', en: 'Velar' },
  { key: 'uvular', zhCN: '小舌', zhTW: '小舌', en: 'Uvular' },
  { key: 'pharyngeal', zhCN: '咽', zhTW: '咽', en: 'Pharyngeal' },
  { key: 'glottal', zhCN: '声门', zhTW: '聲門', en: 'Glottal' },
] as const;

export interface IpaPulmonicRow {
  key: string;
  zhCN: string;
  zhTW: string;
  en: string;
  cells: IpaPulmonicCell[];
}

export const IPA_PULMONIC_ROWS: IpaPulmonicRow[] = [
  {
    key: 'plosive',
    zhCN: '塞音',
    zhTW: '塞音',
    en: 'Plosive',
    cells: [
      { voiceless: 'p', voiced: 'b' },
      {},
      {},
      { voiceless: 't', voiced: 'd' },
      {},
      { voiceless: 'ʈ', voiced: 'ɖ' },
      { voiceless: 'c', voiced: 'ɟ' },
      { voiceless: 'k', voiced: 'ɡ' },
      { voiceless: 'q', voiced: 'ɢ' },
      { impossible: true },
      { voiceless: 'ʔ' },
    ],
  },
  {
    key: 'nasal',
    zhCN: '鼻音',
    zhTW: '鼻音',
    en: 'Nasal',
    cells: [
      { voiced: 'm' },
      { voiced: 'ɱ' },
      {},
      { voiced: 'n' },
      {},
      { voiced: 'ɳ' },
      { voiced: 'ɲ' },
      { voiced: 'ŋ' },
      { voiced: 'ɴ' },
      { impossible: true },
      { impossible: true },
    ],
  },
  {
    key: 'trill',
    zhCN: '颤音',
    zhTW: '顫音',
    en: 'Trill',
    cells: [
      { voiced: 'ʙ' },
      {},
      {},
      { voiced: 'r' },
      {},
      {},
      {},
      { impossible: true },
      { voiced: 'ʀ' },
      {},
      { impossible: true },
    ],
  },
  {
    key: 'tap',
    zhCN: '闪音',
    zhTW: '閃音',
    en: 'Tap/Flap',
    cells: [
      {},
      { voiced: 'ⱱ' },
      {},
      { voiced: 'ɾ' },
      {},
      { voiced: 'ɽ' },
      {},
      { impossible: true },
      {},
      {},
      { impossible: true },
    ],
  },
  {
    key: 'fricative',
    zhCN: '擦音',
    zhTW: '擦音',
    en: 'Fricative',
    cells: [
      { voiceless: 'ɸ', voiced: 'β' },
      { voiceless: 'f', voiced: 'v' },
      { voiceless: 'θ', voiced: 'ð' },
      { voiceless: 's', voiced: 'z' },
      { voiceless: 'ʃ', voiced: 'ʒ' },
      { voiceless: 'ʂ', voiced: 'ʐ' },
      { voiceless: 'ç', voiced: 'ʝ' },
      { voiceless: 'x', voiced: 'ɣ' },
      { voiceless: 'χ', voiced: 'ʁ' },
      { voiceless: 'ħ', voiced: 'ʕ' },
      { voiceless: 'h', voiced: 'ɦ' },
    ],
  },
  {
    key: 'lateral-fricative',
    zhCN: '边擦音',
    zhTW: '邊擦音',
    en: 'Lat. fric.',
    cells: [
      { impossible: true },
      { impossible: true },
      {},
      { voiceless: 'ɬ', voiced: 'ɮ' },
      {},
      {},
      {},
      {},
      {},
      { impossible: true },
      { impossible: true },
    ],
  },
  {
    key: 'approximant',
    zhCN: '近音',
    zhTW: '近音',
    en: 'Approximant',
    cells: [
      {},
      { voiced: 'ʋ' },
      {},
      { voiced: 'ɹ' },
      {},
      { voiced: 'ɻ' },
      { voiced: 'j' },
      { voiced: 'ɰ' },
      {},
      {},
      { impossible: true },
    ],
  },
  {
    key: 'lateral-approximant',
    zhCN: '边近音',
    zhTW: '邊近音',
    en: 'Lat. approx.',
    cells: [
      { impossible: true },
      { impossible: true },
      {},
      { voiced: 'l' },
      {},
      { voiced: 'ɭ' },
      { voiced: 'ʎ' },
      { voiced: 'ʟ' },
      {},
      { impossible: true },
      { impossible: true },
    ],
  },
];

export const IPA_NON_PULMONIC_GROUPS: Array<{
  zhCN: string;
  zhTW: string;
  en: string;
  symbols: IpaSymbolItem[];
}> = [
  {
    zhCN: '搭嘴音',
    zhTW: '搭嘴音',
    en: 'Clicks',
    symbols: [
      { value: 'ʘ', title: 'Bilabial click' },
      { value: 'ǀ', title: 'Dental click' },
      { value: 'ǃ', title: '(Post)alveolar click' },
      { value: 'ǂ', title: 'Palatoalveolar click' },
      { value: 'ǁ', title: 'Alveolar lateral click' },
    ],
  },
  {
    zhCN: '浊内爆音',
    zhTW: '濁內爆音',
    en: 'Voiced implosives',
    symbols: [
      { value: 'ɓ', title: 'Bilabial implosive' },
      { value: 'ɗ', title: 'Dental/alveolar implosive' },
      { value: 'ʄ', title: 'Palatal implosive' },
      { value: 'ɠ', title: 'Velar implosive' },
      { value: 'ʛ', title: 'Uvular implosive' },
    ],
  },
  {
    zhCN: '挤喉音',
    zhTW: '擠喉音',
    en: 'Ejectives',
    symbols: [
      { value: 'ʼ', display: 'ʼ', title: 'Ejective marker' },
      { value: 'pʼ', title: 'Bilabial ejective' },
      { value: 'tʼ', title: 'Dental/alveolar ejective' },
      { value: 'kʼ', title: 'Velar ejective' },
      { value: 'sʼ', title: 'Alveolar fricative ejective' },
    ],
  },
];

export const IPA_OTHER_SYMBOLS: IpaSymbolItem[] = [
  { value: 'ʍ', title: 'Voiceless labial-velar fricative' },
  { value: 'w', title: 'Voiced labial-velar approximant' },
  { value: 'ɥ', title: 'Voiced labial-palatal approximant' },
  { value: 'ʜ', title: 'Voiceless epiglottal fricative' },
  { value: 'ʢ', title: 'Voiced epiglottal fricative' },
  { value: 'ʡ', title: 'Epiglottal plosive' },
  { value: 'ɕ', title: 'Voiceless alveolo-palatal fricative' },
  { value: 'ʑ', title: 'Voiced alveolo-palatal fricative' },
  { value: 'ɺ', title: 'Voiced alveolar lateral flap' },
  { value: 'ɧ', title: 'Simultaneous ʃ and x' },
  { value: '͡', display: '◌͡◌', title: 'Tie bar (above)' },
  { value: '͜', display: '◌͜◌', title: 'Tie bar (below)' },
  { value: 't͡s', title: 'Affricate t͡s' },
  { value: 'd͡z', title: 'Affricate d͡z' },
  { value: 't͡ʃ', title: 'Affricate t͡ʃ' },
  { value: 'd͡ʒ', title: 'Affricate d͡ʒ' },
  { value: 'k͡p', title: 'Double articulation k͡p' },
  { value: 'ɡ͡b', title: 'Double articulation ɡ͡b' },
];

export interface IpaVowelRow {
  zhCN: string;
  zhTW: string;
  en: string;
  front: string[];
  central: string[];
  back: string[];
}

export const IPA_VOWEL_ROWS: IpaVowelRow[] = [
  { zhCN: '闭元音', zhTW: '閉元音', en: 'Close', front: ['i', 'y'], central: ['ɨ', 'ʉ'], back: ['ɯ', 'u'] },
  { zhCN: '近闭元音', zhTW: '近閉元音', en: 'Near-close', front: ['ɪ', 'ʏ'], central: [], back: ['ʊ'] },
  { zhCN: '半闭元音', zhTW: '半閉元音', en: 'Close-mid', front: ['e', 'ø'], central: ['ɘ', 'ɵ'], back: ['ɤ', 'o'] },
  { zhCN: '中元音', zhTW: '中元音', en: 'Mid', front: [], central: ['ə'], back: [] },
  { zhCN: '半开元音', zhTW: '半開元音', en: 'Open-mid', front: ['ɛ', 'œ'], central: ['ɜ', 'ɞ'], back: ['ʌ', 'ɔ'] },
  { zhCN: '近开元音', zhTW: '近開元音', en: 'Near-open', front: ['æ'], central: ['ɐ'], back: [] },
  { zhCN: '开元音', zhTW: '開元音', en: 'Open', front: ['a', 'ɶ'], central: [], back: ['ɑ', 'ɒ'] },
];

export const IPA_DIACRITICS: IpaSymbolItem[] = [
  { value: '\u0325', display: '◌̥', title: 'Voiceless (below)' },
  { value: '\u030A', display: '◌̊', title: 'Voiceless (above)' },
  { value: '\u032C', display: '◌̬', title: 'Voiced' },
  { value: 'ʰ', display: 'ʰ', title: 'Aspirated' },
  { value: '\u0339', display: '◌̹', title: 'More rounded' },
  { value: '\u031C', display: '◌̜', title: 'Less rounded' },
  { value: '\u031F', display: '◌̟', title: 'Advanced' },
  { value: '\u0320', display: '◌̠', title: 'Retracted' },
  { value: '\u0308', display: '◌̈', title: 'Centralized' },
  { value: '\u033D', display: '◌̽', title: 'Mid-centralized' },
  { value: '\u0329', display: '◌̩', title: 'Syllabic' },
  { value: '\u032F', display: '◌̯', title: 'Non-syllabic' },
  { value: '˞', display: '˞', title: 'Rhoticity' },
  { value: '\u0324', display: '◌̤', title: 'Breathy voiced' },
  { value: '\u0330', display: '◌̰', title: 'Creaky voiced' },
  { value: '\u033C', display: '◌̼', title: 'Linguolabial' },
  { value: 'ʷ', display: 'ʷ', title: 'Labialized' },
  { value: 'ʲ', display: 'ʲ', title: 'Palatalized' },
  { value: 'ˠ', display: 'ˠ', title: 'Velarized' },
  { value: 'ˁ', display: 'ˁ', title: 'Pharyngealized' },
  { value: '\u0334', display: '◌̴', title: 'Velarized or pharyngealized' },
  { value: '\u031D', display: '◌̝', title: 'Raised' },
  { value: '\u031E', display: '◌̞', title: 'Lowered' },
  { value: '\u0318', display: '◌̘', title: 'Advanced Tongue Root' },
  { value: '\u0319', display: '◌̙', title: 'Retracted Tongue Root' },
  { value: '\u032A', display: '◌̪', title: 'Dental' },
  { value: '\u033A', display: '◌̺', title: 'Apical' },
  { value: '\u033B', display: '◌̻', title: 'Laminal' },
  { value: '\u0303', display: '◌̃', title: 'Nasalized' },
  { value: 'ⁿ', display: 'ⁿ', title: 'Nasal release' },
  { value: 'ˡ', display: 'ˡ', title: 'Lateral release' },
  { value: '\u031A', display: '◌̚', title: 'No audible release' },
];

export const IPA_SUPRASEGMENTALS: IpaSymbolItem[] = [
  { value: 'ˈ', title: 'Primary stress' },
  { value: 'ˌ', title: 'Secondary stress' },
  { value: 'ː', title: 'Long' },
  { value: 'ˑ', title: 'Half-long' },
  { value: '\u0306', display: '◌̆', title: 'Extra-short' },
  { value: '|', title: 'Minor (foot) group' },
  { value: '‖', title: 'Major (intonation) group' },
  { value: '.', title: 'Syllable break' },
  { value: '‿', title: 'Linking (absence of a break)' },
];

export const IPA_TONES: IpaSymbolItem[] = [
  { value: '\u030B', display: '◌̋', title: 'Extra high' },
  { value: '\u0301', display: '◌́', title: 'High' },
  { value: '\u0304', display: '◌̄', title: 'Mid' },
  { value: '\u0300', display: '◌̀', title: 'Low' },
  { value: '\u030F', display: '◌̏', title: 'Extra low' },
  { value: '˥', title: 'Extra high bar' },
  { value: '˦', title: 'High bar' },
  { value: '˧', title: 'Mid bar' },
  { value: '˨', title: 'Low bar' },
  { value: '˩', title: 'Extra low bar' },
  { value: 'ꜜ', title: 'Downstep' },
  { value: 'ꜛ', title: 'Upstep' },
  { value: '\u030C', display: '◌̌', title: 'Rising' },
  { value: '\u0302', display: '◌̂', title: 'Falling' },
  { value: '\u1DC4', display: '◌᷄', title: 'High rising' },
  { value: '\u1DC5', display: '◌᷅', title: 'Low rising' },
  { value: '\u1DC8', display: '◌᷈', title: 'Rising-falling' },
  { value: '↗', title: 'Global rise' },
  { value: '↘', title: 'Global fall' },
];
