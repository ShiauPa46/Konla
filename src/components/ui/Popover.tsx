import * as PopoverPrimitive from '@radix-ui/react-popover';
import { cn } from '@/lib/cn';

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;

export function PopoverContent({
  className,
  align = 'start',
  sideOffset = 6,
  ...props
}: PopoverPrimitive.PopoverContentProps) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'konla-popover-content z-50 rounded-[var(--radius-lg)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-3.5 text-ink shadow-[var(--shadow-md)]',
          'focus:outline-none',
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}
