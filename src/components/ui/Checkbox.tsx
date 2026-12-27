import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check } from 'lucide-react';
import { useId } from 'react';
import { cn } from '@/lib/cn';

export interface CheckboxProps {
  id?: string;
  checked?: boolean | 'indeterminate';
  onCheckedChange?: (checked: boolean | 'indeterminate') => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({
  id,
  checked = false,
  onCheckedChange,
  label,
  disabled = false,
  className,
}: CheckboxProps) {
  const autoId = useId();
  const checkboxId = id ?? autoId;

  const box = (
    <CheckboxPrimitive.Root
      id={checkboxId}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      className={cn(
        'inline-flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-[5px] border transition-colors duration-[var(--duration-fast)]',
        'border-[var(--color-outline)] bg-[var(--surface-card)] text-[var(--color-on-primary)]',
        'hover:border-[var(--color-primary)]',
        'data-[state=checked]:border-[var(--color-primary)] data-[state=checked]:bg-[var(--color-primary)]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
        'disabled:cursor-not-allowed disabled:opacity-45'
      )}
    >
      <CheckboxPrimitive.Indicator>
        <Check className="size-3.5 stroke-[2.5]" aria-hidden="true" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );

  if (!label) return box;

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      {box}
      <label
        htmlFor={checkboxId}
        className={cn(
          'cursor-pointer text-[0.8438rem] text-ink select-none',
          disabled && 'cursor-not-allowed text-[var(--state-disabled-fg)]'
        )}
      >
        {label}
      </label>
    </div>
  );
}
