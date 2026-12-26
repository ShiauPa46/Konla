import { Hash, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { LinguisticTone, Tag } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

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
  const { messages } = useI18n();
  const [newTagName, setNewTagName] = useState('');
  const [newTone, setNewTone] = useState<LinguisticTone>('sky');

  const toneLabels: Array<{ value: LinguisticTone; label: string }> = [
    { value: 'sky', label: messages.lexicon.toneSky },
    { value: 'mist', label: messages.lexicon.toneMist },
    { value: 'sage', label: messages.lexicon.toneSage },
    { value: 'amber', label: messages.lexicon.toneAmber },
    { value: 'ink', label: messages.lexicon.toneInk },
  ];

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
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={messages.lexicon.tagsGroupAria}>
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
              removeLabel={messages.lexicon.removeTagAria(tag.name)}
            />
          );
        })}
      </div>

      {onCreateTag ? (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={newTagName}
            disabled={disabled}
            placeholder={messages.lexicon.addTagPlaceholder}
            aria-label={messages.lexicon.newTagAria}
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
            ariaLabel={messages.lexicon.newTagToneAria}
            value={newTone}
            disabled={disabled}
            onValueChange={(val) => setNewTone(val as LinguisticTone)}
            options={toneLabels}
            className="w-[130px]"
          />
          <Button
            variant="outlined"
            size="sm"
            disabled={disabled || !newTagName.trim()}
            leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
            onClick={handleCreate}
          >
            {messages.lexicon.createTagButton}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
