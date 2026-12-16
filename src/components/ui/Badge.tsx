import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs leading-tight transition-colors duration-fast ease-effects',
  {
    variants: {
      tone: {
        default: 'bg-surface-subtle text-ink-secondary border-divider',
        sky: 'bg-info-bg text-info border-info-border',
        mist: 'bg-secondary/70 text-ink border-divider',
        sage: 'bg-tertiary text-tertiary-foreground border-divider',
        amber: 'bg-warning-bg text-warning border-warning-border',
        success: 'bg-success-bg text-success border-success-border',
        warning: 'bg-warning-bg text-warning border-warning-border',
        error: 'bg-error-bg text-error border-error-border',
        info: 'bg-info-bg text-info border-info-border',
        ink: 'bg-ink/10 text-ink border-divider',
      },
      slab: {
        true: 'font-slab tracking-tight tabular-nums font-medium',
        false: 'font-sans font-medium',
      },
    },
    defaultVariants: {
      tone: 'default',
      slab: false,
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, slab, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone, slab }), className)} {...props} />;
}
