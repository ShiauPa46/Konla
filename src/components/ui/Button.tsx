import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans font-medium',
    'rounded-md border transition-all duration-fast ease-effects select-none',
    'min-h-[var(--target-size)] cursor-pointer',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background',
    'disabled:pointer-events-none disabled:bg-[var(--state-disabled-bg)] disabled:text-[var(--state-disabled-fg)] disabled:border-divider',
    'active:scale-[0.985]',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-primary-foreground border-transparent hover:bg-primary-hover active:bg-primary-active',
        secondary:
          'bg-secondary text-secondary-foreground border-divider hover:bg-surface-variant/80',
        tonal:
          'bg-surface-subtle text-primary-text border-outline-accent/40 hover:bg-secondary/70',
        outline:
          'bg-transparent text-ink border-outline hover:bg-state-hover hover:border-ink/40',
        ghost:
          'bg-transparent text-ink-secondary border-transparent hover:bg-state-hover hover:text-ink',
        danger:
          'bg-error-bg text-error border-error-border hover:bg-error hover:text-surface',
      },
      size: {
        sm: 'px-3 py-1.5 text-xs',
        md: 'px-4 py-2 text-sm',
        lg: 'px-5 py-2.5 text-base',
        icon: 'h-9 w-9 p-0 min-w-[var(--target-size)]',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              leftIcon && <span className="shrink-0 flex items-center">{leftIcon}</span>
            )}
            {children}
            {!loading && rightIcon && (
              <span className="shrink-0 flex items-center">{rightIcon}</span>
            )}
          </>
        )}
      </Comp>
    );
  }
);

Button.displayName = 'Button';
