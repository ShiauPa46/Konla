import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { getIsoLanguageLabel } from '@/data/iso-languages';
import type { ExampleSentence, GlossLanguage } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { IpaText } from './IpaText';

export interface ExampleEditorProps {
  examples: ExampleSentence[];
  glossLanguages: GlossLanguage[];
  onChange: (examples: ExampleSentence[]) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 例句与莱比锡词素对齐（Interlinear Morpheme Gloss）编辑器：
 * - 所有输入域支持自动换行增高
 * - 例句 IPA 音标置于词汇上方（按词数匹配时实现三行垂直对齐：IPA → 原语词 → 词素标注）
 */
export function ExampleEditor({
  examples,
  glossLanguages,
  onChange,
  disabled = false,
  className,
}: ExampleEditorProps) {
  const { locale, messages } = useI18n();

  const handleAdd = () => {
    const next: ExampleSentence = {
      id: `ex_${Date.now().toString(36)}`,
      text: '',
      ipa: '',
      morphemeGloss: '',
      translations: {},
    };
    onChange([...examples, next]);
  };

  const handleUpdate = (id: string, patch: Partial<ExampleSentence>) => {
    onChange(examples.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)));
  };

  const handleUpdateTranslation = (id: string, langCode: string, text: string) => {
    onChange(
      examples.map((ex) =>
        ex.id === id
          ? { ...ex, translations: { ...ex.translations, [langCode]: text } }
          : ex
      )
    );
  };

  const handleRemove = (id: string) => {
    onChange(examples.filter((ex) => ex.id !== id));
  };

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {examples.map((ex, idx) => {
        const textTokens = ex.text.trim() ? ex.text.trim().split(/\s+/) : [];
        const rawIpa = ex.ipa?.trim().replace(/^\/|\/$/g, '') ?? '';
        const ipaTokens = rawIpa ? rawIpa.split(/\s+/) : [];
        const glossTokens = ex.morphemeGloss?.trim() ? ex.morphemeGloss.trim().split(/\s+/) : [];
        const hasAlignedIpa =
          ipaTokens.length > 0 && textTokens.length > 0 && ipaTokens.length === textTokens.length;
        const maxCols = Math.max(textTokens.length, glossTokens.length);

        return (
          <div
            key={ex.id}
            className="flex flex-col gap-2.5 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/55 p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display-slab text-[0.75rem] font-semibold text-ink-secondary">
                {messages.lexicon.exampleLabel(idx + 1)}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={disabled}
                aria-label={messages.lexicon.deleteExampleAria(idx + 1)}
                onClick={() => handleRemove(ex.id)}
              >
                <Trash2 className="size-3.5 text-ink-muted" aria-hidden="true" />
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <Textarea
                autoResize
                rows={1}
                aria-label={messages.lexicon.exampleIpaAria(idx + 1)}
                value={ex.ipa ?? ''}
                disabled={disabled}
                placeholder={messages.lexicon.exampleIpaPlaceholder}
                className="font-ipa"
                onChange={(e) => handleUpdate(ex.id, { ipa: e.target.value })}
              />
              <Textarea
                autoResize
                rows={1}
                aria-label={messages.lexicon.exampleTextAria(idx + 1)}
                value={ex.text}
                disabled={disabled}
                placeholder={messages.lexicon.exampleTextPlaceholder}
                className="font-headword"
                onChange={(e) => handleUpdate(ex.id, { text: e.target.value })}
              />
              <Textarea
                autoResize
                rows={1}
                aria-label={messages.lexicon.exampleGlossAria(idx + 1)}
                value={ex.morphemeGloss ?? ''}
                disabled={disabled}
                placeholder={messages.lexicon.exampleGlossPlaceholder}
                className="font-mono-gloss text-[0.7813rem]"
                onChange={(e) => handleUpdate(ex.id, { morphemeGloss: e.target.value })}
              />
            </div>

            {maxCols > 0 ? (
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-card)] px-3.5 py-2.5">
                <span className="mb-2 block text-[0.6875rem] font-medium text-ink-muted">
                  {messages.lexicon.interlinearPreview}
                </span>

                {/* IPA sits cleanly ABOVE the lexical words */}
                {rawIpa && !hasAlignedIpa ? (
                  <IpaText
                    value={rawIpa}
                    className="mb-2 block max-w-full break-words text-[0.7813rem]"
                  />
                ) : null}

                <div className="flex flex-wrap gap-x-4 gap-y-2.5">
                  {Array.from({ length: maxCols }).map((_, colIdx) => (
                    <div
                      key={colIdx}
                      className="flex flex-col border-b border-[var(--line-subtle)] pb-1"
                    >
                      {hasAlignedIpa ? (
                        <span className="font-ipa text-[0.7188rem] leading-tight text-ink-muted">
                          {ipaTokens[colIdx]}
                        </span>
                      ) : null}
                      <span className="font-headword text-[0.875rem] font-medium text-ink">
                        {textTokens[colIdx] ?? '—'}
                      </span>
                      <span className="font-mono-gloss text-[0.7188rem] font-medium text-[var(--color-primary)]">
                        {glossTokens[colIdx] ?? '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-2">
              {glossLanguages.map((lang) => {
                const displayName = lang.label.trim() || getIsoLanguageLabel(lang.code, locale);
                return (
                  <div key={lang.code} className="flex min-w-0 flex-col gap-1.5">
                    <Badge variant={lang.isPrimary ? 'sky' : 'mist'} className="w-fit">
                      {displayName}
                    </Badge>
                    <Textarea
                      autoResize
                      rows={1}
                      lang={lang.code}
                      disabled={disabled}
                      aria-label={messages.lexicon.exampleTranslationAria(idx + 1, displayName)}
                      value={ex.translations[lang.code] ?? ''}
                      placeholder={messages.lexicon.exampleTranslationPlaceholder(displayName)}
                      onChange={(e) =>
                        handleUpdateTranslation(ex.id, lang.code, e.target.value)
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      <div className="flex justify-end">
        <Button
          variant="outlined"
          size="sm"
          disabled={disabled}
          leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
          onClick={handleAdd}
        >
          {messages.lexicon.addExample}
        </Button>
      </div>
    </div>
  );
}
