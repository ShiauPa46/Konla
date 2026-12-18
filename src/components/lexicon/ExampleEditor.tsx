import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { ExampleSentence, GlossLanguage } from '@/domain/types';
import { zhCN } from '@/i18n/zh-CN';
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
 * 使用 Iosevka Charon Mono 实现语段与词素逐词垂直对齐，并支持多语言句意翻译。
 */
export function ExampleEditor({
  examples,
  glossLanguages,
  onChange,
  disabled = false,
  className,
}: ExampleEditorProps) {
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
        const glossTokens = ex.morphemeGloss?.trim() ? ex.morphemeGloss.trim().split(/\s+/) : [];
        const maxCols = Math.max(textTokens.length, glossTokens.length);

        return (
          <div
            key={ex.id}
            className="flex flex-col gap-2.5 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/55 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display-slab text-[12px] font-semibold text-ink-secondary">
                例句 #{idx + 1}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={disabled}
                aria-label={`删除例句 ${idx + 1}`}
                onClick={() => handleRemove(ex.id)}
              >
                <Trash2 className="size-3.5 text-ink-muted" aria-hidden="true" />
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <Input
                aria-label={`例句 ${idx + 1} 原语文本`}
                value={ex.text}
                disabled={disabled}
                placeholder="输入原语例句，如 Lúmen séla-va nára."
                className="font-headword"
                onChange={(e) => handleUpdate(ex.id, { text: e.target.value })}
              />
              <Input
                aria-label={`例句 ${idx + 1} IPA 音标`}
                value={ex.ipa ?? ''}
                disabled={disabled}
                placeholder="整句 IPA（可选）"
                className="font-ipa"
                onChange={(e) => handleUpdate(ex.id, { ipa: e.target.value })}
              />
            </div>

            <Input
              aria-label={`例句 ${idx + 1} 词素逐词标注`}
              value={ex.morphemeGloss ?? ''}
              disabled={disabled}
              placeholder="莱比锡词素对齐（空格分词），如 twilight still.lake-LOC rest.3SG.PRES"
              className="font-mono-gloss text-[12.5px]"
              onChange={(e) => handleUpdate(ex.id, { morphemeGloss: e.target.value })}
            />

            {maxCols > 0 ? (
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-card)] px-3 py-2">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-ink-muted">
                    逐词对齐预览（Interlinear Gloss）
                  </span>
                  {ex.ipa ? <IpaText value={ex.ipa} className="text-[12px]" /> : null}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {Array.from({ length: maxCols }).map((_, colIdx) => (
                    <div
                      key={colIdx}
                      className="flex flex-col border-b border-[var(--line-subtle)] pb-1"
                    >
                      <span className="font-headword text-[13.5px] font-medium text-ink">
                        {textTokens[colIdx] ?? '—'}
                      </span>
                      <span className="font-mono-gloss text-[11.5px] font-medium text-[var(--color-primary)]">
                        {glossTokens[colIdx] ?? '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              {glossLanguages.map((lang) => (
                <div
                  key={lang.code}
                  className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[110px_minmax(0,1fr)]"
                >
                  <Badge variant={lang.isPrimary ? 'sky' : 'mist'} className="w-fit">
                    {lang.label}
                  </Badge>
                  <Input
                    lang={lang.code}
                    disabled={disabled}
                    aria-label={`例句 ${idx + 1} ${lang.label}译文`}
                    value={ex.translations[lang.code] ?? ''}
                    placeholder={`填写 ${lang.label} 译文…`}
                    onChange={(e) =>
                      handleUpdateTranslation(ex.id, lang.code, e.target.value)
                    }
                  />
                </div>
              ))}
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
          {zhCN.lexicon.addExample}
        </Button>
      </div>
    </div>
  );
}
