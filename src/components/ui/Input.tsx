import { Loader2 } from 'lucide-react';
import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { InteractiveForceState } from './Button';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  loading?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  forceState?: Exclude<InteractiveForceState, 'selected'>;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      error = false,
      loading = false,
      disabled,
      leading,
      trailing,
      forceState = 'default',
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled);

    return (
      <div
        data-state={forceState}
        className={cn(
          'flex min-h-[var(--control-height-md)] w-full items-center gap-2 rounded-[var(--radius-sm)] border px-3',
          'bg-[var(--surface-card)] text-ink transition-[border-color,box-shadow,background-color] duration-[var(--duration-fast)]',
          'border-[var(--color-outline)]',
          'hover:border-[var(--color-primary)]',
          'focus-within:border-[var(--color-primary)] focus-within:ring-2 focus-within:ring-[var(--color-focus-ring)]/25',
          forceState === 'hover' && 'border-[var(--color-primary)] bg-[var(--surface-hover)]',
          forceState === 'focus' &&
            'border-[var(--color-primary)] ring-2 ring-[var(--color-focus-ring)]/30 outline-2 outline-offset-1 outline-[var(--color-focus-ring)]',
          forceState === 'active' && 'border-[var(--color-primary-active)] bg-[var(--surface-subtle)]',
          error &&
            'border-[var(--status-error)] focus-within:border-[var(--status-error)] focus-within:ring-[var(--status-error)]/25',
          isDisabled &&
            'cursor-not-allowed border-[var(--state-disabled-border)] bg-[var(--state-disabled-bg)] text-[var(--state-disabled-fg)] hover:border-[var(--state-disabled-border)]',
          containerClassName
        )}
      >
        {leading ? (
          <span className="inline-flex shrink-0 items-center text-ink-muted">{leading}</span>
        ) : null}
        <input
          ref={ref}
          disabled={isDisabled}
          aria-invalid={error || undefined}
          className={cn(
            'w-full min-w-0 bg-transparent py-1.5 text-[0.8438rem] text-inherit placeholder:text-ink-muted/75',
            'focus:outline-none disabled:cursor-not-allowed',
            className
          )}
          {...props}
        />
        {loading ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-ink-muted" aria-hidden="true" />
        ) : trailing ? (
          <span className="inline-flex shrink-0 items-center text-ink-muted">{trailing}</span>
        ) : null}
      </div>
    );
  }
);
Input.displayName = 'Input';
