import {
  ArrowUpDown,
  Download,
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
import { APP_VERSION, CHANGELOG_ENTRIES } from '@/data/changelog';
import { EXAMPLE_PROJECT_IDS } from '@/domain/example-data';
import { zhCN } from '@/i18n/zh-CN';
import { usePwaInstall } from '@/lib/pwa-install';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function SettingsPage() {
  const {
    driverName,
    projects,
    entryCountsByProject,
    loadExampleWorkspace,
    removeExampleWorkspace,
    clearAllData,
  } = useWorkspaceStore();

  const { isInstalled, canPromptInstall, isIosSafari, promptInstall } = usePwaInstall();

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const totalEntries = Object.values(entryCountsByProject).reduce((sum, n) => sum + n, 0);
  const hasExampleProjects = projects.some((p) => EXAMPLE_PROJECT_IDS.includes(p.id));
  const latestRelease = CHANGELOG_ENTRIES[0];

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
    <div className="konla-page-enter flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <h1 className="m-0 flex items-center gap-2.5 font-serif text-[26px] font-bold tracking-tight text-ink sm:text-[30px]">
          <Settings className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
          <span>全局设置</span>
        </h1>

        {/* 1. 外观与字体 */}
        <Card variant="outlined" padding="md" className="space-y-4">
          <h2 className="m-0 border-b border-[var(--line-subtle)] pb-3 font-ui text-[15px] font-semibold text-ink">
            外观与字体
          </h2>

          <div className="divide-y divide-[var(--line-subtle)]">
            <div className="flex flex-wrap items-center justify-between gap-4 py-3 first:pt-1">
              <span className="text-[14px] font-medium text-ink">界面主题</span>
              <ThemeSwitcher variant="tri-state" />
            </div>

            <div className="space-y-3 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="text-[14px] font-medium text-ink">词头字体</span>
                <HeadwordFontSwitcher />
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)]/55 px-4 py-3">
                <span className="font-headword text-[16px] font-semibold text-ink">
                  myosótë · lúmen · *luH- · Narvëa · Тарха · қалма · сүрүт
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* 2. 数据与备份 */}
        <Card variant="outlined" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-3">
            <h2 className="m-0 font-ui text-[15px] font-semibold text-ink">数据与备份</h2>
            <span className="text-[12.5px] text-ink-muted">
              {projects.length} 个项目 · {totalEntries} 条词条
            </span>
          </div>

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
                onClick={() => void removeExampleWorkspace()}
                leadingIcon={<Trash2 className="size-3.5" aria-hidden="true" />}
              >
                {zhCN.workspace.removeExampleButton}
              </Button>
            ) : (
              <Button
                variant="tonal"
                size="sm"
                onClick={() => void loadExampleWorkspace()}
                leadingIcon={<Sparkles className="size-3.5" aria-hidden="true" />}
              >
                {zhCN.workspace.loadExampleShort}
              </Button>
            )}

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

          <p className="m-0 text-[12px] text-ink-muted">{zhCN.workspace.examplePurposeHint}</p>
        </Card>

        {/* 3. 开发者设置（含设计规范工坊入口） */}
        <CollapsibleSection title="开发者设置" defaultOpen={false}>
          <div className="space-y-4">
            <div className="grid gap-3 text-[12.5px] sm:grid-cols-3">
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5">
                <span className="block text-[11px] text-ink-muted">存储方式</span>
                <span className="font-mono font-semibold text-ink">{driverName}</span>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5">
                <span className="block text-[11px] text-ink-muted">项目数</span>
                <span className="font-display text-[16px] font-semibold text-ink">
                  {projects.length}
                </span>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5">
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

        {/* 4. 关于 Konla 与更新日志 */}
        <Card variant="tonal" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <KonlaLogo
              variant="spine-cyme"
              size={30}
              layout="stacked"
              subtitle="Conlang Studio"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="sky">{APP_VERSION}</Badge>
              <Badge variant="sage">GNU AGPL-3.0</Badge>
              {isInstalled ? <Badge variant="mist">已作为应用运行</Badge> : null}
            </div>
          </div>

          <p className="m-0 text-[13.5px] leading-relaxed text-ink-secondary">
            面向人造语言创作者的离线词典工具，词典数据保存在本机。支持安装为桌面或移动应用离线独立使用。
          </p>

          {!isInstalled ? (
            <div className="flex flex-wrap items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-tint)] bg-[var(--surface-card)] px-4 py-3 text-[12.5px] text-ink-secondary">
              <Download className="size-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                {canPromptInstall
                  ? '当前浏览器支持将 Konla 安装为本地应用。'
                  : isIosSafari
                    ? '在 Safari 中点击「分享」→「添加到主屏幕」，即可作为独立应用使用。'
                    : '可通过浏览器的「安装应用 / 添加到主屏幕」功能将 Konla 安装至本机桌面。'}
              </span>
              {canPromptInstall ? (
                <Button
                  type="button"
                  variant="filled"
                  size="sm"
                  onClick={() => void promptInstall()}
                >
                  安装为应用
                </Button>
              ) : null}
            </div>
          ) : null}

          {latestRelease ? (
            <div className="space-y-3 border-t border-[var(--line-subtle)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 font-ui text-[14.5px] font-semibold text-ink">
                  更新日志 · {latestRelease.version}
                </h2>
                <span className="font-mono text-[12px] text-ink-muted">
                  {latestRelease.date}
                </span>
              </div>
              <p className="m-0 text-[13px] text-ink-secondary">{latestRelease.summary}</p>
              <div className="space-y-3">
                {latestRelease.sections.map((section) => (
                  <div key={section.title} className="space-y-1.5">
                    <h3 className="m-0 text-[12.5px] font-semibold text-ink">
                      {section.title}
                    </h3>
                    <ul className="m-0 list-disc space-y-1 pl-5 text-[12.5px] leading-relaxed text-ink-secondary">
                      {section.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-4 border-t border-[var(--line-subtle)] pt-3.5 text-[12.5px]">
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
