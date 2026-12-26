import { ChevronDown, Keyboard, Wand2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { IpaChartPad } from './IpaChartPad';

export interface IpaInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  quickBar?: string[];
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  ariaDescribedBy?: string;
  notation?: 'phonemic' | 'phonetic';
  onAutoGenerate?: () => void;
  autoGenerateLabel?: string;
  className?: string;
}

/**
 * 音标专用输入器：
 * - 下方附带项目级快捷按键栏
 * - 可选「自动生成」按钮（联动项目音系正则规则）
 * - 内置完整 2020 版国际音标输入盘（默认隐藏，点击展开，连续输入不自动收起）
 */
export function IpaInput({
  id,
  value,
  onChange,
  quickBar = ['ˈ', 'ː', 'ŋ', 'ɲ', 'ɬ', 'θ', 'ʃ', 'ɛ', 'ɔ', 'ə', 'ʔ'],
  placeholder,
  disabled = false,
  error = false,
  ariaDescribedBy,
  notation = 'phonemic',
  onAutoGenerate,
  autoGenerateLabel,
  className,
}: IpaInputProps) {
  const { messages } = useI18n();
  const autoId = useId();
  const inputId = id ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [padOpen, setPadOpen] = useState(false);

  const bracketLeft = notation === 'phonetic' ? '[' : '/';
  const bracketRight = notation === 'phonetic' ? ']' : '/';
  const resolvedPlaceholder = placeholder ?? messages.lexicon.ipaInputPlaceholder;

  const insertSymbolAtCursor = (symbol: string) => {
    if (disabled) return;
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const nextValue = value.slice(0, start) + symbol + value.slice(end);
    onChange(nextValue);

    const nextCursor = start + symbol.length;
    queueMicrotask(() => {
      const target = inputRef.current;
      if (!target) return;
      target.focus();
      try {
        target.setSelectionRange(nextCursor, nextCursor);
      } catch {
        // Ignore if input type doesn't support selection range
      }
    });
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          ref={inputRef}
          id={inputId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={resolvedPlaceholder}
          disabled={disabled}
          error={error}
          aria-describedby={ariaDescribedBy}
          leading={<span className="font-ipa text-[0.9375rem] text-ink-muted">{bracketLeft}</span>}
          trailing={<span className="font-ipa text-[0.9375rem] text-ink-muted">{bracketRight}</span>}
          className="font-ipa text-[0.9375rem]"
          containerClassName="min-w-[160px] flex-1"
        />

        {onAutoGenerate ? (
          <Button
            type="button"
            variant="tonal"
            size="sm"
            disabled={disabled}
            onClick={onAutoGenerate}
            leadingIcon={<Wand2 className="size-3.5" aria-hidden="true" />}
          >
            {autoGenerateLabel ?? messages.lexicon.autoGenerateIpa}
          </Button>
        ) : null}

        <Button
          type="button"
          variant={padOpen ? 'tonal' : 'outlined'}
          size="sm"
          disabled={disabled}
          aria-expanded={padOpen}
          onClick={() => setPadOpen((prev) => !prev)}
          leadingIcon={<Keyboard className="size-3.5" aria-hidden="true" />}
          trailingIcon={
            <ChevronDown
              className={cn(
                'size-3.5 transition-transform duration-[var(--duration-fast)]',
                padOpen && 'rotate-180'
              )}
              aria-hidden="true"
            />
          }
          aria-label={padOpen ? messages.lexicon.ipaHideSymbols : messages.lexicon.ipaMoreSymbols}
        >
          <span>{padOpen ? messages.lexicon.ipaHideSymbols : messages.lexicon.ipaMoreSymbols}</span>
        </Button>
      </div>

      {quickBar.length > 0 ? (
        <div
          aria-label={messages.lexicon.ipaQuickBarLabel}
          className="flex flex-wrap items-center gap-1"
        >
          {quickBar.map((sym) => (
            <button
              key={sym}
              type="button"
              disabled={disabled}
              onClick={() => insertSymbolAtCursor(sym)}
              aria-label={messages.lexicon.ipaInsertSymbolAria(sym)}
              className={cn(
                'font-ipa inline-flex min-h-[28px] min-w-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)] px-1.5 text-[0.875rem] text-ink',
                'transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--state-selected-bg)]',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-focus-ring)]',
                'disabled:pointer-events-none disabled:opacity-45'
              )}
            >
              {sym}
            </button>
          ))}
        </div>
      ) : null}

      {padOpen ? (
        <IpaChartPad
          mode="insert"
          disabled={disabled}
          onSelectSymbol={insertSymbolAtCursor}
        />
      ) : null}
    </div>
  );
}
