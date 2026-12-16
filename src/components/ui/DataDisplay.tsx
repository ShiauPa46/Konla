import { useId, type HTMLAttributes, type ReactNode } from 'react';
import * as CollapsiblePrimitive from '@radix-ui/react-collapsible';
import { ArrowDown, ArrowUp, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MyosotisMotif } from '@/components/brand/MyosotisMotif';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'surface' | 'subtle' | 'flat';
  interactive?: boolean;
  selected?: boolean;
}

export function Card({
  tone = 'surface',
  interactive = false,
  selected = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-md border border-divider transition-colors duration-fast ease-effects',
        tone === 'surface' && 'bg-surface',
        tone === 'subtle' && 'bg-surface-subtle/65',
        tone === 'flat' && 'bg-transparent',
        interactive && 'cursor-pointer hover:bg-state-hover hover:border-outline',
        selected && 'border-primary bg-state-selected',
        className
      )}
      {...props}
    />
  );
}

export interface StatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  accent?: boolean;
  className?: string;
}

export function StatCard({ label, value, detail, accent = false, className }: StatCardProps) {
  return (
    <Card
      tone={accent ? 'subtle' : 'surface'}
      className={cn('px-4 py-3.5 flex flex-col justify-between gap-1.5', className)}
    >
      <span className="text-xs font-medium text-ink-muted">{label}</span>
      <span className="tabular-slab text-2xl font-medium tracking-tight text-ink">{value}</span>
      {detail && <span className="text-xs text-ink-secondary">{detail}</span>}
    </Card>
  );
}

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  motif?: 'none' | 'stem' | 'petal';
  accentBar?: boolean;
  className?: string;
}

export function SectionHeader({
  title,
  subtitle,
  action,
  motif = 'none',
  accentBar = true,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-divider',
        className
      )}
    >
      <div className={cn('min-w-0', accentBar && 'border-l-[2.5px] border-primary pl-3')}>
        <div className="flex items-center gap-3">
          <h2 className="font-display text-lg font-medium text-ink tracking-tight">{title}</h2>
          {motif === 'stem' && <MyosotisMotif variant="stem" className="h-4 w-20 hidden sm:inline-block" />}
          {motif === 'petal' && <MyosotisMotif variant="petal" className="h-5 w-8 hidden sm:inline-block" />}
        </div>
        {subtitle && <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}

export interface RuledListProps extends HTMLAttributes<HTMLUListElement> {
  children: ReactNode;
}

export function RuledList({ children, className, ...props }: RuledListProps) {
  return (
    <ul
      className={cn('divide-y divide-divider border-y border-divider list-none m-0 p-0', className)}
      {...props}
    >
      {children}
    </ul>
  );
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  variant?: 'petal' | 'stem';
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  variant = 'petal',
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-lg border border-dashed border-divider bg-surface/60 px-6 py-10',
        className
      )}
    >
      <MyosotisMotif
        variant={variant}
        className={variant === 'petal' ? 'h-10 w-16 mb-3' : 'h-6 w-28 mb-3'}
      />
      <h3 className="font-display text-base font-medium text-ink">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-ink-muted leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-sm bg-surface-variant/65',
        className
      )}
    />
  );
}

export interface CollapsibleSectionProps {
  title: string;
  badge?: string | number;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
  className?: string;
}

export function CollapsibleSection({
  title,
  badge,
  defaultOpen = true,
  open,
  onOpenChange,
  children,
  className,
}: CollapsibleSectionProps) {
  return (
    <CollapsiblePrimitive.Root
      defaultOpen={defaultOpen}
      open={open}
      onOpenChange={onOpenChange}
      className={cn('rounded-md border border-divider bg-surface', className)}
    >
      <CollapsiblePrimitive.Trigger asChild>
        <button
          type="button"
          className="group flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-state-hover/70 transition-colors rounded-t-md"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-medium text-ink truncate">{title}</span>
            {badge !== undefined && (
              <span className="tabular-slab rounded-full bg-surface-subtle px-2 py-0.5 text-xs text-primary-text border border-divider">
                {badge}
              </span>
            )}
          </span>
          <ChevronDown
            className="h-4 w-4 text-ink-muted shrink-0 transition-transform duration-base ease-spatial group-data-[state=open]:rotate-180"
            aria-hidden="true"
          />
        </button>
      </CollapsiblePrimitive.Trigger>
      <CollapsiblePrimitive.Content className="border-t border-divider px-4 py-3.5">
        {children}
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}

export interface DataTableColumn<T> {
  key: string;
  header: string;
  sortKey?: string;
  render: (row: T) => ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  caption: string;
  data: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  onSortChange?: (sortKey: string) => void;
  onRowClick?: (row: T) => void;
  selectedRowKey?: string | null;
  className?: string;
}

export function DataTable<T>({
  caption,
  data,
  columns,
  getRowKey,
  sortBy,
  sortDir,
  onSortChange,
  onRowClick,
  selectedRowKey,
  className,
}: DataTableProps<T>) {
  const captionId = useId();
  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className={cn(
        '@container w-full overflow-auto rounded-md border border-divider bg-surface max-h-[68vh]',
        className
      )}
    >
      <table className="w-full border-separate border-spacing-0 text-left text-sm">
        <caption id={captionId} className="sr-only">
          {caption}
        </caption>
        <thead className="sticky top-0 z-10 bg-surface-subtle">
          <tr>
            {columns.map((col) => {
              const sortable = Boolean(col.sortKey && onSortChange);
              const active = sortBy && col.sortKey === sortBy;
              return (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    'border-b border-divider px-3.5 py-2.5 text-xs font-semibold text-ink-secondary whitespace-nowrap',
                    col.className
                  )}
                >
                  {sortable && col.sortKey ? (
                    <button
                      type="button"
                      onClick={() => onSortChange?.(col.sortKey!)}
                      className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                    >
                      <span>{col.header}</span>
                      {active ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
                        )
                      ) : null}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-divider">
          {data.map((row) => {
            const key = getRowKey(row);
            const selected = selectedRowKey === key;
            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'transition-colors duration-fast',
                  onRowClick && 'cursor-pointer hover:bg-state-hover',
                  selected && 'bg-state-selected'
                )}
              >
                {columns.map((col, index) =>
                  index === 0 ? (
                    <th
                      key={col.key}
                      scope="row"
                      className={cn(
                        'border-b border-divider-subtle px-3.5 py-2.5 font-normal text-ink align-top',
                        col.className
                      )}
                    >
                      {col.render(row)}
                    </th>
                  ) : (
                    <td
                      key={col.key}
                      className={cn(
                        'border-b border-divider-subtle px-3.5 py-2.5 text-ink align-top',
                        col.className
                      )}
                    >
                      {col.render(row)}
                    </td>
                  )
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
