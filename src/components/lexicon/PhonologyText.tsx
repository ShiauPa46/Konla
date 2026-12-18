import { Fragment } from 'react';
import { cn } from '@/lib/cn';
import { IpaText } from './IpaText';

const PHONOLOGY_SEGMENT_RE =
  /(?:(?<=^|[\s（(，、；：])(\/[^/\s()（）]{1,36}\/|\[[^[\]\s()（）]{1,36}\])(?=$|[\s）)，、；。：]))/g;

export interface PhonologyTextProps {
  text: string;
  className?: string;
}

/**
 * 音系与音变文本混排组件：
 * 自动识别文本中的独立 /.../ 与 [...] 音标片段并切换至 STIX Two Text (.font-ipa) 渲染，
 * 避免常规 UI 无衬线字体遇到 /ɬ/、/ɲ/、/χ/ 等音标符号时产生词内 Fallback 断层。
 */
export function PhonologyText({ text, className }: PhonologyTextProps) {
  if (!text) return null;

  const segments: Array<{ type: 'text' | 'ipa'; value: string }> = [];
  let lastIndex = 0;

  for (const match of text.matchAll(PHONOLOGY_SEGMENT_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, idx) });
    }
    segments.push({ type: 'ipa', value: match[1] });
    lastIndex = idx + match[1].length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return (
    <span className={cn('font-ui', className)}>
      {segments.map((seg, idx) =>
        seg.type === 'ipa' ? (
          <IpaText
            key={idx}
            value={seg.value}
            notation="raw"
            className="text-[1em] font-medium text-ink"
          />
        ) : (
          <Fragment key={idx}>{seg.value}</Fragment>
        )
      )}
    </span>
  );
}
