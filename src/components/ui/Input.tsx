import { forwardRef, useId, type InputHTMLAttributes, type TextareaHTMLAttributes, type ReactNode } from 'react';
import { Search, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FormFieldWrapperProps {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
  hintId?: string;
  errorId?: string;
}

export function FormFieldWrapper({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
  hintId,
  errorId,
}: FormFieldWrapperProps) {
  return (
    <div className={cn('flex flex-col gap-1.5 min-w-0', className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="text-xs font-medium tracking-wide text-ink-secondary flex items-center gap-1"
        >
          <span>{label}</span>
          {required && (
            <span className="text-error" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {hint && (
        <p id={hintId} className="text-xs text-ink-muted leading-relaxed">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-error leading-snug">
          {error}
        </p>
      )}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      hint,
      error,
      required,
      startIcon,
      endIcon,
      className,
      wrapperClassName,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

    return (
      <FormFieldWrapper
        label={label}
        htmlFor={inputId}
        hint={hint}
        error={error}
        required={required}
        hintId={hintId}
        errorId={errorId}
        className={wrapperClassName}
      >
        <div className="relative flex items-center">
          {startIcon && (
            <span
              className="pointer-events-none absolute left-3 text-ink-muted flex items-center"
              aria-hidden="true"
            >
              {startIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              'w-full min-h-[38px] rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/75',
              'transition-colors duration-fast ease-effects',
              'border-divider hover:border-outline focus:border-primary-text focus:outline-none focus-visible:ring-2 focus-visible:ring-state-focus/30',
              error && 'border-error bg-error-bg/30 focus:border-error focus-visible:ring-error/30',
              disabled &&
                'cursor-not-allowed bg-[var(--state-disabled-bg)] text-[var(--state-disabled-fg)] hover:border-divider',
              startIcon && 'pl-9',
              endIcon && 'pr-9',
              className
            )}
            {...props}
          />
          {endIcon && (
            <span className="absolute right-2.5 text-ink-muted flex items-center">{endIcon}</span>
          )}
        </div>
      </FormFieldWrapper>
    );
  }
);
Input.displayName = 'Input';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { id, label, hint, error, required, className, wrapperClassName, disabled, rows = 3, ...props },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

    return (
      <FormFieldWrapper
        label={label}
        htmlFor={inputId}
        hint={hint}
        error={error}
        required={required}
        hintId={hintId}
        errorId={errorId}
        className={wrapperClassName}
      >
        <textarea
          ref={ref}
          id={inputId}
          rows={rows}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/75',
            'leading-relaxed transition-colors duration-fast ease-effects',
            'border-divider hover:border-outline focus:border-primary-text focus:outline-none focus-visible:ring-2 focus-visible:ring-state-focus/30',
            error && 'border-error bg-error-bg/30 focus:border-error',
            disabled &&
              'cursor-not-allowed bg-[var(--state-disabled-bg)] text-[var(--state-disabled-fg)]',
            className
          )}
          {...props}
        />
      </FormFieldWrapper>
    );
  }
);
Textarea.displayName = 'Textarea';

export interface SearchInputProps extends Omit<InputProps, 'startIcon' | 'endIcon'> {
  value: string;
  onValueChange: (value: string) => void;
  loading?: boolean;
  onClear?: () => void;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ value, onValueChange, loading = false, onClear, className, ...props }, ref) => {
    return (
      <Input
        ref={ref}
        type="search"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        startIcon={<Search className="h-4 w-4" />}
        endIcon={
          loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary-text" aria-label="正在搜索" />
          ) : value ? (
            <button
              type="button"
              onClick={() => {
                onValueChange('');
                onClear?.();
              }}
              aria-label="清空搜索"
              className="rounded-sm p-1 text-ink-muted hover:text-ink hover:bg-state-hover transition-colors"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null
        }
        className={cn('[&::-webkit-search-cancel-button]:hidden', className)}
        {...props}
      />
    );
  }
);
SearchInput.displayName = 'SearchInput';
