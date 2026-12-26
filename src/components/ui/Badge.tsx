import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes, ReactNode } from 'react';
import type { LinguisticTone } from '@/domain/types';
import { cn } from '@/lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[var(--radius-xs)] border px-2 py-0.5 text-[0.7188rem] font-medium leading-tight tracking-tight',
  {
    variants: {
      variant: {
        neutral: 'border-[var(--line-hairline)] bg-[var(--surface-subtle)] text-ink-secondary',
        sky: 'border-[var(--tone-sky-border)] bg-[var(--tone-sky-bg)] text-[var(--tone-sky-fg)]',
        mist: 'border-[var(--tone-mist-border)] bg-[var(--tone-mist-bg)] text-[var(--tone-mist-fg)]',
        sage: 'border-[var(--tone-sage-border)] bg-[var(--tone-sage-bg)] text-[var(--tone-sage-fg)]',
        amber: 'border-[var(--tone-amber-border)] bg-[var(--tone-amber-bg)] text-[var(--tone-amber-fg)]',
        ink: 'border-[var(--tone-ink-border)] bg-[var(--tone-ink-bg)] text-[var(--tone-ink-fg)]',
        success: 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]',
        warning: 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]',
        error: 'border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]',
        info: 'border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info)]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>['variant']>;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  tone?: LinguisticTone;
  icon?: ReactNode;
}

export function Badge({
  variant,
  tone,
  icon,
  className,
  children,
  ...props
}: BadgeProps) {
  const resolvedVariant: BadgeVariant = tone ?? variant ?? 'neutral';
  return (
    <span className={cn(badgeVariants({ variant: resolvedVariant }), className)} {...props}>
      {icon}
      {children}
    </span>
  );
}
