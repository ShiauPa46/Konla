import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  FileUp,
  GitBranch,
  Globe,
  Keyboard,
  Languages,
  Layers,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag as TagIcon,
  Trash2,
  Type,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { IpaChartPad } from '@/components/lexicon/IpaChartPad';
import { IpaText } from '@/components/lexicon/IpaText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { Select } from '@/components/ui/Select';
import { EmptyState } from '@/components/ui/StatusFeedback';
import { Switch } from '@/components/ui/Switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import { CreateProjectDialog } from '@/components/workspace/CreateProjectDialog';
import { getIsoLanguageLabel, searchIsoLanguages } from '@/data/iso-languages';
import {
  buildPosCategoriesFromTemplate,
  POS_TEMPLATES,
  type PosTemplateId,
} from '@/data/pos-templates';
import { createId } from '@/domain/project-factory';
import type {
  CustomFieldDefinition,
  CustomFieldType,
  GlossLanguage,
  IpaRule,
  LinguisticTone,
  PosCategory,
  Project,
  RelationType,
  Tag,
  WritingDirection,
  WritingSystem,
} from '@/domain/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { isCapacitorNative } from '@/platform';
import { sanitizeFontFamilyName } from '@/lib/custom-font-loader';
import { saveOrShareExportFile } from '@/platform';
import {
  applyIpaRules,
  suggestIpaRulesFromPhonology,
  validateIpaRule,
} from '@/services/phonology/ipa-generator';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function ProjectSettingsShellPage() {
  const { locale, messages } = useI18n();
  const {
    projects,
    activeProjectId,
    activeProjectFonts,
    entries,
    updateProject,
    saveEntry,
    loadExampleWorkspace,
    exportWorkspaceData,
    registerProjectCustomFont,
    removeProjectCustomFont,
  } = useWorkspaceStore();

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [draft, setDraft] = useState<Project | null>(null);
  const [ipaQuickText, setIpaQuickText] = useState('');
  const [ipaPadOpen, setIpaPadOpen] = useState(false);
  const [ipaTestInput, setIpaTestInput] = useState('myosótë');
  const [batchIpaNotice, setBatchIpaNotice] = useState<string | null>(null);
  const [batchRunning, setBatchRunning] = useState(false);
  const [isoPickerOpen, setIsoPickerOpen] = useState(false);
  const [isoSearch, setIsoSearch] = useState('');
  const [posTemplateOpen, setPosTemplateOpen] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [saving, setSaving] = useState(false);

  const [customFontFamilyInput, setCustomFontFamilyInput] = useState('');
  const [uploadingFont, setUploadingFont] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const toneOptions: Array<{ value: LinguisticTone; label: string }> = [
    { value: 'sky', label: messages.lexicon.toneSky },
    { value: 'mist', label: messages.lexicon.toneMist },
    { value: 'sage', label: messages.lexicon.toneSage },
    { value: 'amber', label: messages.lexicon.toneAmber },
    { value: 'ink', label: messages.lexicon.toneInk },
  ];

  const customFieldTypeOptions: Array<{ value: CustomFieldType; label: string }> = [
    { value: 'text', label: messages.projectSettings.cfTypeText },
    { value: 'select', label: messages.projectSettings.cfTypeSelect },
    { value: 'boolean', label: messages.projectSettings.cfTypeBoolean },
    { value: 'number', label: messages.projectSettings.cfTypeNumber },
  ];

  const parsedQuickSymbols = useMemo(
    () =>
      ipaQuickText
        .split(/[\s,，]+/)
        .map((item) => item.trim())
        .filter(Boolean),
    [ipaQuickText]
  );

  const isoResults = useMemo(
    () => searchIsoLanguages(isoSearch, locale, 80),
    [isoSearch, locale]
  );

  const ipaTestResult = useMemo(
    () => applyIpaRules(ipaTestInput, draft?.ipaRules ?? []),
    [draft?.ipaRules, ipaTestInput]
  );

  const toggleQuickIpaSymbol = (symbol: string) => {
    const exists = parsedQuickSymbols.includes(symbol);
    const next = exists
      ? parsedQuickSymbols.filter((s) => s !== symbol)
      : [...parsedQuickSymbols, symbol];
    setIpaQuickText(next.join(' '));
    setSavedFlag(false);
  };

  const addIsoGlossLanguage = (code: string) => {
    patchDraft((prev) => {
      if (prev.glossLanguages.some((item) => item.code.toLowerCase() === code.toLowerCase())) {
        return prev;
      }
      const next: GlossLanguage = {
        code,
        label: getIsoLanguageLabel(code, locale),
        isPrimary: prev.glossLanguages.length === 0,
      };
      return { ...prev, glossLanguages: [...prev.glossLanguages, next] };
    });
    setIsoPickerOpen(false);
    setIsoSearch('');
  };

  useEffect(() => {
    if (!activeProject) {
      setDraft(null);
      return;
    }
    setDraft(structuredClone(activeProject));
    setIpaQuickText(activeProject.ipaQuickBar.join(' '));
    setSavedFlag(false);
    setBatchIpaNotice(null);
  }, [activeProject]);

  const persistProject = async (nextProject: Project) => {
    setSaving(true);
    try {
      await updateProject(nextProject);
      setSavedFlag(true);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!draft || !draft.name.trim() || !draft.code.trim()) return;
    const ipaQuickBar = ipaQuickText
      .split(/[\s,，]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    await persistProject({
      ...draft,
      name: draft.name.trim(),
      autonym: draft.autonym?.trim() || undefined,
      code: draft.code.trim().toUpperCase(),
      description: draft.description.trim(),
      phonologySummary: draft.phonologySummary.trim(),
      ipaQuickBar,
    });
  };

  const handleFontFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeProject) return;
    setUploadingFont(true);
    try {
      await registerProjectCustomFont(
        activeProject.id,
        file,
        customFontFamilyInput.trim() || undefined
      );
      setCustomFontFamilyInput('');
    } finally {
      setUploadingFont(false);
      e.target.value = '';
    }
  };

  const handleToggleHeadwordFont = async (fontFamily: string) => {
    if (!draft || !activeProject) return;
    const primaryIdx = Math.max(
      0,
      draft.writingSystems.findIndex((ws) => ws.isPrimary)
    );
    const currentWs = draft.writingSystems[primaryIdx];
    if (!currentWs) return;
    const isBound = currentWs.fontFamily === fontFamily;
    const nextProject: Project = {
      ...draft,
      writingSystems: draft.writingSystems.map((ws, idx) =>
        idx === primaryIdx ? { ...ws, fontFamily: isBound ? undefined : fontFamily } : ws
      ),
    };
    setDraft(nextProject);
    await persistProject(nextProject);
  };

  const handleExportZip = async () => {
    if (!activeProject) return;
    const result = await exportWorkspaceData('zip', activeProject.id);
    await saveOrShareExportFile(result.blob, result.filename, result.mimeType);
  };

  const patchDraft = (updater: (prev: Project) => Project) => {
    setDraft((prev) => (prev ? updater(prev) : prev));
    setSavedFlag(false);
  };

  const addIpaRule = () => {
    patchDraft((prev) => {
      const next: IpaRule = {
        id: createId('iparule'),
        pattern: '',
        replacement: '',
        flags: 'g',
        note: '',
        enabled: true,
      };
      return { ...prev, ipaRules: [...prev.ipaRules, next] };
    });
  };

  const handleSuggestIpaRules = () => {
    if (!draft) return;
    const suggested = suggestIpaRulesFromPhonology(draft.phonologySummary);
    patchDraft((prev) => {
      const existing = new Set(prev.ipaRules.map((r) => `${r.pattern}=>${r.replacement}`));
      const additions = suggested.filter((r) => !existing.has(`${r.pattern}=>${r.replacement}`));
      return { ...prev, ipaRules: [...prev.ipaRules, ...additions] };
    });
  };

  const moveIpaRule = (idx: number, delta: -1 | 1) => {
    patchDraft((prev) => {
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= prev.ipaRules.length) return prev;
      const copy = [...prev.ipaRules];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item!);
      return { ...prev, ipaRules: copy };
    });
  };

  const handleBatchGenerateIpa = async () => {
    if (!draft || !activeProject) return;
    setBatchRunning(true);
    setBatchIpaNotice(null);
    let updatedCount = 0;
    try {
      for (const entry of entries) {
        if (entry.ipa.trim()) continue;
        const result = applyIpaRules(entry.headword, draft.ipaRules);
        if (result.ipa) {
          await saveEntry({ ...entry, ipa: result.ipa });
          updatedCount += 1;
        }
      }
      setBatchIpaNotice(messages.projectSettings.batchGenerateDone(updatedCount));
    } finally {
      setBatchRunning(false);
    }
  };

  const addWritingSystem = () => {
    patchDraft((prev) => {
      const next: WritingSystem = {
        id: createId('ws'),
        name: messages.projectSettings.writingSystemsTitle,
        code: 'Zyyy',
        direction: 'ltr',
        isPrimary: prev.writingSystems.length === 0,
      };
      return { ...prev, writingSystems: [...prev.writingSystems, next] };
    });
  };

  const addGlossLanguage = () => {
    patchDraft((prev) => {
      const next: GlossLanguage = {
        code: `lang${prev.glossLanguages.length + 1}`,
        label: messages.projectSettings.glossLanguagesTitle,
        isPrimary: prev.glossLanguages.length === 0,
      };
      return { ...prev, glossLanguages: [...prev.glossLanguages, next] };
    });
  };

  const addPosCategory = () => {
    patchDraft((prev) => {
      const next: PosCategory = {
        id: createId('pos'),
        name: messages.projectSettings.posTitle,
        abbr: 'part.',
        tone: 'mist',
        order: prev.posCategories.length,
      };
      return { ...prev, posCategories: [...prev.posCategories, next] };
    });
  };

  const applyPosTemplate = (templateId: PosTemplateId, mode: 'append' | 'replace') => {
    const incoming = buildPosCategoriesFromTemplate(templateId, locale);
    patchDraft((prev) => {
      if (mode === 'replace') {
        return { ...prev, posCategories: incoming };
      }
      const existingAbbrs = new Set(prev.posCategories.map((p) => p.abbr.trim().toLowerCase()));
      const additions = incoming
        .filter((item) => !existingAbbrs.has(item.abbr.trim().toLowerCase()))
        .map((item, offset) => ({
          ...item,
          id: createId('pos'),
          order: prev.posCategories.length + offset,
        }));
      if (additions.length === 0) return prev;
      return { ...prev, posCategories: [...prev.posCategories, ...additions] };
    });
    setPosTemplateOpen(false);
  };

  const addRelationType = () => {
    patchDraft((prev) => {
      const next: RelationType = {
        id: createId('reltype'),
        name: messages.projectSettings.relationTypesTitle,
        inverseName: messages.projectSettings.relationTypesTitle,
        isSymmetric: true,
        order: prev.relationTypes.length,
      };
      return { ...prev, relationTypes: [...prev.relationTypes, next] };
    });
  };

  const addTag = () => {
    patchDraft((prev) => {
      const next: Tag = {
        id: createId('tag'),
        name: `${messages.lexicon.tagsTitle} ${prev.tags.length + 1}`,
        colorTone: 'sky',
      };
      return { ...prev, tags: [...prev.tags, next] };
    });
  };

  const addCustomField = () => {
    patchDraft((prev) => {
      const idx = prev.customFields.length + 1;
      const next: CustomFieldDefinition = {
        id: createId('cf'),
        key: `field_${idx}`,
        label: `${messages.projectSettings.customFieldsTitle} ${idx}`,
        type: 'text',
        options: [],
        placeholder: '',
        required: false,
        order: prev.customFields.length,
      };
      return { ...prev, customFields: [...prev.customFields, next] };
    });
  };

  const primaryWsFont =
    draft?.writingSystems.find((ws) => ws.isPrimary)?.fontFamily ??
    draft?.writingSystems[0]?.fontFamily ??
    undefined;

  const fontSelectOptions = [
    { value: '__default__', label: messages.projectSettings.wsFontDefault },
    ...activeProjectFonts.map((f) => {
      const fam = f.fontFamily ?? f.name.replace(/\.[^.]+$/, '');
      return { value: fam, label: fam };
    }),
  ];

  return (
    <div className="konla-page-enter flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="m-0 flex items-center gap-2.5 font-serif text-[1.625rem] font-bold tracking-tight text-ink sm:text-[1.875rem]">
            <SlidersHorizontal className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{messages.projectSettings.title}</span>
          </h1>

          {draft ? (
            <div className="flex flex-wrap items-center gap-2">
              {savedFlag ? (
                <span className="inline-flex items-center gap-1 text-[0.7813rem] font-medium text-[var(--status-success)]">
                  <Check className="size-3.5" aria-hidden="true" />
                  {messages.projectSettings.savedNotice}
                </span>
              ) : null}
              <Button
                type="button"
                variant="outlined"
                size="sm"
                onClick={() => void handleExportZip()}
                leadingIcon={<Archive className="size-3.5" aria-hidden="true" />}
              >
                {messages.projectSettings.exportPackage}
              </Button>
              <Button
                type="button"
                variant="filled"
                size="sm"
                disabled={saving || !draft.name.trim() || !draft.code.trim()}
                onClick={() => void handleSaveDraft()}
              >
                {saving ? messages.projectSettings.saving : messages.projectSettings.saveSettings}
              </Button>
            </div>
          ) : null}
        </div>

        {!draft || !activeProject ? (
          <EmptyState
            title={messages.projectSettings.emptyTitle}
            description={messages.projectSettings.emptyDesc}
            primaryAction={
              <Button
                variant="filled"
                size="md"
                onClick={() => void loadExampleWorkspace()}
                leadingIcon={<Sparkles className="size-4" aria-hidden="true" />}
              >
                {messages.workspace.loadExampleButton}
              </Button>
            }
            secondaryAction={
              <Button
                variant="outlined"
                size="md"
                onClick={() => setCreateOpen(true)}
                leadingIcon={<Plus className="size-4" aria-hidden="true" />}
              >
                {messages.workspace.createBlankProject}
              </Button>
            }
          />
        ) : (
          <Tabs defaultValue="general" className="flex flex-col gap-4">
            <TabsList className="w-full sm:w-fit">
              <TabsTrigger value="general">{messages.projectSettings.tabGeneral}</TabsTrigger>
              <TabsTrigger value="scripts">
                {messages.projectSettings.tabScripts(
                  draft.writingSystems.length + draft.glossLanguages.length
                )}
              </TabsTrigger>
              <TabsTrigger value="taxonomy">
                {messages.projectSettings.tabTaxonomy(
                  draft.posCategories.length + draft.relationTypes.length
                )}
              </TabsTrigger>
              <TabsTrigger value="fields">
                {messages.projectSettings.tabFields(draft.customFields.length)}
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: General Metadata + Auto-IPA Rules + IPA QuickBar + Custom Font */}
            <TabsContent value="general" className="flex flex-col gap-4">
              <Card variant="outlined" padding="md">
                <form onSubmit={handleSaveDraft} className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-2.5">
                    <h2 className="m-0 font-ui text-[0.9375rem] font-semibold text-ink">
                      {messages.projectSettings.generalTitle}
                    </h2>
                    <Badge variant="sky" className="uppercase">
                      {draft.code.toUpperCase()}
                    </Badge>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-3">
                    <Field label={messages.projectSettings.nameLabel} required>
                      {({ id }) => (
                        <Input
                          id={id}
                          value={draft.name}
                          onChange={(e) =>
                            patchDraft((prev) => ({ ...prev, name: e.target.value }))
                          }
                        />
                      )}
                    </Field>
                    <Field label={messages.projectSettings.autonymLabel}>
                      {({ id }) => (
                        <Input
                          id={id}
                          className="font-headword"
                          value={draft.autonym ?? ''}
                          onChange={(e) =>
                            patchDraft((prev) => ({ ...prev, autonym: e.target.value }))
                          }
                        />
                      )}
                    </Field>
                    <Field label={messages.projectSettings.codeLabel} required>
                      {({ id }) => (
                        <Input
                          id={id}
                          className="font-mono uppercase"
                          value={draft.code}
                          onChange={(e) =>
                            patchDraft((prev) => ({
                              ...prev,
                              code: e.target.value.toUpperCase(),
                            }))
                          }
                        />
                      )}
                    </Field>
                  </div>

                  <Field label={messages.projectSettings.descriptionLabel}>
                    {({ id }) => (
                      <Textarea
                        id={id}
                        rows={2}
                        value={draft.description}
                        onChange={(e) =>
                          patchDraft((prev) => ({ ...prev, description: e.target.value }))
                        }
                      />
                    )}
                  </Field>

                  <Field
                    label={messages.projectSettings.phonologyLabel}
                    hint={messages.projectSettings.phonologyHint}
                  >
                    {({ id, describedBy }) => (
                      <Textarea
                        id={id}
                        aria-describedby={describedBy}
                        rows={2}
                        value={draft.phonologySummary}
                        onChange={(e) =>
                          patchDraft((prev) => ({
                            ...prev,
                            phonologySummary: e.target.value,
                          }))
                        }
                      />
                    )}
                  </Field>

                  <div className="flex flex-col gap-2.5">
                    <Field
                      label={messages.projectSettings.ipaQuickLabel}
                      hint={messages.projectSettings.ipaQuickHint}
                    >
                      {({ id, describedBy }) => (
                        <div className="flex flex-wrap items-center gap-2">
                          <Input
                            id={id}
                            aria-describedby={describedBy}
                            className="font-ipa"
                            containerClassName="min-w-[180px] flex-1"
                            value={ipaQuickText}
                            placeholder={messages.projectSettings.ipaQuickPlaceholder}
                            onChange={(e) => {
                              setIpaQuickText(e.target.value);
                              setSavedFlag(false);
                            }}
                          />
                          <Button
                            type="button"
                            variant={ipaPadOpen ? 'tonal' : 'outlined'}
                            size="sm"
                            aria-expanded={ipaPadOpen}
                            onClick={() => setIpaPadOpen((prev) => !prev)}
                            leadingIcon={<Keyboard className="size-3.5" aria-hidden="true" />}
                            trailingIcon={
                              <ChevronDown
                                className={cn(
                                  'size-3.5 transition-transform duration-[var(--duration-fast)]',
                                  ipaPadOpen && 'rotate-180'
                                )}
                                aria-hidden="true"
                              />
                            }
                          >
                            {ipaPadOpen
                              ? messages.lexicon.ipaHideSymbols
                              : messages.lexicon.ipaMoreSymbols}
                          </Button>
                        </div>
                      )}
                    </Field>
                    {ipaPadOpen ? (
                      <IpaChartPad
                        mode="toggle"
                        selectedSymbols={parsedQuickSymbols}
                        onSelectSymbol={toggleQuickIpaSymbol}
                      />
                    ) : null}
                  </div>
                </form>
              </Card>

              {/* Auto-IPA Regex Rules Card */}
              <Card variant="outlined" padding="md" className="flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--line-subtle)] pb-3">
                  <div>
                    <h2 className="m-0 flex items-center gap-1.5 font-ui text-[0.9375rem] font-semibold text-ink">
                      <Wand2 className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                      <span>{messages.projectSettings.ipaRulesTitle}</span>
                    </h2>
                    <p className="m-0 mt-1 text-[0.7813rem] text-ink-secondary">
                      {messages.projectSettings.ipaRulesDesc}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outlined"
                      size="sm"
                      onClick={handleSuggestIpaRules}
                      leadingIcon={<Sparkles className="size-3.5" aria-hidden="true" />}
                    >
                      {messages.projectSettings.suggestIpaRules}
                    </Button>
                    <Button
                      type="button"
                      variant="tonal"
                      size="sm"
                      onClick={addIpaRule}
                      leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                    >
                      {messages.projectSettings.addIpaRule}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <span className="block text-[0.8438rem] font-medium text-ink">
                      {messages.projectSettings.autoGenerateIpaLabel}
                    </span>
                    <span className="block text-[0.75rem] text-ink-muted">
                      {messages.projectSettings.autoGenerateIpaHint}
                    </span>
                  </div>
                  <Switch
                    checked={draft.autoGenerateIpa}
                    aria-label={messages.projectSettings.autoGenerateIpaLabel}
                    onCheckedChange={(checked) =>
                      patchDraft((prev) => ({ ...prev, autoGenerateIpa: checked }))
                    }
                  />
                </div>

                {draft.ipaRules.length === 0 ? (
                  <p className="m-0 rounded-[var(--radius-sm)] border border-dashed border-[var(--line-hairline)] px-3 py-3 text-[0.7813rem] text-ink-muted">
                    {messages.projectSettings.ipaRuleEmpty}
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {draft.ipaRules.map((rule, idx) => {
                      const err = validateIpaRule(rule);
                      return (
                        <div
                          key={rule.id}
                          className="flex flex-col gap-2 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3"
                        >
                          <div className="grid items-end gap-2 sm:grid-cols-[auto_1fr_1fr_72px_1fr_auto]">
                            <div className="pb-2">
                              <Switch
                                checked={rule.enabled}
                                aria-label={`${rule.pattern || idx + 1}`}
                                onCheckedChange={(enabled) =>
                                  patchDraft((prev) => ({
                                    ...prev,
                                    ipaRules: prev.ipaRules.map((r, i) =>
                                      i === idx ? { ...r, enabled } : r
                                    ),
                                  }))
                                }
                              />
                            </div>
                            <Field label={messages.projectSettings.ipaRulePatternLabel}>
                              {({ id }) => (
                                <Input
                                  id={id}
                                  error={Boolean(err)}
                                  className="font-mono"
                                  value={rule.pattern}
                                  placeholder="th"
                                  onChange={(e) =>
                                    patchDraft((prev) => ({
                                      ...prev,
                                      ipaRules: prev.ipaRules.map((r, i) =>
                                        i === idx ? { ...r, pattern: e.target.value } : r
                                      ),
                                    }))
                                  }
                                />
                              )}
                            </Field>
                            <Field label={messages.projectSettings.ipaRuleReplacementLabel}>
                              {({ id }) => (
                                <Input
                                  id={id}
                                  className="font-ipa"
                                  value={rule.replacement}
                                  placeholder="θ"
                                  onChange={(e) =>
                                    patchDraft((prev) => ({
                                      ...prev,
                                      ipaRules: prev.ipaRules.map((r, i) =>
                                        i === idx ? { ...r, replacement: e.target.value } : r
                                      ),
                                    }))
                                  }
                                />
                              )}
                            </Field>
                            <Field label={messages.projectSettings.ipaRuleFlagsLabel}>
                              {({ id }) => (
                                <Input
                                  id={id}
                                  className="font-mono"
                                  value={rule.flags}
                                  onChange={(e) =>
                                    patchDraft((prev) => ({
                                      ...prev,
                                      ipaRules: prev.ipaRules.map((r, i) =>
                                        i === idx ? { ...r, flags: e.target.value } : r
                                      ),
                                    }))
                                  }
                                />
                              )}
                            </Field>
                            <Field label={messages.projectSettings.ipaRuleNoteLabel}>
                              {({ id }) => (
                                <Input
                                  id={id}
                                  value={rule.note ?? ''}
                                  onChange={(e) =>
                                    patchDraft((prev) => ({
                                      ...prev,
                                      ipaRules: prev.ipaRules.map((r, i) =>
                                        i === idx ? { ...r, note: e.target.value } : r
                                      ),
                                    }))
                                  }
                                />
                              )}
                            </Field>
                            <div className="flex items-center gap-0.5 pb-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                disabled={idx === 0}
                                aria-label={messages.projectSettings.ipaRuleMoveUp}
                                onClick={() => moveIpaRule(idx, -1)}
                              >
                                <ArrowUp className="size-3.5" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                disabled={idx === draft.ipaRules.length - 1}
                                aria-label={messages.projectSettings.ipaRuleMoveDown}
                                onClick={() => moveIpaRule(idx, 1)}
                              >
                                <ArrowDown className="size-3.5" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                aria-label={messages.projectSettings.ipaRuleDelete}
                                onClick={() =>
                                  patchDraft((prev) => ({
                                    ...prev,
                                    ipaRules: prev.ipaRules.filter((_, i) => i !== idx),
                                  }))
                                }
                              >
                                <Trash2
                                  className="size-3.5 text-[var(--status-error)]"
                                  aria-hidden="true"
                                />
                              </Button>
                            </div>
                          </div>
                          {err ? (
                            <p role="alert" className="m-0 text-[0.7188rem] text-[var(--status-error)]">
                              {err}
                            </p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Live Regex Test Box */}
                <div className="flex flex-col gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-tint)] bg-[var(--surface-subtle)]/55 p-3.5">
                  <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <Field label={messages.projectSettings.ipaRuleTestLabel}>
                      {({ id }) => (
                        <Input
                          id={id}
                          className="font-headword"
                          value={ipaTestInput}
                          placeholder={messages.projectSettings.ipaRuleTestPlaceholder}
                          onChange={(e) => setIpaTestInput(e.target.value)}
                        />
                      )}
                    </Field>
                    <div className="flex min-h-[var(--control-height-md)] items-center rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-card)] px-3">
                      <IpaText
                        value={ipaTestResult.ipa || '—'}
                        className="text-[1rem]"
                      />
                    </div>
                  </div>

                  {ipaTestResult.steps.some((s) => s.changed) ? (
                    <CollapsibleSection
                      title={messages.projectSettings.ipaRuleTestTrace}
                      defaultOpen={false}
                    >
                      <ul className="m-0 list-none space-y-1 p-0 font-mono text-[0.75rem] text-ink-secondary">
                        {ipaTestResult.steps
                          .filter((step) => step.changed)
                          .map((step) => (
                            <li key={step.ruleId}>
                              <span className="text-ink-muted">/{step.pattern}/ → {step.replacement}:</span>{' '}
                              {step.before} → <span className="font-semibold text-ink">{step.after}</span>
                            </li>
                          ))}
                      </ul>
                    </CollapsibleSection>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {batchIpaNotice ? (
                      <span className="text-[0.75rem] font-medium text-[var(--status-success)]">
                        {batchIpaNotice}
                      </span>
                    ) : (
                      <span />
                    )}
                    <Button
                      type="button"
                      variant="outlined"
                      size="sm"
                      disabled={batchRunning || draft.ipaRules.length === 0 || entries.length === 0}
                      onClick={() => void handleBatchGenerateIpa()}
                      leadingIcon={<Wand2 className="size-3.5" aria-hidden="true" />}
                    >
                      {messages.projectSettings.batchGenerateIpa}
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Custom Script Fonts Card */}
              <Card variant="outlined" padding="md" className="flex flex-col gap-4">
                <div className="border-b border-[var(--line-subtle)] pb-2.5">
                  <h2 className="m-0 flex items-center gap-1.5 font-ui text-[0.9375rem] font-semibold text-ink">
                    <Type className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <span>{messages.projectSettings.customFontTitle}</span>
                  </h2>
                  <p className="m-0 mt-1 text-[0.7813rem] text-ink-secondary">
                    {messages.projectSettings.customFontDesc}
                  </p>
                </div>

                <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <Field
                    label={messages.projectSettings.customFontNameLabel}
                    hint={messages.projectSettings.customFontNameHint}
                  >
                    {({ id, describedBy }) => (
                      <Input
                        id={id}
                        aria-describedby={describedBy}
                        placeholder="NarveanScript"
                        value={customFontFamilyInput}
                        onChange={(e) => setCustomFontFamilyInput(e.target.value)}
                      />
                    )}
                  </Field>

                  <div>
                    <label className="inline-flex min-h-[var(--control-height-md)] cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-outline)] bg-[var(--surface-card)] px-3.5 py-1.5 text-[0.8125rem] font-medium text-ink transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)]">
                      <FileUp className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                      <span>
                        {uploadingFont
                          ? messages.projectSettings.loadingFont
                          : messages.projectSettings.chooseFontFile}
                      </span>
                      <input
                        type="file"
                        accept={
                          isCapacitorNative() ||
                          (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent))
                            ? undefined
                            : '.woff2,.woff,.ttf,.otf'
                        }
                        onChange={(e) => void handleFontFileChange(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                {activeProjectFonts.length > 0 ? (
                  <div className="flex flex-col gap-2.5">
                    {activeProjectFonts.map((font) => {
                      const fam = font.fontFamily ?? font.name.replace(/\.[^.]+$/, '');
                      const safeFam = sanitizeFontFamilyName(fam);
                      const isHeadwordBound = primaryWsFont === fam;
                      return (
                        <div
                          key={font.id}
                          className="flex flex-col gap-2 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/55 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="m-0 truncate text-[0.8438rem] font-semibold text-ink">
                                  {fam}
                                </p>
                                {isHeadwordBound ? (
                                  <Badge variant="success">
                                    {messages.projectSettings.fontAppliedBadge}
                                  </Badge>
                                ) : null}
                              </div>
                              <p className="m-0 font-mono text-[0.7188rem] text-ink-muted">
                                {font.name} · {font.mimeType}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant={isHeadwordBound ? 'outlined' : 'tonal'}
                                size="sm"
                                onClick={() => void handleToggleHeadwordFont(fam)}
                              >
                                {isHeadwordBound
                                  ? messages.projectSettings.fontUnbindHeadword
                                  : messages.projectSettings.fontBindHeadword}
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={messages.projectSettings.removeFontAria(font.name)}
                                onClick={() => void removeProjectCustomFont(font.id)}
                              >
                                <Trash2
                                  className="size-4 text-[var(--status-error)]"
                                  aria-hidden="true"
                                />
                              </Button>
                            </div>
                          </div>
                          <p
                            style={{ fontFamily: `"${safeFam}", var(--konla-font-headword)` }}
                            className="m-0 rounded-[var(--radius-xs)] border border-[var(--line-subtle)] bg-[var(--surface-card)] px-3 py-2 text-[1.0625rem] text-ink"
                          >
                            {messages.projectSettings.fontPreviewSample}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="m-0 text-[0.7813rem] text-ink-muted">
                    {messages.projectSettings.noCustomFontHint}
                  </p>
                )}
              </Card>
            </TabsContent>

            {/* Tab 2: Writing Systems & Gloss Languages */}
            <TabsContent value="scripts" className="flex flex-col gap-4">
              <Card variant="outlined" padding="md" className="flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="m-0 flex items-center gap-1.5 font-ui text-[0.9375rem] font-semibold text-ink">
                      <Languages className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                      <span>{messages.projectSettings.writingSystemsTitle}</span>
                    </h2>
                    <p className="m-0 mt-0.5 text-[0.75rem] text-ink-muted">
                      {messages.projectSettings.writingSystemsDesc}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="tonal"
                    size="sm"
                    onClick={addWritingSystem}
                    leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                  >
                    {messages.projectSettings.addWritingSystem}
                  </Button>
                </div>

                <div className="flex flex-col gap-2.5">
                  {draft.writingSystems.map((ws, idx) => (
                    <div
                      key={ws.id}
                      className="grid items-end gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3 sm:grid-cols-[1.1fr_0.65fr_0.9fr_1fr_auto_auto]"
                    >
                      <Field label={messages.projectSettings.wsNameLabel}>
                        {({ id }) => (
                          <Input
                            id={id}
                            value={ws.name}
                            onChange={(e) =>
                              patchDraft((prev) => ({
                                ...prev,
                                writingSystems: prev.writingSystems.map((item, i) =>
                                  i === idx ? { ...item, name: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        )}
                      </Field>
                      <Field label={messages.projectSettings.wsCodeLabel}>
                        {({ id }) => (
                          <Input
                            id={id}
                            className="font-mono"
                            value={ws.code}
                            onChange={(e) =>
                              patchDraft((prev) => ({
                                ...prev,
                                writingSystems: prev.writingSystems.map((item, i) =>
                                  i === idx ? { ...item, code: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        )}
                      </Field>
                      <Field label={messages.projectSettings.wsDirectionLabel}>
                        {({ id }) => (
                          <Select
                            id={id}
                            value={ws.direction}
                            onValueChange={(dir) =>
                              patchDraft((prev) => ({
                                ...prev,
                                writingSystems: prev.writingSystems.map((item, i) =>
                                  i === idx
                                    ? { ...item, direction: dir as WritingDirection }
                                    : item
                                ),
                              }))
                            }
                            options={[
                              { value: 'ltr', label: messages.projectSettings.ltrOption },
                              { value: 'rtl', label: messages.projectSettings.rtlOption },
                            ]}
                          />
                        )}
                      </Field>
                      <Field label={messages.projectSettings.wsFontLabel}>
                        {({ id }) => (
                          <Select
                            id={id}
                            value={ws.fontFamily || '__default__'}
                            onValueChange={(val) =>
                              patchDraft((prev) => ({
                                ...prev,
                                writingSystems: prev.writingSystems.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        fontFamily: val === '__default__' ? undefined : val,
                                      }
                                    : item
                                ),
                              }))
                            }
                            options={fontSelectOptions}
                          />
                        )}
                      </Field>
                      <div className="flex items-center gap-1.5 pb-1.5">
                        <Switch
                          checked={ws.isPrimary}
                          aria-label={messages.projectSettings.wsPrimaryAria(ws.name)}
                          onCheckedChange={(checked) =>
                            patchDraft((prev) => ({
                              ...prev,
                              writingSystems: prev.writingSystems.map((item, i) => ({
                                ...item,
                                isPrimary: i === idx ? checked : checked ? false : item.isPrimary,
                              })),
                            }))
                          }
                        />
                        <span className="text-[0.75rem] whitespace-nowrap text-ink-secondary">
                          {messages.projectSettings.wsPrimaryLabel}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={messages.projectSettings.wsDeleteAria(ws.name)}
                        disabled={draft.writingSystems.length <= 1}
                        onClick={() =>
                          patchDraft((prev) => ({
                            ...prev,
                            writingSystems: prev.writingSystems.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <Trash2 className="size-4 text-[var(--status-error)]" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>

              <Card variant="outlined" padding="md" className="flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="m-0 font-ui text-[0.9375rem] font-semibold text-ink">
                      {messages.projectSettings.glossLanguagesTitle}
                    </h2>
                    <p className="m-0 mt-0.5 text-[0.75rem] text-ink-muted">
                      {messages.projectSettings.glossLanguagesDesc}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Popover open={isoPickerOpen} onOpenChange={setIsoPickerOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="tonal"
                          size="sm"
                          leadingIcon={<Globe className="size-3.5" aria-hidden="true" />}
                        >
                          {messages.projectSettings.isoPickerButton}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="w-[min(92vw,340px)] flex flex-col gap-2.5 p-3">
                        <div className="relative">
                          <Search
                            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-muted"
                            aria-hidden="true"
                          />
                          <Input
                            value={isoSearch}
                            onChange={(e) => setIsoSearch(e.target.value)}
                            placeholder={messages.projectSettings.isoPickerPlaceholder}
                            aria-label={messages.projectSettings.isoPickerPlaceholder}
                            className="pl-8"
                            autoFocus
                          />
                        </div>
                        <div className="flex max-h-64 flex-col gap-0.5 overflow-y-auto">
                          {isoResults.length === 0 ? (
                            <p className="m-0 px-2 py-4 text-center text-[0.75rem] text-ink-muted">
                              {messages.projectSettings.isoPickerEmpty}
                            </p>
                          ) : (
                            isoResults.map((item) => {
                              const localized = item.names?.[locale];
                              const alreadyAdded = draft.glossLanguages.some(
                                (lang) => lang.code.toLowerCase() === item.code.toLowerCase()
                              );
                              return (
                                <button
                                  key={item.code}
                                  type="button"
                                  disabled={alreadyAdded}
                                  onClick={() => addIsoGlossLanguage(item.code)}
                                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-xs)] px-2.5 py-1.5 text-left text-[0.8125rem] transition-colors hover:bg-[var(--state-hover-bg)] disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    <span className="inline-flex min-w-12 shrink-0 items-center justify-center rounded-[4px] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[0.6875rem] font-medium text-ink">
                                      {item.code}
                                    </span>
                                    <span className="truncate text-ink">
                                      {localized ?? item.code}
                                    </span>
                                  </span>
                                  {alreadyAdded ? (
                                    <Check
                                      className="size-3.5 shrink-0 text-[var(--color-primary)]"
                                      aria-hidden="true"
                                    />
                                  ) : null}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </PopoverContent>
                    </Popover>

                    <Button
                      type="button"
                      variant="outlined"
                      size="sm"
                      onClick={addGlossLanguage}
                      leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                    >
                      {messages.projectSettings.addGlossLanguage}
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {draft.glossLanguages.map((lang, idx) => (
                    <div
                      key={`${lang.code}_${idx}`}
                      className="grid items-end gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3 sm:grid-cols-[0.8fr_1.4fr_auto_auto]"
                    >
                      <Field label={messages.projectSettings.langCodeLabel}>
                        {({ id }) => (
                          <Input
                            id={id}
                            className="font-mono"
                            value={lang.code}
                            onChange={(e) =>
                              patchDraft((prev) => ({
                                ...prev,
                                glossLanguages: prev.glossLanguages.map((item, i) =>
                                  i === idx ? { ...item, code: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        )}
                      </Field>
                      <Field label={messages.projectSettings.langNameLabel}>
                        {({ id }) => (
                          <Input
                            id={id}
                            value={lang.label}
                            onChange={(e) =>
                              patchDraft((prev) => ({
                                ...prev,
                                glossLanguages: prev.glossLanguages.map((item, i) =>
                                  i === idx ? { ...item, label: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        )}
                      </Field>
                      <div className="flex items-center gap-1.5 pb-1.5">
                        <Switch
                          checked={lang.isPrimary}
                          aria-label={messages.projectSettings.langPrimaryAria(lang.label)}
                          onCheckedChange={(checked) =>
                            patchDraft((prev) => ({
                              ...prev,
                              glossLanguages: prev.glossLanguages.map((item, i) => ({
                                ...item,
                                isPrimary: i === idx ? checked : checked ? false : item.isPrimary,
                              })),
                            }))
                          }
                        />
                        <span className="text-[0.75rem] whitespace-nowrap text-ink-secondary">
                          {messages.projectSettings.langPrimaryLabel}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={messages.projectSettings.langDeleteAria(lang.label)}
                        disabled={draft.glossLanguages.length <= 1}
                        onClick={() =>
                          patchDraft((prev) => ({
                            ...prev,
                            glossLanguages: prev.glossLanguages.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <Trash2 className="size-4 text-[var(--status-error)]" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>

            {/* Tab 3: POS Categories, Relation Types & Tags */}
            <TabsContent value="taxonomy" className="flex flex-col gap-4">
              <Card variant="outlined" padding="md" className="flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="m-0 font-ui text-[0.9375rem] font-semibold text-ink">
                    {messages.projectSettings.posTitle}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <Popover open={posTemplateOpen} onOpenChange={setPosTemplateOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outlined"
                          size="sm"
                          leadingIcon={<Layers className="size-3.5" aria-hidden="true" />}
                        >
                          {messages.projectSettings.posTemplatesButton}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="flex w-[min(92vw,380px)] flex-col gap-2.5 p-3">
                        <div className="border-b border-[var(--line-subtle)] pb-2">
                          <div className="text-[0.8438rem] font-semibold text-ink">
                            {messages.projectSettings.posTemplatesTitle}
                          </div>
                          <p className="m-0 mt-0.5 text-[0.7188rem] text-ink-muted">
                            {messages.projectSettings.posTemplatesHint}
                          </p>
                        </div>
                        <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-0.5">
                          {POS_TEMPLATES.map((tpl) => (
                            <div
                              key={tpl.id}
                              className="flex flex-col gap-2 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/45 p-2.5"
                            >
                              <div className="min-w-0">
                                <div className="text-[0.8125rem] font-semibold text-ink">
                                  {tpl.names[locale]}
                                </div>
                                <p className="m-0 text-[0.7188rem] text-ink-secondary">
                                  {tpl.descriptions[locale]}
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {tpl.items.map((item) => (
                                  <Badge key={item.key} variant="mist" className="font-mono text-[0.6563rem]">
                                    {item.abbr}
                                  </Badge>
                                ))}
                              </div>
                              <div className="flex items-center justify-end gap-1.5 border-t border-[var(--line-subtle)] pt-1.5">
                                <Button
                                  type="button"
                                  variant="tonal"
                                  size="sm"
                                  onClick={() => applyPosTemplate(tpl.id, 'append')}
                                >
                                  {messages.projectSettings.posTemplateAppend}
                                </Button>
                                <Button
                                  type="button"
                                  variant="outlined"
                                  size="sm"
                                  onClick={() => applyPosTemplate(tpl.id, 'replace')}
                                >
                                  {messages.projectSettings.posTemplateReplace}
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>

                    <Button
                      type="button"
                      variant="tonal"
                      size="sm"
                      onClick={addPosCategory}
                      leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                    >
                      {messages.projectSettings.addPos}
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {draft.posCategories.map((pos, idx) => (
                    <div
                      key={pos.id}
                      className="grid items-end gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3 sm:grid-cols-[0.8fr_1.2fr_1fr_auto]"
                    >
                      <Field label={messages.projectSettings.posAbbrLabel}>
                        {({ id }) => (
                          <Input
                            id={id}
                            className="font-mono"
                            value={pos.abbr}
                            onChange={(e) =>
                              patchDraft((prev) => ({
                                ...prev,
                                posCategories: prev.posCategories.map((item, i) =>
                                  i === idx ? { ...item, abbr: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        )}
                      </Field>
                      <Field label={messages.projectSettings.posNameLabel}>
                        {({ id }) => (
                          <Input
                            id={id}
                            value={pos.name}
                            onChange={(e) =>
                              patchDraft((prev) => ({
                                ...prev,
                                posCategories: prev.posCategories.map((item, i) =>
                                  i === idx ? { ...item, name: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        )}
                      </Field>
                      <Field label={messages.projectSettings.posToneLabel}>
                        {({ id }) => (
                          <Select
                            id={id}
                            value={pos.tone}
                            onValueChange={(tone) =>
                              patchDraft((prev) => ({
                                ...prev,
                                posCategories: prev.posCategories.map((item, i) =>
                                  i === idx ? { ...item, tone: tone as LinguisticTone } : item
                                ),
                              }))
                            }
                            options={toneOptions}
                          />
                        )}
                      </Field>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={messages.projectSettings.deletePosAria(pos.name)}
                        onClick={() =>
                          patchDraft((prev) => ({
                            ...prev,
                            posCategories: prev.posCategories.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <Trash2 className="size-4 text-[var(--status-error)]" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>

              <Card variant="outlined" padding="md" className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="m-0 flex items-center gap-1.5 font-ui text-[0.9375rem] font-semibold text-ink">
                    <GitBranch className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <span>{messages.projectSettings.relationTypesTitle}</span>
                  </h2>
                  <Button
                    type="button"
                    variant="tonal"
                    size="sm"
                    onClick={addRelationType}
                    leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                  >
                    {messages.projectSettings.addRelationType}
                  </Button>
                </div>

                <div className="flex flex-col gap-2">
                  {draft.relationTypes.map((rt, idx) => (
                    <div
                      key={rt.id}
                      className="grid items-end gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3 sm:grid-cols-[1fr_1fr_auto_auto]"
                    >
                      <Field label={messages.projectSettings.relForwardLabel}>
                        {({ id }) => (
                          <Input
                            id={id}
                            value={rt.name}
                            onChange={(e) =>
                              patchDraft((prev) => ({
                                ...prev,
                                relationTypes: prev.relationTypes.map((item, i) =>
                                  i === idx ? { ...item, name: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        )}
                      </Field>
                      <Field label={messages.projectSettings.relInverseLabel}>
                        {({ id }) => (
                          <Input
                            id={id}
                            value={rt.inverseName}
                            onChange={(e) =>
                              patchDraft((prev) => ({
                                ...prev,
                                relationTypes: prev.relationTypes.map((item, i) =>
                                  i === idx ? { ...item, inverseName: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        )}
                      </Field>
                      <div className="flex items-center gap-1.5 pb-1.5">
                        <Switch
                          checked={rt.isSymmetric}
                          aria-label={messages.projectSettings.relSymmetricAria(rt.name)}
                          onCheckedChange={(checked) =>
                            patchDraft((prev) => ({
                              ...prev,
                              relationTypes: prev.relationTypes.map((item, i) =>
                                i === idx ? { ...item, isSymmetric: checked } : item
                              ),
                            }))
                          }
                        />
                        <span className="text-[0.75rem] whitespace-nowrap text-ink-secondary">
                          {messages.projectSettings.relSymmetricLabel}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={messages.projectSettings.deleteRelationTypeAria(rt.name)}
                        onClick={() =>
                          patchDraft((prev) => ({
                            ...prev,
                            relationTypes: prev.relationTypes.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <Trash2 className="size-4 text-[var(--status-error)]" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>

              <Card variant="outlined" padding="md" className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="m-0 flex items-center gap-1.5 font-ui text-[0.9375rem] font-semibold text-ink">
                    <TagIcon className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <span>{messages.projectSettings.tagsLibraryTitle}</span>
                  </h2>
                  <Button
                    type="button"
                    variant="tonal"
                    size="sm"
                    onClick={addTag}
                    leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                  >
                    {messages.projectSettings.addTag}
                  </Button>
                </div>

                {draft.tags.length === 0 ? (
                  <p className="m-0 text-[0.7813rem] text-ink-muted">
                    {messages.projectSettings.tagsLibraryEmpty}
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {draft.tags.map((tag, idx) => (
                      <div
                        key={tag.id}
                        className="grid items-end gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3 sm:grid-cols-[1.2fr_1fr_auto]"
                      >
                        <Field label={messages.projectSettings.tagNameLabel}>
                          {({ id }) => (
                            <Input
                              id={id}
                              value={tag.name}
                              onChange={(e) =>
                                patchDraft((prev) => ({
                                  ...prev,
                                  tags: prev.tags.map((item, i) =>
                                    i === idx ? { ...item, name: e.target.value } : item
                                  ),
                                }))
                              }
                            />
                          )}
                        </Field>
                        <Field label={messages.projectSettings.tagToneLabel}>
                          {({ id }) => (
                            <Select
                              id={id}
                              value={tag.colorTone}
                              onValueChange={(colorTone) =>
                                patchDraft((prev) => ({
                                  ...prev,
                                  tags: prev.tags.map((item, i) =>
                                    i === idx
                                      ? { ...item, colorTone: colorTone as LinguisticTone }
                                      : item
                                  ),
                                }))
                              }
                              options={toneOptions}
                            />
                          )}
                        </Field>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={messages.projectSettings.deleteTagAria(tag.name)}
                          onClick={() =>
                            patchDraft((prev) => ({
                              ...prev,
                              tags: prev.tags.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          <Trash2 className="size-4 text-[var(--status-error)]" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </TabsContent>

            {/* Tab 4: Custom Linguistic Fields */}
            <TabsContent value="fields" className="flex flex-col gap-4">
              <Card variant="outlined" padding="md" className="flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="m-0 font-ui text-[0.9375rem] font-semibold text-ink">
                      {messages.projectSettings.customFieldsTitle}
                    </h2>
                    <p className="m-0 mt-0.5 text-[0.75rem] text-ink-muted">
                      {messages.projectSettings.customFieldsDesc}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="tonal"
                    size="sm"
                    onClick={addCustomField}
                    leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                  >
                    {messages.projectSettings.addCustomField}
                  </Button>
                </div>

                {draft.customFields.length === 0 ? (
                  <p className="m-0 text-[0.7813rem] text-ink-muted">
                    {messages.projectSettings.customFieldsEmpty}
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {draft.customFields.map((cf, idx) => (
                      <div
                        key={cf.id}
                        className="flex flex-col gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3"
                      >
                        <div className="grid items-end gap-2.5 sm:grid-cols-[1.1fr_0.9fr_1fr_auto]">
                          <Field label={messages.projectSettings.cfLabel}>
                            {({ id }) => (
                              <Input
                                id={id}
                                value={cf.label}
                                onChange={(e) =>
                                  patchDraft((prev) => ({
                                    ...prev,
                                    customFields: prev.customFields.map((item, i) =>
                                      i === idx ? { ...item, label: e.target.value } : item
                                    ),
                                  }))
                                }
                              />
                            )}
                          </Field>
                          <Field label={messages.projectSettings.cfKey}>
                            {({ id }) => (
                              <Input
                                id={id}
                                className="font-mono"
                                value={cf.key}
                                onChange={(e) =>
                                  patchDraft((prev) => ({
                                    ...prev,
                                    customFields: prev.customFields.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            key: e.target.value.replace(/\s+/g, '_'),
                                          }
                                        : item
                                    ),
                                  }))
                                }
                              />
                            )}
                          </Field>
                          <Field label={messages.projectSettings.cfType}>
                            {({ id }) => (
                              <Select
                                id={id}
                                value={cf.type}
                                onValueChange={(type) =>
                                  patchDraft((prev) => ({
                                    ...prev,
                                    customFields: prev.customFields.map((item, i) =>
                                      i === idx
                                        ? { ...item, type: type as CustomFieldType }
                                        : item
                                    ),
                                  }))
                                }
                                options={customFieldTypeOptions}
                              />
                            )}
                          </Field>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={messages.projectSettings.deleteCustomFieldAria(cf.label)}
                            onClick={() =>
                              patchDraft((prev) => ({
                                ...prev,
                                customFields: prev.customFields.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            <Trash2
                              className="size-4 text-[var(--status-error)]"
                              aria-hidden="true"
                            />
                          </Button>
                        </div>

                        {cf.type === 'select' ? (
                          <Field label={messages.projectSettings.cfOptionsLabel}>
                            {({ id }) => (
                              <Input
                                id={id}
                                value={cf.options.join(', ')}
                                placeholder={messages.projectSettings.cfOptionsPlaceholder}
                                onChange={(e) => {
                                  const options = e.target.value
                                    .split(/[,，]/)
                                    .map((s) => s.trim())
                                    .filter(Boolean);
                                  patchDraft((prev) => ({
                                    ...prev,
                                    customFields: prev.customFields.map((item, i) =>
                                      i === idx ? { ...item, options } : item
                                    ),
                                  }));
                                }}
                              />
                            )}
                          </Field>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>

      <CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
