import { useId, useState, useRef, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { cn } from '@/lib/utils';
import { Badge } from './Badge';
import { FormFieldWrapper } from './Input';

export interface MultiSelectOption {
  value: string;
  label: string;
  badgeText?: string;
}

export interface MultiSelectProps {
  values: string[];
  onValuesChange: (values: string[]) => void;
  options: MultiSelectOption[];
  label?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function MultiSelect({
  values,
  onValuesChange,
  options,
  label,
  hint,
  error,
  placeholder = '选择一项或多项…',
  disabled,
  className,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const selectedOptions = options.filter((o) => values.includes(o.value));

  const toggleValue = (val: string) => {
    if (values.includes(val)) {
      onValuesChange(values.filter((v) => v !== val));
    } else {
      onValuesChange([...values, val]);
    }
  };

  return (
    <FormFieldWrapper label={label} htmlFor={id} hint={hint} error={error} className={className}>
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Trigger asChild>
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-expanded={open}
            className={cn(
              'flex min-h-[38px] w-full items-center justify-between gap-2 rounded-md border border-divider bg-surface px-3 py-1.5 text-left text-sm',
              'hover:border-outline focus-visible:border-primary-text transition-colors',
              error && 'border-error',
              disabled && 'cursor-not-allowed bg-[var(--state-disabled-bg)] opacity-60'
            )}
          >
            <div className="flex flex-wrap gap-1.5 min-w-0">
              {selectedOptions.length === 0 ? (
                <span className="text-ink-muted">{placeholder}</span>
              ) : (
                selectedOptions.map((opt) => (
                  <Badge key={opt.value} tone="sky" className="py-0.5">
                    {opt.badgeText ? (
                      <span className="font-slab text-[11px]">{opt.badgeText}</span>
                    ) : null}
                    <span>{opt.label}</span>
                  </Badge>
                ))
              )}
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          </button>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            sideOffset={6}
            align="start"
            className="z-50 w-[var(--radix-popover-trigger-width)] min-w-[220px] max-h-64 overflow-y-auto rounded-lg border border-divider bg-[var(--color-surface-overlay)] p-1.5 shadow-overlay"
          >
            {options.length === 0 ? (
              <p className="px-2 py-3 text-xs text-ink-muted text-center">暂无可选项目</p>
            ) : (
              options.map((opt) => {
                const checked = values.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleValue(opt.value)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm text-left transition-colors',
                      checked
                        ? 'bg-state-selected text-ink font-medium'
                        : 'hover:bg-state-hover text-ink'
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {opt.badgeText && (
                        <span className="font-slab text-xs text-primary-text shrink-0">
                          {opt.badgeText}
                        </span>
                      )}
                      <span className="truncate">{opt.label}</span>
                    </span>
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded-xs border',
                        checked
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-outline'
                      )}
                    >
                      {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })
            )}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </FormFieldWrapper>
  );
}

export interface TagInputProps {
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  suggestions?: string[];
  label?: string;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function TagInput({
  tags,
  onTagsChange,
  suggestions = [],
  label,
  hint,
  placeholder = '输入后按回车添加…',
  disabled,
  className,
}: TagInputProps) {
  const [draft, setDraft] = useState('');
  const id = useId();

  const addTag = (raw: string) => {
    const clean = raw.trim();
    if (!clean || tags.includes(clean)) {
      setDraft('');
      return;
    }
    onTagsChange([...tags, clean]);
    setDraft('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(draft);
    } else if (e.key === 'Backspace' && !draft && tags.length > 0) {
      onTagsChange(tags.slice(0, -1));
    }
  };

  const availableSuggestions = suggestions.filter(
    (s) => !tags.includes(s) && (!draft.trim() || s.toLowerCase().includes(draft.toLowerCase()))
  );

  return (
    <FormFieldWrapper label={label} htmlFor={id} hint={hint} className={className}>
      <div
        className={cn(
          'flex flex-wrap items-center gap-1.5 rounded-md border border-divider bg-surface px-2.5 py-2 focus-within:border-primary-text',
          disabled && 'opacity-60 pointer-events-none bg-[var(--state-disabled-bg)]'
        )}
      >
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full border border-divider bg-surface-subtle px-2.5 py-0.5 text-xs text-ink"
          >
            <span>{tag}</span>
            <button
              type="button"
              onClick={() => onTagsChange(tags.filter((t) => t !== tag))}
              aria-label={`移除 ${tag}`}
              className="rounded-full p-0.5 text-ink-muted hover:text-ink hover:bg-state-hover"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={tags.length === 0 ? placeholder : '继续输入…'}
          disabled={disabled}
          className="min-w-[120px] flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
        />
      </div>
      {availableSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {availableSuggestions.slice(0, 6).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => addTag(item)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-outline px-2 py-0.5 text-xs text-ink-secondary hover:bg-state-hover hover:text-ink transition-colors"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>{item}</span>
            </button>
          ))}
        </div>
      )}
    </FormFieldWrapper>
  );
}

export interface AutocompleteItem {
  id: string;
  label: string;
  sublabel?: string;
  meta?: string;
}

export interface AutocompleteProps {
  items: AutocompleteItem[];
  onSelect: (item: AutocompleteItem) => void;
  placeholder?: string;
  label?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
}

export function Autocomplete({
  items,
  onSelect,
  placeholder = '搜索并选择…',
  label,
  emptyText = '没有匹配的结果',
  disabled,
  className,
}: AutocompleteProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const filtered = items.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.label.toLowerCase().includes(q) ||
      (item.sublabel?.toLowerCase().includes(q) ?? false) ||
      (item.meta?.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <FormFieldWrapper label={label} htmlFor={id} className={cn('relative', className)}>
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={query}
        disabled={disabled}
        placeholder={placeholder}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        onFocus={() => setOpen(true)}
        onBlur={() => {
          // Delay slightly so click on list item fires cleanly
          setTimeout(() => setOpen(false), 160);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        className={cn(
          'w-full min-h-[38px] rounded-md border border-divider bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/75',
          'hover:border-outline focus:border-primary-text focus:outline-none'
        )}
      />
      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-60 overflow-y-auto rounded-lg border border-divider bg-[var(--color-surface-overlay)] p-1 shadow-overlay">
          {filtered.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-ink-muted">{emptyText}</p>
          ) : (
            filtered.slice(0, 20).map((item) => (
              <button
                key={item.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelect(item);
                  setQuery('');
                  setOpen(false);
                  inputRef.current?.blur();
                }}
                className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-state-hover transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-phonetic font-medium text-ink truncate">{item.label}</div>
                  {item.sublabel && (
                    <div className="text-xs text-ink-muted truncate">{item.sublabel}</div>
                  )}
                </div>
                {item.meta && (
                  <span className="font-slab text-xs text-primary-text shrink-0">{item.meta}</span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </FormFieldWrapper>
  );
}
