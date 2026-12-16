import type { ReactNode } from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToastStore, type ToastVariant } from '@/stores/useToastStore';

const variantStyles: Record<
  ToastVariant,
  { wrap: string; icon: typeof Info }
> = {
  info: {
    wrap: 'bg-info-bg text-info border-info-border',
    icon: Info,
  },
  success: {
    wrap: 'bg-success-bg text-success border-success-border',
    icon: CheckCircle2,
  },
  warning: {
    wrap: 'bg-warning-bg text-warning border-warning-border',
    icon: AlertTriangle,
  },
  error: {
    wrap: 'bg-error-bg text-error border-error-border',
    icon: AlertCircle,
  },
};

export interface AlertProps {
  variant?: ToastVariant;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function Alert({
  variant = 'info',
  title,
  description,
  action,
  className,
}: AlertProps) {
  const { wrap, icon: Icon } = variantStyles[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-md border px-4 py-3 text-sm',
        wrap,
        className
      )}
    >
      <Icon className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="font-medium leading-snug">{title}</p>
        {description && (
          <div className="mt-1 text-xs opacity-90 leading-relaxed">{description}</div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Progress({
  value,
  label,
  className,
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <div className="flex items-center justify-between text-xs text-ink-secondary">
          <span>{label}</span>
          <span className="tabular-slab">{Math.round(clamped)}%</span>
        </div>
      )}
      <ProgressPrimitive.Root
        value={clamped}
        className="relative h-2 w-full overflow-hidden rounded-full bg-surface-variant"
      >
        <ProgressPrimitive.Indicator
          style={{ transform: `translateX(-${100 - clamped}%)` }}
          className="h-full w-full bg-primary transition-transform duration-base ease-spatial"
        />
      </ProgressPrimitive.Root>
    </div>
  );
}

export function ToastViewport() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-20 right-4 z-[60] flex w-[min(92vw,360px)] flex-col gap-2 md:bottom-5 md:right-5"
    >
      {toasts.map((item) => {
        const { wrap, icon: Icon } = variantStyles[item.variant];
        return (
          <div
            key={item.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-2.5 rounded-md border px-3.5 py-3 shadow-overlay',
              'animate-in fade-in-0 slide-in-from-bottom-2',
              wrap
            )}
          >
            <Icon className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium leading-snug">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs opacity-90">{item.description}</p>
              )}
              {item.actionLabel && item.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    item.onAction?.();
                    dismiss(item.id);
                  }}
                  className="mt-1.5 text-xs font-semibold underline underline-offset-2"
                >
                  {item.actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="关闭通知"
              className="rounded-sm p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
