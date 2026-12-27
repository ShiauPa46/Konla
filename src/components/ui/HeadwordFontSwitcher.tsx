import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { useThemeStore, type HeadwordFontPreference } from '@/stores/theme-store';

export interface HeadwordFontSwitcherProps {
  compact?: boolean;
  className?: string;
}

/**
 * 词头主字体切换器：
 * 在 Noto Serif 与 Noto Sans 间切换，联动所有词条与辞书预览。
 */
export function HeadwordFontSwitcher({ className }: HeadwordFontSwitcherProps) {
  const { messages } = useI18n();
  const { headwordFont, setHeadwordFont } = useThemeStore();

  const options: Array<{ value: HeadwordFontPreference; label: string; sampleClass: string }> = [
    { value: 'serif', label: 'Noto Serif', sampleClass: 'font-lexicon-serif' },
    { value: 'sans', label: 'Noto Sans', sampleClass: 'font-lexicon-sans' },
  ];

  return (
    <div
      role="group"
      aria-label={messages.settings.headwordFontLabel}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)] p-0.5',
        className
      )}
    >
      {options.map((opt) => {
        const active = headwordFont === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => setHeadwordFont(opt.value)}
            className={cn(
              opt.sampleClass,
              'inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-1 text-[0.75rem] font-medium transition-all duration-[var(--duration-fast)]',
              active
                ? 'bg-[var(--surface-card)] text-[var(--color-primary)] shadow-[var(--shadow-xs)]'
                : 'text-ink-secondary hover:text-ink',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-focus-ring)]'
            )}
          >
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
