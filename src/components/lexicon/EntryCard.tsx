import { BookOpen, Star } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { EntryStatus, LexicalEntry, PosCategory, Tag, WritingSystem } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { sanitizeFontFamilyName } from '@/lib/custom-font-loader';
import { IpaText } from './IpaText';

export interface EntryCardProps {
  entry: LexicalEntry;
  posCategories?: PosCategory[];
  tags?: Tag[];
  writingSystems?: WritingSystem[];
  primaryGlossLang?: string;
  secondaryGlossLang?: string;
  selected?: boolean;
  onSelect?: (entry: LexicalEntry) => void;
  onToggleStar?: (entry: LexicalEntry) => void;
  className?: string;
}

/**
 * 词典词条卡片（单一工具标准密度）：
 * 词头使用 --konla-font-headword（可在 Noto Serif 与 Noto Sans 间切换），
 * 音标使用 STIX Two Text，词性缩写使用 Iosevka Charon Mono。
 */
export function EntryCard({
  entry,
  posCategories = [],
  tags = [],
  writingSystems = [],
  primaryGlossLang = 'zh-CN',
  secondaryGlossLang = 'en',
  selected = false,
  onSelect,
  onToggleStar,
  className,
}: EntryCardProps) {
  const { messages } = useI18n();
  const statusBadgeMap: Record<EntryStatus, { label: string; variant: 'success' | 'warning' | 'neutral' }> = {
    complete: { label: messages.entryStatus.complete, variant: 'success' },
    review: { label: messages.entryStatus.review, variant: 'warning' },
    draft: { label: messages.entryStatus.draft, variant: 'neutral' },
  };
  const posList = posCategories.filter((pos) => entry.posIds.includes(pos.id));
  const tagList = tags.filter((tag) => entry.tagIds.includes(tag.id));
  const firstSense = entry.senses[0];
  const primaryGloss =
    firstSense?.glosses[primaryGlossLang] ??
    Object.values(firstSense?.glosses ?? {})[0] ??
    messages.lexicon.noGlossYet;
  const secondaryGloss =
    secondaryGlossLang && firstSense?.glosses[secondaryGlossLang]
      ? firstSense.glosses[secondaryGlossLang]
      : undefined;

  const secondaryForm = entry.forms[0];
  const secondaryWs = secondaryForm
    ? writingSystems.find((ws) => ws.id === secondaryForm.writingSystemId)
    : undefined;
  const statusInfo = statusBadgeMap[entry.status];

  return (
    <article
      data-selected={selected || undefined}
      onClick={onSelect ? () => onSelect(entry) : undefined}
      className={cn(
        'group relative flex flex-col gap-2.5 overflow-hidden rounded-[var(--radius-md)] border p-4 transition-[border-color,background-color,box-shadow] duration-[var(--duration-fast)] ease-[var(--ease-expressive)]',
        onSelect && 'cursor-pointer',
        selected
          ? 'border-[var(--state-selected-border)] bg-[var(--state-selected-bg)]/55 shadow-[var(--shadow-xs)]'
          : 'border-[var(--line-hairline)] bg-[var(--surface-card)] hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)]',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
            {onSelect ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(entry);
                }}
                className="font-headword max-w-full min-w-0 cursor-pointer text-left text-[1.0625rem] font-semibold tracking-tight break-all text-ink hover:text-[var(--color-primary)] focus-visible:rounded-[var(--radius-xs)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus-ring)]"
              >
                {entry.headword || messages.lexicon.unnamedEntry}
              </button>
            ) : (
              <h3 className="m-0 max-w-full min-w-0 font-headword text-[1.0625rem] font-semibold tracking-tight break-all text-ink">
                {entry.headword || messages.lexicon.unnamedEntry}
              </h3>
            )}

            {entry.ipa ? (
              <IpaText value={entry.ipa} className="max-w-full break-all text-[0.8125rem]" />
            ) : null}

            {secondaryForm ? (
              <span
                dir={secondaryWs?.direction ?? 'ltr'}
                title={secondaryWs?.name ?? secondaryForm.label}
                style={
                  secondaryWs?.fontFamily
                    ? {
                        fontFamily: `"${sanitizeFontFamilyName(secondaryWs.fontFamily)}", var(--konla-font-conlang-custom)`,
                      }
                    : undefined
                }
                className="font-conlang-custom inline-flex max-w-full items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[0.7188rem] break-all text-ink-secondary"
              >
                <span className="font-mono-gloss shrink-0 text-[0.625rem] font-medium uppercase text-ink-muted">
                  {secondaryWs?.code ?? 'ALT'}
                </span>
                <span className="min-w-0 break-all">{secondaryForm.form}</span>
              </span>
            ) : null}
          </div>

          {posList.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {posList.map((pos) => (
                <Badge key={pos.id} tone={pos.tone}>
                  <span className="font-mono-gloss text-[0.6875rem] font-medium">{pos.abbr}</span>
                  <span className="opacity-85">{pos.name}</span>
                </Badge>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
          <Badge variant={statusInfo.variant} className="shrink-0 whitespace-nowrap">
            {statusInfo.label}
          </Badge>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleStar?.(entry);
            }}
            aria-pressed={entry.starred}
            aria-label={
              entry.starred
                ? messages.lexicon.unstarEntryAria(entry.headword)
                : messages.lexicon.starEntryAria(entry.headword)
            }
            className={cn(
              'inline-flex size-7 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] transition-colors',
              entry.starred
                ? 'text-[var(--status-warning)] hover:bg-[var(--status-warning-bg)]'
                : 'text-ink-muted hover:bg-[var(--state-hover-bg)] hover:text-ink',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-focus-ring)]'
            )}
          >
            <Star
              className="size-3.5"
              fill={entry.starred ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-0.5">
        <div className="flex items-baseline gap-2">
          {entry.senses.length > 1 ? (
            <span className="font-display-slab text-[0.7188rem] font-semibold text-[var(--color-primary)]">
              1/{entry.senses.length}
            </span>
          ) : null}
          <p
            lang={primaryGlossLang}
            className="m-0 min-w-0 text-[0.8438rem] leading-snug break-words text-ink"
          >
            {primaryGloss}
          </p>
        </div>
        {secondaryGloss ? (
          <p
            lang={secondaryGlossLang}
            className="m-0 min-w-0 text-[0.75rem] break-words text-ink-secondary italic"
          >
            {secondaryGloss}
          </p>
        ) : null}
      </div>

      {tagList.length > 0 || (firstSense?.examples.length ?? 0) > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line-subtle)] pt-1.5">
          <div className="flex flex-wrap items-center gap-1">
            {tagList.map((tag) => (
              <Badge key={tag.id} tone={tag.colorTone}>
                #{tag.name}
              </Badge>
            ))}
          </div>
          {(firstSense?.examples.length ?? 0) > 0 ? (
            <span className="inline-flex items-center gap-1 text-[0.7188rem] text-ink-muted">
              <BookOpen className="size-3" aria-hidden="true" />
              <span>{messages.lexicon.exampleCount(firstSense.examples.length)}</span>
            </span>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
