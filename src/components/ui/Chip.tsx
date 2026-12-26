import { Check, X } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { LinguisticTone } from '@/domain/types';
import { cn } from '@/lib/cn';
import type { InteractiveForceState } from './Button';

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: ReactNode;
  selected?: boolean;
  tone?: LinguisticTone;
  onRemove?: () => void;
  removeLabel?: string;
  leadingIcon?: ReactNode;
  forceState?: InteractiveForceState;
}

const toneSelectedMap: Record<LinguisticTone, string> = {
  sky: 'border-[var(--tone-sky-border)] bg-[var(--tone-sky-bg)] text-[var(--tone-sky-fg)]',
  mist: 'border-[var(--tone-mist-border)] bg-[var(--tone-mist-bg)] text-[var(--tone-mist-fg)]',
  sage: 'border-[var(--tone-sage-border)] bg-[var(--tone-sage-bg)] text-[var(--tone-sage-fg)]',
  amber: 'border-[var(--tone-amber-border)] bg-[var(--tone-amber-bg)] text-[var(--tone-amber-fg)]',
  ink: 'border-[var(--tone-ink-border)] bg-[var(--tone-ink-bg)] text-[var(--tone-ink-fg)]',
};

export function Chip({
  label,
  selected = false,
  tone,
  onRemove,
  removeLabel = '移除',
  leadingIcon,
  forceState = 'default',
  disabled = false,
  className,
  onClick,
  ...props
}: ChipProps) {
  const isSelected = selected || forceState === 'selected';

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[var(--radius-sm)] border text-[0.7813rem] font-medium transition-[background-color,border-color,color] duration-[var(--duration-fast)]',
        isSelected
          ? tone
            ? toneSelectedMap[tone]
            : 'border-[var(--state-selected-border)] bg-[var(--state-selected-bg)] text-[var(--color-on-primary-container)]'
          : 'border-[var(--line-hairline)] bg-[var(--surface-card)] text-ink-secondary',
        !isSelected && !disabled && 'hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)] hover:text-ink',
        forceState === 'hover' && 'border-[var(--color-primary)] bg-[var(--surface-hover)] text-ink',
        forceState === 'focus' && 'outline-2 outline-offset-2 outline-[var(--color-focus-ring)]',
        forceState === 'active' && 'bg-[var(--state-active-bg)]',
        disabled &&
          'cursor-not-allowed border-[var(--state-disabled-border)] bg-[var(--state-disabled-bg)] text-[var(--state-disabled-fg)]',
        className
      )}
    >
      <button
        type="button"
        disabled={disabled}
        aria-pressed={onClick ? isSelected : undefined}
        onClick={onClick}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
          onClick && !disabled ? 'cursor-pointer' : 'cursor-default',
          onRemove && 'pr-1'
        )}
        {...props}
      >
        {isSelected && !leadingIcon ? (
          <Check className="size-3.5 shrink-0" aria-hidden="true" />
        ) : (
          leadingIcon
        )}
        <span>{label}</span>
      </button>
      {onRemove ? (
        <button
          type="button"
          disabled={disabled}
          onClick={onRemove}
          aria-label={removeLabel}
          className="mr-1 inline-flex size-5 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-current opacity-70 transition-opacity hover:bg-black/10 hover:opacity-100 disabled:pointer-events-none"
        >
          <X className="size-3" aria-hidden="true" />
        </button>
      ) : null}
    </span>
  );
}
