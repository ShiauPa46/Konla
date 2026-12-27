import { BookText } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { LexicalEntry, PosCategory, WritingSystem } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { sanitizeFontFamilyName } from '@/lib/custom-font-loader';
import { IpaText } from './IpaText';

export interface DictionaryPreviewStripProps {
  entry: LexicalEntry;
  posCategories?: PosCategory[];
  writingSystems?: WritingSystem[];
  primaryGlossLang?: string;
  secondaryGlossLang?: string;
  className?: string;
}

/**
 * SIL FLEx 风格「辞书实时排版预览条」：
 * 在结构化词条数据库检查器顶部，即时合成标准词典条目的出版排版预览。
 */
export function DictionaryPreviewStrip({
  entry,
  posCategories = [],
  writingSystems = [],
  primaryGlossLang = 'zh-CN',
  secondaryGlossLang = 'en',
  className,
}: DictionaryPreviewStripProps) {
  const { messages } = useI18n();
  const posList = posCategories.filter((pos) => entry.posIds.includes(pos.id));

  return (
    <div
      aria-label={messages.lexicon.previewTitle}
      className={cn(
        'konla-selectable rounded-[var(--radius-md)] border border-[var(--border-tint)] bg-[var(--surface-subtle)]/55 px-3.5 py-2.5',
        className
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-wide text-[var(--color-primary)] uppercase">
          <BookText className="size-3.5" aria-hidden="true" />
          <span>{messages.lexicon.previewTitle}</span>
        </span>
        {entry.forms.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {entry.forms.slice(0, 2).map((form) => {
              const ws = writingSystems.find((w) => w.id === form.writingSystemId);
              return (
                <span
                  key={form.id}
                  dir={ws?.direction ?? 'ltr'}
                  style={
                    ws?.fontFamily
                      ? {
                          fontFamily: `"${sanitizeFontFamilyName(ws.fontFamily)}", var(--konla-font-conlang-custom)`,
                        }
                      : undefined
                  }
                  className="font-conlang-custom rounded-[4px] border border-[var(--line-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 text-[0.7188rem] text-ink-secondary"
                >
                  {form.form}
                </span>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="min-w-0 overflow-hidden text-[0.8438rem] leading-relaxed break-words [overflow-wrap:anywhere] text-ink">
        <span className="font-headword text-[1.0313rem] font-bold text-ink">
          {entry.headword || messages.lexicon.unnamedEntry}
        </span>{' '}
        {entry.ipa ? <IpaText value={entry.ipa} className="mr-1.5 text-[0.8438rem]" /> : null}
        {posList.map((pos) => (
          <Badge key={pos.id} tone={pos.tone} className="mr-1.5 align-baseline">
            <span className="font-mono-gloss text-[0.6563rem] font-medium">{pos.abbr}</span>
          </Badge>
        ))}

        {entry.senses.length === 0 ? (
          <span className="text-ink-muted">{messages.lexicon.noSensesPreview}</span>
        ) : (
          <span className="inline">
            {entry.senses.map((sense, index) => {
              const mainGloss =
                sense.glosses[primaryGlossLang] ??
                Object.values(sense.glosses)[0] ??
                messages.lexicon.noGlossYet;
              const subGloss =
                secondaryGlossLang && sense.glosses[secondaryGlossLang]
                  ? sense.glosses[secondaryGlossLang]
                  : '';
              const firstExample = sense.examples[0];

              return (
                <span key={sense.id} className="mr-2">
                  {entry.senses.length > 1 ? (
                    <span className="font-display-slab mr-1 text-[0.75rem] font-semibold text-[var(--color-primary)]">
                      {index + 1}.
                    </span>
                  ) : null}
                  {sense.semanticDomain ? (
                    <span className="mr-1 text-[0.75rem] text-ink-muted">
                      [{sense.semanticDomain}]
                    </span>
                  ) : null}
                  <span lang={primaryGlossLang}>{mainGloss}</span>
                  {subGloss ? (
                    <span
                      lang={secondaryGlossLang}
                      className="ml-1 text-[0.7813rem] text-ink-secondary italic"
                    >
                      ({subGloss})
                    </span>
                  ) : null}
                  {firstExample?.text ? (
                    <span className="ml-1.5 text-[0.7813rem] text-ink-muted">
                      — <span className="font-headword italic">{firstExample.text}</span>
                    </span>
                  ) : null}
                </span>
              );
            })}
          </span>
        )}
      </div>
    </div>
  );
}
