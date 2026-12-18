import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import type { GlossLanguage } from '@/domain/types';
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
 * 按照项目声明的 glossLanguages 渲染逐语种释义输入行，并准确标注 lang 属性。
 */
export function MultilingualGlossEditor({
  glossLanguages,
  glosses,
  onChange,
  disabled = false,
  className,
}: MultilingualGlossEditorProps) {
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
    <div className={cn('flex flex-col gap-2', className)}>
      {orderedLangs.map((lang) => (
        <div
          key={lang.code}
          className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[135px_minmax(0,1fr)]"
        >
          <div className="flex items-center gap-1.5">
            <Badge variant={lang.isPrimary ? 'sky' : 'mist'}>{lang.code}</Badge>
            <span className="truncate text-[12.5px] font-medium text-ink-secondary">
              {lang.label}
            </span>
          </div>
          <Input
            lang={lang.code}
            disabled={disabled}
            value={glosses[lang.code] ?? ''}
            aria-label={`${lang.label}释义`}
            placeholder={`填写 ${lang.label} 释义…`}
            onChange={(e) => handleLangChange(lang.code, e.target.value)}
          />
        </div>
      ))}
    </div>
  );
}
