import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

export interface SelectProps {
  id?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
}

export function Select({
  id,
  value,
  onValueChange,
  options,
  placeholder = '请选择…',
  disabled = false,
  error = false,
  ariaLabel,
  ariaDescribedBy,
  className,
}: SelectProps) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={error || undefined}
        className={cn(
          'inline-flex min-h-[var(--control-height-md)] w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-3 py-1.5 text-left text-[0.8438rem]',
          'border-[var(--color-outline)] bg-[var(--surface-card)] text-ink',
          'transition-[border-color,background-color] duration-[var(--duration-fast)]',
          'hover:border-[var(--color-primary)]',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
          'data-[placeholder]:text-ink-muted',
          error && 'border-[var(--status-error)]',
          disabled &&
            'cursor-not-allowed border-[var(--state-disabled-border)] bg-[var(--state-disabled-bg)] text-[var(--state-disabled-fg)]',
          className
        )}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className={cn(
            'z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[var(--radius-md)]',
            'border border-[var(--line-hairline)] bg-[var(--surface-card)] p-1 text-ink shadow-[var(--shadow-md)]'
          )}
        >
          <SelectPrimitive.Viewport className="flex flex-col gap-0.5">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className={cn(
                  'relative flex cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-xs)] px-2.5 py-2 text-[0.8125rem] outline-none select-none',
                  'data-[highlighted]:bg-[var(--surface-subtle)] data-[highlighted]:text-ink',
                  'data-[state=checked]:bg-[var(--state-selected-bg)] data-[state=checked]:font-medium data-[state=checked]:text-[var(--color-on-primary-container)]',
                  'data-[disabled]:pointer-events-none data-[disabled]:opacity-45'
                )}
              >
                <div className="flex flex-col">
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  {option.hint ? (
                    <span className="text-[0.6875rem] text-ink-muted">{option.hint}</span>
                  ) : null}
                </div>
                <SelectPrimitive.ItemIndicator>
                  <Check className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
