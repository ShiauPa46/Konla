import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { ForgetMeNot } from '@/components/brand/ForgetMeNot';
import { cn } from '@/lib/cn';

export type AlertTone = 'info' | 'success' | 'warning' | 'error';

const toneMap: Record<
  AlertTone,
  { container: string; iconColor: string; Icon: typeof Info }
> = {
  info: {
    container:
      'border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info)]',
    iconColor: 'text-[var(--status-info)]',
    Icon: Info,
  },
  success: {
    container:
      'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]',
    iconColor: 'text-[var(--status-success)]',
    Icon: CheckCircle2,
  },
  warning: {
    container:
      'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]',
    iconColor: 'text-[var(--status-warning)]',
    Icon: AlertTriangle,
  },
  error: {
    container:
      'border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]',
    iconColor: 'text-[var(--status-error)]',
    Icon: AlertCircle,
  },
};

export interface AlertBannerProps {
  tone?: AlertTone;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function AlertBanner({
  tone = 'info',
  title,
  description,
  action,
  className,
}: AlertBannerProps) {
  const { container, iconColor, Icon } = toneMap[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-md)] border px-3.5 py-3',
        container,
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <Icon className={cn('mt-0.5 size-4 shrink-0', iconColor)} aria-hidden="true" />
        <div>
          <p className="m-0 text-[0.8438rem] font-semibold">{title}</p>
          {description ? (
            <p className="m-0 mt-0.5 text-[0.7813rem] text-ink-secondary">{description}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-[var(--radius-sm)] bg-[var(--surface-muted)]/75',
        className
      )}
    />
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  primaryAction?: ReactNode;
  secondaryAction?: ReactNode;
  footnote?: string;
  className?: string;
}

/**
 * 标准空状态模板：配合勿忘草局部花瓣符号与清晰的操作引导（默认空白，支持一键载入示例项目）。
 */
export function EmptyState({
  title,
  description,
  primaryAction,
  secondaryAction,
  footnote,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-[var(--color-outline)]/45 bg-[var(--surface-card)] px-6 py-10 text-center',
        className
      )}
    >
      <ForgetMeNot variant="petal" size={56} className="mb-3" />
      <h3 className="m-0 font-lexicon-serif text-[1.125rem] font-semibold text-ink">{title}</h3>
      <p className="m-0 mt-2 max-w-lg text-[0.8438rem] leading-relaxed text-ink-secondary">
        {description}
      </p>
      {(primaryAction || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {primaryAction}
          {secondaryAction}
        </div>
      )}
      {footnote ? (
        <p className="m-0 mt-3 text-[0.75rem] text-ink-muted">{footnote}</p>
      ) : null}
    </div>
  );
}
