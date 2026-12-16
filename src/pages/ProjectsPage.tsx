import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  Download,
  Edit3,
  FolderPlus,
  LayoutGrid,
  List,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { backupRepo, projectRepo } from '@/repositories';
import { useActiveProject, useAppStore } from '@/stores/useAppStore';
import { useToastStore } from '@/stores/useToastStore';
import { buildProjectFromTemplate, type ProjectTemplateKind } from '@/lib/projectTemplates';
import { downloadJsonFile, formatRelativeTime } from '@/lib/utils';
import type { ConlangProject } from '@/types/lexicon';
import { AppShell } from '@/components/navigation/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, RuledList, SectionHeader } from '@/components/ui/DataDisplay';
import { Input, SearchInput, Textarea } from '@/components/ui/Input';
import { Dialog, DialogContent } from '@/components/ui/Overlays';
import { Select } from '@/components/ui/Select';

export function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const projects = useAppStore((s) => s.projects);
  const statsByProject = useAppStore((s) => s.statsByProject);
  const activeProject = useActiveProject();
  const setActiveProject = useAppStore((s) => s.setActiveProject);
  const refreshProjects = useAppStore((s) => s.refreshProjects);
  const pushToast = useToastStore((s) => s.push);

  const [query, setQuery] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  // Create / Edit dialog state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ConlangProject | null>(null);
  const [templateKind, setTemplateKind] = useState<ProjectTemplateKind>('root-analytical');
  const [name, setName] = useState('');
  const [autonym, setAutonym] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [phonologySummary, setPhonologySummary] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirm dialog state
  const [deleteTarget, setDeleteTarget] = useState<ConlangProject | null>(null);

  const openCreateModal = () => {
    setEditingProject(null);
    setTemplateKind('root-analytical');
    setName('');
    setAutonym('');
    setCode('');
    setDescription('');
    setPhonologySummary('');
    setFormError('');
    setEditorOpen(true);
  };

  const openEditModal = (project: ConlangProject) => {
    setEditingProject(project);
    setName(project.name);
    setAutonym(project.autonym);
    setCode(project.code);
    setDescription(project.description);
    setPhonologySummary(project.phonologySummary);
    setFormError('');
    setEditorOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filtered = projects.filter((p) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.autonym.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('请填写语言项目名称。');
      return;
    }
    const cleanCode = (code.trim() || name.trim().slice(0, 3)).toLowerCase();
    setSaving(true);
    try {
      if (editingProject) {
        await projectRepo.updateProject(editingProject.id, {
          name: name.trim(),
          autonym: autonym.trim(),
          code: cleanCode,
          description: description.trim(),
          phonologySummary: phonologySummary.trim(),
        });
        await refreshProjects();
        pushToast({ variant: 'success', title: `已更新语言项目「${name.trim()}」` });
      } else {
        const payload = buildProjectFromTemplate(templateKind, {
          name: name.trim(),
          autonym: autonym.trim(),
          code: cleanCode,
          description: description.trim(),
          phonologySummary: phonologySummary.trim(),
        });
        const created = await projectRepo.createProject(payload);
        await setActiveProject(created.id);
        pushToast({
          variant: 'success',
          title: `已创建项目「${created.name}」`,
          description: '已自动切换为当前工作语言。',
        });
      }
      setEditorOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const targetName = deleteTarget.name;
    await projectRepo.deleteProject(deleteTarget.id);
    await refreshProjects();
    setDeleteTarget(null);
    pushToast({ variant: 'info', title: `已删除项目「${targetName}」` });
  };

  const handleExportProject = async (proj: ConlangProject) => {
    const backup = await backupRepo.exportProject(proj.id);
    downloadJsonFile(`konla-${proj.code}-${new Date().toISOString().slice(0, 10)}.json`, backup);
    pushToast({ variant: 'success', title: `已导出「${proj.name}」完整 JSON 备份` });
  };

  const handleRestoreDemo = async () => {
    await backupRepo.resetDemoProjects();
    await refreshProjects();
    pushToast({ variant: 'success', title: '已载入示例人工语言项目' });
  };

  return (
    <AppShell
      pageTitle="项目管理"
      breadcrumbs={[{ label: '首页概览', to: '/' }, { label: '项目管理' }]}
    >
      <div className="space-y-6">
        <SectionHeader
          title="人工语言项目管理"
          subtitle="为每门人工语言建立独立的书写系统、音系、自定义词性与词汇库"
          motif="petal"
          action={
            <Button onClick={openCreateModal} leftIcon={<FolderPlus className="h-4 w-4" />}>
              新建语言项目
            </Button>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SearchInput
            value={query}
            onValueChange={setQuery}
            placeholder="搜索语言名称、本族名、代号…"
            wrapperClassName="w-full sm:w-80"
          />

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-divider bg-surface p-0.5">
              <button
                type="button"
                aria-label="卡片视图"
                aria-pressed={view === 'grid'}
                onClick={() => setView('grid')}
                className={`rounded-sm p-1.5 transition-colors ${
                  view === 'grid' ? 'bg-state-selected text-primary-text' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="列表视图"
                aria-pressed={view === 'list'}
                onClick={() => setView('list')}
                className={`rounded-sm p-1.5 transition-colors ${
                  view === 'list' ? 'bg-state-selected text-primary-text' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title={projects.length === 0 ? '尚未建立任何语言项目' : '未找到匹配的语言项目'}
            description={
              projects.length === 0
                ? '您可以创建一个全新的空白或预设语言项目，也可以重新载入示例语言以供参考。'
                : '请尝试修改搜索关键词。'
            }
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={openCreateModal}>新建语言项目</Button>
                {projects.length === 0 && (
                  <Button variant="outline" onClick={handleRestoreDemo} leftIcon={<RotateCcw className="h-4 w-4" />}>
                    载入示例项目
                  </Button>
                )}
              </div>
            }
          />
        ) : view === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((proj) => {
              const isCurrent = proj.id === activeProject?.id;
              const stats = statsByProject[proj.id];
              return (
                <Card key={proj.id} selected={isCurrent} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="tabular-slab rounded-sm bg-surface-subtle px-2 py-0.5 text-xs font-semibold uppercase text-primary-text border border-divider">
                            {proj.code}
                          </span>
                          <h2 className="font-display text-xl font-medium text-ink">
                            {proj.name}
                          </h2>
                          {isCurrent && (
                            <Badge tone="sky">
                              <Check className="h-3 w-3" aria-hidden="true" /> 当前项目
                            </Badge>
                          )}
                        </div>
                        {proj.autonym && (
                          <p className="mt-1 font-phonetic text-sm text-ink-secondary">
                            本族名：{proj.autonym}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-ink-muted shrink-0">
                        {formatRelativeTime(proj.lastOpenedAt)}
                      </span>
                    </div>

                    {proj.description && (
                      <p className="text-sm text-ink-secondary leading-relaxed">
                        {proj.description}
                      </p>
                    )}

                    {proj.phonologySummary && (
                      <div className="rounded-sm border border-divider-subtle bg-surface-subtle/40 px-3 py-2 text-xs text-ink-secondary">
                        <span className="font-medium text-ink">音系：</span>
                        {proj.phonologySummary}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 text-xs text-ink-muted">
                      <span className="tabular-slab text-ink font-medium">
                        {stats?.entryCount ?? 0} 词条
                      </span>
                      <span>·</span>
                      <span className="tabular-slab">{stats?.relationCount ?? 0} 关联</span>
                      <span>·</span>
                      <span>{proj.writingSystems.map((w) => w.name).join(' / ')}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-divider-subtle pt-3">
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={isCurrent ? 'tonal' : 'primary'}
                        onClick={async () => {
                          await setActiveProject(proj.id);
                          navigate('/lexicon');
                        }}
                      >
                        {isCurrent ? '进入词典' : '切换并打开'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditModal(proj)}
                        leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                      >
                        编辑信息
                      </Button>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`导出 ${proj.name}`}
                        onClick={() => handleExportProject(proj)}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`删除 ${proj.name}`}
                        onClick={() => setDeleteTarget(proj)}
                        className="text-error hover:bg-error-bg"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <RuledList>
            {filtered.map((proj) => {
              const isCurrent = proj.id === activeProject?.id;
              const stats = statsByProject[proj.id];
              return (
                <li
                  key={proj.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3 py-3.5 hover:bg-state-hover transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-slab text-xs font-semibold uppercase text-primary-text">
                        [{proj.code}]
                      </span>
                      <span className="font-display text-base font-medium text-ink">
                        {proj.name}
                      </span>
                      {proj.autonym && (
                        <span className="text-xs text-ink-muted">({proj.autonym})</span>
                      )}
                      {isCurrent && <Badge tone="sky">当前工作语言</Badge>}
                    </div>
                    <p className="text-xs text-ink-muted truncate">
                      {stats?.entryCount ?? 0} 词条 · {proj.writingSystems.length} 文字系统 · 更新于{' '}
                      {formatRelativeTime(proj.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={isCurrent ? 'tonal' : 'outline'}
                      onClick={async () => {
                        await setActiveProject(proj.id);
                        navigate('/lexicon');
                      }}
                    >
                      打开词典
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => openEditModal(proj)}>
                      编辑
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`删除 ${proj.name}`}
                      onClick={() => setDeleteTarget(proj)}
                      className="text-error hover:bg-error-bg"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </RuledList>
        )}
      </div>

      {/* Create / Edit Project Modal */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent
          title={editingProject ? `编辑项目：${editingProject.name}` : '新建人工语言项目'}
          description="语言学分类、文字系统与自定义字段可在创建后于「项目设置」中随时深度定制。"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                label="语言名称"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：星落语"
                error={formError}
                wrapperClassName="sm:col-span-2"
              />
              <Input
                label="语言代号"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="例如：stl"
                className="font-slab uppercase"
              />
            </div>

            <Input
              label="本族名 (Autonym)"
              value={autonym}
              onChange={(e) => setAutonym(e.target.value)}
              placeholder="该语言母语者对语言的自称，如 Narvëa"
              className="font-phonetic"
            />

            {!editingProject && (
              <Select
                label="初始语言学体系模板"
                value={templateKind}
                onValueChange={(v) => setTemplateKind(v as ProjectTemplateKind)}
                options={[
                  {
                    value: 'root-analytical',
                    label: '通用词根与派生型模板',
                    description: '含原始词根、词缀、有生/无生名词及双语释义配置',
                  },
                  {
                    value: 'agglutinative',
                    label: '黏着语 / 作格型模板',
                    description: '含作格/通格动词、格标记后缀与元音和谐自定义字段',
                  },
                  {
                    value: 'blank',
                    label: '极简空白体系',
                    description: '仅保留基础实体词、谓词与助词，适合从零搭建专属体系',
                  },
                ]}
              />
            )}

            <Textarea
              label="语言简介"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="记录语系背景、使用者设定或创作目标…"
            />

            <Textarea
              label="音系概览（可选）"
              rows={2}
              value={phonologySummary}
              onChange={(e) => setPhonologySummary(e.target.value)}
              placeholder="例如：音节结构 (C)V(N)，五元音系统…"
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-divider-subtle">
              <Button variant="ghost" onClick={() => setEditorOpen(false)}>
                取消
              </Button>
              <Button type="submit" loading={saving}>
                {editingProject ? '保存更改' : '创建并切换至此项目'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Project Confirm Modal */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent
          title="确认删除语言项目"
          description="此操作将永久清除本地 IndexedDB 中的该项目及其全部词条与词源关系，建议先导出备份。"
        >
          {deleteTarget && (
            <div className="space-y-4">
              <p className="text-sm text-ink-secondary leading-relaxed">
                确定要删除 <strong className="text-ink">{deleteTarget.name}</strong>（共{' '}
                <span className="tabular-slab font-medium text-ink">
                  {statsByProject[deleteTarget.id]?.entryCount ?? 0}
                </span>{' '}
                条词条）吗？
              </p>
              <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-divider-subtle">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExportProject(deleteTarget)}
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                >
                  先导出 JSON 备份
                </Button>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
                    取消
                  </Button>
                  <Button variant="danger" onClick={handleDelete}>
                    确认永久删除
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
