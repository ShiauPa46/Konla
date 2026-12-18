import {
  Archive,
  Download,
  FileCode2,
  FileJson,
  FileSpreadsheet,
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
import { SegmentedControl, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import type { ImportWorkspaceMode } from '@/repositories/lexicon-repository';
import {
  detectImportFormat,
  triggerBrowserDownload,
  type ExportFormat,
  type ImportExecutionSummary,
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
  const [importMode, setImportMode] = useState<ImportWorkspaceMode>('merge');
  const [importTargetMode, setImportTargetMode] = useState<string>(
    activeProjectId ?? '__new__'
  );
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectCode, setNewProjectCode] = useState('');
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportExecutionSummary | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const detectedFormat = selectedFile ? detectImportFormat(selectedFile.name) : null;

  const resolvedExportProjectId =
    exportScope === 'active' && activeProject ? activeProject.id : undefined;

  const handleExport = async (format: ExportFormat) => {
    setExportingFormat(format);
    setExportMessage(null);
    setExportError(null);
    try {
      const targetId =
        format === 'json' || format === 'konla'
          ? resolvedExportProjectId
          : activeProject?.id;
      const result = await exportWorkspaceData(format, targetId);
      triggerBrowserDownload(result.blob, result.filename);
      setExportMessage(`已生成导出文件：${result.filename}`);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : '导出失败，请重试。');
    } finally {
      setExportingFormat(null);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    setImportSummary(null);
    setImportError(null);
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
      });
      setImportSummary(summary);
      setSelectedFile(null);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '导入失败，请检查文件格式。');
    } finally {
      setImporting(false);
    }
  };

  const projectTargetOptions = [
    ...projects.map((p) => ({
      value: p.id,
      label: `导入至：${p.name} (${p.code})`,
    })),
    { value: '__new__', label: '新建独立语言项目并导入' },
  ];

  const resolvedTargetMode =
    importTargetMode === '__new__' || projects.some((p) => p.id === importTargetMode)
      ? importTargetMode
      : (activeProject?.id ?? '__new__');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="导入与导出"
        className="w-[min(94vw,640px)]"
      >
        <Tabs defaultValue={defaultTab}>
          <TabsList className="w-full justify-start">
            <TabsTrigger value="export">
              <Download className="size-3.5" aria-hidden="true" />
              <span>导出词典</span>
            </TabsTrigger>
            <TabsTrigger value="import">
              <Upload className="size-3.5" aria-hidden="true" />
              <span>导入词表</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="export" className="space-y-3.5">
            {projects.length === 0 ? (
              <AlertBanner
                tone="warning"
                title="暂无可导出的项目"
                description="请先新建语言项目或载入示例项目。"
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/50 px-3 py-2">
                  <span className="text-[12.5px] font-medium text-ink-secondary">
                    导出范围：
                  </span>
                  <SegmentedControl<'active' | 'all'>
                    ariaLabel="选择导出范围"
                    value={exportScope}
                    onValueChange={setExportScope}
                    options={[
                      {
                        value: 'active',
                        label: activeProject ? `仅当前 (${activeProject.code})` : '当前项目',
                        disabled: !activeProject,
                      },
                      { value: 'all', label: `全部项目 (${projects.length})` },
                    ]}
                  />
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={exportingFormat !== null}
                    onClick={() => void handleExport('konla')}
                    className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-3 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <Archive className="mt-0.5 size-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13.5px] font-semibold text-ink">.konla 语言包</span>
                        <Badge variant="sky">推荐</Badge>
                      </div>
                      <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                        完整打包项目设置、词条与自定义字体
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
                      <span className="block text-[13.5px] font-semibold text-ink">JSON 数据</span>
                      <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                        结构化词典备份文件
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={!activeProject || exportingFormat !== null}
                    onClick={() => void handleExport('csv')}
                    className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-3 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-50"
                  >
                    <FileSpreadsheet className="mt-0.5 size-4 shrink-0 text-[var(--tone-sage-fg)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block text-[13.5px] font-semibold text-ink">CSV / TSV 表格</span>
                      <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                        适合 Excel 或电子表格编辑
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
                      <span className="block text-[13.5px] font-semibold text-ink">LIFT XML</span>
                      <p className="m-0 mt-0.5 text-[11.5px] text-ink-muted">
                        兼容 SIL FLEx 词典交换格式
                      </p>
                    </div>
                  </button>
                </div>

                {activeProject ? (
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={exportingFormat !== null}
                      onClick={() => void handleExport('tsv')}
                    >
                      改以制表符分隔（.tsv）导出 {activeProject.code}
                    </Button>
                  </div>
                ) : null}

                {exportMessage ? <AlertBanner tone="success" title={exportMessage} /> : null}
                {exportError ? <AlertBanner tone="error" title="导出异常" description={exportError} /> : null}
              </>
            )}
          </TabsContent>

          <TabsContent value="import" className="space-y-3.5">
            <Field
              label="选择文件"
              hint="支持 .konla、.json、.csv、.tsv 或 .lift / .xml"
            >
              {({ id, describedBy }) => (
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    id={id}
                    aria-describedby={describedBy}
                    type="file"
                    accept=".konla,.zip,.json,.csv,.tsv,.lift,.xml"
                    onChange={handleFileChange}
                    className="block w-full cursor-pointer rounded-[var(--radius-sm)] border border-[var(--color-outline)] bg-[var(--surface-card)] px-3 py-2 text-[12.5px] text-ink file:mr-3 file:rounded-[var(--radius-xs)] file:border-0 file:bg-[var(--state-selected-bg)] file:px-2.5 file:py-1 file:text-[12px] file:font-semibold file:text-[var(--color-primary)]"
                  />
                  {selectedFile ? (
                    <div className="flex items-center gap-2 text-[12px] text-ink-secondary">
                      <span>已选：{selectedFile.name}</span>
                      {detectedFormat ? (
                        <Badge variant="sky">{detectedFormat.toUpperCase()}</Badge>
                      ) : (
                        <Badge variant="warning">未识别格式</Badge>
                      )}
                    </div>
                  ) : null}
                </div>
              )}
            </Field>

            {detectedFormat === 'json' || detectedFormat === 'konla' ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/50 px-3 py-2">
                <span className="text-[12.5px] font-medium text-ink-secondary">写入策略：</span>
                <SegmentedControl<ImportWorkspaceMode>
                  ariaLabel="选择导入模式"
                  value={importMode}
                  onValueChange={setImportMode}
                  options={[
                    { value: 'merge', label: '合并至工作区' },
                    { value: 'replace', label: '覆盖现有工作区' },
                  ]}
                />
              </div>
            ) : null}

            {detectedFormat === 'csv' || detectedFormat === 'tsv' || detectedFormat === 'lift' ? (
              <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 p-3">
                <Field label="导入目标语言项目">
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
                    <Field label="新项目名称（可选）">
                      {({ id }) => (
                        <Input
                          id={id}
                          placeholder="默认取文件名"
                          value={newProjectName}
                          onChange={(e) => setNewProjectName(e.target.value)}
                        />
                      )}
                    </Field>
                    <Field label="语言代码（可选）">
                      {({ id }) => (
                        <Input
                          id={id}
                          className="font-mono uppercase"
                          placeholder="例如：IMP"
                          value={newProjectCode}
                          onChange={(e) => setNewProjectCode(e.target.value.toUpperCase())}
                        />
                      )}
                    </Field>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="flex justify-end">
              <Button
                type="button"
                variant="filled"
                size="sm"
                disabled={!selectedFile || !detectedFormat || importing}
                onClick={() => void handleRunImport()}
                leadingIcon={<Upload className="size-3.5" aria-hidden="true" />}
              >
                {importing ? '正在解析并写入…' : '开始导入'}
              </Button>
            </div>

            {importSummary ? (
              <AlertBanner
                tone="success"
                title={`导入完成（${importSummary.format.toUpperCase()}）`}
                description={[
                  `新增/更新 ${importSummary.projectsImported} 个项目、${importSummary.entriesImported} 条词条、${importSummary.relationsImported} 条关系`,
                  importSummary.assetsImported > 0
                    ? `、${importSummary.assetsImported} 个附加文件`
                    : '',
                  importSummary.unknownFieldsPreserved.length > 0
                    ? `。已保留 ${importSummary.unknownFieldsPreserved.length} 列附加字段（${importSummary.unknownFieldsPreserved.slice(0, 5).join(', ')}）`
                    : '。',
                ].join('')}
              />
            ) : null}

            {importSummary && importSummary.warnings.length > 0 ? (
              <AlertBanner
                tone="warning"
                title={`导入提醒（${importSummary.warnings.length} 项）`}
                description={importSummary.warnings.slice(0, 3).join('；')}
              />
            ) : null}

            {importError ? <AlertBanner tone="error" title="导入失败" description={importError} /> : null}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
