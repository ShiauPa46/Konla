import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Download,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { backupRepo, entryRepo, projectRepo } from '@/repositories';
import { useActiveProject, useAppStore } from '@/stores/useAppStore';
import { useToastStore } from '@/stores/useToastStore';
import { createId, downloadJsonFile } from '@/lib/utils';
import {
  KonlaBackupSchema,
  type ConlangProject,
  type CustomFieldDefinition,
  type CustomFieldType,
  type GlossLanguage,
  type PosCategory,
  type RelationType,
  type TagDefinition,
  type WritingSystem,
} from '@/types/lexicon';
import { AppShell } from '@/components/navigation/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FileDropzone, RadioGroup, Switch } from '@/components/ui/Controls';
import { Card, EmptyState, SectionHeader } from '@/components/ui/DataDisplay';
import { Alert } from '@/components/ui/Feedback';
import { Input, Textarea } from '@/components/ui/Input';
import { TagInput } from '@/components/ui/MultiSelect';
import {
  Dialog,
  DialogContent,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/Overlays';
import { Select } from '@/components/ui/Select';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export function ProjectSettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const ready = useAppStore((s) => s.ready);
  const refreshProjects = useAppStore((s) => s.refreshProjects);
  const scriptFontMap = useAppStore((s) => s.scriptFontMap);
  const activeProject = useActiveProject();
  const pushToast = useToastStore((s) => s.push);

  const initialTab = searchParams.get('tab') || 'general';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [draft, setDraft] = useState<ConlangProject | null>(null);
  const [posUsageCounts, setPosUsageCounts] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);

  const hasUnsavedSettings =
    Boolean(draft && activeProject) &&
    JSON.stringify(draft) !== JSON.stringify(activeProject);

  // Backup import preview state
  const [importCandidate, setImportCandidate] = useState<{
    raw: unknown;
    projectsCount: number;
    entriesCount: number;
    relationsCount: number;
  } | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importError, setImportError] = useState('');

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (qTab) setActiveTab(qTab);
  }, [searchParams]);

  useEffect(() => {
    if (!activeProject) {
      setDraft(null);
      return;
    }
    setDraft(structuredClone(activeProject));
    if (ready) {
      entryRepo.listEntries(activeProject.id).then((entries) => {
        const counts: Record<string, number> = {};
        for (const e of entries) {
          for (const pid of e.posIds) {
            counts[pid] = (counts[pid] ?? 0) + 1;
          }
        }
        setPosUsageCounts(counts);
      });
    }
  }, [activeProject, ready]);

  if (!activeProject || !draft) {
    return (
      <AppShell
        pageTitle="项目设置"
        breadcrumbs={[{ label: '首页概览', to: '/' }, { label: '项目设置' }]}
      >
        <EmptyState
          title="尚未选择语言项目"
          description="请先创建一个人工语言项目，随后即可在此自定义文字系统、词性与自定义字段。"
          action={
            <Button asChild>
              <Link to="/projects">前往项目管理</Link>
            </Button>
          }
        />
      </AppShell>
    );
  }

  const saveProjectChanges = async (nextDraft: ConlangProject = draft) => {
    if (!nextDraft.name.trim()) {
      pushToast({ variant: 'error', title: '语言名称不能为空' });
      return;
    }
    setSaving(true);
    try {
      await projectRepo.updateProject(nextDraft.id, {
        name: nextDraft.name.trim(),
        autonym: nextDraft.autonym.trim(),
        code: nextDraft.code.trim() || 'con',
        description: nextDraft.description,
        phonologySummary: nextDraft.phonologySummary,
        ipaQuickBar: nextDraft.ipaQuickBar,
        writingSystems: nextDraft.writingSystems,
        glossLanguages: nextDraft.glossLanguages,
        posCategories: nextDraft.posCategories,
        relationTypes: nextDraft.relationTypes,
        tags: nextDraft.tags,
        customFields: nextDraft.customFields,
      });
      await refreshProjects();
      pushToast({ variant: 'success', title: '项目设置已保存' });
    } finally {
      setSaving(false);
    }
  };

  /* ---- Font file upload for custom writing system ---- */
  const handleFontFileUpload = (wsId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const updatedWs = draft.writingSystems.map((w) =>
        w.id === wsId
          ? {
              ...w,
              customFontDataUrl: reader.result as string,
              customFontFileName: file.name,
            }
          : w
      );
      const nextDraft = { ...draft, writingSystems: updatedWs };
      setDraft(nextDraft);
      saveProjectChanges(nextDraft);
    };
    reader.readAsDataURL(file);
  };

  /* ---- Backup Handlers ---- */
  const handleExportActiveProject = async () => {
    const backup = await backupRepo.exportProject(activeProject.id);
    downloadJsonFile(
      `konla-${activeProject.code}-${new Date().toISOString().slice(0, 10)}.json`,
      backup
    );
    pushToast({ variant: 'success', title: `已导出「${activeProject.name}」完整数据` });
  };

  const handleExportAll = async () => {
    const backup = await backupRepo.exportAll();
    downloadJsonFile(`konla-full-backup-${new Date().toISOString().slice(0, 10)}.json`, backup);
    pushToast({ variant: 'success', title: '已导出全部工作区数据' });
  };

  const handleImportFile = async (file: File) => {
    setImportError('');
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const parsed = KonlaBackupSchema.parse(json);
      setImportCandidate({
        raw: json,
        projectsCount: parsed.projects.length,
        entriesCount: parsed.entries.length,
        relationsCount: parsed.relations.length,
      });
    } catch (err) {
      setImportError(
        err instanceof Error
          ? `备份文件格式校验失败：${err.message}`
          : '无法解析 JSON 文件，请确认是否为 Konla 导出格式。'
      );
    }
  };

  const confirmImport = async () => {
    if (!importCandidate) return;
    const result = await backupRepo.importBackup(importCandidate.raw, importMode);
    setImportCandidate(null);
    await refreshProjects();
    pushToast({
      variant: 'success',
      title: '数据恢复成功',
      description: `已导入 ${result.projectsImported} 个项目、${result.entriesImported} 条词条、${result.relationsImported} 条关联。`,
    });
  };

  const handleRestoreDemo = async () => {
    await backupRepo.resetDemoProjects();
    await refreshProjects();
    pushToast({ variant: 'success', title: '已载入示例人工语言项目' });
  };

  return (
    <AppShell
      pageTitle="项目设置"
      breadcrumbs={[
        { label: '首页概览', to: '/' },
        { label: activeProject.name, to: '/lexicon' },
        { label: '项目设置' },
      ]}
    >
      <div className="space-y-6">
        <SectionHeader
          title={`项目设置 · ${activeProject.name}`}
          subtitle="配置专属文字系统、自定义词性、词条关系、扩展字段以及本地 JSON 数据备份"
          motif="stem"
          action={
            <div className="flex items-center gap-2">
              {hasUnsavedSettings && <Badge tone="amber">有未保存更改</Badge>}
              <Button onClick={() => saveProjectChanges()} loading={saving} leftIcon={<Save className="h-4 w-4" />}>
                保存设置
              </Button>
            </div>
          }
        />

        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            setActiveTab(val);
            setSearchParams({ tab: val }, { replace: true });
          }}
        >
          <TabsList>
            <TabsTrigger value="general">基本信息与音系</TabsTrigger>
            <TabsTrigger value="scripts">文字系统与释义语种</TabsTrigger>
            <TabsTrigger value="pos">自定义词性</TabsTrigger>
            <TabsTrigger value="relations">标签与关系类型</TabsTrigger>
            <TabsTrigger value="fields">自定义字段</TabsTrigger>
            <TabsTrigger value="backup">备份与外观偏好</TabsTrigger>
          </TabsList>

          {/* 1. General & Phonology */}
          <TabsContent value="general" className="space-y-4">
            <Card className="p-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="语言名称"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
                <Input
                  label="本族名 (Autonym)"
                  value={draft.autonym}
                  onChange={(e) => setDraft({ ...draft, autonym: e.target.value })}
                  className="font-phonetic"
                />
                <Input
                  label="项目代号"
                  value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                  className="font-slab uppercase"
                />
              </div>

              <Textarea
                label="语言简介"
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />

              <Textarea
                label="音系与音节结构笔记"
                rows={3}
                value={draft.phonologySummary}
                onChange={(e) => setDraft({ ...draft, phonologySummary: e.target.value })}
              />

              <TagInput
                label="IPA 编辑器音位快捷栏"
                hint="输入单个 IPA 符号后按回车添加，词条编辑页中可直接点击插入"
                tags={draft.ipaQuickBar}
                onTagsChange={(ipaQuickBar) => setDraft({ ...draft, ipaQuickBar })}
              />
            </Card>
          </TabsContent>

          {/* 2. Writing Systems & Gloss Languages */}
          <TabsContent value="scripts" className="space-y-6">
            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-medium text-ink">书写与文字系统</h2>
                  <p className="text-xs text-ink-muted">
                    可配置多套书写系统并上传人工语言专属 .woff2 / .ttf 字体文件（含私用区 PUA 字形）。
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="tonal"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const ws: WritingSystem = {
                      id: createId('ws'),
                      name: '新文字系统',
                      code: 'Cust',
                      direction: 'ltr',
                      isPrimary: false,
                    };
                    setDraft({ ...draft, writingSystems: [...draft.writingSystems, ws] });
                  }}
                >
                  新增文字系统
                </Button>
              </div>

              <div className="space-y-3">
                {draft.writingSystems.map((ws) => (
                  <div
                    key={ws.id}
                    className="rounded-md border border-divider bg-surface-subtle/30 p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                      <div className="sm:col-span-4">
                        <Input
                          label="文字名称"
                          value={ws.name}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              writingSystems: draft.writingSystems.map((w) =>
                                w.id === ws.id ? { ...w, name: e.target.value } : w
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          label="ISO/自定义代码"
                          value={ws.code}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              writingSystems: draft.writingSystems.map((w) =>
                                w.id === ws.id ? { ...w, code: e.target.value } : w
                              ),
                            })
                          }
                          className="font-slab"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Select
                          label="书写方向"
                          value={ws.direction}
                          onValueChange={(val) =>
                            setDraft({
                              ...draft,
                              writingSystems: draft.writingSystems.map((w) =>
                                w.id === ws.id ? { ...w, direction: val as 'ltr' | 'rtl' } : w
                              ),
                            })
                          }
                          options={[
                            { value: 'ltr', label: '从左向右 (LTR)' },
                            { value: 'rtl', label: '从右向左 (RTL)' },
                          ]}
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={draft.writingSystems.length <= 1}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              writingSystems: draft.writingSystems.filter((w) => w.id !== ws.id),
                            })
                          }
                          aria-label={`删除 ${ws.name}`}
                          className="text-error hover:bg-error-bg"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-divider-subtle pt-3">
                      <div className="text-xs text-ink-secondary">
                        {ws.customFontFileName ? (
                          <span className="inline-flex items-center gap-2">
                            <Badge tone="success">已绑定自定义字体</Badge>
                            <span
                              className="font-medium text-ink"
                              style={
                                scriptFontMap[ws.id]
                                  ? { fontFamily: `"${scriptFontMap[ws.id]}", var(--font-conlang)` }
                                  : undefined
                              }
                            >
                              {ws.customFontFileName}
                            </span>
                            <button
                              type="button"
                              className="text-error underline"
                              onClick={() => {
                                const nextWs = draft.writingSystems.map((w) =>
                                  w.id === ws.id
                                    ? {
                                        ...w,
                                        customFontDataUrl: undefined,
                                        customFontFileName: undefined,
                                      }
                                    : w
                                );
                                setDraft({ ...draft, writingSystems: nextWs });
                              }}
                            >
                              清除字体
                            </button>
                          </span>
                        ) : (
                          <span>默认使用 Noto Serif / Noto Sans CJK 字体栈渲染。</span>
                        )}
                      </div>

                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-divider bg-surface px-3 py-1.5 text-xs font-medium text-primary-text hover:bg-state-hover">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>上传字体文件 (.woff2/.ttf)</span>
                        <input
                          type="file"
                          accept=".woff2,.woff,.ttf,.otf"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFontFileUpload(ws.id, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-medium text-ink">释义目标语种</h2>
                  <p className="text-xs text-ink-muted">
                    词条每个义项将按此语种列表提供平行释义与例句译文输入框。
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="tonal"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const gl: GlossLanguage = {
                      code: `lang_${draft.glossLanguages.length + 1}`,
                      label: '新释义语种',
                      isPrimary: false,
                    };
                    setDraft({ ...draft, glossLanguages: [...draft.glossLanguages, gl] });
                  }}
                >
                  添加释义语种
                </Button>
              </div>

              <div className="space-y-2.5">
                {draft.glossLanguages.map((lang, idx) => (
                  <div
                    key={`${lang.code}-${idx}`}
                    className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 items-end rounded-md border border-divider p-3"
                  >
                    <div className="sm:col-span-4">
                      <Input
                        label="语言代码 (如 zh-CN / en / ja)"
                        value={lang.code}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            glossLanguages: draft.glossLanguages.map((g, i) =>
                              i === idx ? { ...g, code: e.target.value } : g
                            ),
                          })
                        }
                        className="font-slab"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <Input
                        label="显示名称"
                        value={lang.label}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            glossLanguages: draft.glossLanguages.map((g, i) =>
                              i === idx ? { ...g, label: e.target.value } : g
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="sm:col-span-3 flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant={lang.isPrimary ? 'tonal' : 'outline'}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            glossLanguages: draft.glossLanguages.map((g, i) => ({
                              ...g,
                              isPrimary: i === idx,
                            })),
                          })
                        }
                      >
                        {lang.isPrimary ? '主释义语种' : '设为主语种'}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={draft.glossLanguages.length <= 1}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            glossLanguages: draft.glossLanguages.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label={`移除语种 ${lang.label}`}
                        className="text-error hover:bg-error-bg"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* 3. Custom POS Categories */}
          <TabsContent value="pos" className="space-y-4">
            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-medium text-ink">自定义词性分类</h2>
                  <p className="text-xs text-ink-muted">
                    自由定义符合当前人工语言语法类型学的词性（例如有生名词、静态谓词、类词缀、助词）。
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="tonal"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const next: PosCategory = {
                      id: createId('pos'),
                      name: '新词性',
                      abbr: 'POS',
                      tone: 'sky',
                      order: draft.posCategories.length,
                    };
                    setDraft({ ...draft, posCategories: [...draft.posCategories, next] });
                  }}
                >
                  添加词性
                </Button>
              </div>

              <div className="space-y-2.5">
                {draft.posCategories.map((pos) => {
                  const refCount = posUsageCounts[pos.id] ?? 0;
                  return (
                    <div
                      key={pos.id}
                      className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end rounded-md border border-divider p-3"
                    >
                      <div className="sm:col-span-4">
                        <Input
                          label="词性名称"
                          value={pos.name}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              posCategories: draft.posCategories.map((p) =>
                                p.id === pos.id ? { ...p, name: e.target.value } : p
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          label="缩写标记"
                          value={pos.abbr}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              posCategories: draft.posCategories.map((p) =>
                                p.id === pos.id ? { ...p, abbr: e.target.value } : p
                              ),
                            })
                          }
                          className="font-slab"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Select
                          label="色标色调"
                          value={pos.tone}
                          onValueChange={(val) =>
                            setDraft({
                              ...draft,
                              posCategories: draft.posCategories.map((p) =>
                                p.id === pos.id
                                  ? { ...p, tone: val as PosCategory['tone'] }
                                  : p
                              ),
                            })
                          }
                          options={[
                            { value: 'sky', label: '勿忘草蓝 (Sky)' },
                            { value: 'mist', label: '雾蓝 (Mist)' },
                            { value: 'sage', label: '鼠尾草绿 (Sage)' },
                            { value: 'amber', label: '花蕊琥珀 (Amber)' },
                            { value: 'ink', label: '墨蓝灰 (Ink)' },
                          ]}
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center justify-between gap-2">
                        <span className="tabular-slab text-xs text-ink-muted">
                          引用 {refCount}
                        </span>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            if (
                              refCount > 0 &&
                              !window.confirm(
                                `词性「${pos.name}」正被 ${refCount} 个词条引用，仍要移除吗？`
                              )
                            ) {
                              return;
                            }
                            setDraft({
                              ...draft,
                              posCategories: draft.posCategories.filter((p) => p.id !== pos.id),
                            });
                          }}
                          aria-label={`删除词性 ${pos.name}`}
                          className="text-error hover:bg-error-bg"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </TabsContent>

          {/* 4. Tags & Relation Types */}
          <TabsContent value="relations" className="space-y-6">
            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-medium text-ink">词汇关联关系类型</h2>
                  <p className="text-xs text-ink-muted">
                    定义单向（如“派生自 ↔ 派生出”）或双向对称（如“同源词”）词条关联关系。
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="tonal"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const rt: RelationType = {
                      id: createId('rt'),
                      name: '关联词',
                      inverseName: '关联词',
                      isSymmetric: true,
                      order: draft.relationTypes.length,
                    };
                    setDraft({ ...draft, relationTypes: [...draft.relationTypes, rt] });
                  }}
                >
                  添加关系类型
                </Button>
              </div>

              <div className="space-y-3">
                {draft.relationTypes.map((rt) => (
                  <div
                    key={rt.id}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end rounded-md border border-divider p-3"
                  >
                    <div className="sm:col-span-4">
                      <Input
                        label="正向关系名称"
                        value={rt.name}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            relationTypes: draft.relationTypes.map((r) =>
                              r.id === rt.id ? { ...r, name: e.target.value } : r
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <Input
                        label="反向关系名称"
                        disabled={rt.isSymmetric}
                        value={rt.isSymmetric ? rt.name : rt.inverseName}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            relationTypes: draft.relationTypes.map((r) =>
                              r.id === rt.id ? { ...r, inverseName: e.target.value } : r
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="sm:col-span-3 pb-1">
                      <Switch
                        label="双向对称"
                        checked={rt.isSymmetric}
                        onCheckedChange={(isSymmetric) =>
                          setDraft({
                            ...draft,
                            relationTypes: draft.relationTypes.map((r) =>
                              r.id === rt.id ? { ...r, isSymmetric } : r
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            relationTypes: draft.relationTypes.filter((r) => r.id !== rt.id),
                          })
                        }
                        aria-label={`删除关系 ${rt.name}`}
                        className="text-error hover:bg-error-bg"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-medium text-ink">项目标签库</h2>
                  <p className="text-xs text-ink-muted">用于语义域、词源来源或教学分级标签管理。</p>
                </div>
                <Button
                  size="sm"
                  variant="tonal"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const tag: TagDefinition = {
                      id: createId('tag'),
                      name: '新标签',
                      colorTone: 'mist',
                    };
                    setDraft({ ...draft, tags: [...draft.tags, tag] });
                  }}
                >
                  添加标签
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {draft.tags.map((tag) => (
                  <div
                    key={tag.id}
                    className="flex items-end gap-2 rounded-md border border-divider p-2.5"
                  >
                    <Input
                      label="标签名"
                      value={tag.name}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          tags: draft.tags.map((t) =>
                            t.id === tag.id ? { ...t, name: e.target.value } : t
                          ),
                        })
                      }
                      wrapperClassName="flex-1"
                    />
                    <Select
                      label="色调"
                      value={tag.colorTone}
                      onValueChange={(val) =>
                        setDraft({
                          ...draft,
                          tags: draft.tags.map((t) =>
                            t.id === tag.id
                              ? { ...t, colorTone: val as TagDefinition['colorTone'] }
                              : t
                          ),
                        })
                      }
                      options={[
                        { value: 'sky', label: '晴空蓝' },
                        { value: 'mist', label: '雾蓝' },
                        { value: 'sage', label: '鼠尾草' },
                        { value: 'amber', label: '琥珀' },
                      ]}
                      className="w-28"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          tags: draft.tags.filter((t) => t.id !== tag.id),
                        })
                      }
                      aria-label={`删除标签 ${tag.name}`}
                      className="text-error hover:bg-error-bg"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* 5. Custom Fields */}
          <TabsContent value="fields" className="space-y-4">
            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-medium text-ink">词条自定义字段架构</h2>
                  <p className="text-xs text-ink-muted">
                    所有自定义字段会立即同步渲染到「词条编辑器 → E · 项目自定义字段」中。
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="tonal"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const cf: CustomFieldDefinition = {
                      id: createId('cf'),
                      key: `field_${draft.customFields.length + 1}`,
                      label: '新建语言学属性',
                      type: 'text',
                      options: [],
                      required: false,
                      order: draft.customFields.length,
                    };
                    setDraft({ ...draft, customFields: [...draft.customFields, cf] });
                  }}
                >
                  新增字段
                </Button>
              </div>

              {draft.customFields.length === 0 ? (
                <p className="text-sm text-ink-muted py-4">
                  当前项目尚未定义额外属性字段，点击右上角“新增字段”添加（如变格组别、音变规律或核心词标记）。
                </p>
              ) : (
                <div className="space-y-3">
                  {draft.customFields.map((field) => (
                    <div
                      key={field.id}
                      className="rounded-md border border-divider p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                        <div className="sm:col-span-4">
                          <Input
                            label="字段显示名称"
                            value={field.label}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                customFields: draft.customFields.map((f) =>
                                  f.id === field.id ? { ...f, label: e.target.value } : f
                                ),
                              })
                            }
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <Input
                            label="字段键名 (Key)"
                            value={field.key}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                customFields: draft.customFields.map((f) =>
                                  f.id === field.id ? { ...f, key: e.target.value } : f
                                ),
                              })
                            }
                            className="font-slab"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <Select
                            label="控件类型"
                            value={field.type}
                            onValueChange={(val) =>
                              setDraft({
                                ...draft,
                                customFields: draft.customFields.map((f) =>
                                  f.id === field.id
                                    ? { ...f, type: val as CustomFieldType }
                                    : f
                                ),
                              })
                            }
                            options={[
                              { value: 'text', label: '单行文本' },
                              { value: 'textarea', label: '多行备注' },
                              { value: 'select', label: '单选下拉' },
                              { value: 'multiselect', label: '多选标签' },
                              { value: 'boolean', label: '布尔开关' },
                              { value: 'number', label: '数值' },
                            ]}
                          />
                        </div>
                        <div className="sm:col-span-2 flex justify-end">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                customFields: draft.customFields.filter(
                                  (f) => f.id !== field.id
                                ),
                              })
                            }
                            aria-label={`删除字段 ${field.label}`}
                            className="text-error hover:bg-error-bg"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>

                      {(field.type === 'select' || field.type === 'multiselect') && (
                        <TagInput
                          label="预设候选项（回车添加）"
                          tags={field.options}
                          onTagsChange={(options) =>
                            setDraft({
                              ...draft,
                              customFields: draft.customFields.map((f) =>
                                f.id === field.id ? { ...f, options } : f
                              ),
                            })
                          }
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          {/* 6. Backup, Restore & Preferences */}
          <TabsContent value="backup" className="space-y-6">
            <Card className="p-5 space-y-4">
              <h2 className="text-base font-medium text-ink">外观与主题偏好</h2>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-sm text-ink">明暗配色方案（晨光暖白 / 暮色墨蓝）</p>
                  <p className="text-xs text-ink-muted">
                    默认跟随系统设置，亦可手动固定为晨光浅色或暮色暗色。
                  </p>
                </div>
                <ThemeToggle variant="segmented" />
              </div>
            </Card>

            <Card className="p-5 space-y-5">
              <div>
                <h2 className="text-base font-medium text-ink">Local-first 数据导出与恢复</h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  第一版所有词典数据均存储在您的浏览器 IndexedDB 中，可随时导出完整 JSON 备份并迁移至其他设备。
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  variant="tonal"
                  onClick={handleExportActiveProject}
                  leftIcon={<Download className="h-4 w-4" />}
                >
                  导出当前项目 ({activeProject.name})
                </Button>
                <Button
                  variant="outline"
                  onClick={handleExportAll}
                  leftIcon={<Download className="h-4 w-4" />}
                >
                  导出全工作区完整备份
                </Button>
                <Button
                  variant="ghost"
                  onClick={handleRestoreDemo}
                  leftIcon={<RotateCcw className="h-4 w-4" />}
                >
                  重新载入示例语言项目
                </Button>
              </div>

              <div className="border-t border-divider-subtle pt-4 space-y-3">
                <FileDropzone
                  accept=".json,application/json"
                  title="导入 Konla JSON 备份文件"
                  description="导入前将通过 Zod 结构校验，并提示您选择合并写入或覆盖替换。"
                  onFileSelected={handleImportFile}
                />
                {importError && <Alert variant="error" title={importError} />}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Backup Import Preview Dialog */}
      <Dialog
        open={Boolean(importCandidate)}
        onOpenChange={(o) => !o && setImportCandidate(null)}
      >
        <DialogContent
          title="确认导入备份数据"
          description="文件已通过 Konla Schema v1 校验，请选择写入方式。"
        >
          {importCandidate && (
            <div className="space-y-4">
              <div className="rounded-md border border-divider bg-surface-subtle/50 p-3 text-sm space-y-1">
                <p>
                  包含语言项目：
                  <strong className="tabular-slab ml-1">{importCandidate.projectsCount}</strong> 个
                </p>
                <p>
                  包含词条记录：
                  <strong className="tabular-slab ml-1">{importCandidate.entriesCount}</strong> 条
                </p>
                <p>
                  包含词汇关联：
                  <strong className="tabular-slab ml-1">{importCandidate.relationsCount}</strong> 条
                </p>
              </div>

              <RadioGroup
                ariaLabel="导入模式"
                value={importMode}
                onValueChange={(v) => setImportMode(v as 'merge' | 'replace')}
                options={[
                  {
                    value: 'merge',
                    label: '合并导入（推荐）',
                    description: '保留现有其他项目与词条，仅新增或更新同 ID 记录。',
                  },
                  {
                    value: 'replace',
                    label: '覆盖清空现有数据',
                    description: '清空本地全部现存词库后，完全恢复为备份文件内容。',
                  },
                ]}
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-divider-subtle">
                <Button variant="ghost" onClick={() => setImportCandidate(null)}>
                  取消
                </Button>
                <Button onClick={confirmImport}>执行导入</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
