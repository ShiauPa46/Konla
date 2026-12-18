export interface ChangelogSection {
  title: string;
  items: string[];
}

export interface ChangelogRelease {
  version: string;
  date: string;
  summary: string;
  sections: ChangelogSection[];
}

export const APP_VERSION = 'v0.1.0-alpha';

export const CHANGELOG_ENTRIES: ChangelogRelease[] = [
  {
    version: 'v0.1.0-alpha',
    date: '2026-12-18',
    summary: 'Konla 首个公开测试版发布：本地优先的人造语言词典工坊。',
    sections: [
      {
        title: '核心功能',
        items: [
          '多语言项目管理与自定义配置：支持多套文字系统（含 LTR/RTL 书写方向与自定义字体）、多语种释义、词性分类、构词与语义关联、项目标签与自定义字段。',
          '词典工作台：支持卡片列表与可排序数据库表格双视图、多维筛选与实时辞书排版预览；集成 IPA 音标输入器、词形变体、多义项与莱比锡逐词对齐例句。',
          '本地持久化与多格式互导：基于浏览器 IndexedDB 离线存储，支持 `.konla` 语言包、JSON、CSV 与 LIFT 0.13 XML 导入导出，保留附加扩展字段。',
          '勿忘草（Myosotis）视觉系统：提供日间暖白与夜间暮蓝主题，以及 Noto Serif / Noto Sans 词头字体切换与离线多文种字体栈。',
        ],
      },
      {
        title: '交互与排版优化',
        items: [
          '修复词条卡片点击空白区域无法选中打开的交互问题，点击整张卡片即可直接进入编辑。',
          '优化超长词头在词条卡片、数据库表格、实时预览条与编辑器顶栏中的换行与截断处理，防止版式错位。',
          '新建词条不再预填「新词条」占位词头，直接进入空白草稿待输入；IPA 输入框提示文案简化为「输入IPA音标」。',
          '示例项目明确用于教学体验与开发调试，载入后按钮切换为「取消示例」，可一键移除示例而保留自建项目。',
          '侧边栏重构为顶栏品牌 + 卡片式项目切换器 + 底部主题开关布局，页面主标题升级为大号衬线字体并采用更舒展的 MD3 间距。',
          '支持安装为本地桌面/移动应用（PWA），在受支持的浏览器中提供安装提示与指引。',
        ],
      },
    ],
  },
];
