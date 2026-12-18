import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error = false, disabled, rows = 3, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        rows={rows}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={cn(
          'w-full rounded-[var(--radius-sm)] border border-[var(--color-outline)] bg-[var(--surface-card)] px-3 py-2',
          'text-[13.5px] leading-relaxed text-ink placeholder:text-ink-muted/75',
          'transition-[border-color,box-shadow] duration-[var(--duration-fast)]',
          'hover:border-[var(--color-primary)]',
          'focus-visible:border-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-focus-ring)]',
          error && 'border-[var(--status-error)] focus-visible:outline-[var(--status-error)]',
          disabled &&
            'cursor-not-allowed border-[var(--state-disabled-border)] bg-[var(--state-disabled-bg)] text-[var(--state-disabled-fg)]',
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
