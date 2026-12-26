import { AlertCircle } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: (controlProps: {
    id: string;
    describedBy: string | undefined;
    hasError: boolean;
  }) => ReactNode;
}

/**
 * 标准无障碍表单字段容器：
 * - 显式 label[for] 绑定
 * - 提示信息放在输入框上方，防止被浏览器自动补全弹层遮挡
 * - 错误态通过图标 + 文字 + aria-describedby 表达，避免单靠色彩提示
 */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: FieldProps) {
  const generatedId = useId();
  const controlId = htmlFor ?? generatedId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const hasError = Boolean(error);

  const describedByIds = [hint ? hintId : null, error ? errorId : null].filter(Boolean);
  const describedBy = describedByIds.length > 0 ? describedByIds.join(' ') : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={controlId}
          className="text-[0.8125rem] font-semibold tracking-tight text-ink"
        >
          {label}
          {required ? (
            <span className="ml-1 text-[var(--status-error)]" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      </div>
      {hint ? (
        <p id={hintId} className="m-0 text-[0.75rem] leading-relaxed text-ink-muted">
          {hint}
        </p>
      ) : null}
      {children({ id: controlId, describedBy, hasError })}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="m-0 inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-[var(--status-error)]"
        >
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
