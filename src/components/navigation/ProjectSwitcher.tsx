import { useNavigate } from 'react-router-dom';
import { Check, ChevronsUpDown, FolderKanban, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useActiveProject, useAppStore } from '@/stores/useAppStore';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/Overlays';

export function ProjectSwitcher({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const navigate = useNavigate();
  const projects = useAppStore((s) => s.projects);
  const statsByProject = useAppStore((s) => s.statsByProject);
  const setActiveProject = useAppStore((s) => s.setActiveProject);
  const activeProject = useActiveProject();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="切换当前语言项目"
          className={cn(
            'flex items-center justify-between gap-2 rounded-md border border-divider bg-surface text-left transition-colors duration-fast',
            'hover:bg-state-hover hover:border-outline focus-visible:outline-none',
            compact ? 'h-9 px-2.5 max-w-[170px]' : 'w-full px-3 py-2',
            className
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="tabular-slab inline-flex h-6 min-w-[30px] items-center justify-center rounded-sm bg-surface-subtle px-1.5 text-[11px] font-semibold uppercase text-primary-text border border-divider shrink-0">
              {activeProject?.code ?? '—'}
            </span>
            {!compact ? (
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">
                  {activeProject?.name ?? '暂无项目'}
                </p>
                {activeProject?.autonym && (
                  <p className="text-[11px] text-ink-muted truncate">{activeProject.autonym}</p>
                )}
              </div>
            ) : (
              <span className="text-xs font-medium text-ink truncate">
                {activeProject?.name ?? '选择项目'}
              </span>
            )}
          </div>
          <ChevronsUpDown className="h-3.5 w-3.5 text-ink-muted shrink-0" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-64">
        <div className="px-2.5 py-1.5 text-[11px] font-medium text-ink-muted">
          切换工作语言项目
        </div>
        {projects.length === 0 ? (
          <div className="px-2.5 py-2 text-xs text-ink-muted">当前没有语言项目</div>
        ) : (
          projects.map((p) => {
            const isCurrent = p.id === activeProject?.id;
            const count = statsByProject[p.id]?.entryCount ?? 0;
            return (
              <DropdownMenuItem
                key={p.id}
                onSelect={() => {
                  setActiveProject(p.id);
                }}
                className="justify-between"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-slab text-[11px] uppercase text-primary-text w-8 shrink-0">
                    {p.code}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-[11px] text-ink-muted">{count} 词条</p>
                  </div>
                </div>
                {isCurrent && <Check className="h-4 w-4 text-primary-text shrink-0" />}
              </DropdownMenuItem>
            );
          })
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/projects')}>
          <FolderKanban className="h-4 w-4 text-ink-secondary" />
          <span>管理全部项目</span>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/projects?new=1')}>
          <Plus className="h-4 w-4 text-primary-text" />
          <span>新建人工语言项目</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
