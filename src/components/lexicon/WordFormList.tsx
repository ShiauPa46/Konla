import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { WordForm, WritingSystem } from '@/domain/types';
import { zhCN } from '@/i18n/zh-CN';
import { cn } from '@/lib/cn';

export interface WordFormListProps {
  forms: WordForm[];
  writingSystems: WritingSystem[];
  onChange: (forms: WordForm[]) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 词形列表与多文字系统编辑器：
 * 支持同一词条拥有多种书写形式（拉丁转写、古典铭刻体、西里尔体或自定义文字）与屈折变体。
 */
export function WordFormList({
  forms,
  writingSystems,
  onChange,
  disabled = false,
  className,
}: WordFormListProps) {
  const defaultWs = writingSystems[0];

  const handleAdd = () => {
    if (!defaultWs) return;
    const next: WordForm = {
      id: `wf_${Date.now().toString(36)}`,
      writingSystemId: defaultWs.id,
      form: '',
      label: '',
      ipa: '',
      isPrimary: false,
    };
    onChange([...forms, next]);
  };

  const handleUpdate = (id: string, patch: Partial<WordForm>) => {
    onChange(forms.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleRemove = (id: string) => {
    onChange(forms.filter((item) => item.id !== id));
  };

  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      {forms.length === 0 ? (
        <p className="m-0 rounded-[var(--radius-sm)] border border-dashed border-[var(--line-hairline)] px-3 py-2.5 text-[12.5px] text-ink-muted">
          当前词条暂无额外变体或异体书写形式。
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {forms.map((item, idx) => {
            const ws = writingSystems.find((w) => w.id === item.writingSystemId);
            return (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-2 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/55 p-2.5 md:grid-cols-[170px_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
              >
                <Select
                  ariaLabel={`词形 ${idx + 1} 文字系统`}
                  value={item.writingSystemId}
                  disabled={disabled}
                  onValueChange={(wsId) => handleUpdate(item.id, { writingSystemId: wsId })}
                  options={writingSystems.map((w) => ({
                    value: w.id,
                    label: `${w.name} (${w.code})`,
                  }))}
                />

                <Input
                  aria-label={`词形 ${idx + 1} 书写形式`}
                  value={item.form}
                  disabled={disabled}
                  dir={ws?.direction ?? 'ltr'}
                  placeholder="书写形式，如 L·MN"
                  className="font-conlang-custom"
                  trailing={
                    ws?.direction === 'rtl' ? (
                      <Badge variant="mist">RTL</Badge>
                    ) : undefined
                  }
                  onChange={(e) => handleUpdate(item.id, { form: e.target.value })}
                />

                <Input
                  aria-label={`词形 ${idx + 1} 形态说明`}
                  value={item.label}
                  disabled={disabled}
                  placeholder="标签，如 复数主格"
                  onChange={(e) => handleUpdate(item.id, { label: e.target.value })}
                />

                <Input
                  aria-label={`词形 ${idx + 1} 专属音标`}
                  value={item.ipa ?? ''}
                  disabled={disabled}
                  placeholder="独立 IPA（可选）"
                  className="font-ipa"
                  onChange={(e) => handleUpdate(item.id, { ipa: e.target.value })}
                />

                <Button
                  variant="ghost"
                  size="icon"
                  disabled={disabled}
                  aria-label={`删除词形 ${item.form || idx + 1}`}
                  onClick={() => handleRemove(item.id)}
                >
                  <Trash2 className="size-4 text-ink-muted hover:text-[var(--status-error)]" />
                </Button>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between">
        <span className="text-[11.5px] text-ink-muted">
          支持按项目配置的多套文字系统独立记录词形与方向（LTR / RTL）。
        </span>
        <Button
          variant="tonal"
          size="sm"
          disabled={disabled || !defaultWs}
          leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
          onClick={handleAdd}
        >
          {zhCN.lexicon.addWordForm}
        </Button>
      </div>
    </div>
  );
}
