import {
  ArrowUpDown,
  ExternalLink,
  Palette,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KonlaLogo } from '@/components/brand/KonlaLogo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/Dialog';
import { HeadwordFontSwitcher } from '@/components/ui/HeadwordFontSwitcher';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { ImportExportDialog } from '@/components/workspace/ImportExportDialog';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function SettingsPage() {
  const {
    driverName,
    projects,
    entryCountsByProject,
    loadExampleWorkspace,
    clearAllData,
  } = useWorkspaceStore();

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const totalEntries = Object.values(entryCountsByProject).reduce((sum, n) => sum + n, 0);

  const handleConfirmClear = async () => {
    setClearing(true);
    try {
      await clearAllData();
      setClearConfirmOpen(false);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="konla-page-enter flex-1 overflow-y-auto px-4 py-5 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-5">
        <h1 className="m-0 flex items-center gap-2 font-ui text-[17px] font-semibold text-ink">
          <Settings className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
          <span>全局设置</span>
        </h1>

        {/* 1. 外观与字体 */}
        <Card variant="outlined" padding="md" className="space-y-4">
          <h2 className="m-0 border-b border-[var(--line-subtle)] pb-2.5 font-ui text-[15px] font-semibold text-ink">
            外观与字体
          </h2>

          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13.5px] font-medium text-ink">界面主题</span>
              <ThemeSwitcher variant="tri-state" />
            </div>

            <div className="space-y-2.5 border-t border-[var(--line-subtle)] pt-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[13.5px] font-medium text-ink">词头字体</span>
                <HeadwordFontSwitcher />
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/55 px-3 py-2">
                <span className="font-headword text-[16px] font-semibold text-ink">
                  myosótë · lúmen · *luH- · Narvëa · Тарха · қалма · сүрүт
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* 2. 数据与备份 */}
        <Card variant="outlined" padding="md" className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-2.5">
            <h2 className="m-0 font-ui text-[15px] font-semibold text-ink">数据与备份</h2>
            <span className="text-[12.5px] text-ink-muted">
              {projects.length} 个项目 · {totalEntries} 条词条
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outlined"
              size="sm"
              onClick={() => setImportExportOpen(true)}
              leadingIcon={<ArrowUpDown className="size-3.5" aria-hidden="true" />}
            >
              导入 / 导出
            </Button>

            <Button
              variant="tonal"
              size="sm"
              onClick={() => void loadExampleWorkspace()}
              leadingIcon={<Sparkles className="size-3.5" aria-hidden="true" />}
            >
              载入示例项目
            </Button>

            <Button variant="outlined" size="sm" asChild>
              <Link to="/project-settings">
                <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                <span>当前项目设置</span>
              </Link>
            </Button>

            <Button
              variant="danger"
              size="sm"
              disabled={projects.length === 0}
              onClick={() => setClearConfirmOpen(true)}
              leadingIcon={<Trash2 className="size-3.5" aria-hidden="true" />}
            >
              清空全部数据
            </Button>
          </div>
        </Card>

        {/* 3. 开发者设置（含设计规范工坊入口） */}
        <CollapsibleSection title="开发者设置" defaultOpen={false}>
          <div className="space-y-3">
            <div className="grid gap-2.5 text-[12.5px] sm:grid-cols-3">
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3 py-2">
                <span className="block text-[11px] text-ink-muted">存储方式</span>
                <span className="font-mono font-semibold text-ink">{driverName}</span>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3 py-2">
                <span className="block text-[11px] text-ink-muted">项目数</span>
                <span className="font-display text-[16px] font-semibold text-ink">
                  {projects.length}
                </span>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3 py-2">
                <span className="block text-[11px] text-ink-muted">词条数</span>
                <span className="font-display text-[16px] font-semibold text-ink">
                  {totalEntries}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outlined" size="sm" asChild>
                <Link to="/design-system">
                  <Palette className="size-3.5" aria-hidden="true" />
                  <span>打开设计规范工坊</span>
                </Link>
              </Button>
            </div>
          </div>
        </CollapsibleSection>

        {/* 4. 关于 Konla */}
        <Card variant="tonal" padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <KonlaLogo variant="spine-cyme" size={28} subtitle="Conlang Studio" />
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="sky">v0.1.0</Badge>
              <Badge variant="sage">GNU AGPL-3.0</Badge>
            </div>
          </div>

          <p className="m-0 text-[13px] text-ink-secondary">
            面向人造语言创作者的离线词典工具，词典数据保存在本机。
          </p>

          <div className="flex flex-wrap items-center gap-4 border-t border-[var(--line-subtle)] pt-3 text-[12.5px]">
            <a
              href="https://ShiauPa.top"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--color-primary)] hover:underline"
            >
              <span>作者主页 · ShiauPa.top</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/ShiauPa46/Konla"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--color-primary)] hover:underline"
            >
              <span>GitHub · ShiauPa46/Konla</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </Card>
      </div>

      <ImportExportDialog open={importExportOpen} onOpenChange={setImportExportOpen} />

      <Dialog open={clearConfirmOpen} onOpenChange={setClearConfirmOpen}>
        <DialogContent
          title="确认清空全部数据"
          description="将删除本机保存的所有语言项目、词条、关联关系与自定义字体，且无法恢复。"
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
                disabled={clearing}
                onClick={() => void handleConfirmClear()}
              >
                {clearing ? '清空中…' : '确认清空'}
              </Button>
            </>
          }
        >
          <p className="m-0 text-[13px] text-ink-secondary">
            清空后仍可随时重新新建项目或载入示例语言。
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
