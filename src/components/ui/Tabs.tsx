import * as TabsPrimitive from '@radix-ui/react-tabs';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const Tabs = TabsPrimitive.Root;

export function TabsList({
  className,
  ...props
}: TabsPrimitive.TabsListProps) {
  return (
    <TabsPrimitive.List
      className={cn(
        'konla-tabs-scroll flex max-w-full flex-nowrap items-center gap-1 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)] p-1',
        className
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  onClick,
  ...props
}: TabsPrimitive.TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      onClick={(event) => {
        onClick?.(event);
        const el = event.currentTarget;
        if (typeof el.scrollIntoView === 'function') {
          try {
            el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
          } catch {
            el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }
        }
      }}
      className={cn(
        'relative inline-flex shrink-0 snap-start cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-[0.8125rem] font-medium whitespace-nowrap text-ink-secondary',
        'transition-[background-color,color,box-shadow] duration-[var(--duration-fast)]',
        'hover:text-ink',
        'data-[state=active]:bg-[var(--surface-card)] data-[state=active]:text-[var(--color-primary)] data-[state=active]:shadow-[var(--shadow-xs)]',
        'data-[state=active]:after:absolute data-[state=active]:after:right-2 data-[state=active]:after:bottom-0 data-[state=active]:after:left-2 data-[state=active]:after:border-b-2 data-[state=active]:after:border-[var(--color-primary)] data-[state=active]:after:content-[""]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
        'disabled:pointer-events-none disabled:opacity-45',
        className
      )}
      {...props}
    />
  );
}

export function TabsContent({
  className,
  ...props
}: TabsPrimitive.TabsContentProps) {
  return (
    <TabsPrimitive.Content
      className={cn(
        'mt-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
        className
      )}
      {...props}
    />
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: SegmentedOption<T>[];
  ariaLabel: string;
  className?: string;
}

/**
 * M3 Expressive 分段切换器（用于视图密度、词典展示模式、主题选择等明确互斥选项）
 */
export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  options,
  ariaLabel,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)] p-0.5',
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={opt.disabled}
            aria-pressed={active}
            onClick={() => onValueChange(opt.value)}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-[0.7813rem] font-medium transition-all duration-[var(--duration-fast)]',
              active
                ? 'bg-[var(--surface-card)] text-[var(--color-primary)] shadow-[var(--shadow-xs)]'
                : 'text-ink-secondary hover:text-ink',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-focus-ring)]',
              'disabled:pointer-events-none disabled:opacity-45'
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
