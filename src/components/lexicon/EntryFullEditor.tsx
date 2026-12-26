import { ArrowLeft, Check, FileCode2, Save, Star, Trash2 } from 'lucide-react';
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
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import type { ProjectAssetRecord } from '@/repositories/lexicon-repository';
import { applyIpaRules } from '@/services/phonology/ipa-generator';
import { CustomFieldEditor } from './CustomFieldEditor';
import { DictionaryPreviewStrip } from './DictionaryPreviewStrip';
import { EntryImageEditor } from './EntryImageEditor';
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
  projectImages: ProjectAssetRecord[];
  onSave: (entry: LexicalEntry) => Promise<void>;
  onDelete: (entryId: string) => Promise<void>;
  onAddRelation: (relation: Omit<LexicalRelation, 'id' | 'createdAt'>) => Promise<void>;
  onRemoveRelation: (relationId: string) => Promise<void>;
  onCreateTag: (tag: Tag) => Promise<void>;
  onUploadImage: (file: File) => Promise<ProjectAssetRecord>;
  onNavigateEntry: (entry: LexicalEntry) => void;
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  expanded?: boolean;
}

/**
 * 完整词条编辑器：
 * 集成实时辞书预览、IPA 输入器与正则自动生成、词形变体、配图、多义项、
 * 莱比锡逐词对齐例句、构词谱系、语义关联、标签、自定义字段与 extraFields。
 */
export function EntryFullEditor({
  entry,
  isNewDraft = false,
  project,
  allEntries,
  relations,
  projectImages,
  onSave,
  onDelete,
  onAddRelation,
  onRemoveRelation,
  onCreateTag,
  onUploadImage,
  onNavigateEntry,
  onCancel,
  onDirtyChange,
  expanded = false,
}: EntryFullEditorProps) {
  const { messages } = useI18n();
  const [draft, setDraft] = useState<LexicalEntry>(() => structuredClone(entry));
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [ipaNotice, setIpaNotice] = useState<string | null>(null);
  const ipaManuallyEditedRef = useRef(!isNewDraft && Boolean(entry.ipa));
  const headwordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(structuredClone(entry));
    setIsDirty(false);
    setSavedFlag(false);
    setIpaNotice(null);
    ipaManuallyEditedRef.current = !isNewDraft && Boolean(entry.ipa);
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
    <div
      onKeyDown={handleKeyDown}
      className={cn(
        'mx-auto flex w-full flex-col gap-5 p-5 sm:p-7',
        expanded ? 'max-w-5xl' : 'max-w-3xl'
      )}
    >
      <DictionaryPreviewStrip
        entry={draft}
        posCategories={project.posCategories}
        writingSystems={project.writingSystems}
        primaryGlossLang={primaryGlossLang}
        secondaryGlossLang={secondaryGlossLang}
      />

      {/* Core Headword, IPA, Status & POS */}
      <Card variant="outlined" padding="md" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            {onCancel && !isNewDraft ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onCancel}
                leadingIcon={<ArrowLeft className="size-3.5" aria-hidden="true" />}
              >
                {messages.lexicon.backToDetail}
              </Button>
            ) : null}
            <h2 className="m-0 min-w-0 font-headword text-[1.25rem] font-semibold break-all text-ink">
              {draft.headword || messages.lexicon.unnamedEntry}
            </h2>
            <button
              type="button"
              aria-label={
                draft.starred
                  ? messages.lexicon.unstarEntryAria(draft.headword)
                  : messages.lexicon.starEntryAria(draft.headword)
              }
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
            {isDirty ? <Badge variant="warning">{messages.lexicon.unsavedBadge}</Badge> : null}
          </div>

          <SegmentedControl<EntryStatus>
            ariaLabel={messages.lexicon.statusAria}
            value={draft.status}
            onValueChange={(status) => patchDraft((prev) => ({ ...prev, status }))}
            options={[
              { value: 'draft', label: messages.entryStatus.draft },
              { value: 'review', label: messages.entryStatus.review },
              { value: 'complete', label: messages.entryStatus.complete },
            ]}
          />
        </div>

        <div className="flex flex-col gap-4">
          <Field label={messages.lexicon.headwordLabel} required>
            {({ id }) => (
              <Input
                ref={headwordInputRef}
                id={id}
                placeholder={messages.lexicon.headwordPlaceholder}
                className="font-headword text-[0.9375rem]"
                value={draft.headword}
                onChange={(e) => {
                  const nextHeadword = e.target.value;
                  patchDraft((prev) => {
                    if (
                      project.autoGenerateIpa &&
                      project.ipaRules.length > 0 &&
                      !ipaManuallyEditedRef.current
                    ) {
                      const generated = applyIpaRules(nextHeadword, project.ipaRules);
                      return { ...prev, headword: nextHeadword, ipa: generated.ipa };
                    }
                    return { ...prev, headword: nextHeadword };
                  });
                }}
              />
            )}
          </Field>

          <Field label={messages.lexicon.ipaLabel}>
            {({ id }) => (
              <div className="flex flex-col gap-1">
                <IpaInput
                  id={id}
                  value={draft.ipa}
                  quickBar={project.ipaQuickBar}
                  onAutoGenerate={
                    project.ipaRules.length > 0
                      ? () => {
                          const generated = applyIpaRules(draft.headword, project.ipaRules);
                          ipaManuallyEditedRef.current = false;
                          patchDraft((prev) => ({ ...prev, ipa: generated.ipa }));
                          setIpaNotice(
                            generated.ipa ? messages.lexicon.autoIpaApplied : messages.lexicon.autoIpaEmptyHint
                          );
                          setTimeout(() => setIpaNotice(null), 2000);
                        }
                      : undefined
                  }
                  onChange={(ipa) => {
                    ipaManuallyEditedRef.current = Boolean(ipa.trim());
                    setIpaNotice(null);
                    patchDraft((prev) => ({ ...prev, ipa }));
                  }}
                />
                {ipaNotice ? (
                  <span className="text-[0.7188rem] text-[var(--color-primary)]">{ipaNotice}</span>
                ) : null}
              </div>
            )}
          </Field>
        </div>

        <div className="space-y-1.5">
          <span className="block text-[0.8125rem] font-semibold text-ink">
            {messages.lexicon.posLabel}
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
        title={messages.lexicon.wordFormsTitle}
        badge={<Badge variant="mist">{`${draft.forms.length}`}</Badge>}
        defaultOpen={draft.forms.length > 0}
      >
        <WordFormList
          forms={draft.forms}
          writingSystems={project.writingSystems}
          onChange={(forms) => patchDraft((prev) => ({ ...prev, forms }))}
        />
      </CollapsibleSection>

      {/* Entry Images */}
      <CollapsibleSection
        title={messages.lexicon.imagesTitle}
        badge={<Badge variant="mist">{`${draft.images?.length ?? 0}`}</Badge>}
        defaultOpen={(draft.images?.length ?? 0) > 0}
      >
        <EntryImageEditor
          images={draft.images ?? []}
          assets={projectImages}
          onChange={(images) => patchDraft((prev) => ({ ...prev, images }))}
          onUploadFile={onUploadImage}
        />
      </CollapsibleSection>

      {/* Senses & Interlinear Examples */}
      <CollapsibleSection
        title={messages.lexicon.sensesTitle}
        badge={<Badge variant="mist">{`${draft.senses.length}`}</Badge>}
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
        title={messages.lexicon.morphologyTitle}
        badge={<Badge variant="mist">{`${entryRelationsCount}`}</Badge>}
        defaultOpen
      >
        <div className="flex flex-col gap-4">
          <Field label={messages.lexicon.etymologyNoteLabel}>
            {({ id }) => (
              <Textarea
                autoResize
                id={id}
                rows={2}
                value={draft.etymologyNote}
                placeholder={messages.lexicon.etymologyNotePlaceholder}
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
        title={messages.lexicon.tagsAndFieldsTitle}
        badge={<Badge variant="mist">{`${draft.tagIds.length} · ${project.customFields.length}`}</Badge>}
        defaultOpen={false}
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <span className="block text-[0.8125rem] font-semibold text-ink">
              {messages.lexicon.tagsTitle}
            </span>
            <TagEditor
              availableTags={project.tags}
              selectedTagIds={draft.tagIds}
              onChange={(tagIds) => patchDraft((prev) => ({ ...prev, tagIds }))}
              onCreateTag={(tag) => void onCreateTag(tag)}
            />
          </div>

          <div className="space-y-2 border-t border-[var(--line-subtle)] pt-4">
            <span className="block text-[0.8125rem] font-semibold text-ink">
              {messages.lexicon.customFieldsTitle}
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
          title={messages.lexicon.extraFieldsTitle}
          subtitle={messages.lexicon.extraFieldsSubtitle}
          badge={<Badge variant="mist">{`${extraEntries.length}`}</Badge>}
          defaultOpen={false}
        >
          <div className="space-y-2">
            {extraEntries.map(([key, val]) => (
              <div
                key={key}
                className="flex flex-wrap items-start justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3 py-2 text-[0.7813rem]"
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
          {isNewDraft ? messages.lexicon.discardDraft : messages.lexicon.deleteEntry}
        </Button>

        <div className="flex flex-wrap items-center gap-2.5">
          {savedFlag ? (
            <span className="inline-flex items-center gap-1 text-[0.7813rem] font-medium text-[var(--status-success)]">
              <Check className="size-3.5" aria-hidden="true" />
              {messages.lexicon.savedNotice}
            </span>
          ) : null}
          <Button
            type="button"
            variant="filled"
            size="sm"
            title="Ctrl+S"
            disabled={saving || !draft.headword.trim()}
            onClick={() => void handleSave()}
            leadingIcon={<Save className="size-3.5" aria-hidden="true" />}
          >
            {saving ? messages.lexicon.saving : messages.lexicon.save}
          </Button>
        </div>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent
          title={messages.lexicon.deleteConfirmTitle}
          description={messages.lexicon.deleteConfirmDesc(draft.headword)}
          footer={
            <>
              <DialogClose asChild>
                <Button type="button" variant="ghost" size="sm">
                  {messages.lexicon.cancel}
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
              >
                {deleting ? messages.lexicon.deleting : messages.lexicon.deleteConfirmAction}
              </Button>
            </>
          }
        >
          <p className="m-0 text-[0.8125rem] text-ink-secondary">
            {messages.lexicon.deleteConfirmHint}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
