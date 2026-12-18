import { Keyboard } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { zhCN } from '@/i18n/zh-CN';
import { cn } from '@/lib/cn';

const IPA_SYMBOL_GROUPS: Array<{ label: string; symbols: string[] }> = [
  {
    label: '高频元音',
    symbols: ['a', 'ɑ', 'æ', 'e', 'ɛ', 'ə', 'i', 'ɪ', 'o', 'ɔ', 'ø', 'u', 'ʊ', 'ɯ', 'y'],
  },
  {
    label: '特色辅音',
    symbols: ['θ', 'ð', 'ʃ', 'ʒ', 'ɬ', 'ɮ', 'ɲ', 'ŋ', 'q', 'χ', 'ʁ', 'ɾ', 'ʀ', 'ʔ', 'ħ', 'ʕ'],
  },
  {
    label: '重音与长度',
    symbols: ['ˈ', 'ˌ', 'ː', 'ˑ', '.', '̃', 'ʰ', 'ʷ', 'ʲ', '̚'],
  },
];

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
  className?: string;
}

/**
 * 音标专用输入器：
 * - 以 STIX Two Text 呈现输入字形
 * - 下方附带项目级 ipaQuickBar 快捷按键栏
 * - 支持展开分类 IPA 面板，在输入框当前光标选区处精准插入符号并保持焦点
 */
export function IpaInput({
  id,
  value,
  onChange,
  quickBar = ['ˈ', 'ː', 'ŋ', 'ɲ', 'ɬ', 'θ', 'ʃ', 'ɛ', 'ɔ', 'ə', 'ʔ'],
  placeholder = zhCN.lexicon.ipaInputPlaceholder,
  disabled = false,
  error = false,
  ariaDescribedBy,
  notation = 'phonemic',
  className,
}: IpaInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const bracketLeft = notation === 'phonetic' ? '[' : '/';
  const bracketRight = notation === 'phonetic' ? ']' : '/';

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
      <div className="flex items-center gap-2">
        <Input
          ref={inputRef}
          id={inputId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          error={error}
          aria-describedby={ariaDescribedBy}
          leading={<span className="font-ipa text-[15px] text-ink-muted">{bracketLeft}</span>}
          trailing={<span className="font-ipa text-[15px] text-ink-muted">{bracketRight}</span>}
          className="font-ipa text-[15px]"
          containerClassName="flex-1"
        />

        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outlined"
              size="sm"
              disabled={disabled}
              leadingIcon={<Keyboard className="size-3.5" aria-hidden="true" />}
              aria-label={zhCN.lexicon.ipaMoreSymbols}
            >
              <span className="hidden sm:inline">{zhCN.lexicon.ipaMoreSymbols}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[min(90vw,360px)]">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-[var(--line-subtle)] pb-2">
                <span className="text-[12.5px] font-semibold text-ink">
                  点击符号插入到当前光标处
                </span>
                <span className="font-ipa text-[12px] text-ink-muted">STIX Two Text</span>
              </div>
              {IPA_SYMBOL_GROUPS.map((group) => (
                <div key={group.label} className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium text-ink-muted">{group.label}</span>
                  <div className="flex flex-wrap gap-1">
                    {group.symbols.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => insertSymbolAtCursor(sym)}
                        aria-label={`插入音标 ${sym}`}
                        className="font-ipa inline-flex min-h-7 min-w-7 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)] px-1.5 text-[14px] text-ink transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--state-selected-bg)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus-ring)]"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {quickBar.length > 0 ? (
        <div
          aria-label={zhCN.lexicon.ipaQuickBarLabel}
          className="flex flex-wrap items-center gap-1"
        >
          <span className="mr-1 text-[11px] font-medium text-ink-muted">快捷音标：</span>
          {quickBar.map((sym) => (
            <button
              key={sym}
              type="button"
              disabled={disabled}
              onClick={() => insertSymbolAtCursor(sym)}
              aria-label={`插入快捷音标 ${sym}`}
              className={cn(
                'font-ipa inline-flex min-h-[26px] min-w-[26px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)] px-1.5 text-[13.5px] text-ink',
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
    </div>
  );
}
