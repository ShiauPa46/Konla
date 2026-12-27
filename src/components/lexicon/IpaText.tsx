import { cn } from '@/lib/cn';

export interface IpaTextProps {
  value: string;
  notation?: 'phonemic' | 'phonetic' | 'raw';
  className?: string;
}

/**
 * 专用 IPA 音标展示组件：强制使用 STIX Two Text 渲染，关闭不当连字并启用音标组合符号定位特性。
 */
export function IpaText({ value, notation = 'phonemic', className }: IpaTextProps) {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const formatted =
    notation === 'phonemic'
      ? `/${trimmed.replace(/^\/|\/$/g, '')}/`
      : notation === 'phonetic'
        ? `[${trimmed.replace(/^\[|\]$/g, '')}]`
        : trimmed;

  return (
    <span
      className={cn(
        'font-ipa inline-flex items-baseline text-[0.8438rem] tracking-[0.01em] text-ink-secondary',
        className
      )}
    >
      {formatted}
    </span>
  );
}
