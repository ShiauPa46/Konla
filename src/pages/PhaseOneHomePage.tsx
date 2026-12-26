import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  FolderOpen,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KonlaLogo } from '@/components/brand/KonlaLogo';
import { PeripheralMotif } from '@/components/brand/PeripheralMotif';
import { IpaText } from '@/components/lexicon/IpaText';
import { PhonologyText } from '@/components/lexicon/PhonologyText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { AlertBanner, EmptyState } from '@/components/ui/StatusFeedback';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { DEFAULT_WORKSPACE_INIT_POLICY } from '@/domain/types';
import { zhCN } from '@/i18n/zh-CN';

/**
 * 阶段一应用启动台（App Launchpad）：
 * - 去博客化：固定视口应用壳层 + 简洁项目数据库启动面板
 * - 落实首次启动空白工作区契约 + 一键载入示例项目（纳尔维语 & 塔尔卡语）
 */
export function PhaseOneHomePage() {
  const [exampleLoaded, setExampleLoaded] = useState(false);

  return (
    <div className="app-shell-viewport relative flex flex-col overflow-hidden bg-[var(--surface-page)] text-ink">
      <PeripheralMotif
        variant="dot-field"
        className="pointer-events-none fixed top-12 right-0 z-0 h-40 w-56 opacity-45"
      />

      {/* Top 48px Minimal App Chrome */}
      <header className="relative z-10 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--line-hairline)] bg-[var(--surface-header)] px-3 backdrop-blur-md sm:px-5">
        <KonlaLogo variant="spine-cyme" size={24} subtitle="Conlang Studio" />
        <div className="flex items-center gap-1.5">
          <ThemeSwitcher variant="icon" />
          <Button variant="filled" size="sm" asChild>
            <Link to="/design-system">
              <span>进入 Conlang Studio</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </header>

      {/* Main Scrollable Tool Launchpad */}
      <main className="relative z-10 flex-1 overflow-y-auto px-3.5 py-5 pb-20 sm:px-6 md:pb-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-5">
          {/* Compact Workspace Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--line-hairline)] bg-[var(--surface-card)] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="sky">阶段一 · Design System</Badge>
              <Badge variant="mist">Local-first IndexedDB</Badge>
              <Badge variant="sage">{DEFAULT_WORKSPACE_INIT_POLICY}</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="tonal" size="sm" asChild>
                <Link to="/design-system">
                  <BookMarked className="size-3.5" aria-hidden="true" />
                  <span>打开词典组件台</span>
                </Link>
              </Button>
              <Button variant="outlined" size="sm" asChild>
                <Link to="/design-system">
                  <Layers className="size-3.5" aria-hidden="true" />
                  <span>个性化与设计规范</span>
                </Link>
              </Button>
            </div>
          </div>

          {/* Empty Workspace vs Loaded Conlang Projects */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
                <h1 className="m-0 font-ui text-[0.9375rem] font-semibold text-ink">
                  语言项目工作区
                </h1>
              </div>
              {exampleLoaded ? (
                <Button variant="ghost" size="sm" onClick={() => setExampleLoaded(false)}>
                  清空示例恢复空白态
                </Button>
              ) : null}
            </div>

            {!exampleLoaded ? (
              <EmptyState
                title={zhCN.workspace.emptyTitle}
                description={zhCN.workspace.emptyDescription}
                footnote={zhCN.workspace.loadExampleMeta}
                primaryAction={
                  <Button
                    variant="filled"
                    leadingIcon={<Sparkles className="size-4" aria-hidden="true" />}
                    onClick={() => setExampleLoaded(true)}
                  >
                    {zhCN.workspace.loadExampleButton}
                  </Button>
                }
                secondaryAction={
                  <Button variant="outlined" asChild>
                    <Link to="/design-system">进入设计系统工作台</Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                <AlertBanner
                  tone="success"
                  title={zhCN.workspace.exampleLoadedNotice}
                  description="当前为阶段一前端演示数据；阶段二将接入 Dexie IndexedDB Repository 持久化。"
                />
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {KONLA_EXAMPLE_DATASET.projects.map((proj) => {
                    const projEntries = KONLA_EXAMPLE_DATASET.entries.filter(
                      (e) => e.projectId === proj.id
                    );
                    const sampleEntry =
                      projEntries.find((e) => e.senses.some((s) => s.examples.length > 0)) ??
                      projEntries[0];

                    return (
                      <Card key={proj.id} variant="elevated" padding="sm" className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-2">
                          <div className="flex items-baseline gap-2">
                            <span className="font-ui text-[0.9375rem] font-semibold text-ink">
                              {proj.name}
                            </span>
                            {proj.autonym ? (
                              <span className="font-headword text-[0.9375rem] font-semibold text-[var(--color-primary)]">
                                {proj.autonym}
                              </span>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Badge variant="sky">{proj.code}</Badge>
                            <Badge variant="mist">
                              <span className="font-display-slab">{projEntries.length}</span> 词条
                            </Badge>
                          </div>
                        </div>

                        <p className="m-0 text-[0.7813rem] leading-relaxed text-ink-secondary">
                          {proj.description}
                        </p>

                        <p className="m-0 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)]/65 px-2.5 py-1.5 text-[0.75rem] text-ink-secondary">
                          <span className="font-medium text-ink">音系：</span>
                          <PhonologyText text={proj.phonologySummary} />
                        </p>

                        {sampleEntry ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--line-subtle)] px-2.5 py-1.5 text-[0.7813rem]">
                            <div className="flex items-baseline gap-2">
                              <span className="font-headword font-semibold text-ink">
                                {sampleEntry.headword}
                              </span>
                              <IpaText value={sampleEntry.ipa} className="text-[0.75rem]" />
                            </div>
                            <span className="font-mono-gloss text-[0.6875rem] text-ink-muted">
                              {proj.writingSystems.map((w) => w.code).join(' / ')}
                            </span>
                          </div>
                        ) : null}
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Compact Phase Status Grid */}
          <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {[
              { phase: '阶段一', title: 'Design System', done: true, desc: 'Spine Cyme · 7 字体 · 词典组件' },
              { phase: '阶段二', title: 'App Shell', done: false, desc: '侧栏导航与 Dexie 存储层' },
              { phase: '阶段三', title: 'Core Screens', done: false, desc: '项目、词库、词条编撰器与设置' },
              { phase: '阶段四', title: 'Refinement', done: false, desc: '.konla 导入导出与 LIFT XML' },
            ].map((item) => (
              <Card key={item.phase} variant={item.done ? 'tonal' : 'outlined'} padding="sm">
                <div className="flex items-center justify-between">
                  <span className="font-display-slab text-[0.6875rem] font-semibold text-[var(--color-primary)]">
                    {item.phase}
                  </span>
                  {item.done ? (
                    <CheckCircle2 className="size-3.5 text-[var(--status-success)]" aria-hidden="true" />
                  ) : null}
                </div>
                <p className="m-0 mt-1 text-[0.8125rem] font-semibold text-ink">{item.title}</p>
                <p className="m-0 mt-0.5 text-[0.7188rem] text-ink-muted">{item.desc}</p>
              </Card>
            ))}
          </section>
        </div>
      </main>

      {/* Mobile Native Bottom Action Strip */}
      <nav
        aria-label="移动端快捷入口"
        className="grid shrink-0 grid-cols-2 gap-2 border-t border-[var(--line-hairline)] bg-[var(--surface-header)] px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
      >
        <Button variant="tonal" size="sm" asChild>
          <Link to="/design-system">
            <BookMarked className="size-3.5" aria-hidden="true" />
            <span>词典组件台</span>
          </Link>
        </Button>
        <Button variant="filled" size="sm" asChild>
          <Link to="/design-system#typography">
            <Layers className="size-3.5" aria-hidden="true" />
            <span>字体与状态</span>
          </Link>
        </Button>
      </nav>
    </div>
  );
}
