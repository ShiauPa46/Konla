import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitBranch, Star, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  ConlangProject,
  CustomFieldDefinition,
  LexiconEntry,
  RelationType,
  ResolvedEntryRelation,
} from '@/types/lexicon';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/DataDisplay';
import { Autocomplete, TagInput } from '@/components/ui/MultiSelect';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Controls';

/* ---------------- 1. Entry Card ---------------- */
export interface EntryCardProps {
  entry: LexiconEntry;
  project: ConlangProject;
  selected?: boolean;
  onClick?: () => void;
  onToggleStar?: () => void;
  scriptFontMap?: Record<string, string>;
  className?: string;
}

export function EntryCard({
  entry,
  project,
  selected = false,
  onClick,
  onToggleStar,
  scriptFontMap = {},
  className,
}: EntryCardProps) {
  const primaryLang = project.glossLanguages.find((l) => l.isPrimary) ?? project.glossLanguages[0];
  const secondaryForm = entry.forms.find((f) => f.writingSystemId !== project.writingSystems[0]?.id);
  const posList = project.posCategories.filter((p) => entry.posIds.includes(p.id));
  const statusTone =
    entry.status === 'complete' ? 'success' : entry.status === 'review' ? 'warning' : 'default';
  const statusLabel =
    entry.status === 'complete' ? '已完备' : entry.status === 'review' ? '待校订' : '草稿';

  return (
    <Card
      interactive={Boolean(onClick)}
      selected={selected}
      onClick={onClick}
      className={cn('p-4 flex flex-col justify-between gap-3', className)}
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="font-display text-lg font-medium text-ink break-words">
                {entry.headword}
              </h3>
              {secondaryForm && (
                <span
                  className="font-phonetic text-sm text-primary-text"
                  style={
                    scriptFontMap[secondaryForm.writingSystemId]
                      ? { fontFamily: `"${scriptFontMap[secondaryForm.writingSystemId]}", var(--font-conlang)` }
                      : undefined
                  }
                >
                  {secondaryForm.form}
                </span>
              )}
            </div>
            {entry.ipa && (
              <p className="font-phonetic text-xs text-ink-muted mt-0.5">/{entry.ipa}/</p>
            )}
          </div>
          {onToggleStar && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleStar();
              }}
              aria-label={entry.starred ? '取消星标' : '添加星标'}
              className="rounded-sm p-1 text-ink-muted hover:text-warning hover:bg-state-hover"
            >
              <Star
                className={cn('h-4 w-4', entry.starred && 'fill-warning text-warning')}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          {posList.map((pos) => (
            <Badge key={pos.id} tone={pos.tone} slab>
              {pos.abbr}
            </Badge>
          ))}
        </div>

        <ol className="space-y-1 text-sm text-ink-secondary list-none m-0 p-0">
          {entry.senses.slice(0, 2).map((sense, i) => {
            const gloss =
              (primaryLang && sense.glosses[primaryLang.code]) ||
              Object.values(sense.glosses).find(Boolean) ||
              '（未填写释义）';
            return (
              <li key={sense.id} className="flex items-baseline gap-1.5">
                {entry.senses.length > 1 && (
                  <span className="tabular-slab text-[11px] text-ink-muted shrink-0">
                    {i + 1}.
                  </span>
                )}
                <span className="line-clamp-2">{gloss}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-divider-subtle pt-2.5 text-xs">
        <Badge tone={statusTone}>{statusLabel}</Badge>
        <span className="text-ink-muted">
          {entry.senses.length} 义项 · {entry.forms.length} 词形
        </span>
      </div>
    </Card>
  );
}

/* ---------------- 2. Etymology & Semantic Relations Editor ---------------- */
export interface EtymologyRelationsEditorProps {
  currentEntryId?: string;
  etymologyNote: string;
  onEtymologyNoteChange: (note: string) => void;
  relations: ResolvedEntryRelation[];
  relationTypes: RelationType[];
  candidateEntries: LexiconEntry[];
  onAddRelation: (targetEntryId: string, relationTypeId: string, notes?: string) => void;
  onRemoveRelation: (relationId: string) => void;
}

export function EtymologyRelationsEditor({
  currentEntryId,
  etymologyNote,
  onEtymologyNoteChange,
  relations,
  relationTypes,
  candidateEntries,
  onAddRelation,
  onRemoveRelation,
}: EtymologyRelationsEditorProps) {
  const [selectedRelTypeId, setSelectedRelTypeId] = useState(relationTypes[0]?.id ?? '');
  const [relNote, setRelNote] = useState('');

  const availableTargets = candidateEntries.filter((e) => e.id !== currentEntryId);

  return (
    <div className="space-y-4">
      <Textarea
        label="构词结构 / 词源演变说明"
        rows={2}
        value={etymologyNote}
        onChange={(e) => onEtymologyNoteChange(e.target.value)}
        placeholder="例如：*luH- (光) + -men (具象场所) → lúmen"
      />

      <div className="space-y-2.5 border-t border-divider-subtle pt-3">
        <span className="text-xs font-medium text-ink-secondary block">
          关联词根、派生词与语义网络
        </span>

        {relations.length === 0 ? (
          <p className="text-xs text-ink-muted py-1">暂无关联词条，可在下方搜索并建立关联。</p>
        ) : (
          <ul className="divide-y divide-divider rounded-md border border-divider bg-surface-subtle/30 list-none m-0 p-0">
            {relations.map((item) => (
              <li
                key={item.relation.id}
                className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
              >
                <div className="min-w-0 flex items-center gap-2 flex-wrap">
                  <Badge tone="mist" className="shrink-0">
                    {item.displayLabel}
                  </Badge>
                  <Link
                    to={`/lexicon/${item.otherEntry.id}`}
                    className="font-phonetic font-medium text-primary-text hover:text-primary-text-hover hover:underline truncate"
                  >
                    {item.otherEntry.headword}
                  </Link>
                  {item.otherEntry.ipa && (
                    <span className="font-phonetic text-xs text-ink-muted">
                      /{item.otherEntry.ipa}/
                    </span>
                  )}
                  {item.relation.notes && (
                    <span className="text-xs text-ink-muted">· {item.relation.notes}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveRelation(item.relation.id)}
                  aria-label={`移除与 ${item.otherEntry.headword} 的关联`}
                  className="rounded-sm p-1 text-ink-muted hover:text-error hover:bg-error-bg transition-colors shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {relationTypes.length > 0 && (
          <div className="space-y-2 rounded-md border border-divider bg-surface p-3">
            <Select
              label="关系类型"
              value={selectedRelTypeId || relationTypes[0].id}
              onValueChange={setSelectedRelTypeId}
              options={relationTypes.map((rt) => ({
                value: rt.id,
                label: rt.isSymmetric ? `${rt.name} (双向对称)` : `${rt.name} → ${rt.inverseName}`,
              }))}
            />
            <Input
              label="关系备注（可选）"
              value={relNote}
              onChange={(e) => setRelNote(e.target.value)}
              placeholder="例如：隐喻语义引申 / 音变腭化"
            />
            <Autocomplete
              label="选择目标词条"
              placeholder="输入词头、IPA 或释义搜索词条…"
              items={availableTargets.map((entry) => ({
                id: entry.id,
                label: entry.headword,
                sublabel: Object.values(entry.senses[0]?.glosses ?? {}).find(Boolean) ?? '',
                meta: entry.ipa ? `/${entry.ipa}/` : undefined,
              }))}
              onSelect={(selected) => {
                const rtId = selectedRelTypeId || relationTypes[0].id;
                if (rtId) {
                  onAddRelation(selected.id, rtId, relNote.trim() || undefined);
                  setRelNote('');
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- 3. Relations Graph Card (Visual Tree/Network) ---------------- */
export function RelationsGraphCard({
  headword,
  relations,
}: {
  headword: string;
  relations: ResolvedEntryRelation[];
}) {
  const upstream = relations.filter((r) => r.direction === 'outgoing');
  const downstream = relations.filter((r) => r.direction === 'incoming');

  return (
    <Card tone="subtle" className="p-3.5 space-y-3">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
        <GitBranch className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
        <span>词源与派生谱系</span>
      </div>
      {relations.length === 0 ? (
        <p className="text-xs text-ink-muted">暂未建立词根或关联关系。</p>
      ) : (
        <div className="space-y-2.5 text-xs">
          {upstream.length > 0 && (
            <div className="space-y-1">
              <span className="text-[11px] text-ink-muted">指向 / 来源</span>
              <div className="flex flex-wrap gap-1.5">
                {upstream.map((r) => (
                  <Link
                    key={r.relation.id}
                    to={`/lexicon/${r.otherEntry.id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-divider bg-surface px-2 py-1 hover:border-primary transition-colors"
                  >
                    <span className="text-ink-muted">{r.displayLabel}:</span>
                    <span className="font-phonetic font-medium text-primary-text">
                      {r.otherEntry.headword}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 py-1">
            <span className="h-px flex-1 bg-divider" />
            <span className="rounded-full border border-primary bg-surface px-3 py-0.5 font-display text-xs font-medium text-ink">
              {headword || '当前词条'}
            </span>
            <span className="h-px flex-1 bg-divider" />
          </div>

          {downstream.length > 0 && (
            <div className="space-y-1">
              <span className="text-[11px] text-ink-muted">被引用 / 下游派生</span>
              <div className="flex flex-wrap gap-1.5">
                {downstream.map((r) => (
                  <Link
                    key={r.relation.id}
                    to={`/lexicon/${r.otherEntry.id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-divider bg-surface px-2 py-1 hover:border-primary transition-colors"
                  >
                    <ArrowRight className="h-3 w-3 text-primary-text" aria-hidden="true" />
                    <span className="text-ink-muted">{r.displayLabel}:</span>
                    <span className="font-phonetic font-medium text-primary-text">
                      {r.otherEntry.headword}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

/* ---------------- 4. Custom Fields Editor ---------------- */
export interface CustomFieldsEditorProps {
  definitions: CustomFieldDefinition[];
  values: Record<string, string | number | boolean | string[]>;
  onChange: (values: Record<string, string | number | boolean | string[]>) => void;
}

export function CustomFieldsEditor({
  definitions,
  values,
  onChange,
}: CustomFieldsEditorProps) {
  if (definitions.length === 0) {
    return (
      <p className="text-xs text-ink-muted">
        当前项目暂未定义自定义字段，可在“项目设置 → 自定义字段”中添加语言专属属性。
      </p>
    );
  }

  const updateField = (key: string, val: string | number | boolean | string[]) => {
    onChange({
      ...values,
      [key]: val,
    });
  };

  return (
    <div className="space-y-3">
      {definitions
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((field) => {
          const val = values[field.key];
          if (field.type === 'boolean') {
            return (
              <Switch
                key={field.id}
                label={field.label}
                description={field.helpText}
                checked={Boolean(val)}
                onCheckedChange={(checked) => updateField(field.key, checked)}
              />
            );
          }
          if (field.type === 'select') {
            return (
              <Select
                key={field.id}
                label={field.label}
                hint={field.helpText}
                value={typeof val === 'string' && val ? val : '__unset__'}
                onValueChange={(next) => updateField(field.key, next === '__unset__' ? '' : next)}
                options={[
                  { value: '__unset__', label: '（未指定）' },
                  ...field.options.map((opt) => ({ value: opt, label: opt })),
                ]}
              />
            );
          }
          if (field.type === 'multiselect') {
            return (
              <TagInput
                key={field.id}
                label={field.label}
                hint={field.helpText}
                tags={Array.isArray(val) ? val : []}
                suggestions={field.options}
                onTagsChange={(next) => updateField(field.key, next)}
              />
            );
          }
          if (field.type === 'textarea') {
            return (
              <Textarea
                key={field.id}
                label={field.label}
                hint={field.helpText}
                value={typeof val === 'string' ? val : ''}
                placeholder={field.placeholder}
                required={field.required}
                onChange={(e) => updateField(field.key, e.target.value)}
              />
            );
          }
          if (field.type === 'number') {
            return (
              <Input
                key={field.id}
                type="number"
                label={field.label}
                hint={field.helpText}
                value={val !== undefined && val !== null ? String(val) : ''}
                placeholder={field.placeholder}
                required={field.required}
                className="tabular-slab"
                onChange={(e) =>
                  updateField(
                    field.key,
                    e.target.value === '' ? '' : Number(e.target.value)
                  )
                }
              />
            );
          }
          return (
            <Input
              key={field.id}
              label={field.label}
              hint={field.helpText}
              value={typeof val === 'string' ? val : ''}
              placeholder={field.placeholder}
              required={field.required}
              onChange={(e) => updateField(field.key, e.target.value)}
            />
          );
        })}
    </div>
  );
}

/* ---------------- 5. Dictionary Print Specimen Preview ---------------- */
export function EntryPrintSpecimen({
  entry,
  project,
  relations,
  scriptFontMap = {},
}: {
  entry: LexiconEntry;
  project: ConlangProject;
  relations?: ResolvedEntryRelation[];
  scriptFontMap?: Record<string, string>;
}) {
  const posList = project.posCategories.filter((p) => entry.posIds.includes(p.id));
  const tags = project.tags.filter((t) => entry.tagIds.includes(t.id));

  return (
    <div className="rounded-md border border-divider bg-surface p-4 space-y-3">
      <div className="border-b border-divider-subtle pb-2.5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="font-display text-xl font-medium text-ink">
            {entry.headword || '（未命名词头）'}
          </span>
          {entry.ipa && (
            <span className="font-phonetic text-sm text-primary-text">/{entry.ipa}/</span>
          )}
          {posList.map((pos) => (
            <span key={pos.id} className="font-slab text-xs text-ink-secondary">
              {pos.abbr}
            </span>
          ))}
        </div>

        {entry.forms.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-secondary">
            {entry.forms.map((wf) => (
              <span key={wf.id} className="inline-flex items-baseline gap-1">
                <span className="text-ink-muted">{wf.label}:</span>
                <span
                  className="font-phonetic text-ink"
                  style={
                    scriptFontMap[wf.writingSystemId]
                      ? { fontFamily: `"${scriptFontMap[wf.writingSystemId]}", var(--font-conlang)` }
                      : undefined
                  }
                >
                  {wf.form || '—'}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>

      <ol className="space-y-2.5 list-none m-0 p-0 text-sm">
        {entry.senses.map((sense, idx) => {
          const overridePos = project.posCategories.find((p) => p.id === sense.posIdOverride);
          return (
            <li key={sense.id} className="space-y-1">
              <div className="flex items-baseline gap-2">
                <span className="tabular-slab text-xs font-semibold text-primary-text shrink-0">
                  {idx + 1}.
                </span>
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    {overridePos && (
                      <span className="font-slab text-xs text-ink-muted">
                        [{overridePos.abbr}]
                      </span>
                    )}
                    {sense.semanticDomain && (
                      <span className="text-xs text-ink-muted">〈{sense.semanticDomain}〉</span>
                    )}
                    <span className="text-ink">
                      {project.glossLanguages
                        .map((lang) => sense.glosses[lang.code])
                        .filter(Boolean)
                        .join(' · ') || '（待补充释义）'}
                    </span>
                  </div>
                  {sense.definitionNotes && (
                    <p className="text-xs text-ink-muted leading-relaxed">{sense.definitionNotes}</p>
                  )}
                  {sense.examples.map((ex) => (
                    <div
                      key={ex.id}
                      className="mt-1 border-l-2 border-primary/70 pl-2.5 text-xs space-y-0.5"
                    >
                      <p className="font-phonetic italic text-ink">{ex.text}</p>
                      {ex.morphemeGloss && (
                        <p className="font-slab text-[11px] text-ink-muted">{ex.morphemeGloss}</p>
                      )}
                      <p className="text-ink-secondary">
                        {Object.values(ex.translations).filter(Boolean).join(' / ')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {(entry.etymologyNote || (relations && relations.length > 0)) && (
        <div className="border-t border-divider-subtle pt-2.5 text-xs text-ink-secondary space-y-1">
          {entry.etymologyNote && (
            <p>
              <span className="font-medium text-ink">词源：</span>
              {entry.etymologyNote}
            </p>
          )}
          {relations && relations.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {relations.map((r) => (
                <span key={r.relation.id} className="text-ink-muted">
                  {r.displayLabel} <span className="font-phonetic text-ink">{r.otherEntry.headword}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1">
          {tags.map((t) => (
            <Badge key={t.id} tone={t.colorTone}>
              #{t.name}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
