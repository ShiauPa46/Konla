import { Check, FileCode2, Save, Star, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import type { EntryStatus, LexicalEntry, LexicalRelation, Project, Tag } from '@/domain/types';
import { zhCN } from '@/i18n/zh-CN';
import { cn } from '@/lib/cn';
import { CustomFieldEditor } from './CustomFieldEditor';
import { DictionaryPreviewStrip } from './DictionaryPreviewStrip';
import { IpaInput } from './IpaInput';
import { LexicalRelationList } from './LexicalRelationList';
import { MorphologyRelationPanel } from './MorphologyRelationPanel';
import { PosSelector } from './PosSelector';
import { SenseEditor } from './SenseEditor';
import { TagEditor } from './TagEditor';
import { WordFormList } from './WordFormList';

export interface EntryFullEditorProps {
  entry: LexicalEntry;
  isNewDraft?: boolean;
  project: Project;
  allEntries: LexicalEntry[];
  relations: LexicalRelation[];
  onSave: (entry: LexicalEntry) => Promise<void>;
  onDelete: (entryId: string) => Promise<void>;
  onAddRelation: (relation: Omit<LexicalRelation, 'id' | 'createdAt'>) => Promise<void>;
  onRemoveRelation: (relationId: string) => Promise<void>;
  onCreateTag: (tag: Tag) => Promise<void>;
  onNavigateEntry: (entry: LexicalEntry) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

/**
 * 完整词条编辑器（Phase 3）：
 * 将阶段一打磨的全套语言学专用组件（实时辞书预览、IPA 输入器、词形变体、多义项、
 * 莱比锡逐词对齐例句、构词谱系、语义关联、标签、自定义字段与 extraFields）接入持久化仓储。
 */
export function EntryFullEditor({
  entry,
  isNewDraft = false,
  project,
  allEntries,
  relations,
  onSave,
  onDelete,
  onAddRelation,
  onRemoveRelation,
  onCreateTag,
  onNavigateEntry,
  onDirtyChange,
}: EntryFullEditorProps) {
  const [draft, setDraft] = useState<LexicalEntry>(() => structuredClone(entry));
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const headwordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(structuredClone(entry));
    setIsDirty(false);
    setSavedFlag(false);
    if (isNewDraft) {
      queueMicrotask(() => {
        headwordInputRef.current?.focus();
      });
    }
  }, [entry.id, entry.updatedAt, isNewDraft]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const patchDraft = (updater: (prev: LexicalEntry) => LexicalEntry) => {
    setDraft((prev) => updater(prev));
    setIsDirty(true);
    setSavedFlag(false);
  };

  const handleSave = async () => {
    if (!draft.headword.trim()) return;
    setSaving(true);
    try {
      await onSave(draft);
      setIsDirty(false);
      setSavedFlag(true);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(draft.id);
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (!saving && draft.headword.trim()) {
        void handleSave();
      }
    }
  };

  const primaryGlossLang =
    project.glossLanguages.find((l) => l.isPrimary)?.code ??
    project.glossLanguages[0]?.code ??
    'zh-CN';
  const secondaryGlossLang =
    project.glossLanguages.find((l) => l.code !== primaryGlossLang)?.code ?? 'en';

  const entryRelationsCount = relations.filter(
    (rel) => rel.sourceEntryId === draft.id || rel.targetEntryId === draft.id
  ).length;
  const extraEntries = draft.extraFields ? Object.entries(draft.extraFields) : [];

  return (
    <div onKeyDown={handleKeyDown} className="mx-auto w-full max-w-3xl space-y-5 p-5 sm:p-7">
      <DictionaryPreviewStrip
        entry={draft}
        posCategories={project.posCategories}
        writingSystems={project.writingSystems}
        primaryGlossLang={primaryGlossLang}
        secondaryGlossLang={secondaryGlossLang}
      />

      {/* Core Headword, IPA, Status & POS */}
      <Card variant="outlined" padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <h2 className="m-0 min-w-0 font-headword text-[20px] font-semibold break-all text-ink">
              {draft.headword || '未命名词条'}
            </h2>
            <button
              type="button"
              aria-label={draft.starred ? '取消星标' : '设为星标'}
              onClick={() => patchDraft((prev) => ({ ...prev, starred: !prev.starred }))}
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-ink-muted hover:bg-[var(--state-hover-bg)] hover:text-[var(--tone-amber-fg)]"
            >
              <Star
                className={cn(
                  'size-4',
                  draft.starred && 'fill-current text-[var(--tone-amber-fg)]'
                )}
                aria-hidden="true"
              />
            </button>
            {isDirty ? <Badge variant="warning">未保存修改</Badge> : null}
          </div>

          <SegmentedControl<EntryStatus>
            ariaLabel="词条状态"
            value={draft.status}
            onValueChange={(status) => patchDraft((prev) => ({ ...prev, status }))}
            options={[
              { value: 'draft', label: '草稿' },
              { value: 'review', label: '待校订' },
              { value: 'complete', label: '已完稿' },
            ]}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="词头" required>
            {({ id }) => (
              <Input
                ref={headwordInputRef}
                id={id}
                placeholder="输入词头…"
                className="font-headword text-[15px]"
                value={draft.headword}
                onChange={(e) =>
                  patchDraft((prev) => ({ ...prev, headword: e.target.value }))
                }
              />
            )}
          </Field>

          <Field label="IPA 音标">
            {({ id }) => (
              <IpaInput
                id={id}
                value={draft.ipa}
                quickBar={project.ipaQuickBar}
                onChange={(ipa) => patchDraft((prev) => ({ ...prev, ipa }))}
              />
            )}
          </Field>
        </div>

        <div className="space-y-1.5">
          <span className="block text-[13px] font-semibold text-ink">
            {zhCN.lexicon.posLabel}
          </span>
          <PosSelector
            categories={project.posCategories}
            selectedIds={draft.posIds}
            onChange={(posIds) => patchDraft((prev) => ({ ...prev, posIds }))}
          />
        </div>
      </Card>

      {/* Word Forms & Writing Systems */}
      <CollapsibleSection
        title={zhCN.lexicon.wordFormsTitle}
        badge={<Badge variant="mist">{`${draft.forms.length} 词形`}</Badge>}
        defaultOpen={draft.forms.length > 0}
      >
        <WordFormList
          forms={draft.forms}
          writingSystems={project.writingSystems}
          onChange={(forms) => patchDraft((prev) => ({ ...prev, forms }))}
        />
      </CollapsibleSection>

      {/* Senses & Interlinear Examples */}
      <CollapsibleSection
        title={zhCN.lexicon.sensesTitle}
        badge={<Badge variant="mist">{`${draft.senses.length} 义项`}</Badge>}
        defaultOpen
      >
        <SenseEditor
          senses={draft.senses}
          glossLanguages={project.glossLanguages}
          onChange={(senses) => patchDraft((prev) => ({ ...prev, senses }))}
        />
      </CollapsibleSection>

      {/* Etymology, Morphology Tree & Semantic Relations */}
      <CollapsibleSection
        title={zhCN.lexicon.morphologyTitle}
        badge={<Badge variant="mist">{`${entryRelationsCount} 关联`}</Badge>}
        defaultOpen
      >
        <div className="space-y-4">
          <Field label="词源与构词笔记">
            {({ id }) => (
              <Textarea
                id={id}
                rows={2}
                value={draft.etymologyNote}
                placeholder="记录原始词根推导、音变规律或跨语同源附注…"
                onChange={(e) =>
                  patchDraft((prev) => ({ ...prev, etymologyNote: e.target.value }))
                }
              />
            )}
          </Field>

          <MorphologyRelationPanel
            currentEntry={draft}
            allEntries={allEntries}
            relations={relations}
            relationTypes={project.relationTypes}
            onNavigateEntry={onNavigateEntry}
          />

          <LexicalRelationList
            currentEntry={draft}
            allEntries={allEntries}
            relations={relations}
            relationTypes={project.relationTypes}
            onAddRelation={(rel) => void onAddRelation(rel)}
            onRemoveRelation={(relId) => void onRemoveRelation(relId)}
            onNavigateEntry={onNavigateEntry}
          />
        </div>
      </CollapsibleSection>

      {/* Tags & Project Custom Fields */}
      <CollapsibleSection
        title="标签与自定义字段"
        badge={<Badge variant="mist">{`${draft.tagIds.length} 标签 · ${project.customFields.length} 字段`}</Badge>}
        defaultOpen={false}
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <span className="block text-[13px] font-semibold text-ink">
              {zhCN.lexicon.tagsTitle}
            </span>
            <TagEditor
              availableTags={project.tags}
              selectedTagIds={draft.tagIds}
              onChange={(tagIds) => patchDraft((prev) => ({ ...prev, tagIds }))}
              onCreateTag={(tag) => void onCreateTag(tag)}
            />
          </div>

          <div className="space-y-2 border-t border-[var(--line-subtle)] pt-4">
            <span className="block text-[13px] font-semibold text-ink">
              {zhCN.lexicon.customFieldsTitle}
            </span>
            <CustomFieldEditor
              definitions={project.customFields}
              values={draft.customFieldValues}
              onChange={(customFieldValues) =>
                patchDraft((prev) => ({ ...prev, customFieldValues }))
              }
            />
          </div>
        </div>
      </CollapsibleSection>

      {/* Unknown External Fields Preservation */}
      {extraEntries.length > 0 ? (
        <CollapsibleSection
          title="附加导入字段"
          subtitle="导入时未匹配到标准栏位的附加内容，导出时原样保留。"
          badge={<Badge variant="mist">{`${extraEntries.length} 项`}</Badge>}
          defaultOpen={false}
        >
          <div className="space-y-2">
            {extraEntries.map(([key, val]) => (
              <div
                key={key}
                className="flex flex-wrap items-start justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3 py-2 text-[12.5px]"
              >
                <span className="inline-flex items-center gap-1.5 font-mono font-medium text-ink">
                  <FileCode2 className="size-3.5 text-ink-muted" aria-hidden="true" />
                  {key}
                </span>
                <span className="font-mono text-ink-secondary">
                  {typeof val === 'string' ? val : JSON.stringify(val)}
                </span>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      ) : null}

      {/* Sticky Footer Action Bar */}
      <Card
        variant="outlined"
        padding="sm"
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            if (isNewDraft) {
              void onDelete(draft.id);
            } else {
              setDeleteDialogOpen(true);
            }
          }}
          leadingIcon={
            <Trash2
              className={cn('size-3.5', isNewDraft ? 'text-ink-muted' : 'text-[var(--status-error)]')}
              aria-hidden="true"
            />
          }
        >
          {isNewDraft ? '放弃新建' : '删除词条'}
        </Button>

        <div className="flex flex-wrap items-center gap-2.5">
          {savedFlag ? (
            <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--status-success)]">
              <Check className="size-3.5" aria-hidden="true" />
              已保存
            </span>
          ) : null}
          <Button
            type="button"
            variant="filled"
            size="sm"
            title="保存 (Ctrl+S)"
            disabled={saving || !draft.headword.trim()}
            onClick={() => void handleSave()}
            leadingIcon={<Save className="size-3.5" aria-hidden="true" />}
          >
            {saving ? '保存中…' : '保存'}
          </Button>
        </div>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent
          title="确认删除词条"
          description={`即将永久删除词条「${draft.headword}」及其关联的构词/语义关系，此操作不可撤销。`}
          footer={
            <>
              <DialogClose asChild>
                <Button type="button" variant="ghost" size="sm">
                  取消
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
              >
                {deleting ? '删除中…' : '确认删除'}
              </Button>
            </>
          }
        >
          <p className="m-0 text-[13px] text-ink-secondary">
            删除后词表索引与相关派生谱系将自动更新。
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
