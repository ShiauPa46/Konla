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
import { useI18n } from '@/i18n';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function ProjectsPage() {
  const navigate = useNavigate();
  const { messages } = useI18n();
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
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="m-0 flex items-center gap-2.5 font-serif text-[1.625rem] font-bold tracking-tight text-ink sm:text-[1.875rem]">
            <FolderKanban className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{messages.projects.title}</span>
          </h1>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outlined"
              size="sm"
              onClick={() => setImportExportOpen(true)}
              leadingIcon={<ArrowUpDown className="size-3.5" aria-hidden="true" />}
            >
              {messages.projects.importExport}
            </Button>
            {hasExampleProjects ? (
              <Button
                variant="tonal"
                size="sm"
                title={messages.workspace.examplePurposeHint}
                onClick={() => void removeExampleWorkspace()}
                leadingIcon={<Trash2 className="size-3.5" aria-hidden="true" />}
              >
                {messages.workspace.removeExampleButton}
              </Button>
            ) : (
              <Button
                variant="tonal"
                size="sm"
                title={messages.workspace.examplePurposeHint}
                onClick={() => void loadExampleWorkspace()}
                leadingIcon={<Sparkles className="size-3.5" aria-hidden="true" />}
              >
                {messages.workspace.loadExampleShort}
              </Button>
            )}
            <Button
              variant="filled"
              size="sm"
              onClick={() => setCreateOpen(true)}
              leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
            >
              {messages.workspace.createBlankProject}
            </Button>
          </div>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            title={messages.workspace.emptyTitle}
            description={messages.workspace.emptyDescription}
            footnote={messages.workspace.loadExampleMeta}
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
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="sky" className="uppercase">
                          {project.code.toUpperCase()}
                        </Badge>
                        {isActive ? <Badge variant="success">{messages.projects.activeBadge}</Badge> : null}
                      </div>
                      <span className="font-mono text-[0.7188rem] text-ink-muted">
                        {messages.projects.entriesCount(entryCount)}
                      </span>
                    </div>

                    <div>
                      <h2 className="m-0 font-headword text-[1.125rem] font-semibold text-ink">
                        {project.name}
                      </h2>
                      {project.autonym ? (
                        <p className="m-0 mt-0.5 font-headword text-[0.8125rem] text-ink-muted">
                          {project.autonym}
                        </p>
                      ) : null}
                    </div>

                    {project.description ? (
                      <p className="m-0 line-clamp-2 text-[0.8125rem] leading-relaxed text-ink-secondary">
                        {project.description}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap gap-1.5 pt-1 text-[0.7188rem] text-ink-muted">
                      <span>{messages.projects.writingSystemsCount(project.writingSystems.length)}</span>
                      <span>·</span>
                      <span>
                        {messages.projects.glossLanguagesPrefix}
                        {project.glossLanguages.map((lang) => lang.code).join(' / ') ||
                          messages.projects.noGlossLanguages}
                      </span>
                      <span>·</span>
                      <span>{messages.projects.posCount(project.posCategories.length)}</span>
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
                        {messages.projects.openLexicon}
                      </Button>
                      {!isActive ? (
                        <Button
                          variant="outlined"
                          size="sm"
                          onClick={() => void selectProject(project.id)}
                        >
                          {messages.projects.setActive}
                        </Button>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={messages.projects.duplicateAria(project.name)}
                        title={messages.projects.duplicateTitle}
                        onClick={() => void duplicateProject(project.id)}
                      >
                        <Copy className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={messages.projects.settingsAria(project.name)}
                        title={messages.projects.settingsTitle}
                        onClick={() => void handleOpenProjectSettings(project.id)}
                      >
                        <SlidersHorizontal className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={messages.projects.deleteAria(project.name)}
                        title={messages.projects.deleteTitle}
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
          title={messages.projects.deleteConfirmTitle}
          description={
            deleteTarget
              ? messages.projects.deleteConfirmDesc(
                  deleteTarget.name,
                  entryCountsByProject[deleteTarget.id] ?? 0
                )
              : undefined
          }
          footer={
            <>
              <DialogClose asChild>
                <Button type="button" variant="ghost" size="sm">
                  {messages.projects.cancel}
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
              >
                {deleting ? messages.projects.deleting : messages.projects.confirmDelete}
              </Button>
            </>
          }
        >
          <p className="m-0 text-[0.8125rem] text-ink-secondary">
            {messages.projects.deleteConfirmHint}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
