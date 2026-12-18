import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const cardVariants = cva(
  'rounded-[var(--radius-lg)] transition-[border-color,background-color,box-shadow,transform] duration-[var(--duration-fast)] ease-[var(--ease-expressive)]',
  {
    variants: {
      variant: {
        elevated: 'border border-[var(--line-subtle)] bg-[var(--surface-card)] shadow-[var(--shadow-sm)]',
        outlined: 'border border-[var(--line-hairline)] bg-[var(--surface-card)]',
        tonal: 'border border-[var(--border-tint)] bg-[var(--surface-subtle)]',
        interactive: [
          'border border-[var(--line-hairline)] bg-[var(--surface-card)] shadow-[var(--shadow-xs)]',
          'hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)] hover:shadow-[var(--shadow-sm)]',
        ].join(' '),
      },
      padding: {
        none: 'p-0',
        sm: 'p-4',
        md: 'p-5 sm:p-6',
        lg: 'p-6 sm:p-7',
      },
    },
    defaultVariants: {
      variant: 'outlined',
      padding: 'md',
    },
  }
);

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  selected?: boolean;
}

export function Card({
  variant,
  padding,
  selected = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      data-selected={selected || undefined}
      className={cn(
        cardVariants({ variant, padding }),
        selected &&
          'border-[var(--state-selected-border)] bg-[var(--state-selected-bg)]/55 ring-1 ring-[var(--state-selected-border)]',
        className
      )}
      {...props}
    />
  );
}
