import { useId, useState, useRef, type DragEvent, type ChangeEvent } from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { Check, Upload } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  className,
}: SwitchProps) {
  const id = useId();
  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      {(label || description) && (
        <label htmlFor={id} className={cn('flex flex-col gap-0.5 cursor-pointer', disabled && 'opacity-50 cursor-not-allowed')}>
          {label && <span className="text-sm font-medium text-ink">{label}</span>}
          {description && <span className="text-xs text-ink-muted">{description}</span>}
        </label>
      )}
      <SwitchPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-divider p-0.5',
          'transition-colors duration-fast ease-effects',
          checked ? 'bg-primary border-primary-hover' : 'bg-surface-variant',
          disabled && 'cursor-not-allowed opacity-50'
        )}
      >
        <SwitchPrimitive.Thumb
          className={cn(
            'block h-[18px] w-[18px] rounded-full bg-surface shadow-subtle transition-transform duration-fast ease-spatial',
            checked ? 'translate-x-5 bg-primary-foreground' : 'translate-x-0 bg-ink-secondary'
          )}
        />
      </SwitchPrimitive.Root>
    </div>
  );
}

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function Checkbox({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  className,
  ariaLabel,
}: CheckboxProps) {
  const id = useId();
  return (
    <div className={cn('inline-flex items-start gap-2.5 min-h-[var(--target-size)]', className)}>
      <CheckboxPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={(val) => onCheckedChange(val === true)}
        disabled={disabled}
        aria-label={ariaLabel}
        className={cn(
          'mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-sm border transition-colors duration-fast ease-effects',
          checked
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-outline bg-surface hover:border-primary-text',
          disabled && 'cursor-not-allowed opacity-50'
        )}
      >
        <CheckboxPrimitive.Indicator>
          <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {(label || description) && (
        <label
          htmlFor={id}
          className={cn('flex flex-col gap-0.5 cursor-pointer select-none', disabled && 'opacity-50 cursor-not-allowed')}
        >
          {label && <span className="text-sm text-ink leading-tight">{label}</span>}
          {description && <span className="text-xs text-ink-muted">{description}</span>}
        </label>
      )}
    </div>
  );
}

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  value: string;
  onValueChange: (value: string) => void;
  options: RadioOption[];
  ariaLabel?: string;
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}

export function RadioGroup({
  value,
  onValueChange,
  options,
  ariaLabel,
  orientation = 'vertical',
  className,
}: RadioGroupProps) {
  const baseId = useId();
  return (
    <RadioGroupPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      aria-label={ariaLabel}
      className={cn(
        orientation === 'horizontal' ? 'flex flex-wrap gap-4' : 'flex flex-col gap-2.5',
        className
      )}
    >
      {options.map((opt) => {
        const optId = `${baseId}-${opt.value}`;
        return (
          <div key={opt.value} className="inline-flex items-start gap-2.5">
            <RadioGroupPrimitive.Item
              id={optId}
              value={opt.value}
              disabled={opt.disabled}
              className={cn(
                'mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-outline bg-surface transition-colors',
                'data-[state=checked]:border-primary-text data-[state=checked]:bg-surface-subtle',
                opt.disabled && 'opacity-50 cursor-not-allowed'
              )}
            >
              <RadioGroupPrimitive.Indicator className="h-2.5 w-2.5 rounded-full bg-primary-text" />
            </RadioGroupPrimitive.Item>
            <label
              htmlFor={optId}
              className={cn('flex flex-col gap-0.5 cursor-pointer', opt.disabled && 'opacity-50 cursor-not-allowed')}
            >
              <span className="text-sm text-ink leading-tight">{opt.label}</span>
              {opt.description && <span className="text-xs text-ink-muted">{opt.description}</span>}
            </label>
          </div>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
}

export interface FileDropzoneProps {
  accept?: string;
  title: string;
  description?: string;
  onFileSelected: (file: File) => void;
  disabled?: boolean;
  className?: string;
}

export function FileDropzone({
  accept,
  title,
  description,
  onFileSelected,
  disabled,
  className,
}: FileDropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'relative flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-7 text-center transition-colors duration-fast ease-effects',
        dragging
          ? 'border-primary bg-surface-subtle'
          : 'border-outline bg-surface hover:bg-state-hover/50',
        disabled && 'opacity-50 pointer-events-none',
        className
      )}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        onChange={handleChange}
        disabled={disabled}
        className="sr-only"
      />
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-subtle text-primary-text border border-divider">
        <Upload className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-ink">{title}</p>
        {description && <p className="text-xs text-ink-muted">{description}</p>}
      </div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="mt-1 text-xs font-medium text-primary-text hover:text-primary-text-hover underline underline-offset-4"
      >
        从本地选择文件
      </button>
    </div>
  );
}
