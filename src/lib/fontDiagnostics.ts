export interface FontCandidateReport {
  id: string;
  familyName: string;
  cssVariable: string;
  role: string;
  weightsTested: string;
  ipaCoverage: '完整覆盖' | '核心覆盖' | '局部支持（不推荐用于 IPA）';
  cjkCoverage: string;
  sampleText: string;
  loaded: boolean;
  notes: string;
}

export const DESIGNATED_FONTS: Omit<FontCandidateReport, 'loaded'>[] = [
  {
    id: 'lato',
    familyName: 'Lato',
    cssVariable: '--font-sans',
    role: '界面正文、导航控件、多语释义与输入框文本',
    weightsTested: '300 / 400 / 700',
    ipaCoverage: '核心覆盖',
    cjkCoverage: '仅西文字符（自动回退至 Noto CJK）',
    sampleText: 'A quiet lexicon workshop · 词条释义与拉丁正文混排 123',
    notes: '人文主义无衬线字体，长时间阅读词典列表与释义眼部负担低，拉丁与中文混排基线协调。',
  },
  {
    id: 'noto-sans-cjk',
    familyName: 'Noto Sans CJK',
    cssVariable: '--font-sans',
    role: '简体中文界面文本、按钮标签、提示语与释义中文层',
    weightsTested: '400 / 500 / 700',
    ipaCoverage: '核心覆盖',
    cjkCoverage: '简体/繁日韩统一汉字',
    sampleText: '勿忘草蓝 · 人工语言词典编纂与音系管理工作台',
    notes: '作为 Lato 之后的中文主回退字体，确保中文与全角标点在 Windows/macOS/Linux 上清晰锐利。',
  },
  {
    id: 'noto-serif',
    familyName: 'Noto Serif',
    cssVariable: '--font-display / --font-phonetic',
    role: '编辑级标题、主词头展示、复杂 IPA 音标与多语种特殊拉丁变音符号',
    weightsTested: '400 / 500 / 600 / 700',
    ipaCoverage: '完整覆盖',
    cjkCoverage: '仅西文字符（自动回退至 Noto Serif CJK）',
    sampleText: 'lúmenar /ˈluː.mɛ.nar/ · [ˈŋʷãː.t͡sʰɛl] · ǣ ǫ ł ʃ ʒ ʔ',
    notes: '完整包含 IPA Extensions、Phonetic Extensions 与组合变音符，精准区分易混淆音标，是语音字段核心字体。',
  },
  {
    id: 'noto-serif-cjk',
    familyName: 'Noto Serif CJK',
    cssVariable: '--font-display',
    role: '页面主标题、语言项目展示标题与编辑级导语',
    weightsTested: '400 / 500 / 600 / 700',
    ipaCoverage: '核心覆盖',
    cjkCoverage: '简体/繁日韩统一汉字',
    sampleText: '纳尔维语词典 · 静谧的有机几何词典档案',
    notes: '与 Noto Serif 配对使用并全局禁用 font-synthesis-weight，保持中文标题人文书卷气质。',
  },
  {
    id: 'roboto-slab',
    familyName: 'Roboto Slab',
    cssVariable: '--font-slab',
    role: '词条序号、统计指标大数字、词性缩写徽标、屈折槽位与构词编号',
    weightsTested: '400 / 500 / 600',
    ipaCoverage: '局部支持（不推荐用于 IPA）',
    cjkCoverage: '仅西文字符（自动回退至 Noto Sans CJK）',
    sampleText: '#014 · n.anim. · v.dyn. · ERG-PL · 2,480',
    notes: '几何方衬线配等宽数字（tabular-nums）在语法标签和词条编号上辨识度极高；严禁用于 IPA 音标渲染。',
  },
];

export function detectFontLoaded(familyName: string): boolean {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return false;
  }
  try {
    return document.fonts.check(`16px "${familyName}"`);
  } catch {
    return false;
  }
}

export async function collectFontDiagnostics(): Promise<FontCandidateReport[]> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font loading errors in headless/test environments
    }
  }
  return DESIGNATED_FONTS.map((item) => ({
    ...item,
    loaded: detectFontLoaded(item.familyName),
  }));
}
