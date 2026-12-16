export interface IpaSymbolItem {
  symbol: string;
  name: string;
  category: 'consonant' | 'vowel' | 'affricate' | 'suprasegmental' | 'diacritic';
}

export const IPA_CATEGORIES: Array<{
  id: IpaSymbolItem['category'];
  label: string;
}> = [
  { id: 'consonant', label: '辅音' },
  { id: 'vowel', label: '元音' },
  { id: 'affricate', label: '塞擦与协同' },
  { id: 'suprasegmental', label: '重音与音长' },
  { id: 'diacritic', label: '附加变音符' },
];

export const IPA_SYMBOLS: IpaSymbolItem[] = [
  // Consonants
  { symbol: 'p', name: '清双唇塞音', category: 'consonant' },
  { symbol: 'b', name: '浊双唇塞音', category: 'consonant' },
  { symbol: 't', name: '清齿龈塞音', category: 'consonant' },
  { symbol: 'd', name: '浊齿龈塞音', category: 'consonant' },
  { symbol: 'ʈ', name: '清卷舌塞音', category: 'consonant' },
  { symbol: 'ɖ', name: '浊卷舌塞音', category: 'consonant' },
  { symbol: 'c', name: '清硬腭塞音', category: 'consonant' },
  { symbol: 'ɟ', name: '浊硬腭塞音', category: 'consonant' },
  { symbol: 'k', name: '清软腭塞音', category: 'consonant' },
  { symbol: 'ɡ', name: '浊软腭塞音', category: 'consonant' },
  { symbol: 'q', name: '清小舌塞音', category: 'consonant' },
  { symbol: 'ʔ', name: '声门塞音', category: 'consonant' },
  { symbol: 'm', name: '双唇鼻音', category: 'consonant' },
  { symbol: 'n', name: '齿龈鼻音', category: 'consonant' },
  { symbol: 'ɲ', name: '硬腭鼻音', category: 'consonant' },
  { symbol: 'ŋ', name: '软腭鼻音', category: 'consonant' },
  { symbol: 'r', name: '齿龈颤音', category: 'consonant' },
  { symbol: 'ɾ', name: '齿龈闪音', category: 'consonant' },
  { symbol: 'ʀ', name: '小舌颤音', category: 'consonant' },
  { symbol: 'ɸ', name: '清双唇擦音', category: 'consonant' },
  { symbol: 'β', name: '浊双唇擦音', category: 'consonant' },
  { symbol: 'f', name: '清唇齿擦音', category: 'consonant' },
  { symbol: 'v', name: '浊唇齿擦音', category: 'consonant' },
  { symbol: 'θ', name: '清齿擦音', category: 'consonant' },
  { symbol: 'ð', name: '浊齿擦音', category: 'consonant' },
  { symbol: 's', name: '清齿龈擦音', category: 'consonant' },
  { symbol: 'z', name: '浊齿龈擦音', category: 'consonant' },
  { symbol: 'ʃ', name: '清腭龈擦音', category: 'consonant' },
  { symbol: 'ʒ', name: '浊腭龈擦音', category: 'consonant' },
  { symbol: 'ɕ', name: '清龈腭擦音', category: 'consonant' },
  { symbol: 'ʑ', name: '浊龈腭擦音', category: 'consonant' },
  { symbol: 'ç', name: '清硬腭擦音', category: 'consonant' },
  { symbol: 'x', name: '清软腭擦音', category: 'consonant' },
  { symbol: 'ɣ', name: '浊软腭擦音', category: 'consonant' },
  { symbol: 'χ', name: '清小舌擦音', category: 'consonant' },
  { symbol: 'ʁ', name: '浊小舌擦音', category: 'consonant' },
  { symbol: 'h', name: '清声门擦音', category: 'consonant' },
  { symbol: 'ɦ', name: '浊声门擦音', category: 'consonant' },
  { symbol: 'ɬ', name: '清齿龈边擦音', category: 'consonant' },
  { symbol: 'l', name: '齿龈边近音', category: 'consonant' },
  { symbol: 'ʎ', name: '硬腭边近音', category: 'consonant' },
  { symbol: 'j', name: '硬腭近音', category: 'consonant' },
  { symbol: 'w', name: '唇软腭近音', category: 'consonant' },
  { symbol: 'ʋ', name: '唇齿近音', category: 'consonant' },

  // Vowels
  { symbol: 'i', name: '闭前不圆唇元音', category: 'vowel' },
  { symbol: 'y', name: '闭前圆唇元音', category: 'vowel' },
  { symbol: 'ɨ', name: '闭央不圆唇元音', category: 'vowel' },
  { symbol: 'ʉ', name: '闭央圆唇元音', category: 'vowel' },
  { symbol: 'ɯ', name: '闭后不圆唇元音', category: 'vowel' },
  { symbol: 'u', name: '闭后圆唇元音', category: 'vowel' },
  { symbol: 'ɪ', name: '次闭次前不圆唇', category: 'vowel' },
  { symbol: 'ʏ', name: '次闭次前圆唇', category: 'vowel' },
  { symbol: 'ʊ', name: '次闭次后圆唇', category: 'vowel' },
  { symbol: 'e', name: '半闭前不圆唇', category: 'vowel' },
  { symbol: 'ø', name: '半闭前圆唇', category: 'vowel' },
  { symbol: 'ə', name: '中央元音', category: 'vowel' },
  { symbol: 'o', name: '半闭后圆唇', category: 'vowel' },
  { symbol: 'ɛ', name: '半开前不圆唇', category: 'vowel' },
  { symbol: 'œ', name: '半开前圆唇', category: 'vowel' },
  { symbol: 'ɜ', name: '半开央不圆唇', category: 'vowel' },
  { symbol: 'ʌ', name: '半开后不圆唇', category: 'vowel' },
  { symbol: 'ɔ', name: '半开后圆唇', category: 'vowel' },
  { symbol: 'æ', name: '次开前不圆唇', category: 'vowel' },
  { symbol: 'a', name: '开前不圆唇元音', category: 'vowel' },
  { symbol: 'ɑ', name: '开后不圆唇元音', category: 'vowel' },
  { symbol: 'ɒ', name: '开后圆唇元音', category: 'vowel' },

  // Affricates & coarticulated
  { symbol: 't͡s', name: '清齿龈塞擦音', category: 'affricate' },
  { symbol: 'd͡z', name: '浊齿龈塞擦音', category: 'affricate' },
  { symbol: 't͡ʃ', name: '清腭龈塞擦音', category: 'affricate' },
  { symbol: 'd͡ʒ', name: '浊腭龈塞擦音', category: 'affricate' },
  { symbol: 't͡ɕ', name: '清龈腭塞擦音', category: 'affricate' },
  { symbol: 'd͡ʑ', name: '浊龈腭塞擦音', category: 'affricate' },
  { symbol: 'k͡p', name: '清唇软腭塞音', category: 'affricate' },
  { symbol: 'ɡ͡b', name: '浊唇软腭塞音', category: 'affricate' },

  // Suprasegmentals
  { symbol: 'ˈ', name: '主重音', category: 'suprasegmental' },
  { symbol: 'ˌ', name: '次重音', category: 'suprasegmental' },
  { symbol: 'ː', name: '长音符号', category: 'suprasegmental' },
  { symbol: 'ˑ', name: '半长音', category: 'suprasegmental' },
  { symbol: '.', name: '音节分界', category: 'suprasegmental' },
  { symbol: '˥', name: '高平调', category: 'suprasegmental' },
  { symbol: '˧', name: '中平调', category: 'suprasegmental' },
  { symbol: '˩', name: '低平调', category: 'suprasegmental' },

  // Diacritics
  { symbol: 'ʰ', name: '送气', category: 'diacritic' },
  { symbol: 'ʷ', name: '圆唇化', category: 'diacritic' },
  { symbol: 'ʲ', name: '腭化', category: 'diacritic' },
  { symbol: 'ˤ', name: '咽化', category: 'diacritic' },
  { symbol: 'ʼ', name: '挤喉音', category: 'diacritic' },
  { symbol: '̃', name: '鼻化 (组合符)', category: 'diacritic' },
  { symbol: '̥', name: '清化 (组合符)', category: 'diacritic' },
  { symbol: '̩', name: '成音节 (组合符)', category: 'diacritic' },
  { symbol: '͡', name: '连音弧 (组合符)', category: 'diacritic' },
];
