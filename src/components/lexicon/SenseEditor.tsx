import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import type { GlossLanguage, Sense } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { ExampleEditor } from './ExampleEditor';
import { MultilingualGlossEditor } from './MultilingualGlossEditor';

export interface SenseEditorProps {
  senses: Sense[];
  glossLanguages: GlossLanguage[];
  onChange: (senses: Sense[]) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 词义分层编辑区：
 * 支持多义项折叠收纳、Roboto Slab 序号标引、语义域归类、多语言释义、用法附注与嵌套例句管理。
 */
export function SenseEditor({
  senses,
  glossLanguages,
  onChange,
  disabled = false,
  className,
}: SenseEditorProps) {
  const { messages } = useI18n();
  const handleAddSense = () => {
    const next: Sense = {
      id: `sn_${Date.now().toString(36)}`,
      order: senses.length,
      semanticDomain: '',
      glosses: {},
      definitionNotes: '',
      examples: [],
    };
    onChange([...senses, next]);
  };

  const handleUpdate = (id: string, patch: Partial<Sense>) => {
    onChange(senses.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleRemove = (id: string) => {
    const remaining = senses
      .filter((s) => s.id !== id)
      .map((s, index) => ({ ...s, order: index }));
    onChange(remaining);
  };

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {senses.map((sense, index) => {
          const primaryPreview =
            sense.glosses[glossLanguages.find((l) => l.isPrimary)?.code ?? 'zh-CN'] ??
            Object.values(sense.glosses)[0] ??
            messages.lexicon.noGlossYet;

        return (
          <CollapsibleSection
            key={sense.id}
            defaultOpen={index === 0}
            title={messages.lexicon.senseTitle(index + 1)}
            subtitle={primaryPreview}
            badge={
              <span className="inline-flex items-center gap-1.5">
                {sense.semanticDomain ? (
                  <Badge variant="sky">{sense.semanticDomain}</Badge>
                ) : null}
                {sense.examples.length > 0 ? (
                  <Badge variant="mist">{messages.lexicon.exampleCount(sense.examples.length)}</Badge>
                ) : null}
              </span>
            }
            actions={
              senses.length > 1 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  aria-label={messages.lexicon.deleteSenseAria(index + 1)}
                  onClick={() => handleRemove(sense.id)}
                >
                  <Trash2 className="size-3.5 text-ink-muted" aria-hidden="true" />
                </Button>
              ) : null
            }
          >
            <div className="flex flex-col gap-3.5">
              <div className="flex min-w-0 flex-col gap-1.5">
                <span className="text-[0.7813rem] font-semibold text-ink-secondary">
                  {messages.lexicon.senseDomainLabel}
                </span>
                <Input
                  aria-label={messages.lexicon.senseDomainAria(index + 1)}
                  value={sense.semanticDomain ?? ''}
                  disabled={disabled}
                  placeholder={messages.lexicon.senseDomainPlaceholder}
                  onChange={(e) =>
                    handleUpdate(sense.id, { semanticDomain: e.target.value })
                  }
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[0.7813rem] font-semibold text-ink-secondary">
                  {messages.lexicon.multilingualGlossLabel}
                </span>
                <MultilingualGlossEditor
                  glossLanguages={glossLanguages}
                  glosses={sense.glosses}
                  disabled={disabled}
                  onChange={(glosses) => handleUpdate(sense.id, { glosses })}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[0.7813rem] font-semibold text-ink-secondary">
                  {messages.lexicon.definitionNotesLabel}
                </span>
                <Textarea
                  autoResize
                  rows={2}
                  disabled={disabled}
                  aria-label={messages.lexicon.senseNotesAria(index + 1)}
                  value={sense.definitionNotes ?? ''}
                  placeholder={messages.lexicon.definitionNotesPlaceholder}
                  onChange={(e) =>
                    handleUpdate(sense.id, { definitionNotes: e.target.value })
                  }
                />
              </div>

              <div className="flex flex-col gap-2 border-t border-[var(--line-subtle)] pt-3">
                <span className="text-[0.7813rem] font-semibold text-ink-secondary">
                  {messages.lexicon.examplesTitle}
                </span>
                <ExampleEditor
                  examples={sense.examples}
                  glossLanguages={glossLanguages}
                  disabled={disabled}
                  onChange={(examples) => handleUpdate(sense.id, { examples })}
                />
              </div>
            </div>
          </CollapsibleSection>
        );
      })}

      <div className="flex justify-end">
        <Button
          variant="tonal"
          size="sm"
          disabled={disabled}
          leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
          onClick={handleAddSense}
        >
          {messages.lexicon.addSense}
        </Button>
      </div>
    </div>
  );
}
