import * as CollapsiblePrimitive from '@radix-ui/react-collapsible';
import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children: ReactNode;
}

/**
 * 分组折叠面板：用于复杂词条编辑区，将词形、音系、例句、关联关系与自定义字段有序分层，避免冗长扁平表单。
 */
export function CollapsibleSection({
  title,
  subtitle,
  badge,
  actions,
  defaultOpen = true,
  open: controlledOpen,
  onOpenChange,
  className,
  children,
}: CollapsibleSectionProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isOpen = controlledOpen ?? uncontrolledOpen;
  const handleOpenChange = onOpenChange ?? setUncontrolledOpen;

  return (
    <CollapsiblePrimitive.Root
      open={isOpen}
      onOpenChange={handleOpenChange}
      className={cn(
        'rounded-[var(--radius-lg)] border border-[var(--line-hairline)] bg-[var(--surface-card)]',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <CollapsiblePrimitive.Trigger asChild>
          <button
            type="button"
            className="group flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left focus-visible:rounded-[var(--radius-xs)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
          >
            <ChevronDown
              className={cn(
                'size-4 shrink-0 text-ink-muted transition-transform duration-[var(--duration-fast)] ease-[var(--ease-expressive)]',
                !isOpen && '-rotate-90'
              )}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[0.875rem] font-semibold text-ink">{title}</span>
                {badge}
              </div>
              {subtitle ? (
                <p className="m-0 mt-0.5 truncate text-[0.75rem] text-ink-muted">{subtitle}</p>
              ) : null}
            </div>
          </button>
        </CollapsiblePrimitive.Trigger>
        {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
      </div>

      <CollapsiblePrimitive.Content className="konla-collapsible-content border-t border-[var(--line-subtle)]">
        <div className="px-5 py-4 sm:px-6">{children}</div>
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}
