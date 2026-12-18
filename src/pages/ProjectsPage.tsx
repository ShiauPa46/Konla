import {
  ArrowUpDown,
  BookMarked,
  Copy,
  FolderKanban,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/StatusFeedback';
import { CreateProjectDialog } from '@/components/workspace/CreateProjectDialog';
import { ImportExportDialog } from '@/components/workspace/ImportExportDialog';
import { EXAMPLE_PROJECT_IDS } from '@/domain/example-data';
import type { Project } from '@/domain/types';
import { zhCN } from '@/i18n/zh-CN';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function ProjectsPage() {
  const navigate = useNavigate();
  const {
    projects,
    activeProjectId,
    entryCountsByProject,
    selectProject,
    duplicateProject,
    deleteProject,
    loadExampleWorkspace,
    removeExampleWorkspace,
  } = useWorkspaceStore();

  const [createOpen, setCreateOpen] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const hasExampleProjects = projects.some((p) => EXAMPLE_PROJECT_IDS.includes(p.id));

  const handleOpenLexicon = async (projectId: string) => {
    if (projectId !== activeProjectId) {
      await selectProject(projectId);
    }
    navigate('/lexicon');
  };

  const handleOpenProjectSettings = async (projectId: string) => {
    if (projectId !== activeProjectId) {
      await selectProject(projectId);
    }
    navigate('/project-settings');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProject(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="konla-page-enter flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="m-0 flex items-center gap-2.5 font-serif text-[26px] font-bold tracking-tight text-ink sm:text-[30px]">
            <FolderKanban className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
            <span>语言项目</span>
          </h1>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outlined"
              size="sm"
              onClick={() => setImportExportOpen(true)}
              leadingIcon={<ArrowUpDown className="size-3.5" aria-hidden="true" />}
            >
              导入 / 导出
            </Button>
            {hasExampleProjects ? (
              <Button
                variant="tonal"
                size="sm"
                title={zhCN.workspace.examplePurposeHint}
                onClick={() => void removeExampleWorkspace()}
                leadingIcon={<Trash2 className="size-3.5" aria-hidden="true" />}
              >
                {zhCN.workspace.removeExampleButton}
              </Button>
            ) : (
              <Button
                variant="tonal"
                size="sm"
                title={zhCN.workspace.examplePurposeHint}
                onClick={() => void loadExampleWorkspace()}
                leadingIcon={<Sparkles className="size-3.5" aria-hidden="true" />}
              >
                {zhCN.workspace.loadExampleShort}
              </Button>
            )}
            <Button
              variant="filled"
              size="sm"
              onClick={() => setCreateOpen(true)}
              leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
            >
              {zhCN.workspace.createBlankProject}
            </Button>
          </div>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            title={zhCN.workspace.emptyTitle}
            description={zhCN.workspace.emptyDescription}
            footnote={zhCN.workspace.loadExampleMeta}
            primaryAction={
              <Button
                variant="filled"
                size="md"
                onClick={() => void loadExampleWorkspace()}
                leadingIcon={<Sparkles className="size-4" aria-hidden="true" />}
              >
                {zhCN.workspace.loadExampleButton}
              </Button>
            }
            secondaryAction={
              <Button
                variant="outlined"
                size="md"
                onClick={() => setCreateOpen(true)}
                leadingIcon={<Plus className="size-4" aria-hidden="true" />}
              >
                {zhCN.workspace.createBlankProject}
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {projects.map((project) => {
              const isActive = project.id === activeProjectId;
              const entryCount = entryCountsByProject[project.id] ?? 0;

              return (
                <Card
                  key={project.id}
                  variant="outlined"
                  selected={isActive}
                  padding="md"
                  className="flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="sky">{project.code}</Badge>
                        {isActive ? <Badge variant="success">当前激活</Badge> : null}
                      </div>
                      <span className="font-mono text-[11.5px] text-ink-muted">
                        {entryCount} 词条
                      </span>
                    </div>

                    <div>
                      <h2 className="m-0 font-headword text-[18px] font-semibold text-ink">
                        {project.name}
                      </h2>
                      {project.autonym ? (
                        <p className="m-0 mt-0.5 font-headword text-[13px] text-ink-muted">
                          {project.autonym}
                        </p>
                      ) : null}
                    </div>

                    {project.description ? (
                      <p className="m-0 line-clamp-2 text-[13px] leading-relaxed text-ink-secondary">
                        {project.description}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap gap-1.5 pt-1 text-[11.5px] text-ink-muted">
                      <span>{project.writingSystems.length} 文字系统</span>
                      <span>·</span>
                      <span>
                        释义语：{project.glossLanguages.map((lang) => lang.code).join(' / ') || '无'}
                      </span>
                      <span>·</span>
                      <span>{project.posCategories.length} 词性</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line-subtle)] pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant={isActive ? 'filled' : 'tonal'}
                        size="sm"
                        onClick={() => void handleOpenLexicon(project.id)}
                        leadingIcon={<BookMarked className="size-3.5" aria-hidden="true" />}
                      >
                        打开词典
                      </Button>
                      {!isActive ? (
                        <Button
                          variant="outlined"
                          size="sm"
                          onClick={() => void selectProject(project.id)}
                        >
                          设为当前
                        </Button>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`复制 ${project.name}`}
                        title="复制项目"
                        onClick={() => void duplicateProject(project.id)}
                      >
                        <Copy className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`配置 ${project.name}`}
                        title="项目设置"
                        onClick={() => void handleOpenProjectSettings(project.id)}
                      >
                        <SlidersHorizontal className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`删除 ${project.name}`}
                        title="删除项目"
                        onClick={() => setDeleteTarget(project)}
                      >
                        <Trash2 className="size-4 text-[var(--status-error)]" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <CreateProjectDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => navigate('/lexicon')}
      />

      <ImportExportDialog open={importExportOpen} onOpenChange={setImportExportOpen} />

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent
          title="确认删除语言项目"
          description={
            deleteTarget
              ? `将永久删除「${deleteTarget.name}」及其全部词条（${entryCountsByProject[deleteTarget.id] ?? 0} 条）与词汇关联，此操作无法撤销。`
              : undefined
          }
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
            如需备份，请先取消后在「导入 / 导出」中下载语言包或 JSON。
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
