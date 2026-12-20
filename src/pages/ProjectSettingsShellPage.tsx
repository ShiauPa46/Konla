import {
  Archive,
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
} from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { IpaChartPad } from '@/components/lexicon/IpaChartPad';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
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
import { triggerBrowserDownload } from '@/services/import-export';
import { useWorkspaceStore } from '@/stores/workspace-store';

const TONE_OPTIONS: Array<{ value: LinguisticTone; label: string }> = [
  { value: 'sky', label: '勿忘草蓝' },
  { value: 'mist', label: '雾蓝' },
  { value: 'sage', label: '草木绿' },
  { value: 'amber', label: '羊皮琥珀' },
  { value: 'ink', label: '墨蓝灰' },
];

const CUSTOM_FIELD_TYPE_OPTIONS: Array<{ value: CustomFieldType; label: string }> = [
  { value: 'text', label: '单行文本' },
  { value: 'select', label: '下拉选项' },
  { value: 'boolean', label: '开关' },
  { value: 'number', label: '数字' },
];

export function ProjectSettingsShellPage() {
  const { locale, messages } = useI18n();
  const {
    projects,
    activeProjectId,
    activeProjectFonts,
    updateProject,
    loadExampleWorkspace,
    exportWorkspaceData,
    registerProjectCustomFont,
    removeProjectCustomFont,
  } = useWorkspaceStore();

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [draft, setDraft] = useState<Project | null>(null);
  const [ipaQuickText, setIpaQuickText] = useState('');
  const [ipaPadOpen, setIpaPadOpen] = useState(false);
  const [isoPickerOpen, setIsoPickerOpen] = useState(false);
  const [isoSearch, setIsoSearch] = useState('');
  const [posTemplateOpen, setPosTemplateOpen] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [saving, setSaving] = useState(false);

  const [customFontFamilyInput, setCustomFontFamilyInput] = useState('');
  const [uploadingFont, setUploadingFont] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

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

  const handleExportKonla = async () => {
    if (!activeProject) return;
    const result = await exportWorkspaceData('konla', activeProject.id);
    triggerBrowserDownload(result.blob, result.filename);
  };

  const patchDraft = (updater: (prev: Project) => Project) => {
    setDraft((prev) => (prev ? updater(prev) : prev));
    setSavedFlag(false);
  };

  const addWritingSystem = () => {
    patchDraft((prev) => {
      const next: WritingSystem = {
        id: createId('ws'),
        name: '新文字系统',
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
        label: '新释义语言',
        isPrimary: prev.glossLanguages.length === 0,
      };
      return { ...prev, glossLanguages: [...prev.glossLanguages, next] };
    });
  };

  const addPosCategory = () => {
    patchDraft((prev) => {
      const next: PosCategory = {
        id: createId('pos'),
        name: '新词性',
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
        name: '关联关系',
        inverseName: '关联关系',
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
        name: `标签${prev.tags.length + 1}`,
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
        label: `自定义字段 ${idx}`,
        type: 'text',
        options: [],
        placeholder: '',
        required: false,
        order: prev.customFields.length,
      };
      return { ...prev, customFields: [...prev.customFields, next] };
    });
  };

  return (
    <div className="konla-page-enter flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="m-0 flex items-center gap-2.5 font-serif text-[26px] font-bold tracking-tight text-ink sm:text-[30px]">
            <SlidersHorizontal className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{messages.projectSettings.title}</span>
          </h1>

          {draft ? (
            <div className="flex flex-wrap items-center gap-2">
              {savedFlag ? (
                <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--status-success)]">
                  <Check className="size-3.5" aria-hidden="true" />
                  {messages.projectSettings.savedNotice}
                </span>
              ) : null}
              <Button
                type="button"
                variant="outlined"
                size="sm"
                onClick={() => void handleExportKonla()}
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
            <TabsList className="flex flex-wrap">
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

            {/* Tab 1: General Metadata + IPA QuickBar + Custom Font */}
            <TabsContent value="general" className="flex flex-col gap-4">
              <Card variant="outlined" padding="md">
                <form onSubmit={handleSaveDraft} className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-2.5">
                    <h2 className="m-0 font-ui text-[15px] font-semibold text-ink">
                      基本信息
                    </h2>
                    <Badge variant="sky" className="uppercase">
                      {draft.code.toUpperCase()}
                    </Badge>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-3">
                    <Field label="语言名称" required>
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
                    <Field label="自称 / 原语写法">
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
                    <Field label="语言代码" required>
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

                  <Field label="项目简介">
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
                    label="音系与重音规则概览"
                    hint="支持 /音位/ 与 [音素] 标记，在工作台以 STIX Two Text 渲染"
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

                  <div className="space-y-2.5">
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

              <Card variant="outlined" padding="md" className="flex flex-col gap-4">
                <div className="border-b border-[var(--line-subtle)] pb-2.5">
                  <h2 className="m-0 flex items-center gap-1.5 font-ui text-[15px] font-semibold text-ink">
                    <Type className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <span>自定义文字字体</span>
                  </h2>
                  <p className="m-0 mt-1 text-[12.5px] text-ink-secondary">
                    上传 .woff2 / .ttf / .otf 字体文件，用于显示自创文字。
                  </p>
                </div>

                <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <Field label="字体名称（可选）" hint="留空则使用文件名">
                    {({ id, describedBy }) => (
                      <Input
                        id={id}
                        aria-describedby={describedBy}
                        placeholder="如：NarveanScript"
                        value={customFontFamilyInput}
                        onChange={(e) => setCustomFontFamilyInput(e.target.value)}
                      />
                    )}
                  </Field>

                  <div>
                    <label className="inline-flex min-h-[var(--control-height-md)] cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-outline)] bg-[var(--surface-card)] px-3.5 py-1.5 text-[13px] font-medium text-ink transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)]">
                      <FileUp className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                      <span>{uploadingFont ? '加载中…' : '选择字体文件'}</span>
                      <input
                        type="file"
                        accept=".woff2,.woff,.ttf,.otf"
                        onChange={(e) => void handleFontFileChange(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                {activeProjectFonts.length > 0 ? (
                  <div className="space-y-2">
                    {activeProjectFonts.map((font) => (
                      <div
                        key={font.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/55 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="m-0 truncate text-[13px] font-semibold text-ink">
                            {font.fontFamily ?? font.name}
                          </p>
                          <p className="m-0 font-mono text-[11.5px] text-ink-muted">
                            {font.name} · {font.mimeType}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`移除字体 ${font.name}`}
                          onClick={() => void removeProjectCustomFont(font.id)}
                        >
                          <Trash2 className="size-4 text-[var(--status-error)]" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="m-0 text-[12.5px] text-ink-muted">
                    当前项目尚未绑定自定义字体，默认回退至 Noto Sans 字栈。
                  </p>
                )}
              </Card>
            </TabsContent>

            {/* Tab 2: Writing Systems & Gloss Languages */}
            <TabsContent value="scripts" className="flex flex-col gap-4">
              <Card variant="outlined" padding="md" className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="m-0 flex items-center gap-1.5 font-ui text-[15px] font-semibold text-ink">
                      <Languages className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                      <span>文字系统</span>
                    </h2>
                    <p className="m-0 mt-0.5 text-[12px] text-ink-muted">
                      支持左至右（LTR）或右至左（RTL）书写方向。
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="tonal"
                    size="sm"
                    onClick={addWritingSystem}
                    leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                  >
                    新增文字系统
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {draft.writingSystems.map((ws, idx) => (
                    <div
                      key={ws.id}
                      className="grid items-end gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3 sm:grid-cols-[1.2fr_0.7fr_0.9fr_auto_auto]"
                    >
                      <Field label="名称">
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
                      <Field label="代码">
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
                      <Field label="书写方向">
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
                              { value: 'ltr', label: '从左到右 (LTR)' },
                              { value: 'rtl', label: '从右到左 (RTL)' },
                            ]}
                          />
                        )}
                      </Field>
                      <div className="flex items-center gap-1.5 pb-1.5">
                        <Switch
                          checked={ws.isPrimary}
                          aria-label={`设 ${ws.name} 为主文字系统`}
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
                        <span className="text-[12px] text-ink-secondary">
                          {messages.projectSettings.wsPrimaryLabel}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`删除文字系统 ${ws.name}`}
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
                    <h2 className="m-0 font-ui text-[15px] font-semibold text-ink">
                      {messages.projectSettings.glossLanguagesTitle}
                    </h2>
                    <p className="m-0 mt-0.5 text-[12px] text-ink-muted">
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
                      <PopoverContent align="end" className="w-[min(92vw,340px)] space-y-2.5 p-3">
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
                        <div className="max-h-64 space-y-0.5 overflow-y-auto">
                          {isoResults.length === 0 ? (
                            <p className="m-0 px-2 py-4 text-center text-[12px] text-ink-muted">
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
                                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-xs)] px-2.5 py-1.5 text-left text-[13px] transition-colors hover:bg-[var(--state-hover-bg)] disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    <span className="inline-flex min-w-12 shrink-0 items-center justify-center rounded-[4px] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink">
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

                <div className="space-y-2">
                  {draft.glossLanguages.map((lang, idx) => (
                    <div
                      key={`${lang.code}_${idx}`}
                      className="grid items-end gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3 sm:grid-cols-[0.8fr_1.4fr_auto_auto]"
                    >
                      <Field label="语言代码">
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
                      <Field label="显示名称">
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
                          aria-label={`设 ${lang.label} 为主要释义语`}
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
                        <span className="text-[12px] text-ink-secondary">
                          {messages.projectSettings.langPrimaryLabel}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`删除语言 ${lang.label}`}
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
                  <h2 className="m-0 font-ui text-[15px] font-semibold text-ink">
                    词性分类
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
                      <PopoverContent align="end" className="w-[min(92vw,380px)] flex flex-col gap-2.5 p-3">
                        <div className="border-b border-[var(--line-subtle)] pb-2">
                          <div className="text-[13.5px] font-semibold text-ink">
                            {messages.projectSettings.posTemplatesTitle}
                          </div>
                          <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                            {messages.projectSettings.posTemplatesHint}
                          </p>
                        </div>
                        <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-0.5">
                          {POS_TEMPLATES.map((tpl) => (
                            <div
                              key={tpl.id}
                              className="flex flex-col gap-2 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/45 p-2.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-[13px] font-semibold text-ink">
                                    {tpl.names[locale]}
                                  </div>
                                  <p className="m-0 text-[11.5px] text-ink-secondary">
                                    {tpl.descriptions[locale]}
                                  </p>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {tpl.items.map((item) => (
                                  <Badge key={item.key} variant="mist" className="font-mono text-[10.5px]">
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
                      新增词性
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  {draft.posCategories.map((pos, idx) => (
                    <div
                      key={pos.id}
                      className="grid items-end gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3 sm:grid-cols-[0.8fr_1.2fr_1fr_auto]"
                    >
                      <Field label="缩写">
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
                      <Field label="中文名称">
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
                      <Field label="语义色阶">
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
                            options={TONE_OPTIONS}
                          />
                        )}
                      </Field>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`删除词性 ${pos.name}`}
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
                <div className="flex items-center justify-between">
                  <h2 className="m-0 flex items-center gap-1.5 font-ui text-[15px] font-semibold text-ink">
                    <GitBranch className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <span>词汇关联类型</span>
                  </h2>
                  <Button
                    type="button"
                    variant="tonal"
                    size="sm"
                    onClick={addRelationType}
                    leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                  >
                    新增关系类型
                  </Button>
                </div>

                <div className="space-y-2">
                  {draft.relationTypes.map((rt, idx) => (
                    <div
                      key={rt.id}
                      className="grid items-end gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3 sm:grid-cols-[1fr_1fr_auto_auto]"
                    >
                      <Field label="正向关系名称">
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
                      <Field label="反向称谓">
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
                          aria-label={`关系 ${rt.name} 是否对称`}
                          onCheckedChange={(checked) =>
                            patchDraft((prev) => ({
                              ...prev,
                              relationTypes: prev.relationTypes.map((item, i) =>
                                i === idx ? { ...item, isSymmetric: checked } : item
                              ),
                            }))
                          }
                        />
                        <span className="text-[12px] text-ink-secondary">对称关系</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`删除关系 ${rt.name}`}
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
                <div className="flex items-center justify-between">
                  <h2 className="m-0 flex items-center gap-1.5 font-ui text-[15px] font-semibold text-ink">
                    <TagIcon className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <span>标签库</span>
                  </h2>
                  <Button
                    type="button"
                    variant="tonal"
                    size="sm"
                    onClick={addTag}
                    leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                  >
                    新增标签
                  </Button>
                </div>

                {draft.tags.length === 0 ? (
                  <p className="m-0 text-[12.5px] text-ink-muted">
                    暂无项目标签，点击右上角新增或直接在词条编辑区创建。
                  </p>
                ) : (
                  <div className="space-y-2">
                    {draft.tags.map((tag, idx) => (
                      <div
                        key={tag.id}
                        className="grid items-end gap-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3 sm:grid-cols-[1.2fr_1fr_auto]"
                      >
                        <Field label="标签名称">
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
                        <Field label="语调配色">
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
                              options={TONE_OPTIONS}
                            />
                          )}
                        </Field>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`删除标签 ${tag.name}`}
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
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="m-0 font-ui text-[15px] font-semibold text-ink">
                      自定义字段
                    </h2>
                    <p className="m-0 mt-0.5 text-[12px] text-ink-muted">
                      为词条补充名词性类、动词配价、语域或音变备注等栏位。
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="tonal"
                    size="sm"
                    onClick={addCustomField}
                    leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                  >
                    新增自定义字段
                  </Button>
                </div>

                {draft.customFields.length === 0 ? (
                  <p className="m-0 text-[12.5px] text-ink-muted">
                    当前项目尚未定义自定义字段。点击「新增自定义字段」即可动态扩展词条面板。
                  </p>
                ) : (
                  <div className="space-y-3">
                    {draft.customFields.map((cf, idx) => (
                      <div
                        key={cf.id}
                        className="space-y-2.5 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/40 p-3"
                      >
                        <div className="grid items-end gap-2.5 sm:grid-cols-[1.1fr_0.9fr_1fr_auto]">
                          <Field label="显示名称">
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
                          <Field label="字段标识">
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
                          <Field label="控件类型">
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
                                options={CUSTOM_FIELD_TYPE_OPTIONS}
                              />
                            )}
                          </Field>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`删除字段 ${cf.label}`}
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
                          <Field label="可选项列表（逗号分隔）">
                            {({ id }) => (
                              <Input
                                id={id}
                                value={cf.options.join(', ')}
                                placeholder="例如：I 类（天象）, II 类（水/草木）, III 类（器物）"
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
