import { forwardRef, useCallback, useEffect, useRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
  /** 自动随内容换行增高（现代浏览器走 field-sizing: content，旧浏览器自动回退 scrollHeight） */
  autoResize?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error = false, disabled, rows = 3, autoResize = false, value, onChange, ...props }, ref) => {
    const innerRef = useRef<HTMLTextAreaElement | null>(null);

    const assignRef = useCallback(
      (node: HTMLTextAreaElement | null) => {
        innerRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );

    const syncHeightFallback = useCallback(() => {
      if (!autoResize) return;
      const el = innerRef.current;
      if (!el) return;
      if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('field-sizing', 'content')) {
        return;
      }
      el.style.height = 'auto';
      el.style.height = `${Math.max(el.scrollHeight, 38)}px`;
    }, [autoResize]);

    useEffect(() => {
      syncHeightFallback();
    }, [value, syncHeightFallback]);

    return (
      <textarea
        ref={assignRef}
        rows={rows}
        disabled={disabled}
        value={value}
        onChange={(e) => {
          onChange?.(e);
          syncHeightFallback();
        }}
        aria-invalid={error || undefined}
        className={cn(
          'w-full rounded-[var(--radius-sm)] border border-[var(--color-outline)] bg-[var(--surface-card)] px-3 py-2',
          'text-[0.8438rem] leading-relaxed text-ink placeholder:text-ink-muted/75',
          'transition-[border-color,box-shadow] duration-[var(--duration-fast)]',
          'hover:border-[var(--color-primary)]',
          'focus-visible:border-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-focus-ring)]',
          autoResize && 'konla-auto-textarea min-h-[var(--control-height-md)]',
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
