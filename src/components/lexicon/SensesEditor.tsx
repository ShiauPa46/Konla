import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { createId } from '@/lib/utils';
import type {
  ExampleSentence,
  GlossLanguage,
  LexiconSense,
  PosCategory,
} from '@/types/lexicon';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

/* ---------------- Multilingual Gloss Editor ---------------- */
export interface MultilingualGlossEditorProps {
  glosses: Record<string, string>;
  glossLanguages: GlossLanguage[];
  onChange: (glosses: Record<string, string>) => void;
}

export function MultilingualGlossEditor({
  glosses,
  glossLanguages,
  onChange,
}: MultilingualGlossEditorProps) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {glossLanguages.map((lang) => (
        <Input
          key={lang.code}
          label={`${lang.label} (${lang.code})${lang.isPrimary ? ' · 主释义' : ''}`}
          value={glosses[lang.code] ?? ''}
          onChange={(e) =>
            onChange({
              ...glosses,
              [lang.code]: e.target.value,
            })
          }
          placeholder={`输入${lang.label}释义…`}
          required={lang.isPrimary}
        />
      ))}
    </div>
  );
}

/* ---------------- Examples Editor ---------------- */
export interface ExamplesEditorProps {
  examples: ExampleSentence[];
  glossLanguages: GlossLanguage[];
  onChange: (examples: ExampleSentence[]) => void;
}

export function ExamplesEditor({
  examples,
  glossLanguages,
  onChange,
}: ExamplesEditorProps) {
  const addExample = () => {
    const next: ExampleSentence = {
      id: createId('ex'),
      text: '',
      ipa: '',
      morphemeGloss: '',
      translations: {},
      notes: '',
    };
    onChange([...examples, next]);
  };

  const updateExample = (id: string, patch: Partial<ExampleSentence>) => {
    onChange(examples.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)));
  };

  return (
    <div className="space-y-2.5 pt-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink-secondary">
          例句与语素分析 ({examples.length})
        </span>
        <Button
          size="sm"
          variant="ghost"
          onClick={addExample}
          leftIcon={<Plus className="h-3.5 w-3.5" />}
        >
          添加例句
        </Button>
      </div>

      {examples.map((ex, idx) => (
        <div
          key={ex.id}
          className="rounded-md border border-divider bg-surface-subtle/35 p-3 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="tabular-slab text-xs font-medium text-primary-text">
              例句 #{idx + 1}
            </span>
            <button
              type="button"
              onClick={() => onChange(examples.filter((item) => item.id !== ex.id))}
              aria-label={`删除例句 ${idx + 1}`}
              className="rounded-sm p-1 text-error hover:bg-error-bg transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input
              label="例句原文"
              value={ex.text}
              onChange={(e) => updateExample(ex.id, { text: e.target.value })}
              placeholder="输入人工语言例句…"
              className="font-phonetic italic"
            />
            <Input
              label="例句 IPA（可选）"
              value={ex.ipa ?? ''}
              onChange={(e) => updateExample(ex.id, { ipa: e.target.value })}
              placeholder="/.../"
              className="font-phonetic"
            />
          </div>
          <Input
            label="逐词/语素对译（Interlinear Gloss）"
            value={ex.morphemeGloss ?? ''}
            onChange={(e) => updateExample(ex.id, { morphemeGloss: e.target.value })}
            placeholder="例如：lúmen-va  kór-e  na  ár-en"
            className="font-slab text-xs"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {glossLanguages.map((lang) => (
              <Input
                key={lang.code}
                label={`${lang.label}译文`}
                value={ex.translations[lang.code] ?? ''}
                onChange={(e) =>
                  updateExample(ex.id, {
                    translations: {
                      ...ex.translations,
                      [lang.code]: e.target.value,
                    },
                  })
                }
                placeholder={`输入${lang.label}翻译…`}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Senses Editor ---------------- */
export interface SensesEditorProps {
  senses: LexiconSense[];
  glossLanguages: GlossLanguage[];
  posCategories: PosCategory[];
  onChange: (senses: LexiconSense[]) => void;
}

export function SensesEditor({
  senses,
  glossLanguages,
  posCategories,
  onChange,
}: SensesEditorProps) {
  const addSense = () => {
    const next: LexiconSense = {
      id: createId('sense'),
      order: senses.length,
      posIdOverride: '',
      semanticDomain: '',
      glosses: {},
      definitionNotes: '',
      examples: [],
    };
    onChange([...senses, next]);
  };

  const updateSense = (id: string, patch: Partial<LexiconSense>) => {
    onChange(senses.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const moveSense = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= senses.length) return;
    const copy = [...senses];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onChange(copy.map((item, i) => ({ ...item, order: i })));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium text-ink">词义与多语释义</h3>
          <p className="text-xs text-ink-muted">
            一个词条可记录多个义项，每个义项支持多语种平行释义、语义域与语素例句。
          </p>
        </div>
        <Button size="sm" variant="tonal" onClick={addSense} leftIcon={<Plus className="h-3.5 w-3.5" />}>
          添加义项
        </Button>
      </div>

      {senses.length === 0 ? (
        <div className="rounded-md border border-dashed border-divider px-4 py-6 text-center text-xs text-ink-muted">
          尚未添加词义，点击右上角“添加义项”开始编纂释义。
        </div>
      ) : (
        <div className="space-y-4">
          {senses.map((sense, idx) => (
            <div
              key={sense.id}
              className="rounded-md border border-divider bg-surface p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-divider-subtle pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="tabular-slab inline-flex h-6 min-w-[28px] items-center justify-center rounded-sm bg-surface-subtle px-1.5 text-xs font-semibold text-primary-text border border-divider">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-medium text-ink-secondary">义项</span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={idx === 0}
                    onClick={() => moveSense(idx, -1)}
                    aria-label="上移义项"
                  >
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={idx === senses.length - 1}
                    onClick={() => moveSense(idx, 1)}
                    aria-label="下移义项"
                  >
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={senses.length <= 1}
                    onClick={() =>
                      onChange(
                        senses
                          .filter((s) => s.id !== sense.id)
                          .map((s, i) => ({ ...s, order: i }))
                      )
                    }
                    aria-label="删除义项"
                    className="text-error hover:bg-error-bg"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              <MultilingualGlossEditor
                glosses={sense.glosses}
                glossLanguages={glossLanguages}
                onChange={(glosses) => updateSense(sense.id, { glosses })}
              />

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Select
                  label="单义项词性覆盖（可选）"
                  value={sense.posIdOverride || '__inherit__'}
                  onValueChange={(val) =>
                    updateSense(sense.id, { posIdOverride: val === '__inherit__' ? '' : val })
                  }
                  options={[
                    { value: '__inherit__', label: '沿用词条主词性' },
                    ...posCategories.map((p) => ({
                      value: p.id,
                      label: `${p.name} (${p.abbr})`,
                    })),
                  ]}
                />
                <Input
                  label="语义域 / 学科分类"
                  value={sense.semanticDomain ?? ''}
                  onChange={(e) => updateSense(sense.id, { semanticDomain: e.target.value })}
                  placeholder="例如：天文与自然 / 诗意隐喻"
                />
              </div>

              <Textarea
                label="用法说明与语义边界备注"
                rows={2}
                value={sense.definitionNotes ?? ''}
                onChange={(e) => updateSense(sense.id, { definitionNotes: e.target.value })}
                placeholder="解释词义适用对象、搭配限制或与近义词的细微差异…"
              />

              <ExamplesEditor
                examples={sense.examples}
                glossLanguages={glossLanguages}
                onChange={(examples) => updateSense(sense.id, { examples })}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
