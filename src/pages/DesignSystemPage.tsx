import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Layers,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { collectFontDiagnostics, type FontCandidateReport } from '@/lib/fontDiagnostics';
import { useToastStore } from '@/stores/useToastStore';
import { createId } from '@/lib/utils';
import type {
  ConlangProject,
  LexiconEntry,
  ResolvedEntryRelation,
} from '@/types/lexicon';
import { DotField } from '@/components/brand/DotField';
import { MyosotisMotif } from '@/components/brand/MyosotisMotif';
import { Alert, Progress } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Checkbox,
  FileDropzone,
  RadioGroup,
  Switch,
} from '@/components/ui/Controls';
import {
  Card,
  CollapsibleSection,
  DataTable,
  EmptyState,
  RuledList,
  SectionHeader,
  Skeleton,
  StatCard,
} from '@/components/ui/DataDisplay';
import { Input, SearchInput, Textarea } from '@/components/ui/Input';
import { Autocomplete, MultiSelect, TagInput } from '@/components/ui/MultiSelect';
import {
  Breadcrumbs,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  Dialog,
  DialogContent,
  DialogTrigger,
  Drawer,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
} from '@/components/ui/Overlays';
import { Select } from '@/components/ui/Select';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import {
  IpaInput,
  PosSelector,
  TagSelector,
  WordFormsEditor,
} from '@/components/lexicon/LexicalCoreInputs';
import { SensesEditor } from '@/components/lexicon/SensesEditor';
import {
  CustomFieldsEditor,
  EntryCard,
  EntryPrintSpecimen,
  EtymologyRelationsEditor,
  RelationsGraphCard,
} from '@/components/lexicon/EntryViewsAndFields';

const DEMO_PROJECT: ConlangProject = {
  id: 'demo_proj',
  name: '纳尔维语',
  autonym: 'Narvëa',
  code: 'nrv',
  description: '用于展示词典专属组件的示范人工语言配置。',
  phonologySummary: '5 元音长短对立，含硬腭鼻音 ɲ 与清边擦音 ɬ。',
  ipaQuickBar: ['ˈ', 'ː', 'ŋ', 'ɲ', 'ɬ', 'ʃ', 'ɛ', 'ɔ', 'ë'],
  writingSystems: [
    { id: 'ws_lat', name: '标准拉丁转写', code: 'Latn', direction: 'ltr', isPrimary: true },
    { id: 'ws_run', name: '古典铭刻转写', code: 'NrvC', direction: 'ltr', isPrimary: false },
  ],
  glossLanguages: [
    { code: 'zh-CN', label: '简体中文', isPrimary: true },
    { code: 'en', label: 'English', isPrimary: false },
  ],
  posCategories: [
    { id: 'pos_anim', name: '有生名词', abbr: 'n.anim.', tone: 'sky', order: 0 },
    { id: 'pos_stat', name: '静态谓词', abbr: 'v.stat.', tone: 'sage', order: 1 },
    { id: 'pos_root', name: '原始词根', abbr: 'root', tone: 'amber', order: 2 },
  ],
  relationTypes: [
    { id: 'rel_der', name: '派生自', inverseName: '派生出', isSymmetric: false, order: 0 },
    { id: 'rel_cog', name: '同源词', inverseName: '同源词', isSymmetric: true, order: 1 },
  ],
  tags: [
    { id: 'tag_bot', name: '植物学', colorTone: 'sage' },
    { id: 'tag_poet', name: '诗语', colorTone: 'sky' },
    { id: 'tag_core', name: '斯瓦迪士核心词', colorTone: 'mist' },
  ],
  customFields: [
    {
      id: 'cf_class',
      key: 'nounClass',
      label: '名词性属类',
      type: 'select',
      options: ['I 类（星辰/灵性）', 'II 类（水/草木）', 'III 类（器物）'],
      required: false,
      order: 0,
    },
    {
      id: 'cf_archaic',
      key: 'isArchaic',
      label: '古语保留词形',
      type: 'boolean',
      options: [],
      required: false,
      order: 1,
    },
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  lastOpenedAt: new Date().toISOString(),
};

const INITIAL_DEMO_ENTRY: LexiconEntry = {
  id: 'demo_entry_1',
  projectId: 'demo_proj',
  headword: 'myosótë',
  ipa: 'mjo.ˈsoː.tɛ',
  forms: [
    {
      id: 'wf_1',
      writingSystemId: 'ws_run',
      form: 'M·OS·TĒ',
      label: '古典铭刻体',
      isPrimary: false,
      notes: '石碑缩略写法',
    },
  ],
  posIds: ['pos_anim'],
  senses: [
    {
      id: 's_1',
      order: 0,
      semanticDomain: '草木与民俗',
      glosses: {
        'zh-CN': '勿忘草；水畔淡蓝小花',
        en: 'forget-me-not; pale blue riverside blossom',
      },
      definitionNotes: '在纳尔维文化中归入有生名词，常用于信物命名。',
      examples: [
        {
          id: 'ex_1',
          text: 'Myosótë lúmen-va séra.',
          ipa: 'mjo.ˈsoː.tɛ ˈluː.mɛn.va ˈseː.ra',
          morphemeGloss: 'forget-me-not twilight-LOC bloom.3SG.PRES',
          translations: {
            'zh-CN': '勿忘草在暮光水畔静静绽放。',
            en: 'The forget-me-not blooms quietly by the twilight water.',
          },
        },
      ],
    },
  ],
  tagIds: ['tag_bot', 'tag_poet'],
  etymologyNote: '*myos- (铭记) + -të (柔小植物后缀)',
  customFieldValues: {
    nounClass: 'II 类（水/草木）',
    isArchaic: false,
  },
  status: 'complete',
  starred: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const DEMO_CANDIDATE_ROOT: LexiconEntry = {
  ...INITIAL_DEMO_ENTRY,
  id: 'demo_entry_root',
  headword: '*myos-',
  ipa: 'mjos',
  posIds: ['pos_root'],
  senses: [
    {
      id: 's_root',
      order: 0,
      glosses: { 'zh-CN': '（词根）铭记、不遗忘', en: '(root) to remember, keep in mind' },
      examples: [],
    },
  ],
  forms: [],
};

const COLOR_GROUPS = [
  {
    title: '品牌核心色（Myosotis Geometry 锚点）',
    tokens: [
      { name: '暖白 · Warm White', cssVar: '--color-warm-white', light: '#F8F7F2', dark: '#16202A (延伸)' },
      { name: '晴空浅蓝 · Sky Tint', cssVar: '--color-sky-tint', light: '#EAF4FB', dark: '#1E2C39 (延伸)' },
      { name: '勿忘草蓝 · Forget-Me-Not', cssVar: '--color-forget-me-not', light: '#89C3EB', dark: '#89C3EB' },
      { name: '墨蓝灰 · Ink Blue', cssVar: '--color-ink', light: '#263746', dark: '#E8EFF4 (正文)' },
      { name: '雾蓝 · Mist Blue', cssVar: '--color-mist-blue', light: '#D5E6F0', dark: '#293B4C (延伸)' },
    ],
  },
  {
    title: '语义角色与表面层次（Primary / Secondary / Tertiary / Surface）',
    tokens: [
      { name: 'Primary Fill', cssVar: '--color-primary', light: '#89C3EB', dark: '#89C3EB' },
      { name: 'Primary Accessible Text', cssVar: '--color-primary-text', light: '#2F6690', dark: '#89C3EB' },
      { name: 'Secondary Fill', cssVar: '--color-secondary', light: '#D5E6F0', dark: '#293B4C' },
      { name: 'Tertiary (花萼鼠尾草)', cssVar: '--color-tertiary', light: '#E3ECE8', dark: '#223530' },
      { name: 'Surface Card', cssVar: '--color-surface', light: '#FCFBF8', dark: '#1B2733' },
    ],
  },
  {
    title: '反馈语义色（Success / Warning / Error / Info）',
    tokens: [
      { name: 'Success · 完备', cssVar: '--color-success', light: '#2A6447', dark: '#8CD1AC' },
      { name: 'Warning · 待校订', cssVar: '--color-warning', light: '#8A5A19', dark: '#E8BE7B' },
      { name: 'Error · 校验错误', cssVar: '--color-error', light: '#A63A3A', dark: '#F09898' },
      { name: 'Info · 提示', cssVar: '--color-info', light: '#2B628B', dark: '#89C3EB' },
    ],
  },
];

export function DesignSystemPage() {
  const pushToast = useToastStore((s) => s.push);
  const [fonts, setFonts] = useState<FontCandidateReport[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Form & Input interactive demo state
  const [textVal, setTextVal] = useState('lúmenar');
  const [searchVal, setSearchVal] = useState('');
  const [selectVal, setSelectVal] = useState('n.anim.');
  const [multiVal, setMultiVal] = useState<string[]>(['zh', 'en']);
  const [tagsVal, setTagsVal] = useState<string[]>(['水体', '诗语']);
  const [switchVal, setSwitchVal] = useState(true);
  const [checkVal, setCheckVal] = useState(true);
  const [radioVal, setRadioVal] = useState('ruled');

  // Lexicon sandbox state
  const [demoEntry, setDemoEntry] = useState<LexiconEntry>(INITIAL_DEMO_ENTRY);
  const [relations, setRelations] = useState<ResolvedEntryRelation[]>([
    {
      relation: {
        id: 'r_1',
        projectId: DEMO_PROJECT.id,
        sourceEntryId: INITIAL_DEMO_ENTRY.id,
        targetEntryId: DEMO_CANDIDATE_ROOT.id,
        relationTypeId: 'rel_der',
        notes: '保留花瓣柔小义后缀',
        createdAt: new Date().toISOString(),
      },
      relationType: DEMO_PROJECT.relationTypes[0],
      direction: 'outgoing',
      displayLabel: '派生自',
      otherEntry: DEMO_CANDIDATE_ROOT,
    },
  ]);

  useEffect(() => {
    collectFontDiagnostics().then(setFonts);
  }, []);

  return (
    <div className="relative min-h-screen bg-background text-ink">
      {/* Peripheral corner dot field (only outer corner, never behind content) */}
      <DotField className="pointer-events-none absolute right-0 top-14 h-56 w-56 opacity-70" />

      {/* Sticky design system header */}
      <header className="konla-sticky-bar sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Link
              to="/"
              className="group inline-flex items-center gap-2 shrink-0 whitespace-nowrap text-ink hover:text-primary-text transition-colors"
            >
              <MyosotisMotif variant="mark" className="h-6 w-6" />
              <span className="font-display text-base font-medium whitespace-nowrap">Konla</span>
            </Link>
            <span className="text-divider shrink-0">/</span>
            <h1 className="text-sm font-medium text-ink-secondary truncate min-w-0">
              Design System · Myosotis Geometry × M3E
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle variant="segmented" className="hidden md:inline-flex" />
            <ThemeToggle variant="compact" className="md:hidden" />
            <Button asChild size="sm" variant="outline" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              <Link to="/">返回应用</Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-[1200px] space-y-12 px-4 py-8 sm:px-6">
        {/* Hero Intro */}
        <section className="group relative overflow-hidden rounded-lg border border-divider bg-surface p-6 sm:p-8">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-divider bg-surface-subtle px-3 py-1 text-xs text-primary-text">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>阶段一 · 设计系统与全状态组件验证实验室</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-ink">
                Quiet Organic Geometry × 表现力交互工作台
              </h2>
              <p className="max-w-2xl text-sm text-ink-secondary leading-relaxed">
                以 Material 3 Expressive 支撑导航架构、微交互反馈与三端响应式编排；以 Myosotis Geometry
                的暖白纸面、勿忘草蓝与暮色暗调定义视觉气质，兼顾人工语言多书写系统、IPA 音标与高密度词典编纂的长期舒适度。
              </p>
              <nav aria-label="设计系统章节导航" className="flex flex-wrap gap-2 pt-2">
                {[
                  ['#tokens', '1. 色彩 Tokens'],
                  ['#typography', '2. 五款字体检查'],
                  ['#motifs', '3. 几何图形规范'],
                  ['#states', '4. 基础组件与八态矩阵'],
                  ['#lexicon-components', '5. 词典专属组件沙盒'],
                ].map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    className="rounded-md border border-divider bg-surface-subtle/60 px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-primary-text hover:border-primary transition-colors"
                  >
                    {label}
                  </a>
                ))}
              </nav>
            </div>
            <div className="lg:col-span-4 flex justify-center">
              <MyosotisMotif variant="hero" className="h-52 w-52 sm:h-60 sm:w-60" />
            </div>
          </div>
        </section>

        {/* Section 1: Color Design Tokens */}
        <section id="tokens" className="space-y-6 scroll-mt-20">
          <SectionHeader
            title="1. 色彩 Design Tokens 与对比度体系"
            subtitle="保留 Myosotis Geometry 标志性暖白/晴空/勿忘草/墨蓝/雾蓝，构建明暗协调双主题"
            motif="stem"
          />

          <div className="space-y-6">
            {COLOR_GROUPS.map((group) => (
              <div key={group.title} className="space-y-3">
                <h3 className="text-sm font-medium text-ink-secondary">{group.title}</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {group.tokens.map((t) => (
                    <Card key={t.cssVar} className="p-3 space-y-2.5">
                      <div
                        className="h-14 w-full rounded-sm border border-divider"
                        style={{ backgroundColor: `var(${t.cssVar})` }}
                      />
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-ink">{t.name}</p>
                        <p className="font-slab text-[11px] text-primary-text">{t.cssVar}</p>
                        <p className="text-[11px] text-ink-muted">
                          浅 {t.light} · 暗 {t.dark}
                        </p>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <Alert
            variant="info"
            title="对比度与克制用色原则"
            description="浅色模式下禁止将 #89C3EB 直接作为暖白纸面上的正文/链接文字（需使用加深勿忘草蓝 #2F6690，对比度 5.7:1）；#89C3EB 作为按钮主填充时，上方文字使用深墨蓝 #162430。"
          />
        </section>

        {/* Section 2: Five Designated Fonts Check */}
        <section id="typography" className="space-y-6 scroll-mt-20">
          <SectionHeader
            title="2. 五款指定字体检查与排版层级"
            subtitle="严格保留 Lato、Noto Sans CJK、Noto Serif、Noto Serif CJK、Roboto Slab 原名称并验证 Unicode/IPA 覆盖"
            motif="petal"
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {fonts.map((font) => (
              <Card key={font.id} className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-divider-subtle pb-2.5">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{font.familyName}</h3>
                    <p className="font-slab text-[11px] text-primary-text">{font.cssVariable}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={font.loaded ? 'success' : 'warning'}>
                      {font.loaded ? '字体已就绪' : '使用系统/回退渲染'}
                    </Badge>
                    <Badge tone={font.ipaCoverage.includes('不推荐') ? 'amber' : 'sky'}>
                      IPA: {font.ipaCoverage}
                    </Badge>
                  </div>
                </div>
                <p
                  className="rounded-sm border border-divider-subtle bg-surface-subtle/40 px-3 py-2.5 text-base text-ink"
                  style={{ fontFamily: `"${font.familyName}", var(--font-sans)` }}
                >
                  {font.sampleText}
                </p>
                <div className="text-xs text-ink-muted space-y-1">
                  <p>
                    <span className="font-medium text-ink-secondary">适用层级：</span>
                    {font.role}
                  </p>
                  <p>
                    <span className="font-medium text-ink-secondary">覆盖评估：</span>
                    {font.notes}
                  </p>
                </div>
              </Card>
            ))}
          </div>

          <Card tone="subtle" className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-ink">排版层级与字符兼容性示例</h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="space-y-1">
                <span className="text-[11px] text-ink-muted">Display / 主词头 (Noto Serif + Noto Serif CJK)</span>
                <p className="font-display text-2xl font-medium text-ink">
                  lúmenar · 暮光守望者
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-ink-muted">Phonetic / 复杂音标 (Noto Serif)</span>
                <p className="font-phonetic text-lg text-primary-text">
                  /ˈŋʷãː.t͡sʰɛl/ · [ˈluː.mɛ.nar] · ɬ ɲ ʔ ʕ
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-ink-muted">Slab / 词性与统计数字 (Roboto Slab)</span>
                <p className="tabular-slab text-lg font-medium text-ink">
                  #014 · n.anim. · 3SG.ERG · 1,284
                </p>
              </div>
            </div>
          </Card>
        </section>

        {/* Section 3: Geometric Motifs */}
        <section id="motifs" className="space-y-6 scroll-mt-20">
          <SectionHeader
            title="3. 几何图形与装饰语言规范"
            subtitle="克制的局部有机花瓣、细线花序与外围稀疏半调网点，不干扰词典阅读"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4 flex flex-col items-center justify-between gap-3">
              <MyosotisMotif variant="mark" className="h-10 w-10" />
              <div className="text-center">
                <p className="text-xs font-semibold text-ink">mark (16–24px)</p>
                <p className="text-[11px] text-ink-muted">侧边栏 / 顶部品牌徽标</p>
              </div>
            </Card>
            <Card className="p-4 flex flex-col items-center justify-between gap-3">
              <MyosotisMotif variant="petal" className="h-12 w-20" />
              <div className="text-center">
                <p className="text-xs font-semibold text-ink">petal (38–76px)</p>
                <p className="text-[11px] text-ink-muted">空状态 / 章节结尾标记</p>
              </div>
            </Card>
            <Card className="p-4 flex flex-col items-center justify-between gap-3">
              <MyosotisMotif variant="stem" className="h-8 w-28" />
              <div className="text-center">
                <p className="text-xs font-semibold text-ink">stem (76–112px)</p>
                <p className="text-[11px] text-ink-muted">区块标题尾部微装饰</p>
              </div>
            </Card>
            <Card className="relative overflow-hidden p-4 flex flex-col items-center justify-between gap-3">
              <DotField className="absolute right-0 top-0 h-20 w-24" />
              <div className="h-12 w-full rounded-sm border border-dashed border-divider flex items-center justify-center text-xs text-ink-muted">
                外围边角留白区
              </div>
              <div className="text-center">
                <p className="text-xs font-semibold text-ink">.dot-field 半调点阵</p>
                <p className="text-[11px] text-ink-muted">仅限外围边角，禁放正文下方</p>
              </div>
            </Card>
          </div>
        </section>

        {/* Section 4: Base Components & 8 States Matrix */}
        <section id="states" className="space-y-6 scroll-mt-20">
          <SectionHeader
            title="4. 基础组件库与八大交互状态矩阵"
            subtitle="验证 Default / Hover / Focus / Active / Selected / Disabled / Error / Loading 视觉与交互一致性"
          />

          {/* 4.1 Buttons & 8 states */}
          <Card className="p-5 space-y-5">
            <h3 className="text-sm font-semibold text-ink">4.1 按钮变体与交互状态</h3>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary 主操作</Button>
              <Button variant="tonal">Tonal 轻色调</Button>
              <Button variant="secondary">Secondary 次按钮</Button>
              <Button variant="outline">Outline 细线边框</Button>
              <Button variant="ghost">Ghost 透明按钮</Button>
              <Button variant="danger" leftIcon={<Trash2 className="h-4 w-4" />}>
                Danger 删除
              </Button>
            </div>

            <div className="border-t border-divider-subtle pt-4">
              <p className="text-xs font-medium text-ink-muted mb-3">
                显式八态对照展示（按钮与可选标签）：
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                <div className="space-y-1.5 text-center">
                  <Button size="sm" className="w-full">Default</Button>
                  <span className="block text-[11px] text-ink-muted">默认态</span>
                </div>
                <div className="space-y-1.5 text-center">
                  <Button size="sm" className="w-full bg-primary-hover">Hover</Button>
                  <span className="block text-[11px] text-ink-muted">悬停态</span>
                </div>
                <div className="space-y-1.5 text-center">
                  <Button
                    size="sm"
                    className="w-full ring-2 ring-state-focus ring-offset-2 ring-offset-background"
                  >
                    Focus
                  </Button>
                  <span className="block text-[11px] text-ink-muted">焦点态</span>
                </div>
                <div className="space-y-1.5 text-center">
                  <Button size="sm" className="w-full bg-primary-active scale-[0.985]">
                    Active
                  </Button>
                  <span className="block text-[11px] text-ink-muted">按压激活</span>
                </div>
                <div className="space-y-1.5 text-center">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full border-primary bg-state-selected text-primary-text font-semibold"
                    leftIcon={<Check className="h-3.5 w-3.5" />}
                  >
                    Selected
                  </Button>
                  <span className="block text-[11px] text-ink-muted">选中态</span>
                </div>
                <div className="space-y-1.5 text-center">
                  <Button size="sm" disabled className="w-full">
                    Disabled
                  </Button>
                  <span className="block text-[11px] text-ink-muted">禁用态</span>
                </div>
                <div className="space-y-1.5 text-center">
                  <Button size="sm" variant="danger" className="w-full">
                    Error
                  </Button>
                  <span className="block text-[11px] text-ink-muted">错误警示</span>
                </div>
                <div className="space-y-1.5 text-center">
                  <Button size="sm" loading className="w-full">
                    Loading
                  </Button>
                  <span className="block text-[11px] text-ink-muted">加载态</span>
                </div>
              </div>
            </div>
          </Card>

          {/* 4.2 Inputs & Controls */}
          <Card className="p-5 space-y-5">
            <h3 className="text-sm font-semibold text-ink">4.2 输入、选择与文件导入组件</h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Input
                label="默认文本输入 (Default)"
                value={textVal}
                onChange={(e) => setTextVal(e.target.value)}
                hint="支持完整 Unicode 字符输入"
              />
              <Input
                label="错误状态输入 (Error)"
                defaultValue="invalid/headword"
                error="词头不能为空或包含非法分隔符"
              />
              <Input
                label="禁用状态输入 (Disabled)"
                value="不可编辑锁定字段"
                disabled
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <SearchInput
                label="即时搜索框 (含清空与加载状态)"
                value={searchVal}
                onValueChange={setSearchVal}
                placeholder="输入词头、IPA 或释义…"
                loading={searchVal === 'loading'}
                hint="输入 'loading' 可预览加载指示"
              />
              <Select
                label="下拉选择器 (Select)"
                value={selectVal}
                onValueChange={setSelectVal}
                options={[
                  { value: 'n.anim.', label: '有生名词 (n.anim.)' },
                  { value: 'v.stat.', label: '静态谓词 (v.stat.)' },
                  { value: 'root', label: '原始词根 (root)' },
                ]}
              />
              <MultiSelect
                label="多选组件 (MultiSelect)"
                values={multiVal}
                onValuesChange={setMultiVal}
                options={[
                  { value: 'zh', label: '简体中文', badgeText: 'zh' },
                  { value: 'en', label: 'English', badgeText: 'en' },
                  { value: 'ja', label: '日本語', badgeText: 'ja' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <TagInput
                label="标签输入组件 (TagInput)"
                tags={tagsVal}
                onTagsChange={setTagsVal}
                suggestions={['天文', '古语', '植物学', '拟声词']}
              />
              <Autocomplete
                label="自动补全关联器 (Autocomplete)"
                placeholder="输入 lúmen 或 myos…"
                items={[
                  { id: '1', label: 'lúmen', sublabel: '暮光；水畔微光', meta: '/ˈluː.mɛn/' },
                  { id: '2', label: 'myosótë', sublabel: '勿忘草', meta: '/mjo.ˈsoː.tɛ/' },
                ]}
                onSelect={(item) =>
                  pushToast({
                    variant: 'info',
                    title: `已选中词条：${item.label}`,
                    description: item.sublabel,
                  })
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Textarea label="多行文本框 (Textarea)" placeholder="输入语源演变或语法长注…" />
              <FileDropzone
                title="文件导入区域 (FileDropzone)"
                description="拖拽 .json 词典备份或 .woff2 自定义文字字体至此"
                accept=".json,.woff2,.ttf"
                onFileSelected={(file) =>
                  pushToast({
                    variant: 'success',
                    title: '文件已捕获',
                    description: `${file.name} (${Math.round(file.size / 1024)} KB)`,
                  })
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-divider-subtle pt-4 md:grid-cols-3">
              <Switch
                label="自动校对变音符号"
                description="保存词条时标准化 Unicode NFC"
                checked={switchVal}
                onCheckedChange={setSwitchVal}
              />
              <Checkbox
                label="仅显示包含例句的词条"
                description="在词典筛选中激活该条件"
                checked={checkVal}
                onCheckedChange={setCheckVal}
              />
              <RadioGroup
                orientation="horizontal"
                ariaLabel="默认词典视图"
                value={radioVal}
                onValueChange={setRadioVal}
                options={[
                  { value: 'ruled', label: '细线名录' },
                  { value: 'table', label: '表格视图' },
                  { value: 'card', label: '卡片网格' },
                ]}
              />
            </div>
          </Card>

          {/* 4.3 Data Display, Navigation Helpers & Overlays */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7 p-5 space-y-4">
              <h3 className="text-sm font-semibold text-ink">4.3 导航辅助、数据展示与骨架屏</h3>
              <Breadcrumbs
                items={[
                  { label: '首页', to: '/' },
                  { label: '纳尔维语', to: '/lexicon' },
                  { label: 'myosótë' },
                ]}
              />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <StatCard label="当前词条数" value={15} detail="较上周 +4" accent />
                <StatCard label="词根关系" value={18} detail="双向自动关联" />
                <StatCard label="完备率" value="86%" detail="13 / 15 已完备" />
              </div>

              <RuledList>
                <li className="flex items-center justify-between px-3 py-2.5 hover:bg-state-hover transition-colors">
                  <div>
                    <span className="font-display font-medium text-ink">lúmen</span>
                    <span className="ml-2 font-phonetic text-xs text-ink-muted">/ˈluː.mɛn/</span>
                  </div>
                  <Badge tone="sky" slab>n.inan.</Badge>
                </li>
                <li className="flex items-center justify-between px-3 py-2.5 bg-state-selected border-l-2 border-primary">
                  <div>
                    <span className="font-display font-medium text-ink">myosótë（当前选中）</span>
                    <span className="ml-2 font-phonetic text-xs text-primary-text">/mjo.ˈsoː.tɛ/</span>
                  </div>
                  <Badge tone="sage" slab>n.anim.</Badge>
                </li>
              </RuledList>

              <DataTable
                caption="示范词典表格"
                getRowKey={(r) => r.id}
                data={[
                  { id: '1', head: 'lúmen', ipa: '/ˈluː.mɛn/', gloss: '暮光；水畔微光' },
                  { id: '2', head: 'myosótë', ipa: '/mjo.ˈsoː.tɛ/', gloss: '勿忘草' },
                ]}
                columns={[
                  { key: 'head', header: '词头', sortKey: 'head', render: (r) => <span className="font-display font-medium">{r.head}</span> },
                  { key: 'ipa', header: 'IPA', render: (r) => <span className="font-phonetic text-ink-secondary">{r.ipa}</span> },
                  { key: 'gloss', header: '释义', render: (r) => r.gloss },
                ]}
              />

              <div className="space-y-2 pt-1">
                <span className="text-xs text-ink-muted block">加载骨架屏 (Skeleton)：</span>
                <div className="space-y-2 rounded-md border border-divider p-3">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              </div>
            </Card>

            <Card className="lg:col-span-5 p-5 space-y-4">
              <h3 className="text-sm font-semibold text-ink">4.4 覆盖层、标签页与反馈组件</h3>

              <Tabs defaultValue="tab1">
                <TabsList>
                  <TabsTrigger value="tab1">基础反馈</TabsTrigger>
                  <TabsTrigger value="tab2">折叠与进度</TabsTrigger>
                </TabsList>
                <TabsContent value="tab1" className="space-y-2.5">
                  <Alert variant="success" title="词条已保存至本地 IndexedDB" />
                  <Alert variant="warning" title="该词条尚未填写本族书写形式" />
                  <Alert variant="error" title="无法删除仍被 4 个词条引用的词性" />
                </TabsContent>
                <TabsContent value="tab2" className="space-y-3">
                  <Progress value={72} label="词典编纂完备度" />
                  <CollapsibleSection title="可折叠语言学附注" badge={2} defaultOpen>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      采用 Radix Collapsible 驱动平滑展开，用于词条编辑页的次级结构收纳。
                    </p>
                  </CollapsibleSection>
                </TabsContent>
              </Tabs>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-divider-subtle">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline">打开 Dialog</Button>
                  </DialogTrigger>
                  <DialogContent title="创建语言项目" description="演示模态对话框与焦点锁定行为">
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      对话框自动锁定背景滚动与焦点环，支持 Esc 键关闭并归还焦点。
                    </p>
                  </DialogContent>
                </Dialog>

                <Button size="sm" variant="outline" onClick={() => setDrawerOpen(true)}>
                  打开 Drawer
                </Button>
                <Drawer
                  open={drawerOpen}
                  onOpenChange={setDrawerOpen}
                  title="词条即时速览抽屉"
                  description="适用于平板端与桌面端右侧详情滑出"
                >
                  <EntryPrintSpecimen entry={demoEntry} project={DEMO_PROJECT} relations={relations} />
                </Drawer>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button size="sm" variant="outline">Popover</Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 text-xs text-ink-secondary">
                    浮层气泡采用轻柔阴影与 1px 细线边框，不堆叠玻璃拟态。
                  </PopoverContent>
                </Popover>

                <Tooltip content="键盘快捷键提示 Tooltip (Ink Blue 底色)">
                  <Button size="sm" variant="outline">悬停 Tooltip</Button>
                </Tooltip>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline" leftIcon={<Layers className="h-3.5 w-3.5" />}>
                      菜单
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onSelect={() => pushToast({ variant: 'info', title: '触发复制动作' })}>
                      <Copy className="h-3.5 w-3.5" /> 复制词头与 IPA
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem danger>
                      <Trash2 className="h-3.5 w-3.5" /> 删除词条
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button
                  size="sm"
                  variant="tonal"
                  onClick={() =>
                    pushToast({
                      variant: 'success',
                      title: '已触发 Toast / Snackbar',
                      description: '通过 aria-live="polite" 播报状态反馈。',
                    })
                  }
                >
                  弹出 Toast
                </Button>
              </div>

              <ContextMenu>
                <ContextMenuTrigger asChild>
                  <div className="rounded-md border border-dashed border-outline-accent bg-surface-subtle/40 px-4 py-3 text-center text-xs text-ink-secondary cursor-context-menu">
                    在此区域点击鼠标右键，预览 Context Menu 上下文菜单
                  </div>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <ContextMenuItem onSelect={() => pushToast({ variant: 'info', title: '右键：打开编辑' })}>
                    在编辑器中打开
                  </ContextMenuItem>
                  <ContextMenuItem danger>删除选中项</ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>

              <EmptyState
                variant="petal"
                title="空状态示范 (EmptyState)"
                description="采用勿忘草双瓣线描与明确行动引导，确保空白项目也有温和呼吸感。"
                action={<Button size="sm">新建第一条词条</Button>}
              />
            </Card>
          </div>
        </section>

        {/* Section 5: Conlang Lexicon Components Sandbox */}
        <section id="lexicon-components" className="space-y-6 scroll-mt-20 pb-12">
          <SectionHeader
            title="5. 人工语言词典专属组件交互沙盒"
            subtitle="以下组件全部可实时交互，直接驱动下方实时印刷词典标本预览"
            motif="stem"
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <Card className="p-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="主词头 (Headword)"
                    value={demoEntry.headword}
                    onChange={(e) => setDemoEntry({ ...demoEntry, headword: e.target.value })}
                    className="font-display text-base"
                  />
                  <IpaInput
                    value={demoEntry.ipa}
                    quickBar={DEMO_PROJECT.ipaQuickBar}
                    onChange={(ipa) => setDemoEntry({ ...demoEntry, ipa })}
                  />
                </div>

                <PosSelector
                  selectedIds={demoEntry.posIds}
                  categories={DEMO_PROJECT.posCategories}
                  onChange={(posIds) => setDemoEntry({ ...demoEntry, posIds })}
                />

                <WordFormsEditor
                  forms={demoEntry.forms}
                  writingSystems={DEMO_PROJECT.writingSystems}
                  onChange={(forms) => setDemoEntry({ ...demoEntry, forms })}
                />
              </Card>

              <Card className="p-5">
                <SensesEditor
                  senses={demoEntry.senses}
                  glossLanguages={DEMO_PROJECT.glossLanguages}
                  posCategories={DEMO_PROJECT.posCategories}
                  onChange={(senses) => setDemoEntry({ ...demoEntry, senses })}
                />
              </Card>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-medium text-ink-muted">词条卡片 (EntryCard)</span>
                <EntryCard
                  entry={demoEntry}
                  project={DEMO_PROJECT}
                  onToggleStar={() => setDemoEntry({ ...demoEntry, starred: !demoEntry.starred })}
                />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-ink-muted">词典版式实时预览 (EntryPrintSpecimen)</span>
                <EntryPrintSpecimen entry={demoEntry} project={DEMO_PROJECT} relations={relations} />
              </div>

              <CollapsibleSection title="词根、词源与关联关系" badge={relations.length} defaultOpen>
                <div className="space-y-4">
                  <RelationsGraphCard headword={demoEntry.headword} relations={relations} />
                  <EtymologyRelationsEditor
                    currentEntryId={demoEntry.id}
                    etymologyNote={demoEntry.etymologyNote}
                    onEtymologyNoteChange={(etymologyNote) =>
                      setDemoEntry({ ...demoEntry, etymologyNote })
                    }
                    relations={relations}
                    relationTypes={DEMO_PROJECT.relationTypes}
                    candidateEntries={[DEMO_CANDIDATE_ROOT]}
                    onAddRelation={(targetId, relationTypeId, notes) => {
                      const target = DEMO_CANDIDATE_ROOT;
                      const rt = DEMO_PROJECT.relationTypes.find((r) => r.id === relationTypeId);
                      setRelations([
                        ...relations,
                        {
                          relation: {
                            id: createId('rel'),
                            projectId: DEMO_PROJECT.id,
                            sourceEntryId: demoEntry.id,
                            targetEntryId: targetId,
                            relationTypeId,
                            notes,
                            createdAt: new Date().toISOString(),
                          },
                          relationType: rt,
                          direction: 'outgoing',
                          displayLabel: rt?.name ?? '关联',
                          otherEntry: target,
                        },
                      ]);
                    }}
                    onRemoveRelation={(relId) =>
                      setRelations(relations.filter((r) => r.relation.id !== relId))
                    }
                  />
                </div>
              </CollapsibleSection>

              <CollapsibleSection title="标签与自定义语言学字段" badge={demoEntry.tagIds.length} defaultOpen>
                <div className="space-y-4">
                  <TagSelector
                    selectedTagIds={demoEntry.tagIds}
                    tags={DEMO_PROJECT.tags}
                    onChange={(tagIds) => setDemoEntry({ ...demoEntry, tagIds })}
                  />
                  <div className="border-t border-divider-subtle pt-3">
                    <CustomFieldsEditor
                      definitions={DEMO_PROJECT.customFields}
                      values={demoEntry.customFieldValues}
                      onChange={(customFieldValues) =>
                        setDemoEntry({ ...demoEntry, customFieldValues })
                      }
                    />
                  </div>
                </div>
              </CollapsibleSection>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
