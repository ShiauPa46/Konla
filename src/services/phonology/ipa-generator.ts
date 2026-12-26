import { createId } from '@/domain/project-factory';
import type { IpaRule } from '@/domain/types';

export interface IpaRuleStep {
  ruleId: string;
  pattern: string;
  replacement: string;
  note?: string;
  before: string;
  after: string;
  changed: boolean;
}

export interface IpaRuleError {
  ruleId: string;
  pattern: string;
  message: string;
}

export interface IpaGenerationResult {
  ipa: string;
  steps: IpaRuleStep[];
  errors: IpaRuleError[];
}

const ALLOWED_FLAGS = new Set(['g', 'i', 'u', 'm']);
const MAX_OUTPUT_LEN = 256;

export function sanitizeRegexFlags(rawFlags?: string): string {
  const unique = new Set<string>();
  for (const ch of rawFlags ?? 'g') {
    if (ALLOWED_FLAGS.has(ch)) {
      unique.add(ch);
    }
  }
  return Array.from(unique).join('');
}

export function validateIpaRule(rule: Pick<IpaRule, 'pattern' | 'flags'>): string | null {
  if (!rule.pattern) return null;
  const rawFlags = rule.flags ?? 'g';
  for (const ch of rawFlags) {
    if (!ALLOWED_FLAGS.has(ch)) {
      return `不支持的正则标志：${ch}（仅支持 g / i / u / m）`;
    }
  }
  try {
    new RegExp(rule.pattern, sanitizeRegexFlags(rawFlags));
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : '正则表达式语法错误';
  }
}

/**
 * 清理词头中的构词/构拟记号（如 *luH-、-men、-da / -de 的首尾 * 与 -）用于音标转写。
 */
export function normalizeHeadwordForIpa(headword: string): string {
  return headword
    .trim()
    .replace(/^\*+/, '')
    .replace(/^-+/, '')
    .replace(/-+$/, '')
    .trim();
}

/**
 * 按顺序安全执行正则替换管线，将词头正字法转换为 IPA 音标。
 */
export function applyIpaRules(headword: string, rules: IpaRule[]): IpaGenerationResult {
  const steps: IpaRuleStep[] = [];
  const errors: IpaRuleError[] = [];
  let current = normalizeHeadwordForIpa(headword);

  if (!current) {
    return { ipa: '', steps, errors };
  }

  for (const rule of rules) {
    if (!rule.enabled || !rule.pattern) continue;
    const validationErr = validateIpaRule(rule);
    if (validationErr) {
      errors.push({
        ruleId: rule.id,
        pattern: rule.pattern,
        message: validationErr,
      });
      continue;
    }

    const before = current;
    try {
      const regex = new RegExp(rule.pattern, sanitizeRegexFlags(rule.flags));
      let after = current.replace(regex, rule.replacement);
      if (after.length > MAX_OUTPUT_LEN) {
        after = after.slice(0, MAX_OUTPUT_LEN);
        errors.push({
          ruleId: rule.id,
          pattern: rule.pattern,
          message: '输出长度超过上限，已截断',
        });
      }
      current = after;
      steps.push({
        ruleId: rule.id,
        pattern: rule.pattern,
        replacement: rule.replacement,
        note: rule.note,
        before,
        after,
        changed: before !== after,
      });
    } catch (err) {
      errors.push({
        ruleId: rule.id,
        pattern: rule.pattern,
        message: err instanceof Error ? err.message : '规则执行失败',
      });
    }
  }

  return {
    ipa: current.trim(),
    steps,
    errors,
  };
}

/**
 * 根据音系概览文本提取入门正则规则建议（覆盖常见二合字母、锐音符长元音与 /音位/ 线索）。
 */
export function suggestIpaRulesFromPhonology(phonologySummary: string): IpaRule[] {
  const text = phonologySummary ?? '';
  const suggestions: Array<Omit<IpaRule, 'id'>> = [];
  const seen = new Set<string>();

  const push = (pattern: string, replacement: string, note: string, flags = 'g') => {
    const key = `${pattern}=>${replacement}`;
    if (seen.has(key)) return;
    seen.add(key);
    suggestions.push({ pattern, replacement, flags, note, enabled: true });
  };

  // Detect explicit orthographic digraphs -> IPA mentioned in summary
  if (/ɬ|lh/i.test(text)) push('lh', 'ɬ', '清边擦音', 'gi');
  if (/θ|th/i.test(text)) push('th', 'θ', '清齿擦音', 'gi');
  if (/ʃ|sh/i.test(text)) push('sh', 'ʃ', '清龈腭擦音', 'gi');
  if (/ʒ|zh/i.test(text)) push('zh', 'ʒ', '浊龈腭擦音', 'gi');
  if (/ɲ|ny|ñ/i.test(text)) push('ny|ñ', 'ɲ', '硬腭鼻音', 'gi');
  if (/ŋ|ng/i.test(text)) push('ng', 'ŋ', '软腭鼻音', 'gi');
  if (/χ|kh|х/i.test(text)) push('kh', 'χ', '清小舌擦音', 'gi');
  if (/ʁ|gh/i.test(text)) push('gh', 'ʁ', '浊小舌擦音', 'gi');
  if (/ʔ|'/.test(text)) push("'", 'ʔ', '声门塞音', 'g');

  // Acute-accented long vowels
  if (/á|é|í|ó|ú|长元音|long/i.test(text)) {
    push('á', 'aː', '长元音 á', 'gi');
    push('é', 'eː', '长元音 é', 'gi');
    push('í', 'iː', '长元音 í', 'gi');
    push('ó', 'oː', '长元音 ó', 'gi');
    push('ú', 'uː', '长元音 ú', 'gi');
  }

  // Common umlauts / rounded front vowels
  if (/ø|ö/i.test(text)) push('ö', 'ø', '前圆唇中元音', 'gi');
  if (/ü|y/.test(text)) push('ü', 'y', '前圆唇高元音', 'gi');
  if (/ë|ɛ/i.test(text)) push('ë', 'ɛ', '词尾/非重读开元音', 'gi');
  if (/ɯ|ı/i.test(text)) push('ı', 'ɯ', '后不圆唇高元音', 'gi');

  // Also check simple pair notation like `x > y` or `x -> y` or `x→y`
  const pairRegex = /([a-zA-Zäöüëáéíóúқғҳұүшщжч]+)\s*(?:->|→|>)\s*\/?([^/\s,;，；。]+)\/?/g;
  let match: RegExpExecArray | null = null;
  while ((match = pairRegex.exec(text)) !== null) {
    const src = match[1]?.trim();
    const dst = match[2]?.trim();
    if (src && dst && src.length <= 4 && dst.length <= 6) {
      push(src, dst, '自音系概览提取', 'g');
    }
  }

  // Fallback starter set when summary didn't match specific phonemes
  if (suggestions.length === 0) {
    push('sh', 'ʃ', '常见二合字母示例', 'gi');
    push('th', 'θ', '常见二合字母示例', 'gi');
    push('ng', 'ŋ', '常见二合字母示例', 'gi');
  }

  return suggestions.map((item) => ({
    ...item,
    id: createId('iparule'),
  }));
}
