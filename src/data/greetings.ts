import type { AppLocale } from '@/i18n/types';

/**
 * 首页随机问候语与节日语录词库（可直接编辑本文件中的文本列表来自定义语录）：
 * - `FESTIVAL_GREETINGS`：节日语录（新年/元旦、春节、万圣节、圣诞节）
 * - `PERIOD_GREETINGS`：按用户本地时区分时段的日常语录（凌晨 / 清晨 / 中午 / 下午 / 傍晚 / 夜晚）
 */

export type FestivalKey = 'new-year' | 'spring-festival' | 'halloween' | 'christmas';

export type DayPeriod =
  | 'late-night'
  | 'morning'
  | 'noon'
  | 'afternoon'
  | 'evening'
  | 'night';

// Gregorian dates for Lunar New Year (正月初一) 2024–2035
const LUNAR_NEW_YEAR_DATES: Record<number, [number, number]> = {
  2024: [2, 10],
  2025: [1, 29],
  2026: [2, 17],
  2027: [2, 6],
  2028: [1, 26],
  2029: [2, 13],
  2030: [2, 3],
  2031: [1, 23],
  2032: [2, 11],
  2033: [1, 31],
  2034: [2, 19],
  2035: [2, 8],
};

function startOfLocalDay(year: number, month: number, day: number): number {
  return new Date(year, month - 1, day, 0, 0, 0, 0).getTime();
}

export function isSpringFestival(date: Date): boolean {
  const year = date.getFullYear();
  const cny = LUNAR_NEW_YEAR_DATES[year];
  if (cny) {
    const today = startOfLocalDay(year, date.getMonth() + 1, date.getDate());
    const cnyDay = startOfLocalDay(year, cny[0], cny[1]);
    const diffDays = Math.round((today - cnyDay) / 86_400_000);
    // New Year's Eve (-1) through the 7th day (+6)
    return diffDays >= -1 && diffDays <= 6;
  }

  // Fallback via Intl Chinese lunar calendar if outside lookup table
  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-chinese', {
      month: 'numeric',
      day: 'numeric',
    });
    const parts = formatter.formatToParts(date);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    return month === 1 && day >= 1 && day <= 7;
  } catch {
    return false;
  }
}

/**
 * 圣诞节前后一周（12 月 18 日 ~ 次年 1 月 1 日），用于触发可开关的圣诞节彩蛋与菜单。
 */
export function isChristmasSeason(date: Date = new Date()): boolean {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (month === 12 && day >= 18) return true;
  if (month === 1 && day === 1) return true;
  return false;
}

/**
 * 判断日期是否处于任意支持节日的前后一周（±7 天）内：
 * - 圣诞节：12/18 ~ 1/1
 * - 元旦 / 新年：12/25 ~ 1/8
 * - 春节：农历正月初一前后 7 天
 * - 万圣节：10/24 ~ 11/7
 * 仅在节日期间才显示全局设置里的「节日氛围」开关卡片。
 */
export function isFestivalSeason(date: Date = new Date()): boolean {
  if (isChristmasSeason(date)) return true;

  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // New Year: Dec 25 – Jan 8
  if ((month === 12 && day >= 25) || (month === 1 && day <= 8)) {
    return true;
  }

  // Halloween: Oct 24 – Nov 7
  if ((month === 10 && day >= 24) || (month === 11 && day <= 7)) {
    return true;
  }

  // Spring Festival: Lunar New Year ±7 days
  const cny = LUNAR_NEW_YEAR_DATES[year];
  if (cny) {
    const today = startOfLocalDay(year, month, day);
    const cnyDay = startOfLocalDay(year, cny[0], cny[1]);
    const diffDays = Math.round((today - cnyDay) / 86_400_000);
    return diffDays >= -7 && diffDays <= 7;
  }

  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-chinese', {
      month: 'numeric',
      day: 'numeric',
    });
    const parts = formatter.formatToParts(date);
    const lMonth = Number(parts.find((p) => p.type === 'month')?.value);
    const lDay = Number(parts.find((p) => p.type === 'day')?.value);
    return (lMonth === 12 && lDay >= 23) || (lMonth === 1 && lDay <= 8);
  } catch {
    return false;
  }
}

export function detectFestival(date: Date = new Date()): FestivalKey | null {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = date.getHours();

  // New Year's Day (Dec 31 evening through Jan 3)
  if ((month === 12 && day === 31 && hour >= 18) || (month === 1 && day >= 1 && day <= 3)) {
    return 'new-year';
  }

  // Christmas (Dec 18 through Dec 26)
  if (month === 12 && day >= 18 && day <= 26) {
    return 'christmas';
  }

  // Halloween (Oct 30 through Nov 1)
  if ((month === 10 && day >= 30) || (month === 11 && day === 1)) {
    return 'halloween';
  }

  // Spring Festival (Lunar New Year's Eve through 7th day)
  if (isSpringFestival(date)) {
    return 'spring-festival';
  }

  return null;
}

export function getDayPeriod(date: Date = new Date()): DayPeriod {
  const hour = date.getHours();
  if (hour >= 0 && hour < 5) return 'late-night';
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 14) return 'noon';
  if (hour >= 14 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 22) return 'evening';
  return 'night';
}

const FESTIVAL_GREETINGS: Record<FestivalKey, Record<AppLocale, string[]>> = {
  'new-year': {
    'zh-CN': [
      '新年快乐，愿你的语言在新的一年里生出更多词根与诗句。',
      '元旦安好，新岁从记录第一个词头开始。',
      '新年伊始，愿每个构想都找到恰当的音节。',
    ],
    'zh-TW': [
      '新年快樂，願你的語言在新的一年裡長出更多詞根與詩句。',
      '元旦安好，新歲就從記錄第一個詞頭開始。',
      '新年伊始，願每個構想都找到恰當的音節。',
    ],
    en: [
      'Happy New Year — may your languages grow new roots and verses.',
      'Warm New Year wishes. Start the year with a fresh headword.',
      'Here’s to a bright year of clean phonology and rich lexicons.',
    ],
  },
  'spring-festival': {
    'zh-CN': [
      '新春快乐，愿辞书渐丰、灵感常新。',
      '恭贺新禧，给你的造语写一句拜年话吧。',
      '春节安康，灯火可亲，词海常春。',
    ],
    'zh-TW': [
      '新春快樂，願辭書漸豐、靈感常新。',
      '恭賀新禧，為你的造語寫一句拜年話吧。',
      '春節安康，燈火可親，詞海常春。',
    ],
    en: [
      'Happy Lunar New Year — wishing your lexicon abundance and joy.',
      'Spring Festival greetings! Try translating a blessing into your conlang.',
      'Warm lanterns and fresh roots for the new lunar year.',
    ],
  },
  halloween: {
    'zh-CN': [
      '万圣节快乐，今晚适合造几个幽灵与古墓相关的词。',
      '南瓜灯亮起来了，写一条神秘语域的新词条吧。',
      '不给糖就加一条不规则动词变位！',
    ],
    'zh-TW': [
      '萬聖節快樂，今晚適合造幾個幽靈與古墓相關的詞。',
      '南瓜燈亮起來了，寫一條神祕語域的新詞條吧。',
      '不給糖就加一條不規則動詞變化！',
    ],
    en: [
      'Happy Halloween — a great night for mythic roots and eerie idioms.',
      'Lanterns are lit. Add a spooky register tag or two tonight.',
      'Trick or treat — or maybe one more irregular verb paradigm?',
    ],
  },
  christmas: {
    'zh-CN': [
      '圣诞快乐，愿窗外有雪，词典里有光。',
      '节日温暖安好，试着用你的语言说一句“圣诞快乐”吧。',
      '冬夜静谧，适合慢慢整理一组与星光和炉火有关的词汇。',
    ],
    'zh-TW': [
      '聖誕快樂，願窗外有雪，詞典裡有光。',
      '節日溫暖安好，試著用你的語言說一句「聖誕快樂」吧。',
      '冬夜靜謐，適合慢慢整理一組與星光和爐火有關的詞彙。',
    ],
    en: [
      'Merry Christmas — may snow fall softly and your lexicon glow.',
      'Warm holiday wishes. How do you say "Merry Christmas" in your conlang?',
      'Quiet winter evening: ideal for coining words of starlight and hearth.',
    ],
  },
};

const PERIOD_GREETINGS: Record<DayPeriod, Record<AppLocale, string[]>> = {
  'late-night': {
    'zh-CN': ['夜深了，记得早点休息。', '凌晨的安静最适合记下灵光一现的词根。'],
    'zh-TW': ['夜深了，記得早點休息。', '凌晨的安靜最適合記下靈光一現的詞根。'],
    en: ['It’s late — get some rest soon.', 'Quiet hours are lovely for catching stray roots.'],
  },
  morning: {
    'zh-CN': ['早上好，今天想丰富哪一组语义域？', '早安，从梳理一个词根开始清爽的一天。'],
    'zh-TW': ['早安，今天想豐富哪一組語意域？', '早安，從梳理一個詞根開始清爽的一天。'],
    en: ['Good morning — ready to expand a semantic domain?', 'Morning! A calm start with a fresh root.'],
  },
  noon: {
    'zh-CN': ['中午好，小憩片刻也可以随手补一条例句。', '午安，别忘了喝口水再继续编纂词典。'],
    'zh-TW': ['午安，小憩片刻也可以隨手補一條例句。', '午安，別忘了喝口水再繼續編纂詞典。'],
    en: ['Good midday — maybe jot down a quick example sentence.', 'Hope lunch was nice. Your lexicon is waiting gently.'],
  },
  afternoon: {
    'zh-CN': ['下午好，整理几组派生关系会很有成就感。', '午后时光正好，来看看最近编辑的词条吧。'],
    'zh-TW': ['午安，整理幾組衍生關係會很有成就感。', '午後時光正好，來看看最近編輯的詞條吧。'],
    en: ['Good afternoon — tidy up a few derivation links today.', 'A quiet afternoon to revisit recently edited entries.'],
  },
  evening: {
    'zh-CN': ['傍晚好，暮色里适合写几个带诗意的词义。', '晚上好，今天有没有想好新的词性规则？'],
    'zh-TW': ['傍晚好，暮色裡適合寫幾個帶詩意的詞義。', '晚安，今天有沒有想好新的詞性規則？'],
    en: ['Good evening — twilight suits poetic glosses.', 'Welcome back to the desk for the evening.'],
  },
  night: {
    'zh-CN': ['晚上好，安静翻阅你的词典世界吧。', '夜安，记录灵感的同时也注意护眼。'],
    'zh-TW': ['晚安，安靜翻閱你的詞典世界吧。', '夜安，記錄靈感的同時也注意護眼。'],
    en: ['Good night — enjoy a calm stroll through your lexicon.', 'Quiet night at the studio. Rest your eyes between edits.'],
  },
};

export interface GreetingResult {
  text: string;
  festival: FestivalKey | null;
  period: DayPeriod;
}

let lastGreetingText: string | null = null;

export function getGreeting(options: {
  locale: AppLocale;
  date?: Date;
  allowFestival?: boolean;
  seed?: number;
}): GreetingResult {
  const { locale, date = new Date(), allowFestival = true, seed } = options;
  const festival = allowFestival ? detectFestival(date) : null;
  const period = getDayPeriod(date);
  const pool = festival
    ? FESTIVAL_GREETINGS[festival][locale]
    : PERIOD_GREETINGS[period][locale];

  let idx: number;
  if (seed !== undefined) {
    idx = Math.abs(Math.floor(seed)) % pool.length;
  } else if (pool.length > 1) {
    const candidates = pool
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item !== lastGreetingText);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    idx = pick ? pick.index : Math.floor(Math.random() * pool.length);
  } else {
    idx = 0;
  }

  const text = pool[idx] ?? pool[0]!;
  if (seed === undefined) {
    lastGreetingText = text;
  }

  return {
    text,
    festival,
    period,
  };
}
