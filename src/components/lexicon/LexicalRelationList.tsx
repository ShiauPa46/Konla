import { ArrowLeftRight, Link2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { LexicalEntry, LexicalRelation, RelationType } from '@/domain/types';
import { cn } from '@/lib/cn';
import { IpaText } from './IpaText';

export interface LexicalRelationListProps {
  currentEntry: LexicalEntry;
  allEntries: LexicalEntry[];
  relations: LexicalRelation[];
  relationTypes: RelationType[];
  onAddRelation?: (relation: Omit<LexicalRelation, 'id' | 'createdAt'>) => void;
  onRemoveRelation?: (relationId: string) => void;
  onNavigateEntry?: (entry: LexicalEntry) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 词条关联关系列表（语义关联、反义对立、同源或自定义关系类型）。
 */
export function LexicalRelationList({
  currentEntry,
  allEntries,
  relations,
  relationTypes,
  onAddRelation,
  onRemoveRelation,
  onNavigateEntry,
  disabled = false,
  className,
}: LexicalRelationListProps) {
  const candidates = allEntries.filter((e) => e.id !== currentEntry.id);
  const [selectedTypeId, setSelectedTypeId] = useState(relationTypes[0]?.id ?? '');
  const [selectedTargetId, setSelectedTargetId] = useState(candidates[0]?.id ?? '');
  const [note, setNote] = useState('');

  const resolvedTypeId = relationTypes.some((rt) => rt.id === selectedTypeId)
    ? selectedTypeId
    : (relationTypes[0]?.id ?? '');
  const resolvedTargetId = candidates.some((c) => c.id === selectedTargetId)
    ? selectedTargetId
    : (candidates[0]?.id ?? '');

  const entryMap = new Map(allEntries.map((e) => [e.id, e]));
  const typeMap = new Map(relationTypes.map((rt) => [rt.id, rt]));

  const relevantRelations = relations.filter(
    (rel) => rel.sourceEntryId === currentEntry.id || rel.targetEntryId === currentEntry.id
  );

  const handleAdd = () => {
    if (!onAddRelation || !resolvedTypeId || !resolvedTargetId || disabled) return;
    onAddRelation({
      projectId: currentEntry.projectId,
      sourceEntryId: currentEntry.id,
      targetEntryId: resolvedTargetId,
      relationTypeId: resolvedTypeId,
      notes: note.trim() || undefined,
    });
    setNote('');
  };

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {relevantRelations.length === 0 ? (
        <p className="m-0 rounded-[var(--radius-sm)] border border-dashed border-[var(--line-hairline)] px-3 py-2.5 text-[12.5px] text-ink-muted">
          当前词条尚未建立关联关系。
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {relevantRelations.map((rel) => {
            const rt = typeMap.get(rel.relationTypeId);
            const isSource = rel.sourceEntryId === currentEntry.id;
            const peerId = isSource ? rel.targetEntryId : rel.sourceEntryId;
            const peer = entryMap.get(peerId);
            if (!peer || !rt) return null;

            const relationLabel = isSource || rt.isSymmetric ? rt.name : rt.inverseName;
            const peerGloss = Object.values(peer.senses[0]?.glosses ?? {})[0];

            return (
              <li
                key={rel.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)] px-3 py-2"
              >
                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-2">
                  <Badge
                    variant={rt.isSymmetric ? 'sage' : 'sky'}
                    icon={
                      rt.isSymmetric ? (
                        <ArrowLeftRight className="size-3" aria-hidden="true" />
                      ) : (
                        <Link2 className="size-3" aria-hidden="true" />
                      )
                    }
                  >
                    {relationLabel}
                  </Badge>

                  <button
                    type="button"
                    onClick={() => onNavigateEntry?.(peer)}
                    className="font-headword cursor-pointer text-[14.5px] font-semibold text-ink hover:text-[var(--color-primary)] focus-visible:rounded-[var(--radius-xs)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus-ring)]"
                  >
                    {peer.headword}
                  </button>

                  {peer.ipa ? <IpaText value={peer.ipa} className="text-[12px]" /> : null}
                  {peerGloss ? (
                    <span className="truncate text-[12.5px] text-ink-secondary">
                      · {peerGloss}
                    </span>
                  ) : null}
                  {rel.notes ? (
                    <span className="text-[11.5px] text-ink-muted">（{rel.notes}）</span>
                  ) : null}
                </div>

                {onRemoveRelation ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    aria-label={`移除与 ${peer.headword} 的关联`}
                    onClick={() => onRemoveRelation(rel.id)}
                  >
                    <Trash2 className="size-3.5 text-ink-muted" aria-hidden="true" />
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {onAddRelation && candidates.length > 0 && relationTypes.length > 0 ? (
        <div className="grid grid-cols-1 gap-2 rounded-[var(--radius-md)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/50 p-2.5 md:grid-cols-[140px_165px_minmax(0,1fr)_auto]">
          <Select
            ariaLabel="关系类型"
            placeholder="选择关系类型…"
            value={resolvedTypeId}
            disabled={disabled}
            onValueChange={setSelectedTypeId}
            options={relationTypes.map((rt) => ({
              value: rt.id,
              label: rt.name,
              hint: rt.isSymmetric ? '对称关系' : `逆向：${rt.inverseName}`,
            }))}
          />
          <Select
            ariaLabel="关联目标词条"
            placeholder="选择目标词条…"
            value={resolvedTargetId}
            disabled={disabled}
            onValueChange={setSelectedTargetId}
            options={candidates.map((entry) => ({
              value: entry.id,
              label: entry.headword,
            }))}
          />
          <Input
            aria-label="关联备注"
            value={note}
            disabled={disabled}
            placeholder="关联附注（可选）"
            onChange={(e) => setNote(e.target.value)}
          />
          <Button
            variant="tonal"
            size="sm"
            disabled={disabled || !resolvedTargetId || !resolvedTypeId}
            leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
            onClick={handleAdd}
          >
            添加关联
          </Button>
        </div>
      ) : null}
    </div>
  );
}
