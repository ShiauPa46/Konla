import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type InteractiveForceState = 'default' | 'hover' | 'focus' | 'active' | 'selected';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium select-none',
    'rounded-[var(--radius-md)] border transition-[background-color,border-color,color,box-shadow,transform]',
    'duration-[var(--duration-fast)] ease-[var(--ease-expressive)]',
    'active:scale-[0.985] disabled:pointer-events-none disabled:active:scale-100',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
    'cursor-pointer disabled:cursor-not-allowed',
  ].join(' '),
  {
    variants: {
      variant: {
        filled: [
          'border-transparent bg-[var(--color-primary)] text-[var(--color-on-primary)] shadow-[var(--shadow-xs)]',
          'hover:bg-[var(--color-primary-hover)] active:bg-[var(--color-primary-active)]',
          'disabled:bg-[var(--state-disabled-bg)] disabled:text-[var(--state-disabled-fg)] disabled:shadow-none',
        ].join(' '),
        tonal: [
          'border-transparent bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]',
          'hover:bg-[color-mix(in_oklab,var(--color-primary-container)_88%,var(--color-primary))]',
          'active:bg-[color-mix(in_oklab,var(--color-primary-container)_78%,var(--color-primary))]',
          'disabled:bg-[var(--state-disabled-bg)] disabled:text-[var(--state-disabled-fg)]',
        ].join(' '),
        outlined: [
          'border-[var(--color-outline)] bg-[var(--surface-card)] text-ink',
          'hover:bg-[var(--state-hover-bg)] hover:border-[var(--color-primary)]',
          'active:bg-[var(--state-active-bg)]',
          'disabled:border-[var(--state-disabled-border)] disabled:bg-transparent disabled:text-[var(--state-disabled-fg)]',
        ].join(' '),
        ghost: [
          'border-transparent bg-transparent text-ink-secondary',
          'hover:bg-[var(--state-hover-bg)] hover:text-ink',
          'active:bg-[var(--state-active-bg)]',
          'disabled:text-[var(--state-disabled-fg)]',
        ].join(' '),
        danger: [
          'border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]',
          'hover:bg-[color-mix(in_oklab,var(--status-error-bg)_85%,var(--status-error))]',
          'active:bg-[color-mix(in_oklab,var(--status-error-bg)_75%,var(--status-error))]',
          'disabled:border-[var(--state-disabled-border)] disabled:bg-[var(--state-disabled-bg)] disabled:text-[var(--state-disabled-fg)]',
        ].join(' '),
      },
      size: {
        sm: 'h-[var(--control-height-sm)] px-3 text-[0.7813rem]',
        md: 'h-[var(--control-height-md)] px-4 text-[0.8438rem]',
        lg: 'h-[var(--control-height-lg)] px-5 text-[0.9063rem]',
        icon: 'h-[var(--control-height-md)] w-[var(--control-height-md)] p-0',
      },
    },
    defaultVariants: {
      variant: 'filled',
      size: 'md',
    },
  }
);

const forcedStateClasses: Record<InteractiveForceState, Record<NonNullable<ButtonProps['variant']>, string>> = {
  default: { filled: '', tonal: '', outlined: '', ghost: '', danger: '' },
  hover: {
    filled: 'bg-[var(--color-primary-hover)]',
    tonal: 'bg-[color-mix(in_oklab,var(--color-primary-container)_88%,var(--color-primary))]',
    outlined: 'bg-[var(--state-hover-bg)] border-[var(--color-primary)]',
    ghost: 'bg-[var(--state-hover-bg)] text-ink',
    danger: 'bg-[color-mix(in_oklab,var(--status-error-bg)_85%,var(--status-error))]',
  },
  focus: {
    filled: 'outline-2 outline-offset-2 outline-[var(--color-focus-ring)]',
    tonal: 'outline-2 outline-offset-2 outline-[var(--color-focus-ring)]',
    outlined: 'outline-2 outline-offset-2 outline-[var(--color-focus-ring)] border-[var(--color-primary)]',
    ghost: 'outline-2 outline-offset-2 outline-[var(--color-focus-ring)]',
    danger: 'outline-2 outline-offset-2 outline-[var(--color-focus-ring)]',
  },
  active: {
    filled: 'bg-[var(--color-primary-active)] scale-[0.985]',
    tonal: 'bg-[color-mix(in_oklab,var(--color-primary-container)_78%,var(--color-primary))] scale-[0.985]',
    outlined: 'bg-[var(--state-active-bg)] scale-[0.985]',
    ghost: 'bg-[var(--state-active-bg)] scale-[0.985]',
    danger: 'bg-[color-mix(in_oklab,var(--status-error-bg)_75%,var(--status-error))] scale-[0.985]',
  },
  selected: {
    filled: 'ring-2 ring-[var(--color-forget-me-not)] ring-offset-2 ring-offset-[var(--surface-page)]',
    tonal: 'border-[var(--state-selected-border)] bg-[var(--state-selected-bg)]',
    outlined: 'border-[var(--state-selected-border)] bg-[var(--state-selected-bg)] text-[var(--color-on-primary-container)]',
    ghost: 'bg-[var(--state-selected-bg)] text-[var(--color-on-primary-container)]',
    danger: 'ring-2 ring-[var(--status-error)]',
  },
};

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  selected?: boolean;
  forceState?: InteractiveForceState;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'filled',
      size = 'md',
      asChild = false,
      loading = false,
      selected = false,
      forceState = 'default',
      disabled,
      leadingIcon,
      trailingIcon,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const resolvedVariant = variant ?? 'filled';
    const isDisabled = Boolean(disabled || loading);
    const activeForceState = selected && forceState === 'default' ? 'selected' : forceState;

    if (asChild) {
      return (
        <Slot
          ref={ref}
          className={cn(
            buttonVariants({ variant: resolvedVariant, size }),
            forcedStateClasses[activeForceState][resolvedVariant],
            className
          )}
          {...props}
        >
          {children}
        </Slot>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-pressed={selected || undefined}
        data-state={activeForceState}
        className={cn(
          buttonVariants({ variant: resolvedVariant, size }),
          forcedStateClasses[activeForceState][resolvedVariant],
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          leadingIcon
        )}
        {children}
        {!loading ? trailingIcon : null}
      </button>
    );
  }
);
Button.displayName = 'Button';
