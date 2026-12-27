import * as SwitchPrimitive from '@radix-ui/react-switch';
import { useId } from 'react';
import { cn } from '@/lib/cn';

export interface SwitchProps {
  id?: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  id,
  checked = false,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className,
}: SwitchProps) {
  const autoId = useId();
  const switchId = id ?? autoId;

  const switchControl = (
    <SwitchPrimitive.Root
      id={switchId}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      className={cn(
        'peer relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-[var(--duration-fast)]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
        'data-[state=checked]:border-[var(--color-primary)] data-[state=checked]:bg-[var(--color-primary)]',
        'data-[state=unchecked]:border-[var(--color-outline)] data-[state=unchecked]:bg-[var(--surface-container-high)]',
        'disabled:cursor-not-allowed disabled:opacity-45'
      )}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block size-4 rounded-full shadow-[var(--shadow-xs)] transition-transform duration-[var(--duration-fast)] ease-[var(--ease-expressive)]',
          'data-[state=checked]:translate-x-5.5 data-[state=checked]:bg-[var(--color-on-primary)]',
          'data-[state=unchecked]:translate-x-1 data-[state=unchecked]:bg-[var(--ink-secondary)]'
        )}
      />
    </SwitchPrimitive.Root>
  );

  if (!label) {
    return switchControl;
  }

  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      <div className="flex flex-col">
        <label
          htmlFor={switchId}
          className={cn(
            'cursor-pointer text-[0.8438rem] font-medium text-ink',
            disabled && 'cursor-not-allowed text-[var(--state-disabled-fg)]'
          )}
        >
          {label}
        </label>
        {description ? (
          <span className="text-[0.75rem] text-ink-muted">{description}</span>
        ) : null}
      </div>
      {switchControl}
    </div>
  );
}
