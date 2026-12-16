import { useId, useRef, useState } from 'react';
import { Keyboard, Plus, Star, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import { cn, createId } from '@/lib/utils';
import { IPA_CATEGORIES, IPA_SYMBOLS } from '@/lib/ipaData';
import type {
  PosCategory,
  TagDefinition,
  WordForm,
  WritingSystem,
} from '@/types/lexicon';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, FormFieldWrapper } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Overlays';

/* ---------------- 1. IPA Input & Phonetic Picker ---------------- */
export interface IpaInputProps {
  value: string;
  onChange: (value: string) => void;
  quickBar?: string[];
  label?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  className?: string;
}

export function IpaInput({
  value,
  onChange,
  quickBar = ['ˈ', 'ː', 'ŋ', 'ʃ', 'ʒ', 'θ', 'ð', 'ɛ', 'ɔ', 'ə', 'ʔ', 't͡s'],
  label = 'IPA 国际音标',
  hint,
  error,
  placeholder = '例如：ˈluː.mɛ.nar',
  className,
}: IpaInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeCat, setActiveCat] = useState<(typeof IPA_CATEGORIES)[number]['id']>('consonant');
  const id = useId();

  const insertSymbol = (sym: string) => {
    const el = inputRef.current;
    if (!el) {
      onChange(`${value}${sym}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + sym + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + sym.length;
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <FormFieldWrapper label={label} htmlFor={id} hint={hint} error={error} className={className}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 flex items-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 font-phonetic text-sm text-ink-muted"
            >
              /
            </span>
            <input
              ref={inputRef}
              id={id}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              aria-invalid={error ? true : undefined}
              className={cn(
                'w-full min-h-[38px] rounded-md border border-divider bg-surface pl-6 pr-6 py-2 font-phonetic text-[15px] tracking-wide text-ink placeholder:text-ink-muted/70',
                'hover:border-outline focus:border-primary-text focus:outline-none',
                error && 'border-error bg-error-bg/30'
              )}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 font-phonetic text-sm text-ink-muted"
            >
              /
            </span>
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="md"
                aria-label="打开完整 IPA 音标盘"
                leftIcon={<Keyboard className="h-4 w-4" />}
              >
                <span className="hidden sm:inline">音标盘</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[min(92vw,420px)]">
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1 border-b border-divider pb-2">
                  {IPA_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCat(cat.id)}
                      className={cn(
                        'rounded-sm px-2 py-1 text-xs transition-colors',
                        activeCat === cat.id
                          ? 'bg-primary text-primary-foreground font-medium'
                          : 'text-ink-secondary hover:bg-state-hover'
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1 max-h-52 overflow-y-auto pr-0.5">
                  {IPA_SYMBOLS.filter((s) => s.category === activeCat).map((item) => (
                    <button
                      key={`${item.category}-${item.symbol}`}
                      type="button"
                      title={item.name}
                      aria-label={`插入 ${item.name} ${item.symbol}`}
                      onClick={() => insertSymbol(item.symbol)}
                      className="flex h-9 items-center justify-center rounded-sm border border-divider bg-surface font-phonetic text-base text-ink hover:bg-surface-subtle hover:border-primary transition-colors"
                    >
                      {item.symbol}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-ink-muted">
                  点击任意音标即可插入当前光标位置（采用 Noto Serif 语音渲染）。
                </p>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {quickBar.length > 0 && (
          <div className="flex flex-wrap items-center gap-1" aria-label="项目音系快捷符号">
            <span className="text-[11px] text-ink-muted mr-1">快捷音位:</span>
            {quickBar.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => insertSymbol(sym)}
                className="min-h-[26px] min-w-[26px] rounded-xs border border-divider bg-surface-subtle/60 px-1.5 font-phonetic text-xs text-ink hover:bg-secondary hover:border-primary transition-colors"
              >
                {sym}
              </button>
            ))}
          </div>
        )}
      </div>
    </FormFieldWrapper>
  );
}

/* ---------------- 2. Word Forms Editor ---------------- */
export interface WordFormsEditorProps {
  forms: WordForm[];
  writingSystems: WritingSystem[];
  onChange: (forms: WordForm[]) => void;
  scriptFontMap?: Record<string, string>;
}

export function WordFormsEditor({
  forms,
  writingSystems,
  onChange,
  scriptFontMap = {},
}: WordFormsEditorProps) {
  const defaultWs = writingSystems[0]?.id ?? 'latin';

  const addForm = () => {
    const next: WordForm = {
      id: createId('wf'),
      writingSystemId: writingSystems[1]?.id ?? defaultWs,
      form: '',
      label: writingSystems.length > 1 ? '本族文字' : '变体词形',
      ipa: '',
      isPrimary: forms.length === 0,
      notes: '',
    };
    onChange([...forms, next]);
  };

  const updateForm = (id: string, patch: Partial<WordForm>) => {
    onChange(
      forms.map((f) => {
        if (patch.isPrimary) {
          return f.id === id ? { ...f, ...patch, isPrimary: true } : { ...f, isPrimary: false };
        }
        return f.id === id ? { ...f, ...patch } : f;
      })
    );
  };

  const moveForm = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= forms.length) return;
    const copy = [...forms];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onChange(copy);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium text-ink">词形、文字系统与变体</h3>
          <p className="text-xs text-ink-muted">
            记录同一词条在不同书写系统（如转写、本族文字）或屈折变化中的词形。
          </p>
        </div>
        <Button size="sm" variant="tonal" onClick={addForm} leftIcon={<Plus className="h-3.5 w-3.5" />}>
          添加词形
        </Button>
      </div>

      {forms.length === 0 ? (
        <div className="rounded-md border border-dashed border-divider px-4 py-4 text-xs text-ink-muted">
          尚未添加额外书写变体或屈折词干，点击“添加词形”补充。
        </div>
      ) : (
        <div className="space-y-2.5">
          {forms.map((wf, idx) => {
            const ws = writingSystems.find((w) => w.id === wf.writingSystemId);
            const customFont = scriptFontMap[wf.writingSystemId];
            return (
              <div
                key={wf.id}
                className={cn(
                  'rounded-md border p-3 transition-colors',
                  wf.isPrimary
                    ? 'border-outline-accent bg-surface-subtle/40'
                    : 'border-divider bg-surface'
                )}
              >
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <Select
                      label="文字系统"
                      value={wf.writingSystemId}
                      onValueChange={(val) => updateForm(wf.id, { writingSystemId: val })}
                      options={writingSystems.map((w) => ({
                        value: w.id,
                        label: `${w.name} (${w.code})`,
                      }))}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      label="词形文本"
                      value={wf.form}
                      dir={ws?.direction ?? 'ltr'}
                      style={customFont ? { fontFamily: `"${customFont}", var(--font-conlang)` } : undefined}
                      onChange={(e) => updateForm(wf.id, { form: e.target.value })}
                      placeholder="输入词形或本族字符…"
                      className="font-phonetic text-[15px]"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      label="形态标签"
                      value={wf.label}
                      onChange={(e) => updateForm(wf.id, { label: e.target.value })}
                      placeholder="如：本族文字 / 复数 / 古体"
                    />
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-12 items-end">
                  <div className="sm:col-span-5">
                    <Input
                      label="独立音标（可选）"
                      value={wf.ipa ?? ''}
                      onChange={(e) => updateForm(wf.id, { ipa: e.target.value })}
                      placeholder="留空则沿用主词头音标"
                      className="font-phonetic"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      label="词形备注"
                      value={wf.notes ?? ''}
                      onChange={(e) => updateForm(wf.id, { notes: e.target.value })}
                      placeholder="语音交替或使用语境"
                    />
                  </div>
                  <div className="sm:col-span-3 flex items-center justify-end gap-1">
                    <Button
                      size="icon"
                      variant={wf.isPrimary ? 'tonal' : 'ghost'}
                      onClick={() => updateForm(wf.id, { isPrimary: true })}
                      aria-label="设为主词形"
                      title={wf.isPrimary ? '当前主词形' : '设为主词形'}
                    >
                      <Star
                        className={cn('h-4 w-4', wf.isPrimary && 'fill-current')}
                        aria-hidden="true"
                      />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={idx === 0}
                      onClick={() => moveForm(idx, -1)}
                      aria-label="上移词形"
                    >
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={idx === forms.length - 1}
                      onClick={() => moveForm(idx, 1)}
                      aria-label="下移词形"
                    >
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onChange(forms.filter((item) => item.id !== wf.id))}
                      aria-label="删除此词形"
                      className="text-error hover:bg-error-bg"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- 3. POS Selector (with inline create) ---------------- */
export interface PosSelectorProps {
  selectedIds: string[];
  categories: PosCategory[];
  onChange: (ids: string[]) => void;
  onCreateCategory?: (name: string, abbr: string) => Promise<PosCategory | void> | void;
  label?: string;
}

export function PosSelector({
  selectedIds,
  categories,
  onChange,
  onCreateCategory,
  label = '词性分类（可多选，支持自定义）',
}: PosSelectorProps) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAbbr, setNewAbbr] = useState('');

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const handleQuickCreate = async () => {
    if (!newName.trim() || !newAbbr.trim() || !onCreateCategory) return;
    const created = await onCreateCategory(newName.trim(), newAbbr.trim());
    if (created && created.id) {
      onChange([...selectedIds, created.id]);
    }
    setNewName('');
    setNewAbbr('');
    setAdding(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink-secondary">{label}</span>
        {onCreateCategory && (
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="text-xs text-primary-text hover:text-primary-text-hover font-medium inline-flex items-center gap-1"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{adding ? '收起' : '新增词性'}</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => {
          const active = selectedIds.includes(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(cat.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-all duration-fast ease-effects',
                active
                  ? 'border-primary bg-state-selected text-ink font-medium shadow-subtle'
                  : 'border-divider bg-surface text-ink-secondary hover:bg-state-hover hover:text-ink'
              )}
            >
              <span className="font-slab text-[11px] text-primary-text">{cat.abbr}</span>
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {adding && onCreateCategory && (
        <div className="flex flex-wrap items-end gap-2 rounded-md border border-divider bg-surface-subtle/50 p-2.5">
          <Input
            label="词性名称"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="例如：动名词"
            wrapperClassName="w-36"
          />
          <Input
            label="缩写"
            value={newAbbr}
            onChange={(e) => setNewAbbr(e.target.value)}
            placeholder="例如：v.n."
            wrapperClassName="w-28"
            className="font-slab"
          />
          <Button size="sm" onClick={handleQuickCreate} disabled={!newName.trim() || !newAbbr.trim()}>
            添加并选中
          </Button>
        </div>
      )}
    </div>
  );
}

/* ---------------- 4. Tag Selector (with inline create) ---------------- */
export interface TagSelectorProps {
  selectedTagIds: string[];
  tags: TagDefinition[];
  onChange: (ids: string[]) => void;
  onCreateTag?: (name: string) => Promise<TagDefinition | void> | void;
}

export function TagSelector({
  selectedTagIds,
  tags,
  onChange,
  onCreateTag,
}: TagSelectorProps) {
  const [draft, setDraft] = useState('');

  const toggle = (id: string) => {
    onChange(
      selectedTagIds.includes(id)
        ? selectedTagIds.filter((t) => t !== id)
        : [...selectedTagIds, id]
    );
  };

  const handleCreate = async () => {
    const clean = draft.trim();
    if (!clean || !onCreateTag) return;
    const created = await onCreateTag(clean);
    if (created && created.id && !selectedTagIds.includes(created.id)) {
      onChange([...selectedTagIds, created.id]);
    }
    setDraft('');
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        {tags.length === 0 ? (
          <span className="text-xs text-ink-muted">暂无项目标签，可下方快速创建。</span>
        ) : (
          tags.map((tag) => {
            const active = selectedTagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(tag.id)}
                className="focus:outline-none"
              >
                <Badge
                  tone={active ? 'sky' : 'default'}
                  className={cn(
                    'cursor-pointer transition-all',
                    active ? 'ring-1 ring-primary font-semibold' : 'hover:bg-state-hover'
                  )}
                >
                  {active ? '✓ ' : ''}
                  {tag.name}
                </Badge>
              </button>
            );
          })
        )}
      </div>
      {onCreateTag && (
        <div className="flex items-center gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCreate();
              }
            }}
            placeholder="新建标签名称…"
            wrapperClassName="flex-1"
          />
          <Button size="sm" variant="outline" onClick={handleCreate} disabled={!draft.trim()}>
            添加
          </Button>
        </div>
      )}
    </div>
  );
}
