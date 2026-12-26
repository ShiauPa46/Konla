import {
  ArrowLeft,
  BookMarked,
  Check,
  CheckCircle2,
  Compass,
  Languages,
  List,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Table2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ForgetMeNot } from '@/components/brand/ForgetMeNot';
import {
  KONLA_LOGO_VARIANTS,
  KonlaLogo,
  type KonlaLogoVariant,
} from '@/components/brand/KonlaLogo';
import { PeripheralMotif } from '@/components/brand/PeripheralMotif';
import { CustomFieldEditor } from '@/components/lexicon/CustomFieldEditor';
import { DictionaryPreviewStrip } from '@/components/lexicon/DictionaryPreviewStrip';
import { EntryCard } from '@/components/lexicon/EntryCard';
import { IpaInput } from '@/components/lexicon/IpaInput';
import { IpaText } from '@/components/lexicon/IpaText';
import { LexicalRelationList } from '@/components/lexicon/LexicalRelationList';
import { MorphologyRelationPanel } from '@/components/lexicon/MorphologyRelationPanel';
import { PhonologyText } from '@/components/lexicon/PhonologyText';
import { PosSelector } from '@/components/lexicon/PosSelector';
import { SenseEditor } from '@/components/lexicon/SenseEditor';
import { TagEditor } from '@/components/lexicon/TagEditor';
import { WordFormList } from '@/components/lexicon/WordFormList';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Chip } from '@/components/ui/Chip';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { HeadwordFontSwitcher } from '@/components/ui/HeadwordFontSwitcher';
import { Input } from '@/components/ui/Input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { Select } from '@/components/ui/Select';
import { AlertBanner, EmptyState, Skeleton } from '@/components/ui/StatusFeedback';
import { Switch } from '@/components/ui/Switch';
import {
  SegmentedControl,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { Tooltip, TooltipProvider } from '@/components/ui/Tooltip';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import type { LexicalEntry, LexicalRelation, Project, Tag } from '@/domain/types';
import { zhCN } from '@/i18n/zh-CN';
import { cn } from '@/lib/cn';
import { useThemeStore } from '@/stores/theme-store';

export type StudioViewId = 'lexicon' | 'typography' | 'components' | 'brand';

const STUDIO_VIEWS: Array<{
  id: StudioViewId;
  label: string;
  mobileLabel: string;
  icon: typeof BookMarked;
}> = [
  { id: 'lexicon', label: '词典工作台', mobileLabel: '词典台', icon: BookMarked },
  { id: 'typography', label: '个性化与字体', mobileLabel: '个性化', icon: SlidersHorizontal },
  { id: 'components', label: '组件与 8 态', mobileLabel: '组件态', icon: Compass },
  { id: 'brand', label: '色彩与品牌', mobileLabel: '色彩牌', icon: Palette },
];

const CORE_PALETTE = [
  {
    name: '勿忘草蓝',
    token: '--color-forget-me-not',
    day: '#89C3EB',
    night: '#89C3EB',
    note: '品牌花瓣、装饰线、夜间主交互色',
  },
  {
    name: '晴空浅蓝',
    token: '--color-sky-tint',
    day: '#EAF4FB',
    night: '#1E2C39',
    note: '辅助容器底色、语料区块填充',
  },
  {
    name: '暖白 / 夜纸面',
    token: '--color-warm-white',
    day: '#F8F7F2',
    night: '#16202A',
    note: '应用纯净主画布，长时编辑低眩光',
  },
  {
    name: '墨蓝灰 / 月白',
    token: '--color-ink',
    day: '#263746',
    night: '#E8EFF4',
    note: '主文字与结构线（日间 11.40:1 / 夜间 14.19:1）',
  },
  {
    name: '雾蓝',
    token: '--color-mist-blue',
    day: '#D5E6F0',
    night: '#293B4C',
    note: '次级花瓣、分割过渡底与次级容器',
  },
];

const SEMANTIC_TOKENS = [
  {
    label: 'Primary',
    bgVar: 'var(--color-primary)',
    fgVar: 'var(--color-on-primary)',
    note: '日间 #38719C (4.88:1) / 夜间 #89C3EB (8.69:1)',
  },
  {
    label: 'Primary Container',
    bgVar: 'var(--color-primary-container)',
    fgVar: 'var(--color-on-primary-container)',
    note: '选中态与 Tonal 按钮容器',
  },
  {
    label: 'Secondary',
    bgVar: 'var(--color-secondary)',
    fgVar: 'var(--color-on-secondary)',
    note: '辅助操作与次级标签',
  },
  {
    label: 'Tertiary (鼠尾草)',
    bgVar: 'var(--color-tertiary)',
    fgVar: 'var(--color-on-tertiary)',
    note: '草木语调低饱和强调色',
  },
  {
    label: 'Surface Card',
    bgVar: 'var(--surface-card)',
    fgVar: 'var(--ink-primary)',
    note: '词条检查器与属性面板纸面',
  },
  {
    label: 'Surface Container High',
    bgVar: 'var(--surface-container-high)',
    fgVar: 'var(--ink-primary)',
    note: '切换滑轨与次级表头',
  },
];

interface FontSpecimenDef {
  id: string;
  role: string;
  fontName: string;
  sourceTag: string;
  checkFamily?: string;
  className: string;
  weights: string;
  coverage: string;
  sample: string;
  isPre?: boolean;
}

const FONT_SPECIMENS: FontSpecimenDef[] = [
  {
    id: 'lato',
    role: '界面主西文字体 · UI Sans',
    fontName: 'Lato (官网源 2.015 全字符集)',
    sourceTag: 'latofonts.com · SIL OFL 1.1',
    checkFamily: 'Lato',
    className: 'font-ui',
    weights: '300 / 400 / 500 / 600 / 700 (Normal & Italic)',
    coverage: '单文件含 2,164 字形：完整覆盖基础拉丁、拉丁扩展、希腊字母与西里尔扩展',
    sample: 'Konla Conlang Studio · Narvëa · M·OS·TĒ · Θ·LS · Тарха · қалма',
  },
  {
    id: 'noto-sans',
    role: '可切换无衬线词头 & 西文扩展 Fallback',
    fontName: 'Noto Sans (非 CJK 官方全量)',
    sourceTag: 'Google Fonts Official TTF',
    checkFamily: 'Noto Sans',
    className: 'font-lexicon-sans',
    weights: '100–900 Variable (Normal & Italic)',
    coverage: '单文件 3,094 字形零子集断层，完整渲染 қ/ү；可供用户在个性化设置切换为无衬线词头',
    sample: 'myosótë · lúmen · *luH- · á é í ó ú ë · Тарха · қалма · сүрүт',
  },
  {
    id: 'noto-sans-cjk',
    role: '中文界面与无衬线释义 · CJK Sans',
    fontName: 'Noto Sans CJK',
    sourceTag: '系统思源黑体栈',
    className: 'font-ui',
    weights: '系统 Variable / Regular–Bold',
    coverage: '简体中文导航、操作指令、多语言词条释义与中英混排',
    sample: '清晨薄雾；水面蒸腾的白色雾霭 · 勿忘草确在暮光水畔安静绽放。',
  },
  {
    id: 'noto-serif',
    role: '默认词头与出版物衬线 · Lexicon Serif',
    fontName: 'Noto Serif (非 CJK 官方全量)',
    sourceTag: 'Google Fonts Official TTF',
    checkFamily: 'Noto Serif',
    className: 'font-lexicon-serif',
    weights: '100–900 Variable (Normal & Italic)',
    coverage: '单文件 2,965 字形零子集断层，完整渲染 қ/ү，担任默认词头衬线字体',
    sample: 'myosótë · kórë · *luH- · thálos · Тарха · қалма · -да / -де',
  },
  {
    id: 'noto-serif-cjk',
    role: '中文辞书标题衬线 · CJK Serif',
    fontName: 'Noto Serif CJK',
    sourceTag: '系统思源宋体栈',
    className: 'font-lexicon-serif',
    weights: '系统 Variable / Regular–Bold',
    coverage: '辞书排版预览中的中文词典标题与文学性释义对照',
    sample: '纳尔维语植物志词典 · 守夜观星者；夜晚守护湖岸灯标的人',
  },
  {
    id: 'stix-two-text',
    role: 'IPA 音标与超音段符号专用 · Phonetics',
    fontName: 'STIX Two Text',
    sourceTag: 'Fontsource Variable',
    checkFamily: 'STIX Two Text Variable',
    className: 'font-ipa',
    weights: '400–700 Variable (Normal & Italic)',
    coverage: '专为国际音标与音系描述设计，关闭误连字并启用组合音调标定位（ccmp/mark/mkmk）',
    sample: '/mjo.ˈsoː.tɛ/ · [ˈluː.mɛn] · /ˈɬa.ɲiʔ/ · /sy.ˈɾyt/ · [qɑl.ˈmɑ χ ʁ ɯ ø]',
  },
  {
    id: 'roboto-slab',
    role: '义项序号与统计计量点缀 · Slab Display',
    fontName: 'Roboto Slab',
    sourceTag: 'Fontsource Variable',
    checkFamily: 'Roboto Slab Variable',
    className: 'font-display-slab',
    weights: '100–900 Variable',
    coverage: '词典义项编号、Swadesh 核心词索引、数据库统计计数与标签编码',
    sample: '01 / 02 · n.anim. · 19 Entries · 8 Relations · Schema v1',
  },
  {
    id: 'iosevka-charon-mono',
    role: '等宽与莱比锡词素逐词对齐 · Monospace',
    fontName: 'Iosevka Charon Mono',
    sourceTag: 'Fontsource Static 300–700',
    checkFamily: 'Iosevka Charon Mono',
    className: 'font-mono-gloss',
    weights: '300 / 400 / 500 / 700 (Normal & Italic)',
    coverage: '严格等宽字符（6,275 字形含西里尔/希腊/音标），用于词性缩写、音变规律公式与逐词对齐文本',
    sample:
      'Lúmen     séla-va         nára.           | *uH > ú /uː/\ntwilight  still.lake-LOC  rest.3SG.PRES   | n.inan. / V.ERG',
    isPre: true,
  },
];

interface FontDiagnosticState {
  ready: boolean;
  loadedFamilies: string[];
  monoWidthCheck: {
    passed: boolean;
    iiiWidth: number;
    mmmWidth: number;
  } | null;
}

function useFontDiagnostics(): FontDiagnosticState {
  const [diag, setDiag] = useState<FontDiagnosticState>({
    ready: false,
    loadedFamilies: [],
    monoWidthCheck: null,
  });

  useEffect(() => {
    let active = true;

    async function inspectFonts() {
      if (typeof document === 'undefined' || !('fonts' in document)) {
        return;
      }

      const targets = [
        'Lato',
        'Noto Sans',
        'Noto Serif',
        'STIX Two Text Variable',
        'Roboto Slab Variable',
        'Iosevka Charon Mono',
      ];

      await Promise.allSettled(
        targets.map((family) => document.fonts.load(`400 16px "${family}"`))
      );
      await document.fonts.ready;

      const loadedSet = new Set<string>();
      for (const face of document.fonts) {
        if (face.status === 'loaded') {
          loadedSet.add(face.family.replace(/^["']|["']$/g, ''));
        }
      }

      let monoWidthCheck: FontDiagnosticState['monoWidthCheck'] = null;
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.font = '16px "Iosevka Charon Mono", monospace';
          const iiiWidth = Math.round(ctx.measureText('iiii').width * 100) / 100;
          const mmmWidth = Math.round(ctx.measureText('MMMM').width * 100) / 100;
          monoWidthCheck = {
            passed: iiiWidth > 0 && Math.abs(iiiWidth - mmmWidth) < 0.25,
            iiiWidth,
            mmmWidth,
          };
        }
      } catch {
        monoWidthCheck = null;
      }

      if (active) {
        setDiag({
          ready: true,
          loadedFamilies: Array.from(loadedSet),
          monoWidthCheck,
        });
      }
    }

    void inspectFonts();
    return () => {
      active = false;
    };
  }, []);

  return diag;
}

export function DesignSystemPage() {
  const { headwordFont } = useThemeStore();
  const fontDiag = useFontDiagnostics();

  const [activeLogo, setActiveLogo] = useState<KonlaLogoVariant>('spine-cyme');
  const [activeView, setActiveView] = useState<StudioViewId>('lexicon');

  // FLEx-style List vs Database Table view in Lexicon Workbench
  const [lexiconViewMode, setLexiconViewMode] = useState<'cards' | 'table'>('cards');
  // Mobile single-pane master-detail toggle inside Lexicon view
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  // Empty state simulation
  const [demoWorkspaceLoaded, setDemoWorkspaceLoaded] = useState(false);

  // Interactive UI primitive demos
  const [demoInput, setDemoInput] = useState('myosótë');
  const [demoSwitch, setDemoSwitch] = useState(true);
  const [demoCheck, setDemoCheck] = useState<boolean | 'indeterminate'>(true);
  const [demoSelect, setDemoSelect] = useState('n.anim.');
  const [demoCustomScriptPreview, setDemoCustomScriptPreview] = useState<'headword' | 'mono'>(
    'headword'
  );

  // Lexicon Workbench state initialized from KONLA_EXAMPLE_DATASET
  const [projects] = useState<Project[]>(() => KONLA_EXAMPLE_DATASET.projects);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    KONLA_EXAMPLE_DATASET.projects[0].id
  );
  const [entries, setEntries] = useState<LexicalEntry[]>(() => KONLA_EXAMPLE_DATASET.entries);
  const [relations, setRelations] = useState<LexicalRelation[]>(
    () => KONLA_EXAMPLE_DATASET.relations
  );
  const [projectTagsMap, setProjectTagsMap] = useState<Record<string, Tag[]>>(() =>
    Object.fromEntries(KONLA_EXAMPLE_DATASET.projects.map((p) => [p.id, p.tags]))
  );

  const currentProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? projects[0],
    [projects, selectedProjectId]
  );

  const projectEntries = useMemo(
    () => entries.filter((e) => e.projectId === currentProject.id),
    [entries, currentProject.id]
  );

  const projectRelations = useMemo(
    () => relations.filter((r) => r.projectId === currentProject.id),
    [relations, currentProject.id]
  );

  const [selectedEntryId, setSelectedEntryId] = useState<string>('ent_nrv_myosote');

  const activeEntry = useMemo(() => {
    const found = projectEntries.find((e) => e.id === selectedEntryId);
    return found ?? projectEntries[0];
  }, [projectEntries, selectedEntryId]);

  const updateActiveEntry = (patch: Partial<LexicalEntry>) => {
    if (!activeEntry) return;
    setEntries((prev) =>
      prev.map((item) =>
        item.id === activeEntry.id
          ? { ...item, ...patch, updatedAt: new Date().toISOString() }
          : item
      )
    );
  };

  const handleToggleStar = (target: LexicalEntry) => {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === target.id ? { ...item, starred: !item.starred } : item
      )
    );
  };

  const handleResetWorkbench = () => {
    setEntries(KONLA_EXAMPLE_DATASET.entries);
    setRelations(KONLA_EXAMPLE_DATASET.relations);
    setProjectTagsMap(
      Object.fromEntries(KONLA_EXAMPLE_DATASET.projects.map((p) => [p.id, p.tags]))
    );
  };

  const currentTags = projectTagsMap[currentProject.id] ?? currentProject.tags;

  return (
    <TooltipProvider>
      <div className="app-shell-viewport flex flex-col overflow-hidden bg-[var(--surface-page)] text-ink">
        <a
          href="#ds-main"
          className="visually-hidden fixed top-2 left-2 z-50 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-3 py-1.5 text-[0.8125rem] font-semibold text-[var(--color-on-primary)] shadow-[var(--shadow-md)]"
        >
          跳转到主工作区
        </a>

        {/* Minimal 48px App Bar: Logo + Conlang Studio + Single Light/Dark Icon Toggle */}
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[var(--line-hairline)] bg-[var(--surface-header)] px-3 backdrop-blur-md sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/"
              aria-label="返回工作区启动台"
              className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-[0.7813rem] font-medium text-ink-secondary transition-colors hover:bg-[var(--state-hover-bg)] hover:text-ink"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">工作区</span>
            </Link>
            <span className="h-4 w-px bg-[var(--line-hairline)]" aria-hidden="true" />
            <KonlaLogo variant={activeLogo} size={24} subtitle="Conlang Studio" />
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <ThemeSwitcher variant="icon" />
          </div>
        </header>

        {/* Body Split: Left App Navigation Rail + Main Active View */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Desktop / Tablet Tool Navigation Rail */}
          <aside className="hidden w-48 shrink-0 flex-col justify-between border-r border-[var(--line-hairline)] bg-[var(--surface-card)]/75 p-2.5 md:flex">
            <nav aria-label="工作台视图切换" className="flex flex-col gap-1">
              <span className="px-2.5 py-1 text-[0.6875rem] font-semibold tracking-wider text-ink-muted uppercase">
                工作台视图
              </span>
              {STUDIO_VIEWS.map(({ id, label, icon: Icon }) => {
                const active = activeView === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveView(id)}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-[0.8125rem] font-medium transition-colors',
                      active
                        ? 'bg-[var(--state-selected-bg)] text-[var(--color-on-primary-container)]'
                        : 'text-ink-secondary hover:bg-[var(--surface-hover)] hover:text-ink'
                    )}
                  >
                    <Icon
                      className={cn(
                        'size-4 shrink-0',
                        active ? 'text-[var(--color-primary)]' : 'text-ink-muted'
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/50 p-2.5 text-[0.7188rem] text-ink-muted">
              <div className="flex items-center justify-between">
                <span>词头字体</span>
                <span className="font-medium text-ink">
                  {headwordFont === 'serif' ? 'Noto Serif' : 'Noto Sans'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>品牌标识</span>
                <span className="font-medium text-ink">
                  {KONLA_LOGO_VARIANTS.find((l) => l.id === activeLogo)?.name.split(' · ')[0]}
                </span>
              </div>
            </div>
          </aside>

          {/* Main Active View Container */}
          <main id="ds-main" tabIndex={-1} className="min-w-0 flex-1 overflow-hidden outline-none">
            {/* VIEW 1: LEXICON WORKBENCH (Independent Dual Scrollbars on Desktop, Push Master-Detail on Mobile) */}
            {activeView === 'lexicon' ? (
              <section
                id="lexicon"
                aria-label="词典专属组件工作台"
                className="flex h-full min-h-0 flex-col overflow-hidden"
              >
                {/* Fixed Project & Phonology Bar */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--line-hairline)] bg-[var(--surface-card)]/65 px-3 py-2 sm:px-4">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <SegmentedControl
                      ariaLabel="切换示例语言项目"
                      value={currentProject.id}
                      onValueChange={(projId) => {
                        setSelectedProjectId(projId);
                        const firstEntry = entries.find((e) => e.projectId === projId);
                        if (firstEntry) setSelectedEntryId(firstEntry.id);
                      }}
                      options={projects.map((p) => ({
                        value: p.id,
                        label: `${p.name} (${p.autonym ?? p.code})`,
                        icon: <Languages className="size-3.5" aria-hidden="true" />,
                      }))}
                    />
                    <span className="hidden truncate text-[0.75rem] text-ink-secondary xl:inline">
                      <PhonologyText text={currentProject.phonologySummary} />
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <SegmentedControl
                      ariaLabel="词表展示模式"
                      value={lexiconViewMode}
                      onValueChange={setLexiconViewMode}
                      options={[
                        { value: 'cards', label: '列表', icon: <List className="size-3.5" /> },
                        { value: 'table', label: '数据表', icon: <Table2 className="size-3.5" /> },
                      ]}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      leadingIcon={<RotateCcw className="size-3.5" aria-hidden="true" />}
                      onClick={handleResetWorkbench}
                    >
                      <span className="hidden sm:inline">还原语料</span>
                    </Button>
                  </div>
                </div>

                {/* Split Dual-Pane Area: Left Scrollbar + Right Scrollbar */}
                <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[360px_minmax(0,1fr)]">
                  {/* LEFT PANE: Entry List / Database Table (Scrollbar #1) */}
                  <div
                    className={cn(
                      'h-full min-h-0 flex-col overflow-hidden border-r border-[var(--line-hairline)] bg-[var(--surface-page)]',
                      mobileInspectorOpen ? 'hidden lg:flex' : 'flex'
                    )}
                  >
                    <div className="flex shrink-0 items-center justify-between border-b border-[var(--line-subtle)] px-3.5 py-2 text-[0.75rem] text-ink-muted">
                      <span className="font-medium">
                        {lexiconViewMode === 'table' ? '词库数据表视图' : '词条索引列表'}
                      </span>
                      <span className="font-display-slab font-medium">
                        {projectEntries.length} 条记录
                      </span>
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto p-3">
                      {lexiconViewMode === 'table' ? (
                        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-card)]">
                          <table className="w-full border-collapse text-left text-[0.7813rem]">
                            <thead className="sticky top-0 border-b border-[var(--line-hairline)] bg-[var(--surface-subtle)] text-[0.7188rem] font-semibold text-ink-muted">
                              <tr>
                                <th scope="col" className="px-2.5 py-2">词头</th>
                                <th scope="col" className="px-2.5 py-2">IPA</th>
                                <th scope="col" className="px-2.5 py-2">词性</th>
                                <th scope="col" className="px-2.5 py-2">主释义</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--line-subtle)]">
                              {projectEntries.map((entry) => {
                                const active = activeEntry?.id === entry.id;
                                const firstPos = currentProject.posCategories.find((p) =>
                                  entry.posIds.includes(p.id)
                                );
                                const gloss =
                                  entry.senses[0]?.glosses['zh-CN'] ??
                                  Object.values(entry.senses[0]?.glosses ?? {})[0] ??
                                  '—';
                                return (
                                  <tr
                                    key={entry.id}
                                    onClick={() => {
                                      setSelectedEntryId(entry.id);
                                      setMobileInspectorOpen(true);
                                    }}
                                    className={cn(
                                      'cursor-pointer transition-colors',
                                      active
                                        ? 'bg-[var(--state-selected-bg)]/70'
                                        : 'hover:bg-[var(--surface-hover)]'
                                    )}
                                  >
                                    <td className="font-headword px-2.5 py-2 font-semibold text-ink">
                                      {entry.headword}
                                    </td>
                                    <td className="px-2.5 py-2">
                                      <IpaText value={entry.ipa} className="text-[0.75rem]" />
                                    </td>
                                    <td className="px-2.5 py-2">
                                      {firstPos ? (
                                        <span className="font-mono-gloss text-[0.6875rem] text-ink-secondary">
                                          {firstPos.abbr}
                                        </span>
                                      ) : (
                                        '—'
                                      )}
                                    </td>
                                    <td className="max-w-[130px] truncate px-2.5 py-2 text-ink-secondary">
                                      {gloss}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2">
                          {projectEntries.map((entry) => (
                            <EntryCard
                              key={entry.id}
                              entry={entry}
                              posCategories={currentProject.posCategories}
                              tags={currentTags}
                              writingSystems={currentProject.writingSystems}
                              selected={activeEntry?.id === entry.id}
                              onSelect={(selectedItem) => {
                                setSelectedEntryId(selectedItem.id);
                                setMobileInspectorOpen(true);
                              }}
                              onToggleStar={handleToggleStar}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* RIGHT PANE: Entry Detail Inspector (Scrollbar #2) */}
                  {activeEntry ? (
                    <div
                      className={cn(
                        'h-full min-h-0 flex-col overflow-hidden bg-[var(--surface-page)]',
                        mobileInspectorOpen ? 'flex' : 'hidden lg:flex'
                      )}
                    >
                      {/* Fixed Inspector Header (includes Mobile Back Button) */}
                      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--line-subtle)] bg-[var(--surface-card)]/80 px-3.5 py-2 sm:px-5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Button
                            variant="outlined"
                            size="sm"
                            leadingIcon={<ArrowLeft className="size-3.5" aria-hidden="true" />}
                            onClick={() => setMobileInspectorOpen(false)}
                            className="lg:hidden"
                          >
                            返回词表
                          </Button>
                          <h3 className="m-0 truncate font-headword text-[1.1875rem] font-semibold text-ink">
                            {activeEntry.headword}
                          </h3>
                          <IpaText value={activeEntry.ipa} className="text-[0.8438rem]" />
                        </div>

                        <SegmentedControl
                          ariaLabel="词条编撰状态"
                          value={activeEntry.status}
                          onValueChange={(status) => updateActiveEntry({ status })}
                          options={[
                            { value: 'draft', label: zhCN.entryStatus.draft },
                            { value: 'review', label: zhCN.entryStatus.review },
                            { value: 'complete', label: zhCN.entryStatus.complete },
                          ]}
                        />
                      </div>

                      {/* Independently Scrollable Inspector Body */}
                      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-3.5 sm:p-5">
                        <DictionaryPreviewStrip
                          entry={activeEntry}
                          posCategories={currentProject.posCategories}
                          writingSystems={currentProject.writingSystems}
                        />

                        <Card variant="elevated" padding="sm" className="space-y-3">
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <Field label="主词头（Headword）" required>
                              {({ id, describedBy, hasError }) => (
                                <Input
                                  id={id}
                                  aria-describedby={describedBy}
                                  error={hasError}
                                  value={activeEntry.headword}
                                  className="font-headword text-[0.9688rem] font-medium"
                                  onChange={(e) =>
                                    updateActiveEntry({ headword: e.target.value })
                                  }
                                />
                              )}
                            </Field>

                            <Field
                              label="IPA 音标输入器"
                              hint="点击快捷音标栏或符号表可在光标处精准插入"
                            >
                              {({ id, describedBy, hasError }) => (
                                <IpaInput
                                  id={id}
                                  ariaDescribedBy={describedBy}
                                  error={hasError}
                                  value={activeEntry.ipa}
                                  quickBar={currentProject.ipaQuickBar}
                                  onChange={(ipa) => updateActiveEntry({ ipa })}
                                />
                              )}
                            </Field>
                          </div>

                          <div className="space-y-1.5 border-t border-[var(--line-subtle)] pt-2.5">
                            <span className="text-[0.7813rem] font-semibold text-ink-secondary">
                              {zhCN.lexicon.posLabel}
                            </span>
                            <PosSelector
                              categories={currentProject.posCategories}
                              selectedIds={activeEntry.posIds}
                              onChange={(posIds) => updateActiveEntry({ posIds })}
                            />
                          </div>
                        </Card>

                        <CollapsibleSection
                          title={zhCN.lexicon.wordFormsTitle}
                          subtitle="同词条的异体文字系统、铭刻体与屈折形式"
                          badge={<Badge variant="mist">{activeEntry.forms.length} 词形</Badge>}
                          defaultOpen
                        >
                          <WordFormList
                            forms={activeEntry.forms}
                            writingSystems={currentProject.writingSystems}
                            onChange={(forms) => updateActiveEntry({ forms })}
                          />
                        </CollapsibleSection>

                        <CollapsibleSection
                          title={zhCN.lexicon.sensesTitle}
                          subtitle="多语种释义与莱比锡逐词对齐例句"
                          badge={<Badge variant="sky">{activeEntry.senses.length} 义项</Badge>}
                          defaultOpen
                        >
                          <SenseEditor
                            senses={activeEntry.senses}
                            glossLanguages={currentProject.glossLanguages}
                            onChange={(senses) => updateActiveEntry({ senses })}
                          />
                        </CollapsibleSection>

                        <MorphologyRelationPanel
                          currentEntry={activeEntry}
                          allEntries={projectEntries}
                          relations={projectRelations}
                          relationTypes={currentProject.relationTypes}
                          onNavigateEntry={(entry) => setSelectedEntryId(entry.id)}
                        />

                        <CollapsibleSection
                          title={zhCN.lexicon.relationsTitle}
                          subtitle="管理同义、反义、派生或项目自定义关系"
                          defaultOpen
                        >
                          <LexicalRelationList
                            currentEntry={activeEntry}
                            allEntries={projectEntries}
                            relations={projectRelations}
                            relationTypes={currentProject.relationTypes}
                            onNavigateEntry={(entry) => setSelectedEntryId(entry.id)}
                            onAddRelation={(rel) =>
                              setRelations((prev) => [
                                ...prev,
                                {
                                  ...rel,
                                  id: `rel_${Date.now().toString(36)}`,
                                  createdAt: new Date().toISOString(),
                                },
                              ])
                            }
                            onRemoveRelation={(relId) =>
                              setRelations((prev) => prev.filter((r) => r.id !== relId))
                            }
                          />
                        </CollapsibleSection>

                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                          <CollapsibleSection
                            title={zhCN.lexicon.tagsTitle}
                            badge={<Badge variant="mist">{activeEntry.tagIds.length}</Badge>}
                            defaultOpen
                          >
                            <TagEditor
                              availableTags={currentTags}
                              selectedTagIds={activeEntry.tagIds}
                              onChange={(tagIds) => updateActiveEntry({ tagIds })}
                              onCreateTag={(newTag) =>
                                setProjectTagsMap((prev) => ({
                                  ...prev,
                                  [currentProject.id]: [...(prev[currentProject.id] ?? []), newTag],
                                }))
                              }
                            />
                          </CollapsibleSection>

                          <CollapsibleSection
                            title={zhCN.lexicon.customFieldsTitle}
                            badge={
                              <Badge variant="sage">{currentProject.customFields.length} 项</Badge>
                            }
                            defaultOpen
                          >
                            <CustomFieldEditor
                              definitions={currentProject.customFields}
                              values={activeEntry.customFieldValues}
                              onChange={(customFieldValues) =>
                                updateActiveEntry({ customFieldValues })
                              }
                            />
                          </CollapsibleSection>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {/* VIEW 2: PERSONALIZATION & TYPOGRAPHY */}
            {activeView === 'typography' ? (
              <section
                id="typography"
                aria-label="个性化设置与字体体系"
                className="h-full min-h-0 overflow-y-auto p-4 sm:p-6"
              >
                <div className="mx-auto max-w-5xl space-y-5">
                  <div className="border-b border-[var(--line-hairline)] pb-2.5">
                    <h2 className="m-0 font-ui text-[1.0625rem] font-semibold text-ink">
                      个性化设置与字体体系
                    </h2>
                    <p className="m-0 mt-0.5 text-[0.7813rem] text-ink-secondary">
                      集中管理明暗主题偏好、词头主字体（Noto Serif ↔ Noto Sans）及全部 7 款官方全量打包字体的渲染校验。
                    </p>
                  </div>

                  {/* Personalization Controls Moved Here from Top Header */}
                  <Card variant="tonal" padding="sm" className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="m-0 text-[0.8125rem] font-semibold text-ink">主题外观模式</p>
                        <p className="m-0 text-[0.75rem] text-ink-muted">
                          顶栏保留快捷切换图标，此处可显式指定跟随系统、日间暖白或夜间暮蓝。
                        </p>
                      </div>
                      <ThemeSwitcher variant="tri-state" />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line-subtle)] pt-3">
                      <div>
                        <p className="m-0 text-[0.8125rem] font-semibold text-ink">词头与例句主字体</p>
                        <p className="m-0 text-[0.75rem] text-ink-muted">
                          在 Noto Serif（典籍衬线）与 Noto Sans（非 CJK 无衬线）间切换，全局联动词条卡片与编辑器。
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <HeadwordFontSwitcher />
                        <SegmentedControl
                          ariaLabel="自定义字体插槽模拟"
                          value={demoCustomScriptPreview}
                          onValueChange={setDemoCustomScriptPreview}
                          options={[
                            { value: 'headword', label: '跟随词头' },
                            { value: 'mono', label: 'Iosevka 铭刻' },
                          ]}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line-subtle)] pt-3">
                      <div className="font-headword text-[1.25rem] font-semibold text-ink">
                        myosótë · lúmen · *luH- · Narvëa · Тарха · қалма · сүрүт
                      </div>
                      {fontDiag.monoWidthCheck ? (
                        <Badge
                          variant={fontDiag.monoWidthCheck.passed ? 'success' : 'warning'}
                          icon={<CheckCircle2 className="size-3" aria-hidden="true" />}
                        >
                          {fontDiag.monoWidthCheck.passed
                            ? `Iosevka 等宽校验通过 (iiii=${fontDiag.monoWidthCheck.iiiWidth}px, MMMM=${fontDiag.monoWidthCheck.mmmWidth}px)`
                            : `等宽偏差 (iiii=${fontDiag.monoWidthCheck.iiiWidth}px, MMMM=${fontDiag.monoWidthCheck.mmmWidth}px)`}
                        </Badge>
                      ) : (
                        <Badge variant="info">离线本地字体就绪</Badge>
                      )}
                    </div>
                  </Card>

                  <div className="grid grid-cols-1 gap-3">
                    {FONT_SPECIMENS.map((spec) => {
                      const isLoaded = spec.checkFamily
                        ? fontDiag.loadedFamilies.includes(spec.checkFamily)
                        : true;

                      return (
                        <Card key={spec.id} variant="outlined" padding="sm" className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[0.8438rem] font-semibold text-ink">
                                {spec.role}
                              </span>
                              <Badge variant="sky">{spec.fontName}</Badge>
                              <Badge variant="mist">{spec.sourceTag}</Badge>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {spec.checkFamily && fontDiag.ready ? (
                                <Badge variant={isLoaded ? 'success' : 'warning'}>
                                  {isLoaded ? 'FontFace 已激活' : '等待渲染'}
                                </Badge>
                              ) : null}
                              <span className="font-mono-gloss text-[0.7188rem] text-ink-muted">
                                {spec.weights}
                              </span>
                            </div>
                          </div>

                          {spec.isPre ? (
                            <pre className="font-mono-gloss m-0 overflow-x-auto whitespace-pre rounded-[var(--radius-sm)] border border-[var(--line-subtle)] bg-[var(--surface-subtle)]/65 px-3 py-2.5 text-[0.875rem] leading-relaxed text-ink">
                              {spec.sample}
                            </pre>
                          ) : (
                            <p
                              className={cn(
                                spec.className,
                                'm-0 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)]/60 px-3 py-2 text-[0.9688rem] text-ink'
                              )}
                            >
                              {spec.sample}
                            </p>
                          )}

                          <p className="m-0 text-[0.75rem] text-ink-muted">
                            分工与覆盖：{spec.coverage}
                          </p>
                        </Card>
                      );
                    })}

                    <Card variant="outlined" padding="sm" className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[0.8438rem] font-semibold text-ink">
                            自定义文字系统预留槽 · Custom Script Slot
                          </span>
                          <Badge variant="ink">--konla-font-conlang-custom</Badge>
                        </div>
                        <span className="text-[0.7188rem] text-ink-muted">
                          支持用户上传 .woff2 / .ttf / .otf
                        </span>
                      </div>
                      <p
                        style={
                          demoCustomScriptPreview === 'mono'
                            ? { fontFamily: 'var(--konla-font-mono)', letterSpacing: '0.06em' }
                            : undefined
                        }
                        className="font-conlang-custom m-0 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)]/60 px-3 py-2 text-[0.9688rem] text-ink"
                      >
                        M·OS·TĒ · K·LR · Θ·LS · қалма · -да / -де
                      </p>
                    </Card>
                  </div>
                </div>
              </section>
            ) : null}

            {/* VIEW 3: COMPONENTS & 8-STATE MATRIX */}
            {activeView === 'components' ? (
              <section
                id="components"
                aria-label="组件与 8 种交互状态矩阵"
                className="h-full min-h-0 overflow-y-auto p-4 sm:p-6"
              >
                <div className="mx-auto max-w-5xl space-y-6">
                  <div className="border-b border-[var(--line-hairline)] pb-2.5">
                    <h2 className="m-0 font-ui text-[1.0625rem] font-semibold text-ink">
                      组件交互状态全景矩阵（8 States）与基础原语
                    </h2>
                  </div>

                  <Card variant="outlined" padding="sm" className="overflow-x-auto">
                    <table className="w-full min-w-[740px] border-collapse text-left">
                      <caption className="visually-hidden">
                        按钮、输入框与标签芯片八种交互状态对照表
                      </caption>
                      <thead>
                        <tr className="border-b border-[var(--line-hairline)] text-[0.75rem] font-semibold text-ink-muted">
                          <th scope="col" className="px-3 py-2">状态</th>
                          <th scope="col" className="px-3 py-2">Filled 按钮</th>
                          <th scope="col" className="px-3 py-2">Outlined 按钮</th>
                          <th scope="col" className="px-3 py-2">文本输入框</th>
                          <th scope="col" className="px-3 py-2">词性 / 筛选 Chip</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--line-subtle)] text-[0.8125rem]">
                        <tr>
                          <th scope="row" className="px-3 py-2.5 font-medium text-ink">Default 默认</th>
                          <td className="px-3 py-2.5"><Button variant="filled" size="sm">保存词条</Button></td>
                          <td className="px-3 py-2.5"><Button variant="outlined" size="sm">导出 LIFT</Button></td>
                          <td className="px-3 py-2.5"><Input defaultValue="lúmen" aria-label="默认输入框示例" /></td>
                          <td className="px-3 py-2.5"><Chip label="n.anim. 有生名词" /></td>
                        </tr>
                        <tr>
                          <th scope="row" className="px-3 py-2.5 font-medium text-ink">Hover 悬停</th>
                          <td className="px-3 py-2.5"><Button variant="filled" size="sm" forceState="hover">保存词条</Button></td>
                          <td className="px-3 py-2.5"><Button variant="outlined" size="sm" forceState="hover">导出 LIFT</Button></td>
                          <td className="px-3 py-2.5"><Input defaultValue="lúmen" forceState="hover" aria-label="悬停输入框示例" /></td>
                          <td className="px-3 py-2.5"><Chip label="n.anim. 有生名词" forceState="hover" /></td>
                        </tr>
                        <tr>
                          <th scope="row" className="px-3 py-2.5 font-medium text-ink">Focus 焦点</th>
                          <td className="px-3 py-2.5"><Button variant="filled" size="sm" forceState="focus">保存词条</Button></td>
                          <td className="px-3 py-2.5"><Button variant="outlined" size="sm" forceState="focus">导出 LIFT</Button></td>
                          <td className="px-3 py-2.5"><Input defaultValue="lúmen" forceState="focus" aria-label="焦点输入框示例" /></td>
                          <td className="px-3 py-2.5"><Chip label="n.anim. 有生名词" forceState="focus" /></td>
                        </tr>
                        <tr>
                          <th scope="row" className="px-3 py-2.5 font-medium text-ink">Active 按下</th>
                          <td className="px-3 py-2.5"><Button variant="filled" size="sm" forceState="active">保存词条</Button></td>
                          <td className="px-3 py-2.5"><Button variant="outlined" size="sm" forceState="active">导出 LIFT</Button></td>
                          <td className="px-3 py-2.5"><Input defaultValue="lúmen" forceState="active" aria-label="按下输入框示例" /></td>
                          <td className="px-3 py-2.5"><Chip label="n.anim. 有生名词" forceState="active" /></td>
                        </tr>
                        <tr>
                          <th scope="row" className="px-3 py-2.5 font-medium text-ink">Selected 选中</th>
                          <td className="px-3 py-2.5"><Button variant="tonal" size="sm" selected>已筛选 (3)</Button></td>
                          <td className="px-3 py-2.5"><Button variant="outlined" size="sm" selected>已锁定视图</Button></td>
                          <td className="px-3 py-2.5"><Badge variant="sky">文本控件通过焦点或开关表达选中</Badge></td>
                          <td className="px-3 py-2.5"><Chip label="n.anim. 有生名词" selected tone="sky" /></td>
                        </tr>
                        <tr>
                          <th scope="row" className="px-3 py-2.5 font-medium text-ink">Disabled 禁用</th>
                          <td className="px-3 py-2.5"><Button variant="filled" size="sm" disabled>保存词条</Button></td>
                          <td className="px-3 py-2.5"><Button variant="outlined" size="sm" disabled>导出 LIFT</Button></td>
                          <td className="px-3 py-2.5"><Input defaultValue="只读系统字段" disabled aria-label="禁用输入框示例" /></td>
                          <td className="px-3 py-2.5"><Chip label="n.anim. 有生名词" disabled /></td>
                        </tr>
                        <tr>
                          <th scope="row" className="px-3 py-2.5 font-medium text-ink">Error 错误</th>
                          <td className="px-3 py-2.5"><Button variant="danger" size="sm">重试校验</Button></td>
                          <td className="px-3 py-2.5"><Badge variant="error">词头不可为空</Badge></td>
                          <td className="px-3 py-2.5"><Input defaultValue="" placeholder="必填词头缺失" error aria-label="错误输入框示例" /></td>
                          <td className="px-3 py-2.5"><Badge variant="error">缺失释义</Badge></td>
                        </tr>
                        <tr>
                          <th scope="row" className="px-3 py-2.5 font-medium text-ink">Loading 加载中</th>
                          <td className="px-3 py-2.5"><Button variant="filled" size="sm" loading>写入中…</Button></td>
                          <td className="px-3 py-2.5"><Button variant="outlined" size="sm" loading>打包 .konla</Button></td>
                          <td className="px-3 py-2.5"><Input defaultValue="检索词根中…" loading aria-label="加载输入框示例" /></td>
                          <td className="px-3 py-2.5"><Skeleton className="h-7 w-28" /></td>
                        </tr>
                      </tbody>
                    </table>
                  </Card>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Card variant="outlined" padding="sm" className="space-y-3.5">
                      <h3 className="m-0 text-[0.875rem] font-semibold text-ink">按钮、弹窗与表单原语</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button variant="filled" size="sm">Filled</Button>
                        <Button variant="tonal" size="sm">Tonal</Button>
                        <Button variant="outlined" size="sm">Outlined</Button>
                        <Button variant="ghost" size="sm">Ghost</Button>
                        <Button variant="danger" size="sm">Danger</Button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--line-subtle)] pt-3">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="tonal" size="sm">导出 .konla 对话框</Button>
                          </DialogTrigger>
                          <DialogContent
                            title="导出 .konla 项目包"
                            description="将项目配置、词典 JSON 数据与自定义字体打包为单文件离线备份。"
                            footer={
                              <>
                                <DialogClose asChild>
                                  <Button variant="ghost">取消</Button>
                                </DialogClose>
                                <DialogClose asChild>
                                  <Button variant="filled">确认导出</Button>
                                </DialogClose>
                              </>
                            }
                          >
                            <p className="m-0 text-[0.8125rem] leading-relaxed text-ink-secondary">
                              导出包遵循 Konla Schema v1，支持在 Cloudflare Workers 与 EdgeOne Pages
                              之间无损互通。
                            </p>
                          </DialogContent>
                        </Dialog>

                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outlined" size="sm">Popover 浮层</Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-64">
                            <p className="m-0 text-[0.8125rem] font-semibold text-ink">快捷检索提示</p>
                            <p className="m-0 mt-1 text-[0.75rem] text-ink-secondary">
                              支持跨词头、IPA 与多语释义检索（阶段二接入）。
                            </p>
                          </PopoverContent>
                        </Popover>

                        <Tooltip content="遵循 WCAG 1.4.11 与键盘焦点规范">
                          <Button variant="ghost" size="sm">Tooltip 悬停</Button>
                        </Tooltip>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--line-subtle)] pt-3 sm:grid-cols-2">
                        <Field label="词头输入" required>
                          {({ id, describedBy, hasError }) => (
                            <Input
                              id={id}
                              aria-describedby={describedBy}
                              error={hasError}
                              value={demoInput}
                              className="font-headword"
                              onChange={(e) => setDemoInput(e.target.value)}
                            />
                          )}
                        </Field>
                        <Field label="词性筛选">
                          {({ id, describedBy, hasError }) => (
                            <Select
                              id={id}
                              ariaDescribedBy={describedBy}
                              error={hasError}
                              value={demoSelect}
                              onValueChange={setDemoSelect}
                              options={[
                                { value: 'n.anim.', label: '有生名词 (n.anim.)' },
                                { value: 'n.inan.', label: '无生名词 (n.inan.)' },
                                { value: 'v.dyn.', label: '动态动词 (v.dyn.)' },
                                { value: 'root', label: '原始词根 (root)' },
                              ]}
                            />
                          )}
                        </Field>
                      </div>

                      <Field label="词源说明备注" error={!demoInput.trim() ? '提示：词头不能为空' : undefined}>
                        {({ id, describedBy, hasError }) => (
                          <Textarea
                            id={id}
                            aria-describedby={describedBy}
                            error={hasError}
                            rows={2}
                            defaultValue="*myos- (铭记) + -ó- (连接元音) + -të (草木柔小后缀)"
                          />
                        )}
                      </Field>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line-subtle)] pt-2.5">
                        <Checkbox
                          label="同时检索派生词根"
                          checked={demoCheck}
                          onCheckedChange={setDemoCheck}
                        />
                        <Switch
                          label="显示古典铭刻体"
                          checked={demoSwitch}
                          onCheckedChange={setDemoSwitch}
                        />
                      </div>
                    </Card>

                    <div className="space-y-4">
                      <Card variant="outlined" padding="sm">
                        <Tabs defaultValue="alerts">
                          <TabsList>
                            <TabsTrigger value="alerts">状态横幅</TabsTrigger>
                            <TabsTrigger value="skeleton">骨架占位</TabsTrigger>
                          </TabsList>
                          <TabsContent value="alerts" className="space-y-2">
                            <AlertBanner
                              tone="info"
                              title="Local-first 离线就绪"
                              description="修改实时写入本地 IndexedDB，离线可完整编撰。"
                            />
                            <AlertBanner
                              tone="success"
                              title="校验通过"
                              description="19 条词条与 8 组关系已验证。"
                            />
                            <AlertBanner
                              tone="warning"
                              title="待校订词条"
                              description="kórë、vílë、sürüt 标记为 review 状态。"
                            />
                            <AlertBanner
                              tone="error"
                              title="字形冲突警告"
                              description="检测到重复的副文字系统标签。"
                            />
                          </TabsContent>
                          <TabsContent value="skeleton" className="space-y-2">
                            <Skeleton className="h-5 w-40" />
                            <Skeleton className="h-12 w-full" />
                            <Skeleton className="h-12 w-full" />
                          </TabsContent>
                        </Tabs>
                      </Card>

                      {!demoWorkspaceLoaded ? (
                        <EmptyState
                          title={zhCN.workspace.emptyTitle}
                          description={zhCN.workspace.emptyDescription}
                          footnote={zhCN.workspace.loadExampleMeta}
                          primaryAction={
                            <Button
                              variant="filled"
                              size="sm"
                              leadingIcon={<Sparkles className="size-3.5" aria-hidden="true" />}
                              onClick={() => setDemoWorkspaceLoaded(true)}
                            >
                              {zhCN.workspace.loadExampleButton}
                            </Button>
                          }
                          secondaryAction={
                            <Button variant="outlined" size="sm">
                              {zhCN.workspace.createBlankProject}
                            </Button>
                          }
                        />
                      ) : (
                        <Card variant="tonal" padding="sm" className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <Badge variant="success">已载入示例工作区</Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              leadingIcon={<RotateCcw className="size-3.5" aria-hidden="true" />}
                              onClick={() => setDemoWorkspaceLoaded(false)}
                            >
                              重置空白态
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {projects.map((proj) => (
                              <div
                                key={proj.id}
                                className="rounded-[var(--radius-sm)] border border-[var(--line-hairline)] bg-[var(--surface-card)] p-2.5"
                              >
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="font-headword text-[0.875rem] font-semibold text-ink">
                                    {proj.name} · {proj.autonym}
                                  </span>
                                  <Badge variant="mist">{proj.code}</Badge>
                                </div>
                                <p className="m-0 mt-1 text-[0.7188rem] text-ink-muted">
                                  {entries.filter((e) => e.projectId === proj.id).length} 词条
                                </p>
                              </div>
                            ))}
                          </div>
                        </Card>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {/* VIEW 4: COLORS, SCALE & BRAND */}
            {activeView === 'brand' ? (
              <section
                id="brand"
                aria-label="色彩、尺度与品牌规范"
                className="h-full min-h-0 overflow-y-auto p-4 sm:p-6"
              >
                <div className="mx-auto max-w-5xl space-y-6">
                  <div className="border-b border-[var(--line-hairline)] pb-2.5">
                    <h2 className="m-0 font-ui text-[1.0625rem] font-semibold text-ink">
                      色彩系统、尺度圆角与品牌标识
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                    {CORE_PALETTE.map((swatch) => (
                      <Card key={swatch.token} variant="outlined" padding="sm" className="space-y-2">
                        <div
                          className="h-12 w-full rounded-[var(--radius-sm)] border border-[var(--line-hairline)]"
                          style={{ backgroundColor: `var(${swatch.token})` }}
                        />
                        <div>
                          <p className="m-0 text-[0.8125rem] font-semibold text-ink">{swatch.name}</p>
                          <p className="font-mono-gloss m-0 text-[0.6875rem] text-ink-muted">
                            {swatch.day} / {swatch.night}
                          </p>
                          <p className="m-0 mt-0.5 text-[0.6875rem] text-ink-secondary">{swatch.note}</p>
                        </div>
                      </Card>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Card variant="outlined" padding="sm" className="space-y-2.5">
                      <h3 className="m-0 text-[0.8438rem] font-semibold text-ink">M3 Expressive 语义角色</h3>
                      <div className="grid grid-cols-2 gap-2">
                        {SEMANTIC_TOKENS.map((item) => (
                          <div
                            key={item.label}
                            className="flex flex-col justify-between gap-1 rounded-[var(--radius-sm)] border border-[var(--line-hairline)] p-2.5"
                            style={{ backgroundColor: item.bgVar, color: item.fgVar }}
                          >
                            <span className="text-[0.7813rem] font-semibold">{item.label}</span>
                            <span className="text-[0.6875rem] opacity-85">{item.note}</span>
                          </div>
                        ))}
                      </div>
                    </Card>

                    <Card variant="outlined" padding="sm" className="space-y-3">
                      <h3 className="m-0 text-[0.8438rem] font-semibold text-ink">词性语调、圆角与阴影</h3>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone="sky">sky · 有生名词</Badge>
                        <Badge tone="mist">mist · 无生名词</Badge>
                        <Badge tone="sage">sage · 静态谓词</Badge>
                        <Badge tone="amber">amber · 原始词根</Badge>
                        <Badge tone="ink">ink · 构词词缀</Badge>
                      </div>
                      <div className="grid grid-cols-6 gap-2 border-t border-[var(--line-subtle)] pt-2.5">
                        {[
                          { label: '6px', radius: 'var(--radius-xs)' },
                          { label: '8px', radius: 'var(--radius-sm)' },
                          { label: '10px', radius: 'var(--radius-md)' },
                          { label: '14px', radius: 'var(--radius-lg)' },
                          { label: '18px', radius: 'var(--radius-xl)' },
                          { label: 'full', radius: 'var(--radius-full)' },
                        ].map((r) => (
                          <div key={r.label} className="flex flex-col items-center gap-1">
                            <div
                              className="size-9 border border-[var(--color-primary)]/45 bg-[var(--surface-subtle)]"
                              style={{ borderRadius: r.radius }}
                            />
                            <span className="font-mono-gloss text-[0.6563rem] text-ink-muted">
                              {r.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {KONLA_LOGO_VARIANTS.map((meta) => {
                      const isSelected = activeLogo === meta.id;
                      return (
                        <Card
                          key={meta.id}
                          variant="interactive"
                          padding="sm"
                          selected={isSelected}
                          className="flex flex-col justify-between gap-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-page)]">
                                <KonlaLogo variant={meta.id} size={34} showWordmark={false} />
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h3 className="m-0 text-[0.875rem] font-semibold text-ink">
                                    {meta.name}
                                  </h3>
                                  {meta.official ? (
                                    <Badge variant="success">正式选定</Badge>
                                  ) : null}
                                </div>
                                <p className="m-0 text-[0.7188rem] text-ink-muted">{meta.subtitle}</p>
                              </div>
                            </div>

                            <Button
                              variant={isSelected ? 'tonal' : 'outlined'}
                              size="sm"
                              onClick={() => setActiveLogo(meta.id)}
                              leadingIcon={
                                isSelected ? <Check className="size-3.5" aria-hidden="true" /> : null
                              }
                            >
                              {isSelected ? '预览中' : '试切'}
                            </Button>
                          </div>
                          <p className="m-0 text-[0.7813rem] leading-relaxed text-ink-secondary">
                            {meta.description}
                          </p>
                        </Card>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    <Card variant="outlined" padding="sm" className="grid grid-cols-4 gap-2 text-center">
                      <div className="flex flex-col items-center justify-between gap-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-page)] p-2.5">
                        <ForgetMeNot variant="hero" size={56} />
                        <span className="font-mono-gloss text-[0.6875rem] text-ink-muted">hero</span>
                      </div>
                      <div className="group flex flex-col items-center justify-between gap-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-page)] p-2.5">
                        <ForgetMeNot variant="mark" size={26} />
                        <span className="font-mono-gloss text-[0.6875rem] text-ink-muted">mark</span>
                      </div>
                      <div className="flex flex-col items-center justify-between gap-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-page)] p-2.5">
                        <ForgetMeNot variant="petal" size={44} />
                        <span className="font-mono-gloss text-[0.6875rem] text-ink-muted">petal</span>
                      </div>
                      <div className="flex flex-col items-center justify-between gap-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-page)] p-2.5">
                        <ForgetMeNot variant="stem" size={74} />
                        <span className="font-mono-gloss text-[0.6875rem] text-ink-muted">stem</span>
                      </div>
                    </Card>

                    <Card variant="outlined" padding="sm" className="relative overflow-hidden space-y-2">
                      <PeripheralMotif
                        variant="dot-field"
                        className="absolute top-0 right-0 h-24 w-36"
                      />
                      <p className="relative m-0 text-[0.8125rem] font-semibold text-ink">
                        外围点阵与关于 Konla
                      </p>
                      <p className="relative m-0 text-[0.75rem] text-ink-secondary">
                        `.dot-field` 与 `.halftone-edge` 仅用于角落与空状态边缘；词典工作区保持纯净画布。
                      </p>
                      <div className="relative flex flex-wrap items-center gap-3 pt-1 text-[0.75rem] text-ink-muted">
                        <a
                          href="https://shiaupa.top"
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--link-color)] hover:underline"
                        >
                          ShiauPa.top
                        </a>
                        <a
                          href="https://github.com/ShiauPa46/Konla"
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--link-color)] hover:underline"
                        >
                          GitHub
                        </a>
                        <span>GNU AGPL-3.0</span>
                      </div>
                    </Card>
                  </div>
                </div>
              </section>
            ) : null}
          </main>
        </div>

        {/* Mobile Native App Bottom Tab Bar (< md only) */}
        <nav
          aria-label="移动端应用主导航"
          className="grid shrink-0 grid-cols-4 border-t border-[var(--line-hairline)] bg-[var(--surface-header)] px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
        >
          {STUDIO_VIEWS.map(({ id, mobileLabel, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveView(id)}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[var(--radius-sm)] py-1.5 text-[0.6875rem] font-medium transition-colors',
                  active
                    ? 'text-[var(--color-primary)]'
                    : 'text-ink-muted hover:text-ink'
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                    active && 'bg-[var(--color-primary-container)]'
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span>{mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </TooltipProvider>
  );
}
