import {
  Archive,
  Download,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  Layers,
  Upload,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { AlertBanner } from '@/components/ui/StatusFeedback';
import { Switch } from '@/components/ui/Switch';
import { SegmentedControl, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { useI18n } from '@/i18n';
import { isCapacitorNative, saveOrShareExportFile } from '@/platform';
import type { ImportWorkspaceMode } from '@/repositories/lexicon-repository';
import {
  detectImportFormat,
  inspectAnkiPackage,
  inspectExcelWorkbook,
  readFileBytes,
  type AnkiPackageInspection,
  type ExcelWorkbookInspection,
  type ExportFormat,
  type ImportExecutionSummary,
  type ImportFormat,
  type TabularTargetField,
} from '@/services/import-export';
import { useWorkspaceStore } from '@/stores/workspace-store';

export interface ImportExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: 'export' | 'import';
}

export function ImportExportDialog({
  open,
  onOpenChange,
  defaultTab = 'export',
}: ImportExportDialogProps) {
  const { messages } = useI18n();
  const {
    projects,
    activeProjectId,
    exportWorkspaceData,
    importWorkspaceFile,
  } = useWorkspaceStore();

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [exportScope, setExportScope] = useState<'active' | 'all'>('active');
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [detectedFormat, setDetectedFormat] = useState<ImportFormat | null>(null);
  const [importMode, setImportMode] = useState<ImportWorkspaceMode>('merge');
  const [importTargetMode, setImportTargetMode] = useState<string>(
    activeProjectId ?? '__new__'
  );
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectCode, setNewProjectCode] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const [excelInspection, setExcelInspection] = useState<ExcelWorkbookInspection | null>(null);
  const [excelSheetName, setExcelSheetName] = useState('');
  const [excelMapping, setExcelMapping] = useState<Record<number, TabularTargetField>>({});
  const [autoCreatePos, setAutoCreatePos] = useState(true);
  const [ankiInspection, setAnkiInspection] = useState<AnkiPackageInspection | null>(null);
  const [ankiModelId, setAnkiModelId] = useState('');
  const [ankiMapping, setAnkiMapping] = useState<Record<number, TabularTargetField>>({});
  const [importAnkiImages, setImportAnkiImages] = useState(true);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportExecutionSummary | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const useUnrestrictedFilePicker =
    isCapacitorNative() ||
    (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent));

  const mappingOptions: Array<{ value: TabularTargetField; label: string }> = [
    { value: 'ignore', label: messages.importExport.mapIgnore },
    { value: 'headword', label: messages.importExport.mapHeadword },
    { value: 'ipa', label: messages.importExport.mapIpa },
    { value: 'pos', label: messages.importExport.mapPos },
    { value: 'gloss', label: messages.importExport.mapGloss },
    { value: 'example', label: messages.importExport.mapExample },
    { value: 'etymology', label: messages.importExport.mapEtymology },
    { value: 'notes', label: messages.importExport.mapNotes },
    { value: 'tags', label: messages.importExport.mapTags },
  ];

  const resolvedExportProjectId =
    exportScope === 'active' && activeProject ? activeProject.id : undefined;

  const handleExport = async (format: ExportFormat) => {
    setExportingFormat(format);
    setExportMessage(null);
    setExportError(null);
    try {
      const targetId =
        format === 'json' || format === 'zip' || format === 'konla'
          ? resolvedExportProjectId
          : activeProject?.id;
      const result = await exportWorkspaceData(format, targetId);
      await saveOrShareExportFile(result.blob, result.filename, result.mimeType);
      setExportMessage(messages.importExport.exportedNotice(result.filename));
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : messages.importExport.exportErrorFallback
      );
    } finally {
      setExportingFormat(null);
    }
  };

  const resetInspections = () => {
    setExcelInspection(null);
    setExcelSheetName('');
    setExcelMapping({});
    setAnkiInspection(null);
    setAnkiModelId('');
    setAnkiMapping({});
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    setDetectedFormat(file ? detectImportFormat(file.name) : null);
    setImportSummary(null);
    setImportError(null);
    resetInspections();
    if (!file) return;

    let bytes: Uint8Array | null = null;
    let fmt = detectImportFormat(file.name);

    try {
      if (!fmt || fmt === 'xlsx' || fmt === 'apkg') {
        bytes = await readFileBytes(file);
        fmt = detectImportFormat(file.name, bytes);
        setDetectedFormat(fmt);
      }
      if (fmt !== 'xlsx' && fmt !== 'apkg') return;

      setInspecting(true);
      const payload = bytes ?? (await readFileBytes(file));
      if (fmt === 'xlsx') {
        const info = await inspectExcelWorkbook(payload);
        setExcelInspection(info);
        setExcelSheetName(info.suggestedSheetName);
        const sheet = info.sheets.find((s) => s.name === info.suggestedSheetName) ?? info.sheets[0];
        if (sheet) setExcelMapping(sheet.suggestedMapping);
      } else if (fmt === 'apkg') {
        const info = await inspectAnkiPackage(payload);
        setAnkiInspection(info);
        setAnkiModelId(info.suggestedModelId);
        const model = info.models.find((m) => m.id === info.suggestedModelId) ?? info.models[0];
        if (model) setAnkiMapping(model.suggestedMapping);
      }
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : messages.importExport.importFailedFallback
      );
    } finally {
      setInspecting(false);
    }
  };

  const handleRunImport = async () => {
    if (!selectedFile) return;
    setImporting(true);
    setImportSummary(null);
    setImportError(null);
    try {
      const targetProjectId =
        importTargetMode && importTargetMode !== '__new__' ? importTargetMode : undefined;
      const summary = await importWorkspaceFile(selectedFile, {
        mode: importMode,
        targetProjectId,
        newProjectName: newProjectName.trim() || undefined,
        newProjectCode: newProjectCode.trim() || undefined,
        excelSheetName: excelSheetName || undefined,
        excelColumnMapping: Object.keys(excelMapping).length > 0 ? excelMapping : undefined,
        autoCreatePos,
        ankiModelId: ankiModelId || undefined,
        ankiFieldMapping: Object.keys(ankiMapping).length > 0 ? ankiMapping : undefined,
        importAnkiImages,
      });
      setImportSummary(summary);
      setSelectedFile(null);
      setDetectedFormat(null);
      resetInspections();
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : messages.importExport.importFailedFallback
      );
    } finally {
      setImporting(false);
    }
  };

  const projectTargetOptions = [
    ...projects.map((p) => ({
      value: p.id,
      label: messages.importExport.targetProjectPrefix(p.name, p.code),
    })),
    { value: '__new__', label: messages.importExport.targetProjectNew },
  ];

  const resolvedTargetMode =
    importTargetMode === '__new__' || projects.some((p) => p.id === importTargetMode)
      ? importTargetMode
      : (activeProject?.id ?? '__new__');

  const activeExcelSheet = excelInspection?.sheets.find((s) => s.name === excelSheetName) ?? null;
  const activeAnkiModel = ankiInspection?.models.find((m) => m.id === ankiModelId) ?? null;

  const isTabularFormat =
    detectedFormat === 'csv' ||
    detectedFormat === 'tsv' ||
    detectedFormat === 'lift' ||
    detectedFormat === 'xlsx' ||
    detectedFormat === 'apkg';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={messages.importExport.dialogTitle}
        className="w-[min(94vw,680px)]"
      >
        <Tabs defaultValue={defaultTab}>
          <TabsList className="w-full justify-start">
            <TabsTrigger value="export">
              <Download className="size-3.5" aria-hidden="true" />
              <span>{messages.importExport.tabExport}</span>
            </TabsTrigger>
            <TabsTrigger value="import">
              <Upload className="size-3.5" aria-hidden="true" />
              <span>{messages.importExport.tabImport}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="export" className="flex flex-col gap-3.5">
            {projects.length === 0 ? (
              <AlertBanner
                tone="warning"
                title={messages.importExport.noProjectsTitle}
                description={messages.importExport.noProjectsDesc}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/50 px-3 py-2">
                  <span className="text-[0.7813rem] font-medium text-ink-secondary">
                    {messages.importExport.exportScopeLabel}
                  </span>
                  <SegmentedControl<'active' | 'all'>
                    ariaLabel={messages.importExport.exportScopeAria}
                    value={exportScope}
                    onValueChange={setExportScope}
                    options={[
                      {
                        value: 'active',
                        label: messages.importExport.exportScopeActive(activeProject?.code),
                        disabled: !activeProject,
                      },
                      {
                        value: 'all',
                        label: messages.importExport.exportScopeAll(projects.length),
                      },
                    ]}
                  />
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={exportingFormat !== null}
                    onClick={() => void handleExport('zip')}
                    className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-3 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <Archive className="mt-0.5 size-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[0.8438rem] font-semibold text-ink">
                          {messages.importExport.zipTitle}
                        </span>
                        <Badge variant="sky">{messages.importExport.recommendedBadge}</Badge>
                      </div>
                      <p className="m-0 mt-0.5 text-[0.7188rem] text-ink-muted">
                        {messages.importExport.zipDesc}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={exportingFormat !== null}
                    onClick={() => void handleExport('json')}
                    className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-3 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <FileJson className="mt-0.5 size-4 shrink-0 text-[var(--tone-mist-fg)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block text-[0.8438rem] font-semibold text-ink">
                        {messages.importExport.jsonTitle}
                      </span>
                      <p className="m-0 mt-0.5 text-[0.7188rem] text-ink-muted">
                        {messages.importExport.jsonDesc}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={!activeProject || exportingFormat !== null}
                    onClick={() => void handleExport('xlsx')}
                    className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-3 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-50"
                  >
                    <FileSpreadsheet className="mt-0.5 size-4 shrink-0 text-[var(--tone-sage-fg)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block text-[0.8438rem] font-semibold text-ink">
                        {messages.importExport.xlsxTitle}
                      </span>
                      <p className="m-0 mt-0.5 text-[0.7188rem] text-ink-muted">
                        {messages.importExport.xlsxDesc}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-3 text-left">
                    <FileSpreadsheet className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <span className="block text-[0.8438rem] font-semibold text-ink">
                        {messages.importExport.csvTitle}
                      </span>
                      <p className="m-0 mt-0.5 text-[0.7188rem] text-ink-muted">
                        {messages.importExport.csvDesc}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="tonal"
                          size="sm"
                          disabled={!activeProject || exportingFormat !== null}
                          onClick={() => void handleExport('csv')}
                          className="h-7 px-2.5 text-[0.75rem]"
                        >
                          CSV (.csv)
                        </Button>
                        <Button
                          type="button"
                          variant="outlined"
                          size="sm"
                          disabled={!activeProject || exportingFormat !== null}
                          onClick={() => void handleExport('tsv')}
                          className="h-7 px-2.5 text-[0.75rem]"
                        >
                          TSV (.tsv)
                        </Button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!activeProject || exportingFormat !== null}
                    onClick={() => void handleExport('apkg')}
                    className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-3 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-50"
                  >
                    <Layers className="mt-0.5 size-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block text-[0.8438rem] font-semibold text-ink">
                        {messages.importExport.ankiTitle}
                      </span>
                      <p className="m-0 mt-0.5 text-[0.7188rem] text-ink-muted">
                        {messages.importExport.ankiDesc}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={!activeProject || exportingFormat !== null}
                    onClick={() => void handleExport('lift')}
                    className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-3 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-50"
                  >
                    <FileCode2 className="mt-0.5 size-4 shrink-0 text-[var(--tone-amber-fg)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block text-[0.8438rem] font-semibold text-ink">
                        {messages.importExport.liftTitle}
                      </span>
                      <p className="m-0 mt-0.5 text-[0.7188rem] text-ink-muted">
                        {messages.importExport.liftDesc}
                      </p>
                    </div>
                  </button>
                </div>

                {exportMessage ? <AlertBanner tone="success" title={exportMessage} /> : null}
                {exportError ? (
                  <AlertBanner
                    tone="error"
                    title={messages.importExport.exportErrorTitle}
                    description={exportError}
                  />
                ) : null}
              </>
            )}
          </TabsContent>

          <TabsContent value="import" className="flex flex-col gap-3.5">
            <Field
              label={messages.importExport.selectFileLabel}
              hint={messages.importExport.selectFileHint}
            >
              {({ id, describedBy }) => (
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    id={id}
                    aria-describedby={describedBy}
                    type="file"
                    accept={
                      useUnrestrictedFilePicker
                        ? undefined
                        : '.zip,.konla,.json,.csv,.tsv,.xlsx,.apkg,.lift,.xml,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/zip,application/octet-stream'
                    }
                    onChange={(e) => void handleFileChange(e)}
                    className="block w-full cursor-pointer rounded-[var(--radius-sm)] border border-[var(--color-outline)] bg-[var(--surface-card)] px-3 py-2 text-[0.7813rem] text-ink file:mr-3 file:rounded-[var(--radius-xs)] file:border-0 file:bg-[var(--state-selected-bg)] file:px-2.5 file:py-1 file:text-[0.75rem] file:font-semibold file:text-[var(--color-primary)]"
                  />
                  {selectedFile ? (
                    <div className="flex items-center gap-2 text-[0.75rem] text-ink-secondary">
                      <span>
                        {messages.importExport.selectedFilePrefix}
                        {selectedFile.name}
                      </span>
                      {detectedFormat ? (
                        <Badge variant="sky">{detectedFormat.toUpperCase()}</Badge>
                      ) : (
                        <Badge variant="warning">
                          {messages.importExport.unrecognizedFormat}
                        </Badge>
                      )}
                    </div>
                  ) : null}
                </div>
              )}
            </Field>

            {inspecting ? (
              <p className="m-0 text-[0.7813rem] text-ink-muted">
                {messages.importExport.inspectingFile}
              </p>
            ) : null}

            {detectedFormat === 'json' ||
            detectedFormat === 'zip' ||
            detectedFormat === 'konla' ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/50 px-3 py-2">
                <span className="text-[0.7813rem] font-medium text-ink-secondary">
                  {messages.importExport.writeModeLabel}
                </span>
                <SegmentedControl<ImportWorkspaceMode>
                  ariaLabel={messages.importExport.writeModeAria}
                  value={importMode}
                  onValueChange={setImportMode}
                  options={[
                    { value: 'merge', label: messages.importExport.modeMerge },
                    { value: 'replace', label: messages.importExport.modeReplace },
                  ]}
                />
              </div>
            ) : null}

            {isTabularFormat ? (
              <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 p-3">
                <Field label={messages.importExport.targetProjectLabel}>
                  {({ id }) => (
                    <Select
                      id={id}
                      value={resolvedTargetMode}
                      onValueChange={setImportTargetMode}
                      options={projectTargetOptions}
                    />
                  )}
                </Field>

                {resolvedTargetMode === '__new__' ? (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Field label={messages.importExport.newProjectNameLabel}>
                      {({ id }) => (
                        <Input
                          id={id}
                          placeholder={messages.importExport.newProjectNamePlaceholder}
                          value={newProjectName}
                          onChange={(e) => setNewProjectName(e.target.value)}
                        />
                      )}
                    </Field>
                    <Field label={messages.importExport.newProjectCodeLabel}>
                      {({ id }) => (
                        <Input
                          id={id}
                          className="font-mono uppercase"
                          placeholder={messages.importExport.newProjectCodePlaceholder}
                          value={newProjectCode}
                          onChange={(e) => setNewProjectCode(e.target.value.toUpperCase())}
                        />
                      )}
                    </Field>
                  </div>
                ) : null}

                {/* Excel Sheet & Column Mapping */}
                {excelInspection && activeExcelSheet ? (
                  <div className="flex flex-col gap-2.5 border-t border-[var(--line-subtle)] pt-3">
                    <Field label={messages.importExport.sheetLabel}>
                      {({ id }) => (
                        <Select
                          id={id}
                          value={excelSheetName}
                          onValueChange={(nextName) => {
                            setExcelSheetName(nextName);
                            const sheet = excelInspection.sheets.find((s) => s.name === nextName);
                            if (sheet) setExcelMapping(sheet.suggestedMapping);
                          }}
                          options={excelInspection.sheets.map((s) => ({
                            value: s.name,
                            label: `${s.name} (${s.rowCount})`,
                          }))}
                        />
                      )}
                    </Field>

                    <span className="text-[0.75rem] font-semibold text-ink-secondary">
                      {messages.importExport.mappingTitle}
                    </span>
                    <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                      {activeExcelSheet.headers.map((header, idx) => (
                        <div key={`${header}_${idx}`} className="flex items-center gap-2">
                          <span className="w-24 truncate font-mono text-[0.75rem] text-ink">
                            {header || `#${idx + 1}`}
                          </span>
                          <Select
                            ariaLabel={header || `#${idx + 1}`}
                            value={excelMapping[idx] ?? 'ignore'}
                            onValueChange={(val) =>
                              setExcelMapping((prev) => ({
                                ...prev,
                                [idx]: val as TabularTargetField,
                              }))
                            }
                            options={mappingOptions}
                            className="min-h-8 flex-1 text-[0.75rem]"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.7813rem] text-ink-secondary">
                        {messages.importExport.autoCreatePosLabel}
                      </span>
                      <Switch
                        checked={autoCreatePos}
                        aria-label={messages.importExport.autoCreatePosLabel}
                        onCheckedChange={setAutoCreatePos}
                      />
                    </div>

                    {activeExcelSheet.sampleRows.length > 0 ? (
                      <div className="overflow-x-auto rounded-[var(--radius-xs)] border border-[var(--line-subtle)] bg-[var(--surface-card)] p-2">
                        <span className="mb-1 block text-[0.6875rem] text-ink-muted">
                          {messages.importExport.previewRowsLabel(activeExcelSheet.rowCount)}
                        </span>
                        <table className="w-full border-collapse text-[0.7188rem]">
                          <tbody>
                            {activeExcelSheet.sampleRows.slice(0, 3).map((row, rIdx) => (
                              <tr key={rIdx} className="border-t border-[var(--line-subtle)] first:border-t-0">
                                {row.slice(0, 5).map((cell, cIdx) => (
                                  <td key={cIdx} className="max-w-[140px] truncate px-1.5 py-1 text-ink-secondary">
                                    {cell || '—'}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Anki Model & Field Mapping */}
                {ankiInspection && activeAnkiModel ? (
                  <div className="flex flex-col gap-2.5 border-t border-[var(--line-subtle)] pt-3">
                    <Field label={messages.importExport.modelLabel}>
                      {({ id }) => (
                        <Select
                          id={id}
                          value={ankiModelId}
                          onValueChange={(nextId) => {
                            setAnkiModelId(nextId);
                            const model = ankiInspection.models.find((m) => m.id === nextId);
                            if (model) setAnkiMapping(model.suggestedMapping);
                          }}
                          options={ankiInspection.models.map((m) => ({
                            value: m.id,
                            label: `${m.name} (${m.noteCount})`,
                          }))}
                        />
                      )}
                    </Field>

                    <span className="text-[0.75rem] font-semibold text-ink-secondary">
                      {messages.importExport.mappingTitle}
                    </span>
                    <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                      {activeAnkiModel.fields.map((fieldName, idx) => (
                        <div key={`${fieldName}_${idx}`} className="flex items-center gap-2">
                          <span className="w-24 truncate font-mono text-[0.75rem] text-ink">
                            {fieldName}
                          </span>
                          <Select
                            ariaLabel={fieldName}
                            value={ankiMapping[idx] ?? 'ignore'}
                            onValueChange={(val) =>
                              setAnkiMapping((prev) => ({
                                ...prev,
                                [idx]: val as TabularTargetField,
                              }))
                            }
                            options={mappingOptions}
                            className="min-h-8 flex-1 text-[0.75rem]"
                          />
                        </div>
                      ))}
                    </div>

                    {ankiInspection.mediaCount > 0 ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[0.7813rem] text-ink-secondary">
                          {messages.importExport.importAnkiImagesLabel} ({ankiInspection.mediaCount})
                        </span>
                        <Switch
                          checked={importAnkiImages}
                          aria-label={messages.importExport.importAnkiImagesLabel}
                          onCheckedChange={setImportAnkiImages}
                        />
                      </div>
                    ) : null}

                    {activeAnkiModel.sampleNotes.length > 0 ? (
                      <div className="overflow-x-auto rounded-[var(--radius-xs)] border border-[var(--line-subtle)] bg-[var(--surface-card)] p-2">
                        <span className="mb-1 block text-[0.6875rem] text-ink-muted">
                          {messages.importExport.previewRowsLabel(activeAnkiModel.noteCount)}
                        </span>
                        <table className="w-full border-collapse text-[0.7188rem]">
                          <tbody>
                            {activeAnkiModel.sampleNotes.slice(0, 3).map((row, rIdx) => (
                              <tr key={rIdx} className="border-t border-[var(--line-subtle)] first:border-t-0">
                                {row.slice(0, 4).map((cell, cIdx) => (
                                  <td key={cIdx} className="max-w-[160px] truncate px-1.5 py-1 text-ink-secondary">
                                    {cell || '—'}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="flex justify-end">
              <Button
                type="button"
                variant="filled"
                size="sm"
                disabled={!selectedFile || !detectedFormat || importing || inspecting}
                onClick={() => void handleRunImport()}
                leadingIcon={<Upload className="size-3.5" aria-hidden="true" />}
              >
                {importing
                  ? messages.importExport.importing
                  : messages.importExport.startImport}
              </Button>
            </div>

            {importSummary ? (
              <AlertBanner
                tone="success"
                title={messages.importExport.importDoneTitle(importSummary.format.toUpperCase())}
                description={messages.importExport.importDoneSummary(
                  importSummary.projectsImported,
                  importSummary.entriesImported,
                  importSummary.relationsImported,
                  importSummary.assetsImported,
                  importSummary.unknownFieldsPreserved
                )}
              />
            ) : null}

            {importSummary && importSummary.warnings.length > 0 ? (
              <AlertBanner
                tone="warning"
                title={messages.importExport.importWarningsTitle(importSummary.warnings.length)}
                description={importSummary.warnings.slice(0, 3).join('；')}
              />
            ) : null}

            {importError ? (
              <AlertBanner
                tone="error"
                title={messages.importExport.importFailedTitle}
                description={importError}
              />
            ) : null}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
