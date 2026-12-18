import { ArrowRight, GitBranch, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { LexicalEntry, LexicalRelation, RelationType } from '@/domain/types';
import { cn } from '@/lib/cn';
import { IpaText } from './IpaText';

export interface MorphologyRelationPanelProps {
  currentEntry: LexicalEntry;
  allEntries: LexicalEntry[];
  relations: LexicalRelation[];
  relationTypes: RelationType[];
  onNavigateEntry?: (entry: LexicalEntry) => void;
  className?: string;
}

/**
 * 词根与派生构词关系展示组件：
 * 以左-中-右构词谱系直观呈现「上游词根 / 词缀 → 当前词条 → 下游派生词」，
 * 同时附带词源推导笔记与音变记录。
 */
export function MorphologyRelationPanel({
  currentEntry,
  allEntries,
  relations,
  relationTypes,
  onNavigateEntry,
  className,
}: MorphologyRelationPanelProps) {
  const entryMap = new Map(allEntries.map((e) => [e.id, e]));
  const typeMap = new Map(relationTypes.map((rt) => [rt.id, rt]));

  // 非对称构词方向（如「派生自」「包含词根」）
  const morphRelations = relations.filter((rel) => {
    const rt = typeMap.get(rel.relationTypeId);
    return rt && !rt.isSymmetric;
  });

  const ancestors = morphRelations
    .filter((rel) => rel.sourceEntryId === currentEntry.id)
    .map((rel) => ({
      relation: rel,
      type: typeMap.get(rel.relationTypeId),
      entry: entryMap.get(rel.targetEntryId),
    }))
    .filter((item): item is { relation: LexicalRelation; type: RelationType; entry: LexicalEntry } =>
      Boolean(item.entry && item.type)
    );

  const descendants = morphRelations
    .filter((rel) => rel.targetEntryId === currentEntry.id)
    .map((rel) => ({
      relation: rel,
      type: typeMap.get(rel.relationTypeId),
      entry: entryMap.get(rel.sourceEntryId),
    }))
    .filter((item): item is { relation: LexicalRelation; type: RelationType; entry: LexicalEntry } =>
      Boolean(item.entry && item.type)
    );

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-4',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitBranch className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
          <span className="text-[13.5px] font-semibold text-ink">词根与派生构词谱系</span>
        </div>
        {currentEntry.etymologyNote ? (
          <Badge variant="sky" icon={<Sparkles className="size-3" aria-hidden="true" />}>
            {currentEntry.etymologyNote}
          </Badge>
        ) : null}
      </div>

      <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.1fr)_auto_minmax(0,1fr)]">
        {/* 上游词根 / 构词词缀 */}
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
            上游词根 / 词素 ({ancestors.length})
          </span>
          {ancestors.length === 0 ? (
            <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--line-hairline)] px-3 py-2 text-[12px] text-ink-muted">
              独立基本词根 / 暂无上游构成记录
            </div>
          ) : (
            ancestors.map(({ relation, type, entry }) => (
              <button
                key={relation.id}
                type="button"
                onClick={() => onNavigateEntry?.(entry)}
                className="flex min-w-0 cursor-pointer flex-col items-start overflow-hidden rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/75 px-3 py-2 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--state-selected-bg)]/55 focus-visible:outline-2 focus-visible:outline-[var(--color-focus-ring)]"
              >
                <div className="flex w-full min-w-0 items-baseline justify-between gap-2">
                  <span className="font-headword min-w-0 text-[14.5px] font-semibold break-all text-ink">
                    {entry.headword}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-[11px] text-[var(--color-primary)]">
                    {type.name}
                  </span>
                </div>
                {entry.ipa ? (
                  <IpaText value={entry.ipa} className="max-w-full break-all text-[12px]" />
                ) : null}
                {relation.notes ? (
                  <span className="mt-0.5 text-[11px] text-ink-muted">{relation.notes}</span>
                ) : null}
              </button>
            ))
          )}
        </div>

        <div className="hidden items-center justify-center text-ink-muted lg:flex" aria-hidden="true">
          <ArrowRight className="size-4" />
        </div>

        {/* 当前聚焦词条 */}
        <div className="flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--state-selected-border)] bg-[var(--state-selected-bg)]/65 px-4 py-3 text-center">
          <span className="text-[11px] font-medium text-[var(--color-primary)]">当前词条</span>
          <span className="font-headword mt-0.5 max-w-full text-[20px] font-semibold break-all text-ink">
            {currentEntry.headword || '未命名词条'}
          </span>
          {currentEntry.ipa ? (
            <IpaText value={currentEntry.ipa} className="max-w-full break-all" />
          ) : null}
        </div>

        <div className="hidden items-center justify-center text-ink-muted lg:flex" aria-hidden="true">
          <ArrowRight className="size-4" />
        </div>

        {/* 下游派生词 */}
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
            下游派生词 ({descendants.length})
          </span>
          {descendants.length === 0 ? (
            <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--line-hairline)] px-3 py-2 text-[12px] text-ink-muted">
              暂无以此为词基派生的词条
            </div>
          ) : (
            descendants.map(({ relation, type, entry }) => (
              <button
                key={relation.id}
                type="button"
                onClick={() => onNavigateEntry?.(entry)}
                className="flex min-w-0 cursor-pointer flex-col items-start overflow-hidden rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/75 px-3 py-2 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--state-selected-bg)]/55 focus-visible:outline-2 focus-visible:outline-[var(--color-focus-ring)]"
              >
                <div className="flex w-full min-w-0 items-baseline justify-between gap-2">
                  <span className="font-headword min-w-0 text-[14.5px] font-semibold break-all text-ink">
                    {entry.headword}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-[11px] text-ink-muted">
                    {type.inverseName}
                  </span>
                </div>
                {entry.ipa ? (
                  <IpaText value={entry.ipa} className="max-w-full break-all text-[12px]" />
                ) : null}
                {relation.notes ? (
                  <span className="mt-0.5 text-[11px] text-ink-muted">{relation.notes}</span>
                ) : null}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
