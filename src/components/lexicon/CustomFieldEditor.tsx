import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import type { CustomFieldDefinition, CustomFieldValue } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export interface CustomFieldEditorProps {
  definitions: CustomFieldDefinition[];
  values: Record<string, CustomFieldValue>;
  onChange: (values: Record<string, CustomFieldValue>) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 项目自定义字段动态编辑器：
 * 根据项目声明的 customFields（select / text / boolean / number）自动渲染对应无障碍表单控件。
 */
export function CustomFieldEditor({
  definitions,
  values,
  onChange,
  disabled = false,
  className,
}: CustomFieldEditorProps) {
  const { messages } = useI18n();
  const sorted = [...definitions].sort((a, b) => a.order - b.order);

  const handleUpdate = (key: string, value: CustomFieldValue) => {
    onChange({
      ...values,
      [key]: value,
    });
  };

  if (sorted.length === 0) {
    return (
      <p className="m-0 text-[0.7813rem] text-ink-muted">
        {messages.lexicon.customFieldsEmpty}
      </p>
    );
  }

  return (
    <div className={cn('grid grid-cols-1 gap-3.5 md:grid-cols-2', className)}>
      {sorted.map((field) => {
        const currentValue = values[field.key];

        if (field.type === 'boolean') {
          return (
            <div
              key={field.id}
              className="flex items-center rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5 md:col-span-2"
            >
              <Switch
                className="w-full"
                label={field.label}
                description={field.placeholder ?? messages.lexicon.customFieldKeyHint(field.key)}
                checked={Boolean(currentValue)}
                disabled={disabled}
                onCheckedChange={(checked) => handleUpdate(field.key, checked)}
              />
            </div>
          );
        }

        if (field.type === 'select') {
          const strVal = typeof currentValue === 'string' ? currentValue : '';
          return (
            <Field key={field.id} label={field.label} required={field.required}>
              {({ id, describedBy, hasError }) => (
                <Select
                  id={id}
                  ariaDescribedBy={describedBy}
                  error={hasError}
                  disabled={disabled}
                  value={strVal || undefined}
                  placeholder={field.placeholder ?? messages.lexicon.customFieldSelectPlaceholder}
                  onValueChange={(val) => handleUpdate(field.key, val)}
                  options={field.options.map((opt) => ({ value: opt, label: opt }))}
                />
              )}
            </Field>
          );
        }

        if (field.type === 'number') {
          return (
            <Field key={field.id} label={field.label} required={field.required}>
              {({ id, describedBy, hasError }) => (
                <Input
                  id={id}
                  type="number"
                  aria-describedby={describedBy}
                  error={hasError}
                  disabled={disabled}
                  placeholder={field.placeholder ?? messages.lexicon.customFieldNumberPlaceholder}
                  value={typeof currentValue === 'number' ? String(currentValue) : ''}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    if (!Number.isNaN(num)) {
                      handleUpdate(field.key, num);
                    }
                  }}
                />
              )}
            </Field>
          );
        }

        return (
          <Field key={field.id} label={field.label} required={field.required}>
            {({ id, describedBy, hasError }) => (
              <Input
                id={id}
                aria-describedby={describedBy}
                error={hasError}
                disabled={disabled}
                placeholder={field.placeholder ?? messages.lexicon.customFieldTextPlaceholder}
                value={typeof currentValue === 'string' ? currentValue : ''}
                onChange={(e) => handleUpdate(field.key, e.target.value)}
              />
            )}
          </Field>
        );
      })}
    </div>
  );
}
