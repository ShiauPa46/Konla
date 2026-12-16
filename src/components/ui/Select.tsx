import { useId } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FormFieldWrapper } from './Input';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export function Select({
  value,
  onValueChange,
  options,
  placeholder = '请选择…',
  label,
  hint,
  error,
  required,
  disabled,
  className,
  id,
}: SelectProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <FormFieldWrapper
      label={label}
      htmlFor={controlId}
      hint={hint}
      error={error}
      required={required}
      hintId={hintId}
      errorId={errorId}
      className={className}
    >
      <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectPrimitive.Trigger
          id={controlId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'flex w-full min-h-[38px] items-center justify-between gap-2 rounded-md border bg-surface px-3 py-2 text-sm text-ink',
            'transition-colors duration-fast ease-effects text-left',
            'border-divider hover:border-outline focus:border-primary-text focus:outline-none',
            'data-[placeholder]:text-ink-muted',
            error && 'border-error bg-error-bg/30',
            disabled &&
              'cursor-not-allowed bg-[var(--state-disabled-bg)] text-[var(--state-disabled-fg)]'
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon asChild>
            <ChevronDown className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            className={cn(
              'z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-divider',
              'bg-[var(--color-surface-overlay)] text-ink shadow-overlay',
              'animate-in fade-in-0 zoom-in-95'
            )}
          >
            <SelectPrimitive.Viewport className="p-1">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className={cn(
                    'relative flex w-full cursor-pointer select-none items-center justify-between gap-2 rounded-md py-2 pl-3 pr-8 text-sm outline-none',
                    'transition-colors duration-fast',
                    'data-[highlighted]:bg-state-hover data-[state=checked]:bg-state-selected data-[state=checked]:font-medium',
                    'data-[disabled]:pointer-events-none data-[disabled]:opacity-40'
                  )}
                >
                  <div className="flex flex-col min-w-0">
                    <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                    {option.description && (
                      <span className="text-xs text-ink-muted truncate">{option.description}</span>
                    )}
                  </div>
                  <SelectPrimitive.ItemIndicator className="absolute right-2.5 inline-flex items-center text-primary-text">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </FormFieldWrapper>
  );
}
