import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Textarea';
import { getIsoLanguageLabel } from '@/data/iso-languages';
import type { GlossLanguage } from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export interface MultilingualGlossEditorProps {
  glossLanguages: GlossLanguage[];
  glosses: Record<string, string>;
  onChange: (glosses: Record<string, string>) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 多语言释义编辑器：
 * 按照项目声明的 glossLanguages 渲染逐语种自动换行释义输入行，并准确标注 lang 属性。
 */
export function MultilingualGlossEditor({
  glossLanguages,
  glosses,
  onChange,
  disabled = false,
  className,
}: MultilingualGlossEditorProps) {
  const { locale, messages } = useI18n();
  const orderedLangs = [...glossLanguages].sort((a, b) =>
    a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1
  );

  const handleLangChange = (code: string, text: string) => {
    onChange({
      ...glosses,
      [code]: text,
    });
  };

  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      {orderedLangs.map((lang) => {
        const displayName = lang.label.trim() || getIsoLanguageLabel(lang.code, locale);
        return (
          <div key={lang.code} className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <Badge variant={lang.isPrimary ? 'sky' : 'mist'}>{lang.code}</Badge>
              <span className="truncate text-[0.7813rem] font-medium text-ink-secondary">
                {displayName}
              </span>
            </div>
            <Textarea
              autoResize
              rows={1}
              lang={lang.code}
              disabled={disabled}
              value={glosses[lang.code] ?? ''}
              aria-label={messages.lexicon.glossInputAria(displayName)}
              placeholder={messages.lexicon.glossInputPlaceholder(displayName)}
              onChange={(e) => handleLangChange(lang.code, e.target.value)}
            />
          </div>
        );
      })}
    </div>
  );
}
