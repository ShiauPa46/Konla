import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Chip } from '@/components/ui/Chip';
import { Input } from '@/components/ui/Input';
import type { PosCategory } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export interface PosSelectorProps {
  categories: PosCategory[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 自定义词性多选选择器：
 * 完全遵循项目级 posCategories 配置，绝不预设拉丁/英语固定词性清单。
 */
export function PosSelector({
  categories,
  selectedIds,
  onChange,
  disabled = false,
  className,
}: PosSelectorProps) {
  const { messages } = useI18n();
  const [query, setQuery] = useState('');

  const sorted = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) || cat.abbr.toLowerCase().includes(q)
    );
  }, [query, sorted]);

  const togglePos = (id: string) => {
    if (disabled) return;
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {sorted.length > 6 ? (
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={disabled}
          placeholder={messages.lexicon.posFilterPlaceholder}
          aria-label={messages.lexicon.posFilterPlaceholder}
          leading={<Search className="size-3.5" aria-hidden="true" />}
        />
      ) : null}

      <div className="flex flex-wrap gap-1.5" role="group" aria-label={messages.lexicon.posLabel}>
        {filtered.map((pos) => {
          const isSelected = selectedIds.includes(pos.id);
          return (
            <Chip
              key={pos.id}
              selected={isSelected}
              tone={pos.tone}
              disabled={disabled}
              onClick={() => togglePos(pos.id)}
              label={
                <span className="inline-flex items-baseline gap-1.5">
                  <span className="font-mono-gloss text-[0.6875rem] font-semibold">
                    {pos.abbr}
                  </span>
                  <span>{pos.name}</span>
                </span>
              }
            />
          );
        })}
        {filtered.length === 0 ? (
          <span className="text-[0.75rem] text-ink-muted">{messages.lexicon.posEmptyMatch}</span>
        ) : null}
      </div>
    </div>
  );
}
