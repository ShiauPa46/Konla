import { Hash, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { LinguisticTone, Tag } from '@/domain/types';
import { zhCN } from '@/i18n/zh-CN';
import { cn } from '@/lib/cn';

const toneLabels: Array<{ value: LinguisticTone; label: string }> = [
  { value: 'sky', label: '勿忘草蓝' },
  { value: 'mist', label: '雾蓝' },
  { value: 'sage', label: '草木绿' },
  { value: 'amber', label: '羊皮琥珀' },
  { value: 'ink', label: '墨蓝灰' },
];

export interface TagEditorProps {
  availableTags: Tag[];
  selectedTagIds: string[];
  onChange: (tagIds: string[]) => void;
  onCreateTag?: (tag: Tag) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 标签编辑器：支持从项目标签库勾选，以及行内新建带五色语调的标签。
 */
export function TagEditor({
  availableTags,
  selectedTagIds,
  onChange,
  onCreateTag,
  disabled = false,
  className,
}: TagEditorProps) {
  const [newTagName, setNewTagName] = useState('');
  const [newTone, setNewTone] = useState<LinguisticTone>('sky');

  const toggleTag = (id: string) => {
    if (disabled) return;
    if (selectedTagIds.includes(id)) {
      onChange(selectedTagIds.filter((item) => item !== id));
    } else {
      onChange([...selectedTagIds, id]);
    }
  };

  const handleCreate = () => {
    const trimmed = newTagName.trim();
    if (!trimmed || !onCreateTag || disabled) return;
    const created: Tag = {
      id: `tag_${Date.now().toString(36)}`,
      name: trimmed,
      colorTone: newTone,
    };
    onCreateTag(created);
    onChange([...selectedTagIds, created.id]);
    setNewTagName('');
  };

  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="已选与可选标签">
        {availableTags.map((tag) => {
          const isSelected = selectedTagIds.includes(tag.id);
          return (
            <Chip
              key={tag.id}
              selected={isSelected}
              tone={tag.colorTone}
              disabled={disabled}
              leadingIcon={<Hash className="size-3 opacity-75" aria-hidden="true" />}
              label={tag.name}
              onClick={() => toggleTag(tag.id)}
              onRemove={isSelected ? () => toggleTag(tag.id) : undefined}
              removeLabel={`移除标签 ${tag.name}`}
            />
          );
        })}
      </div>

      {onCreateTag ? (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={newTagName}
            disabled={disabled}
            placeholder={zhCN.lexicon.addTagPlaceholder}
            aria-label="新标签名称"
            containerClassName="min-w-[160px] flex-1"
            onChange={(e) => setNewTagName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCreate();
              }
            }}
          />
          <Select
            ariaLabel="新标签色系"
            value={newTone}
            disabled={disabled}
            onValueChange={(val) => setNewTone(val as LinguisticTone)}
            options={toneLabels}
            className="w-[120px]"
          />
          <Button
            variant="outlined"
            size="sm"
            disabled={disabled || !newTagName.trim()}
            leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
            onClick={handleCreate}
          >
            新建标签
          </Button>
        </div>
      ) : null}
    </div>
  );
}
