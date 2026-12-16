import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  PlusCircle,
  Save,
  Star,
  Trash2,
} from 'lucide-react';
import { entryRepo, projectRepo } from '@/repositories';
import { useActiveProject, useAppStore } from '@/stores/useAppStore';
import { useToastStore } from '@/stores/useToastStore';
import { cn, createId } from '@/lib/utils';
import type {
  EntryStatus,
  LexiconEntry,
  PosCategory,
  ResolvedEntryRelation,
  TagDefinition,
} from '@/types/lexicon';
import { AppShell } from '@/components/navigation/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Controls';
import { Card, CollapsibleSection, EmptyState } from '@/components/ui/DataDisplay';
import { Input } from '@/components/ui/Input';
import { Dialog, DialogContent, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Overlays';
import { Select } from '@/components/ui/Select';
import {
  IpaInput,
  PosSelector,
  TagSelector,
  WordFormsEditor,
} from '@/components/lexicon/LexicalCoreInputs';
import { SensesEditor } from '@/components/lexicon/SensesEditor';
import {
  CustomFieldsEditor,
  EntryPrintSpecimen,
  EtymologyRelationsEditor,
  RelationsGraphCard,
} from '@/components/lexicon/EntryViewsAndFields';

type DraftEntryState = Omit<LexiconEntry, 'id' | 'createdAt' | 'updatedAt'>;

interface PendingRelation {
  tempId: string;
  targetEntryId: string;
  relationTypeId: string;
  notes?: string;
}

function createEmptyDraft(projectId: string): DraftEntryState {
  return {
    projectId,
    headword: '',
    ipa: '',
    forms: [],
    posIds: [],
    senses: [
      {
        id: createId('sense'),
        order: 0,
        posIdOverride: '',
        semanticDomain: '',
        glosses: {},
        definitionNotes: '',
        examples: [],
      },
    ],
    tagIds: [],
    etymologyNote: '',
    customFieldValues: {},
    status: 'draft',
    starred: false,
  };
}

export function EntryEditorPage() {
  const { entryId } = useParams<{ entryId: string }>();
  const isNew = !entryId;
  const navigate = useNavigate();

  const ready = useAppStore((s) => s.ready);
  const refreshProjects = useAppStore((s) => s.refreshProjects);
  const setActiveProject = useAppStore((s) => s.setActiveProject);
  const scriptFontMap = useAppStore((s) => s.scriptFontMap);
  const activeProject = useActiveProject();
  const pushToast = useToastStore((s) => s.push);

  const [draft, setDraft] = useState<DraftEntryState | null>(null);
  const [candidateEntries, setCandidateEntries] = useState<LexiconEntry[]>([]);
  const [resolvedRelations, setResolvedRelations] = useState<ResolvedEntryRelation[]>([]);
  const [pendingRelations, setPendingRelations] = useState<PendingRelation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [headwordError, setHeadwordError] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState('core');

  const loadEditorData = useCallback(async () => {
    if (!ready || !activeProject) return;
    setLoading(true);
    setHeadwordError('');
    try {
      const candidates = await entryRepo.listEntries(activeProject.id);
      setCandidateEntries(candidates);

      if (isNew) {
        setDraft(createEmptyDraft(activeProject.id));
        setResolvedRelations([]);
        setPendingRelations([]);
        setDirty(false);
      } else {
        const existing = await entryRepo.getEntryById(entryId);
        if (!existing) {
          setDraft(null);
        } else {
          if (existing.projectId !== activeProject.id) {
            await setActiveProject(existing.projectId);
          }
          setDraft({
            projectId: existing.projectId,
            headword: existing.headword,
            ipa: existing.ipa,
            forms: existing.forms,
            posIds: existing.posIds,
            senses: existing.senses,
            tagIds: existing.tagIds,
            etymologyNote: existing.etymologyNote,
            customFieldValues: existing.customFieldValues,
            status: existing.status,
            starred: existing.starred,
          });
          const rels = await entryRepo.listResolvedRelations(existing.id, activeProject);
          setResolvedRelations(rels);
          setPendingRelations([]);
          setDirty(false);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [ready, activeProject, entryId, isNew, setActiveProject]);

  useEffect(() => {
    loadEditorData();
  }, [loadEditorData]);

  // Warn before closing tab if unsaved changes exist
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const updateDraft = (patch: Partial<DraftEntryState>) => {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setDirty(true);
    if (patch.headword !== undefined && patch.headword.trim()) {
      setHeadwordError('');
    }
  };

  const handleSave = useCallback(
    async (createAnother = false) => {
      if (!draft || !activeProject) return;
      if (!draft.headword.trim()) {
        setHeadwordError('请填写主词头');
        pushToast({ variant: 'error', title: '无法保存词条', description: '主词头不能为空。' });
        return;
      }

      setSaving(true);
      try {
        const sanitizedForms = draft.forms.filter((f) => f.form.trim() !== '');
        const sanitizedSenses = draft.senses.map((s, idx) => ({
          ...s,
          order: idx,
          examples: s.examples.filter((ex) => ex.text.trim() !== ''),
        }));

        const payload: DraftEntryState = {
          ...draft,
          headword: draft.headword.trim(),
          ipa: draft.ipa.trim(),
          forms: sanitizedForms,
          senses: sanitizedSenses,
        };

        let savedId = entryId;
        if (isNew) {
          const created = await entryRepo.createEntry(payload);
          savedId = created.id;
          for (const pending of pendingRelations) {
            await entryRepo.addRelation({
              projectId: activeProject.id,
              sourceEntryId: created.id,
              targetEntryId: pending.targetEntryId,
              relationTypeId: pending.relationTypeId,
              notes: pending.notes,
            });
          }
        } else if (entryId) {
          await entryRepo.updateEntry(entryId, payload);
        }

        await refreshProjects();
        setDirty(false);
        pushToast({
          variant: 'success',
          title: isNew ? `已创建词条「${payload.headword}」` : `已保存词条「${payload.headword}」`,
        });

        if (createAnother) {
          setDraft(createEmptyDraft(activeProject.id));
          setResolvedRelations([]);
          setPendingRelations([]);
          navigate('/lexicon/new');
        } else if (isNew && savedId) {
          navigate(`/lexicon/${savedId}`, { replace: true });
        }
      } finally {
        setSaving(false);
      }
    },
    [draft, activeProject, isNew, entryId, pendingRelations, refreshProjects, pushToast, navigate]
  );

  // Ctrl/Cmd + S shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  if (!activeProject) {
    return (
      <AppShell pageTitle="词条编辑器" breadcrumbs={[{ label: '词条编辑器' }]}>
        <EmptyState
          title="尚未选择工作语言项目"
          action={
            <Button asChild>
              <Link to="/projects">前往项目管理</Link>
            </Button>
          }
        />
      </AppShell>
    );
  }

  if (!loading && !draft) {
    return (
      <AppShell
        pageTitle="未找到词条"
        breadcrumbs={[{ label: '词典工作台', to: '/lexicon' }, { label: '未找到词条' }]}
      >
        <EmptyState
          title="找不到该词条记录"
          description="它可能已被删除或属于其他语言项目。"
          action={
            <Button asChild>
              <Link to="/lexicon">返回词典工作台</Link>
            </Button>
          }
        />
      </AppShell>
    );
  }

  const handleCreatePosInline = async (name: string, abbr: string): Promise<PosCategory> => {
    const created: PosCategory = {
      id: createId('pos'),
      name,
      abbr,
      tone: 'sky',
      order: activeProject.posCategories.length,
    };
    await projectRepo.updateProject(activeProject.id, {
      posCategories: [...activeProject.posCategories, created],
    });
    await refreshProjects();
    pushToast({ variant: 'success', title: `已添加新词性「${name} (${abbr})」` });
    return created;
  };

  const handleCreateTagInline = async (name: string): Promise<TagDefinition> => {
    const created: TagDefinition = {
      id: createId('tag'),
      name,
      colorTone: 'mist',
    };
    await projectRepo.updateProject(activeProject.id, {
      tags: [...activeProject.tags, created],
    });
    await refreshProjects();
    pushToast({ variant: 'success', title: `已新增标签 #${name}` });
    return created;
  };

  const handleAddRelation = async (
    targetEntryId: string,
    relationTypeId: string,
    notes?: string
  ) => {
    const targetEntry = candidateEntries.find((e) => e.id === targetEntryId);
    const rt = activeProject.relationTypes.find((r) => r.id === relationTypeId);
    if (!targetEntry) return;

    if (isNew) {
      const tempId = createId('pending_rel');
      setPendingRelations((prev) => [
        ...prev,
        { tempId, targetEntryId, relationTypeId, notes },
      ]);
      setResolvedRelations((prev) => [
        ...prev,
        {
          relation: {
            id: tempId,
            projectId: activeProject.id,
            sourceEntryId: 'pending',
            targetEntryId,
            relationTypeId,
            notes,
            createdAt: new Date().toISOString(),
          },
          relationType: rt,
          direction: 'outgoing',
          displayLabel: rt?.name ?? '关联',
          otherEntry: targetEntry,
        },
      ]);
      setDirty(true);
    } else if (entryId) {
      await entryRepo.addRelation({
        projectId: activeProject.id,
        sourceEntryId: entryId,
        targetEntryId,
        relationTypeId,
        notes,
      });
      const rels = await entryRepo.listResolvedRelations(entryId, activeProject);
      setResolvedRelations(rels);
      await refreshProjects();
      pushToast({ variant: 'success', title: `已关联词条「${targetEntry.headword}」` });
    }
  };

  const handleRemoveRelation = async (relationId: string) => {
    if (isNew) {
      setPendingRelations((prev) => prev.filter((p) => p.tempId !== relationId));
      setResolvedRelations((prev) => prev.filter((r) => r.relation.id !== relationId));
      setDirty(true);
    } else if (entryId) {
      await entryRepo.removeRelation(relationId);
      const rels = await entryRepo.listResolvedRelations(entryId, activeProject);
      setResolvedRelations(rels);
      await refreshProjects();
    }
  };

  const handleDuplicateEntry = async () => {
    if (!draft) return;
    const copied = await entryRepo.createEntry({
      ...draft,
      headword: `${draft.headword} (副本)`,
      status: 'draft',
    });
    await refreshProjects();
    pushToast({ variant: 'success', title: '已复制为新词条' });
    navigate(`/lexicon/${copied.id}`);
  };

  const handleDeleteEntry = async () => {
    if (!entryId) return;
    await entryRepo.deleteEntry(entryId);
    await refreshProjects();
    setDeleteDialogOpen(false);
    pushToast({ variant: 'info', title: '词条已删除' });
    navigate('/lexicon');
  };

  if (!draft) return null;

  const previewModel: LexiconEntry = {
    ...draft,
    id: entryId ?? 'draft_preview',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const corePanels = (
    <div className="space-y-5">
      {/* Group A: Word Forms, Scripts & Phonology */}
      <Card className="p-5 space-y-5">
        <div className="border-l-[2.5px] border-primary pl-3">
          <h2 className="font-display text-base font-medium text-ink">
            A · 词形、文字系统与音韵
          </h2>
          <p className="text-xs text-ink-muted">
            主词头用于字典索引与排序，支持完整 Unicode 字符及自定义文字系统写法。
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="主词头 (Headword)"
            required
            value={draft.headword}
            onChange={(e) => updateDraft({ headword: e.target.value })}
            placeholder="例如：myosótë 或 *luH-"
            error={headwordError}
            className="font-display text-lg"
          />
          <IpaInput
            value={draft.ipa}
            quickBar={activeProject.ipaQuickBar}
            onChange={(ipa) => updateDraft({ ipa })}
          />
        </div>

        <PosSelector
          selectedIds={draft.posIds}
          categories={activeProject.posCategories}
          onChange={(posIds) => updateDraft({ posIds })}
          onCreateCategory={handleCreatePosInline}
        />

        <div className="border-t border-divider-subtle pt-4">
          <WordFormsEditor
            forms={draft.forms}
            writingSystems={activeProject.writingSystems}
            scriptFontMap={scriptFontMap}
            onChange={(forms) => updateDraft({ forms })}
          />
        </div>
      </Card>

      {/* Group B: Senses, Glosses & Examples */}
      <Card className="p-5">
        <div className="border-l-[2.5px] border-primary pl-3 mb-4">
          <h2 className="font-display text-base font-medium text-ink">
            B · 词义、多语言释义与例句
          </h2>
          <p className="text-xs text-ink-muted">
            逐项编纂语义分支、语素拆解（Interlinear Gloss）与多语译文。
          </p>
        </div>
        <SensesEditor
          senses={draft.senses}
          glossLanguages={activeProject.glossLanguages}
          posCategories={activeProject.posCategories}
          onChange={(senses) => updateDraft({ senses })}
        />
      </Card>
    </div>
  );

  const structuredSidePanels = (
    <div className="space-y-4">
      <CollapsibleSection
        title="C · 词根、构词与关联网络"
        badge={resolvedRelations.length}
        defaultOpen
      >
        <div className="space-y-4">
          <RelationsGraphCard headword={draft.headword} relations={resolvedRelations} />
          <EtymologyRelationsEditor
            currentEntryId={entryId}
            etymologyNote={draft.etymologyNote}
            onEtymologyNoteChange={(etymologyNote) => updateDraft({ etymologyNote })}
            relations={resolvedRelations}
            relationTypes={activeProject.relationTypes}
            candidateEntries={candidateEntries}
            onAddRelation={handleAddRelation}
            onRemoveRelation={handleRemoveRelation}
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="D · 编纂状态与标签分类"
        badge={draft.tagIds.length}
        defaultOpen
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="词条编纂状态"
              value={draft.status}
              onValueChange={(v) => updateDraft({ status: v as EntryStatus })}
              options={[
                { value: 'draft', label: '草稿 (Draft)' },
                { value: 'review', label: '待校订 (Review)' },
                { value: 'complete', label: '已完备 (Complete)' },
              ]}
            />
            <div className="flex items-end pb-1">
              <Switch
                label="星标重点词条"
                checked={draft.starred}
                onCheckedChange={(starred) => updateDraft({ starred })}
              />
            </div>
          </div>

          <div className="border-t border-divider-subtle pt-3">
            <span className="text-xs font-medium text-ink-secondary block mb-2">项目标签</span>
            <TagSelector
              selectedTagIds={draft.tagIds}
              tags={activeProject.tags}
              onChange={(tagIds) => updateDraft({ tagIds })}
              onCreateTag={handleCreateTagInline}
            />
          </div>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="E · 项目自定义字段"
        badge={activeProject.customFields.length}
        defaultOpen={activeProject.customFields.length > 0}
      >
        <CustomFieldsEditor
          definitions={activeProject.customFields}
          values={draft.customFieldValues}
          onChange={(customFieldValues) => updateDraft({ customFieldValues })}
        />
      </CollapsibleSection>

      <CollapsibleSection title="F · 词典印刷标本实时预览" defaultOpen>
        <EntryPrintSpecimen
          entry={previewModel}
          project={activeProject}
          relations={resolvedRelations}
          scriptFontMap={scriptFontMap}
        />
      </CollapsibleSection>
    </div>
  );

  return (
    <AppShell
      pageTitle={isNew ? '新建词条' : `编辑：${draft.headword || '词条'}`}
      breadcrumbs={[
        { label: '首页概览', to: '/' },
        { label: activeProject.name, to: '/lexicon' },
        { label: isNew ? '新建词条' : draft.headword || '编辑词条' },
      ]}
    >
      <div className="space-y-5">
        {/* Sticky Editor Toolbar */}
        <div className="rounded-lg border border-divider bg-surface p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button asChild size="icon" variant="ghost" aria-label="返回词典列表">
              <Link to="/lexicon">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-2">
                <h1 className="font-display text-lg sm:text-xl font-medium text-ink truncate">
                  {draft.headword || (isNew ? '新建词条' : '未命名词条')}
                </h1>
                {draft.ipa && (
                  <span className="font-phonetic text-sm text-primary-text">
                    /{draft.ipa}/
                  </span>
                )}
                {dirty && <Badge tone="amber">未保存修改</Badge>}
              </div>
              <p className="text-[11px] text-ink-muted">
                所属语言：{activeProject.name} · 支持 Ctrl/Cmd + S 快捷保存
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isNew && (
              <>
                <button
                  type="button"
                  onClick={() => updateDraft({ starred: !draft.starred })}
                  aria-label="切换星标"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-divider bg-surface hover:bg-state-hover"
                >
                  <Star
                    className={cn('h-4 w-4', draft.starred ? 'fill-warning text-warning' : 'text-ink-muted')}
                    aria-hidden="true"
                  />
                </button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDuplicateEntry}
                  leftIcon={<Copy className="h-3.5 w-3.5" />}
                >
                  复制
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setDeleteDialogOpen(true)}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                >
                  删除
                </Button>
              </>
            )}

            <Button
              size="sm"
              variant="tonal"
              loading={saving}
              onClick={() => handleSave(true)}
              leftIcon={<PlusCircle className="h-3.5 w-3.5" />}
            >
              保存并新建
            </Button>
            <Button
              size="sm"
              loading={saving}
              onClick={() => handleSave(false)}
              leftIcon={<Save className="h-3.5 w-3.5" />}
            >
              保存词条
            </Button>
          </div>
        </div>

        {/* Mobile/Tablet Tabbed Layout (Prevents endless single-column stacking) */}
        <div className="lg:hidden">
          <Tabs value={mobileTab} onValueChange={setMobileTab}>
            <TabsList>
              <TabsTrigger value="core">词形与释义</TabsTrigger>
              <TabsTrigger value="relations">词源·字段·预览</TabsTrigger>
            </TabsList>
            <TabsContent value="core">{corePanels}</TabsContent>
            <TabsContent value="relations">{structuredSidePanels}</TabsContent>
          </Tabs>
        </div>

        {/* Desktop Two-Column Split Layout */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          <div className="lg:col-span-7">{corePanels}</div>
          <div className="lg:col-span-5">{structuredSidePanels}</div>
        </div>
      </div>

      {/* Delete Confirm Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent
          title="确认删除词条"
          description="删除后该词条及其关联的词根/派生记录将被移除。"
        >
          <div className="space-y-4">
            <p className="text-sm text-ink-secondary">
              确定要永久删除词条 <strong className="text-ink">{draft.headword}</strong> 吗？
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-divider-subtle">
              <Button variant="ghost" onClick={() => setDeleteDialogOpen(false)}>
                取消
              </Button>
              <Button variant="danger" onClick={handleDeleteEntry}>
                确认删除
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
