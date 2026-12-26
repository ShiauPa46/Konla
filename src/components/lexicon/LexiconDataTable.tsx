import { ArrowDown, ArrowUp, ArrowUpDown, Star } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import type { EntryStatus, LexicalEntry, Project } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { IpaText } from './IpaText';

type SortKey = 'headword' | 'pos' | 'gloss' | 'status' | 'updatedAt';
type SortDirection = 'ascending' | 'descending';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

const statusVariantMap: Record<EntryStatus, 'success' | 'warning' | 'neutral'> = {
  complete: 'success',
  review: 'warning',
  draft: 'neutral',
};

const statusOrderMap: Record<EntryStatus, number> = {
  draft: 0,
  review: 1,
  complete: 2,
};

export interface LexiconDataTableProps {
  entries: LexicalEntry[];
  project: Project;
  selectedId: string;
  onSelect: (entry: LexicalEntry) => void;
  onToggleStar: (entry: LexicalEntry) => void;
  className?: string;
}

/**
 * 词典数据库视图（Notion Database × FLEx）：
 * 遵循无障碍语义表格与可排序表头规范（th > button + aria-sort + aria-live 状态播报 + 粘性表头）。
 */
export function LexiconDataTable({
  entries,
  project,
  selectedId,
  onSelect,
  onToggleStar,
  className,
}: LexiconDataTableProps) {
  const { messages } = useI18n();
  const captionId = useId();
  const [sortKey, setSortKey] = useState<SortKey>('headword');
  const [sortDir, setSortDir] = useState<SortDirection>('ascending');
  const [sortAnnouncement, setSortAnnouncement] = useState('');

  const posMap = useMemo(
    () => new Map(project.posCategories.map((p) => [p.id, p])),
    [project.posCategories]
  );
  const tagMap = useMemo(
    () => new Map(project.tags.map((t) => [t.id, t])),
    [project.tags]
  );

  const primaryGlossLang =
    project.glossLanguages.find((l) => l.isPrimary)?.code ??
    project.glossLanguages[0]?.code ??
    'zh-CN';

  const getPrimaryGloss = (entry: LexicalEntry): string =>
    entry.senses[0]?.glosses[primaryGlossLang] ??
    Object.values(entry.senses[0]?.glosses ?? {})[0] ??
    '';

  const getPosSummary = (entry: LexicalEntry): string =>
    entry.posIds.map((id) => posMap.get(id)?.abbr ?? id).join(' ');

  const sortedEntries = useMemo(() => {
    const factor = sortDir === 'ascending' ? 1 : -1;
    return [...entries].sort((a, b) => {
      if (sortKey === 'updatedAt') {
        return factor * a.updatedAt.localeCompare(b.updatedAt);
      }
      if (sortKey === 'status') {
        return factor * (statusOrderMap[a.status] - statusOrderMap[b.status]);
      }
      if (sortKey === 'pos') {
        return factor * collator.compare(getPosSummary(a), getPosSummary(b));
      }
      if (sortKey === 'gloss') {
        return factor * collator.compare(getPrimaryGloss(a), getPrimaryGloss(b));
      }
      return factor * collator.compare(a.headword, b.headword);
    });
  }, [entries, sortKey, sortDir, posMap, primaryGlossLang]);

  const handleSort = (nextKey: SortKey, label: string) => {
    const nextDir: SortDirection =
      sortKey === nextKey && sortDir === 'ascending' ? 'descending' : 'ascending';
    setSortKey(nextKey);
    setSortDir(nextDir);
    setSortAnnouncement(
      messages.lexicon.tableSortAnnouncement(
        label,
        nextDir === 'ascending' ? 'asc' : 'desc',
        entries.length
      )
    );
  };

  const renderSortIcon = (col: SortKey) => {
    if (sortKey !== col) {
      return <ArrowUpDown className="size-3.5 text-ink-muted/70" aria-hidden="true" />;
    }
    return sortDir === 'ascending' ? (
      <ArrowUp className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />
    ) : (
      <ArrowDown className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />
    );
  };

  return (
    <div
      role="region"
      aria-labelledby={captionId}
      tabIndex={0}
      data-testid="lexicon-table-scroll"
      className={cn(
        'min-h-0 flex-1 overflow-auto bg-[var(--surface-card)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus-ring)]',
        className
      )}
    >
      <div role="status" className="visually-hidden">
        {sortAnnouncement}
      </div>

      <table className="w-full min-w-[780px] table-fixed border-separate border-spacing-0 text-left text-[0.8125rem]">
        <caption id={captionId} className="visually-hidden">
          {messages.lexicon.tableCaption(project.name)}
        </caption>

        <thead className="sticky top-0 z-10 bg-[var(--surface-subtle)] text-[0.75rem] font-semibold text-ink-secondary">
          <tr>
            <th scope="col" className="w-11 border-b border-[var(--line-hairline)] px-2.5 py-2.5">
              <span className="visually-hidden">{messages.lexicon.tableStarCol}</span>
            </th>
            <th
              scope="col"
              aria-sort={sortKey === 'headword' ? sortDir : undefined}
              className="w-[210px] border-b border-[var(--line-hairline)] p-0"
            >
              <button
                type="button"
                aria-description={messages.lexicon.tableSortableDesc}
                onClick={() => handleSort('headword', messages.lexicon.headwordLabel)}
                className="flex w-full cursor-pointer items-center justify-between gap-1.5 px-3 py-2.5 text-left font-semibold whitespace-nowrap hover:bg-[var(--state-hover-bg)] hover:text-ink"
              >
                <span>{messages.lexicon.tableHeadwordCol}</span>
                {renderSortIcon('headword')}
              </button>
            </th>
            <th
              scope="col"
              aria-sort={sortKey === 'pos' ? sortDir : undefined}
              className="w-[100px] border-b border-[var(--line-hairline)] p-0"
            >
              <button
                type="button"
                aria-description={messages.lexicon.tableSortableDesc}
                onClick={() => handleSort('pos', messages.lexicon.tablePosCol)}
                className="flex w-full cursor-pointer items-center justify-between gap-1.5 px-3 py-2.5 text-left font-semibold whitespace-nowrap hover:bg-[var(--state-hover-bg)] hover:text-ink"
              >
                <span>{messages.lexicon.tablePosCol}</span>
                {renderSortIcon('pos')}
              </button>
            </th>
            <th
              scope="col"
              aria-sort={sortKey === 'gloss' ? sortDir : undefined}
              className="w-[200px] border-b border-[var(--line-hairline)] p-0"
            >
              <button
                type="button"
                aria-description={messages.lexicon.tableSortableDesc}
                onClick={() => handleSort('gloss', messages.lexicon.tableGlossCol)}
                className="flex w-full cursor-pointer items-center justify-between gap-1.5 px-3 py-2.5 text-left font-semibold whitespace-nowrap hover:bg-[var(--state-hover-bg)] hover:text-ink"
              >
                <span>{messages.lexicon.tableGlossCol}</span>
                {renderSortIcon('gloss')}
              </button>
            </th>
            <th scope="col" className="w-[130px] border-b border-[var(--line-hairline)] px-3 py-2.5 whitespace-nowrap">
              {messages.lexicon.tableTagsCol}
            </th>
            <th
              scope="col"
              aria-sort={sortKey === 'status' ? sortDir : undefined}
              className="w-[88px] border-b border-[var(--line-hairline)] p-0"
            >
              <button
                type="button"
                aria-description={messages.lexicon.tableSortableDesc}
                onClick={() => handleSort('status', messages.lexicon.tableStatusCol)}
                className="flex w-full cursor-pointer items-center justify-between gap-1.5 px-3 py-2.5 text-left font-semibold whitespace-nowrap hover:bg-[var(--state-hover-bg)] hover:text-ink"
              >
                <span>{messages.lexicon.tableStatusCol}</span>
                {renderSortIcon('status')}
              </button>
            </th>
            <th
              scope="col"
              aria-sort={sortKey === 'updatedAt' ? sortDir : undefined}
              className="w-[100px] border-b border-[var(--line-hairline)] p-0"
            >
              <button
                type="button"
                aria-description={messages.lexicon.tableSortableDesc}
                onClick={() => handleSort('updatedAt', messages.lexicon.tableUpdatedCol)}
                className="flex w-full cursor-pointer items-center justify-between gap-1.5 px-3 py-2.5 text-left font-semibold whitespace-nowrap hover:bg-[var(--state-hover-bg)] hover:text-ink"
              >
                <span>{messages.lexicon.tableUpdatedCol}</span>
                {renderSortIcon('updatedAt')}
              </button>
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[var(--line-subtle)]">
          {sortedEntries.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-[0.8125rem] text-ink-muted">
                {messages.lexicon.tableEmpty}
              </td>
            </tr>
          ) : (
            sortedEntries.map((entry) => {
              const isSelected = entry.id === selectedId;
              const glossText = getPrimaryGloss(entry) || '—';

              return (
                <tr
                  key={entry.id}
                  aria-selected={isSelected}
                  className={cn(
                    'transition-colors hover:bg-[var(--surface-hover)]',
                    isSelected && 'bg-[var(--state-selected-bg)]/55'
                  )}
                >
                  <td className="border-b border-[var(--line-subtle)] px-2.5 py-2 text-center">
                    <button
                      type="button"
                      aria-label={
                        entry.starred
                          ? messages.lexicon.unstarEntryAria(entry.headword)
                          : messages.lexicon.starEntryAria(entry.headword)
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleStar(entry);
                      }}
                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-ink-muted hover:text-[var(--tone-amber-fg)]"
                    >
                      <Star
                        className={cn(
                          'size-3.5',
                          entry.starred && 'fill-current text-[var(--tone-amber-fg)]'
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </td>

                  <th
                    scope="row"
                    className={cn(
                      'overflow-hidden border-b border-[var(--line-subtle)] px-3 py-2.5 text-left font-normal',
                      isSelected && 'border-l-2 border-l-[var(--color-primary)]'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelect(entry)}
                      className="flex w-full min-w-0 cursor-pointer flex-col items-start text-left"
                    >
                      <span
                        title={entry.headword}
                        className="font-headword block w-full truncate text-[0.9063rem] font-semibold text-ink"
                      >
                        {entry.headword}
                      </span>
                      {entry.ipa ? (
                        <IpaText value={entry.ipa} className="block max-w-full truncate text-[0.75rem]" />
                      ) : null}
                    </button>
                  </th>

                  <td
                    onClick={() => onSelect(entry)}
                    className="cursor-pointer border-b border-[var(--line-subtle)] px-3 py-2.5"
                  >
                    <div className="flex flex-wrap gap-1">
                      {entry.posIds.length > 0 ? (
                        entry.posIds.map((posId) => {
                          const cat = posMap.get(posId);
                          if (!cat) return null;
                          return (
                            <Badge key={cat.id} variant={cat.tone} className="whitespace-nowrap">
                              {cat.abbr}
                            </Badge>
                          );
                        })
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </div>
                  </td>

                  <td
                    onClick={() => onSelect(entry)}
                    title={glossText}
                    className="cursor-pointer truncate border-b border-[var(--line-subtle)] px-3 py-2.5 text-ink-secondary"
                  >
                    {glossText}
                  </td>

                  <td
                    onClick={() => onSelect(entry)}
                    className="cursor-pointer border-b border-[var(--line-subtle)] px-3 py-2.5"
                  >
                    <div className="flex flex-wrap gap-1">
                      {entry.tagIds.slice(0, 2).map((tagId) => {
                        const tag = tagMap.get(tagId);
                        if (!tag) return null;
                        return (
                          <Badge key={tag.id} variant={tag.colorTone} className="whitespace-nowrap">
                            #{tag.name}
                          </Badge>
                        );
                      })}
                      {entry.tagIds.length > 2 ? (
                        <span className="whitespace-nowrap text-[0.6875rem] text-ink-muted">
                          +{entry.tagIds.length - 2}
                        </span>
                      ) : null}
                    </div>
                  </td>

                  <td
                    onClick={() => onSelect(entry)}
                    className="cursor-pointer border-b border-[var(--line-subtle)] px-3 py-2.5 whitespace-nowrap"
                  >
                    <Badge variant={statusVariantMap[entry.status]} className="whitespace-nowrap">
                      {messages.entryStatus[entry.status]}
                    </Badge>
                  </td>

                  <td
                    onClick={() => onSelect(entry)}
                    className="cursor-pointer border-b border-[var(--line-subtle)] px-3 py-2 font-mono text-[0.7188rem] whitespace-nowrap text-ink-muted"
                  >
                    {entry.updatedAt.slice(0, 10)}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
