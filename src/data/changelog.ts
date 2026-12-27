import type { AppLocale } from '@/i18n/types';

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

export const APP_VERSION = 'v0.3.0-alpha';

const CHANGELOG_BY_LOCALE: Record<AppLocale, ChangelogRelease[]> = {
  'zh-CN': [
    {
      version: 'v0.3.0-alpha',
      date: '2026-12-26',
      summary:
        'Capacitor 9 Android 原生打包、层级返回导航、先阅后编词条详情、图片导入、自动 IPA 正则生成、标准 .zip 与 Excel / Anki 兼容及完整三语国际化。',
      sections: [
        {
          title: '新增功能',
          items: [
            'Capacitor 9 Android 原生适配：接入平台抽象层、原生 SQLite 存储（SqliteLexiconRepository）、文件保存/系统分享、状态栏主题联动、Edge-to-Edge 安全区与 GitHub Actions 自动构建 APK 工作流。',
            '原生层级返回导航：移动端词典列表 → 详情 → 编辑同步至路由历史与 Android 返回键/侧滑手势，不再误退回首页或项目页；首页支持双击返回退出提示。',
            '先阅后编词条详情视图（EntryDetailView）：点击词条先以清晰辞书排版平铺展示词形、图片、义项、例句、构词谱系与关联，点击「编辑」图标后进入完整编辑表单。',
            '词汇谱系放大查看：支持内联 50%–200% 缩放，并新增全屏大图弹窗（50%–250% 缩放、适应窗口、拖拽平移与 2–4 层深度切换）。',
            '词条图片导入与画廊：支持上传 PNG/JPG/WebP/GIF/SVG（大图自动压缩）、附注编辑、灯箱预览与随 .zip 语言包无损打包导出。',
            '自动 IPA 正则生成引擎：项目设置支持根据音系概览生成建议规则、编辑/排序/校验正则替换链、实时测试与批量填充缺失音标；编辑器支持一键自动生成 IPA。',
            '导出格式升级与表格/Anki 兼容：项目包导出统一改为标准 .zip（向下兼容导入历史 .konla）；新增 Excel（.xlsx）与 Anki（.apkg）双向导入导出，支持多工作表/卡型选择、自动列映射与内嵌图片提取。',
            '界面尺寸缩放与跟随系统：设置页新增「界面尺寸 / 缩放」（85%–130% 与「跟随系统」），全站字号改用 rem 等比缩放。',
            '示例语言升级：更新示例文件 konla-example.json，补充标准化词性模板、音系概览与可直接运行的自动 IPA 正则规则。',
          ],
        },
        {
          title: '修复与体验改进',
          items: [
            '默认词头字体调整为 Noto Sans（仍可在设置中切换为 Noto Serif）。',
            '修复繁体中文（zh-TW）缺字回退至系统字体的问题，改为优先回退至 Noto Sans/Serif SC 再回退至系统字体。',
            '修复项目设置页标签栏在手机端折成两行的问题，改为单行横向平滑滚动并附带边缘渐隐与激活下划线。',
            '修复自定义文字字体上传后 MIME 误标为 font/woff2 且未自动生效的问题：准确识别 .ttf/.otf/.woff/.woff2，多字体同时加载并自动绑定至主文字系统，支持在文字系统中逐项选择字体。',
            '补齐简体中文、臺灣繁體与 English 全量组件文案与更新日志翻译。',
            '修复 Android App 导入 .apkg / .xlsx 失败的问题：Excel 切换单线程解析、sql.js WASM 改为 fetch 字节直载、放开 Android 文件选择器过滤并支持 ZIP 魔数嗅探。',
            '精简移动端词典页布局：隐藏顶部子工具栏，列表/数据表切换移至状态筛选行右侧，新增右下角悬浮「+」新建按钮；CSV / TSV 导出合并为单卡片双按钮。',
          ],
        },
      ],
    },
    {
      version: 'v0.2.0-alpha',
      date: '2026-12-20',
      summary:
        '移动端原生体验精修、完整 IPA 2020 输入盘、三语界面、词性模板、桌面可调分栏与思维导图式词根谱系更新。',
      sections: [
        {
          title: '新增功能',
          items: [
            '词性模板：新建语言项目与项目设置「词性分类」均支持选用通用基础、黏着语、印欧语、分析语、复综语与辅音词根语 6 套模板，支持追加缺失词性或直接替换。',
            '思维导图式词根与派生谱系：以当前词条为中心节点向左右递归展开上游词根与下游派生词（最深 2 层），采用 SVG 三次贝塞尔曲线连接，支持点击节点跳转与 75%–125% 缩放。',
            '桌面端词典编辑区可调布局：支持拖动或键盘调整词表/编辑区宽度、一键放大编辑区、隐藏编辑区及还原分栏（自动记忆偏好）。',
            '完整 2020 修订版国际音标输入盘：覆盖肺部辅音、元音、其他辅音、附加符号、超音段与声调，默认隐藏可展开，并集成至项目设置快捷音标勾选。',
            '多语言界面与 ISO 639 语言表：支持简体中文、臺灣繁體（嚴格區分「語言」與「文字 / 書寫系統」）与 English；内置 184 项 ISO 639-1 及常用 BCP-47/造语代码。',
            '词表排序、首页随机语录大标题与节日氛围：支持 5 种词表排序；首页大标题改为随本地时段与节日随机切换的语录（每次进入自动更新）；全局设置「节日氛围」仅在节日前后一周显示。',
            'PWA 应用内更新：升级为提示式 Service Worker 更新机制，顶栏支持「立即更新」横幅，关于页新增「检查更新」按钮。',
          ],
        },
        {
          title: '修复与体验改进',
          items: [
            '修复弹窗（Dialog）在桌面与移动端因 Tailwind v4 位移与动画叠加导致的左上偏移问题，稳定居中显示。',
            '修复全局设置标题、项目设置标题及关于页更新日志的垂直间距塌陷，统一采用 flex gap 排版。',
            '国际音标表标签「非肺部 / 其他」调整为「其他辅音」；项目设置释义语言开关标签「主语」修正为「主语言」；侧边栏及全站语言代码统一大写展示。',
            '移动端根字号调整为 16px（桌面端 14.5px），加载思源字体 SC/TC 并支持离线缓存；优化主题三态切换栏、自动换行文本框、例句 IPA 置顶对齐及移动端二级编辑页沉浸视野。',
            '补齐页面切换、移动端二级页滑入、弹窗/弹出层与折叠面板动效（遵循 prefers-reduced-motion）。',
          ],
        },
      ],
    },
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
            '本地持久化与多格式导入导出：基于浏览器 IndexedDB 离线存储，支持 .konla 语言包、JSON、CSV 与 LIFT 0.13 XML 导入导出，保留附加扩展字段。',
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
  ],
  'zh-TW': [
    {
      version: 'v0.3.0-alpha',
      date: '2026-12-26',
      summary:
        'Capacitor 9 Android 原生封裝、層級返回導覽、先閱後編詞條詳情、圖片匯入、自動 IPA 正則產生、標準 .zip 與 Excel / Anki 相容及完整三語介面翻譯。',
      sections: [
        {
          title: '新增功能',
          items: [
            'Capacitor 9 Android 原生適配：接入平台抽象層、原生 SQLite 儲存（SqliteLexiconRepository）、檔案儲存/系統分享、狀態列主題連動、Edge-to-Edge 安全區與 GitHub Actions 自動建置 APK 工作流程。',
            '原生層級返回導覽：行動端詞典清單 → 詳情 → 編輯同步至路由歷史與 Android 返回鍵/側滑手勢，不再誤退回首頁或專案頁；首頁支援雙擊返回結束提示。',
            '先閱後編詞條詳情檢視（EntryDetailView）：點按詞條先以清晰辭書排版平鋪顯示詞形、圖片、義項、例句、構詞譜系與關聯，點按「編輯」圖示後再進入完整編輯表單。',
            '詞彙譜系放大檢視：支援內嵌 50%–200% 縮放，並新增全螢幕大圖對話框（50%–250% 縮放、適應視窗、拖曳平移與 2–4 層深度切換）。',
            '詞條圖片匯入與圖庫：支援上傳 PNG/JPG/WebP/GIF/SVG（大圖自動壓縮）、附註編輯、燈箱預覽與隨 .zip 語言包無損打包匯出。',
            '自動 IPA 正則產生引擎：專案設定支援依據音系概覽產生建議規則、編輯/排序/驗證正則替換鏈、即時測試與批次補齊缺漏音標；編輯器支援一鍵自動產生 IPA。',
            '匯出格式升級與試算表/Anki 相容：專案包匯出統一改為標準 .zip（向下相容匯入歷史 .konla）；新增 Excel（.xlsx）與 Anki（.apkg）雙向匯入匯出，支援多工作表/卡型選擇、自動欄位對應與內嵌圖片擷取。',
            '介面尺寸縮放與跟隨系統：設定頁新增「介面尺寸 / 縮放」（85%–130% 與「跟隨系統」），全站字級改用 rem 等比縮放。',
            '範例語言升級：更新範例檔案 konla-example.json，補齊標準化詞性範本、音系概覽與可直接執行的自動 IPA 正則規則。',
          ],
        },
        {
          title: '修復與體驗改進',
          items: [
            '預設詞頭字體調整為 Noto Sans（仍可於設定中切換為 Noto Serif）。',
            '修復臺灣繁體（zh-TW）缺字時回退至系統字體的問題，改為優先回退至 Noto Sans/Serif SC 再回退至系統字體。',
            '修復專案設定頁分頁列於手機端折成兩行的問題，改為單行橫向平滑捲動並加上邊緣漸隱與啟用底線。',
            '修復自訂文字字體上傳後 MIME 誤標為 font/woff2 且未自動生效的問題：準確辨識 .ttf/.otf/.woff/.woff2，多字體同時載入並自動綁定至主文字系統，支援於文字系統中逐項選取字體。',
            '補齊簡體中文、臺灣繁體與 English 全量元件文案與更新日誌翻譯。',
            '修復 Android App 匯入 .apkg / .xlsx 失敗的問題：Excel 切換單執行緒解析、sql.js WASM 改為 fetch 位元組直載、放寬 Android 檔案選取器過濾並支援 ZIP 魔數辨識。',
            '精簡行動端詞典頁版面：隱藏頂部子工具列，清單/資料表切換移至狀態篩選列右側，新增右下角懸浮「+」新增按鈕；CSV / TSV 匯出合併為單卡片雙按鈕。',
          ],
        },
      ],
    },
    {
      version: 'v0.2.0-alpha',
      date: '2026-12-20',
      summary:
        '行動端原生體驗精修、完整 IPA 2020 輸入盤、三語介面、詞性範本、桌面可調分欄與心智圖式詞根譜系更新。',
      sections: [
        {
          title: '新增功能',
          items: [
            '詞性範本：新增語言專案與專案設定「詞性分類」皆支援選用通用基礎、黏著語、印歐語、分析語、複綜語與輔音詞根語 6 套範本，支援追加缺失詞性或直接取代。',
            '心智圖式詞根與衍生譜系：以目前詞條為中心節點向左右遞迴展開上游詞根與下游衍生詞（最深 2 層），採用 SVG 三次貝茲曲線連接，支援點按節點跳轉與 75%–125% 縮放。',
            '桌面端詞典編輯區可調版面：支援拖曳或鍵盤調整詞表/編輯區寬度、一鍵放大編輯區、隱藏編輯區及還原分欄（自動記憶偏好）。',
            '完整 2020 修訂版國際音標輸入盤：涵蓋肺部輔音、母音、其他輔音、附加符號、超音段與聲調，預設隱藏可展開，並整合至專案設定快捷音標勾選。',
            '多語言介面與 ISO 639 語言表：支援簡體中文、臺灣繁體（嚴格區分「語言」與「文字 / 書寫系統」）與 English；內建 184 項 ISO 639-1 及常用 BCP-47/造語代碼。',
            '詞表排序、首頁隨機語錄大標題與節日氛圍：支援 5 種詞表排序；首頁大標題改為隨本機時段與節日隨機切換的語錄；全域設定「節日氛圍」僅於節日前後一週顯示。',
            'PWA 應用內更新：升級為提示式 Service Worker 更新機制，頂列支援「立即更新」橫幅，關於頁新增「檢查更新」按鈕。',
          ],
        },
        {
          title: '修復與體驗改進',
          items: [
            '修復對話框（Dialog）於桌面與行動端因 Tailwind v4 位移與動畫疊加導致的左上偏移問題。',
            '修復全域設定標題、專案設定標題及關於頁更新日誌的垂直間距塌陷，統一採用 flex gap 排版。',
            '國際音標表標籤「非肺部 / 其他」調整為「其他輔音」；專案設定釋義語言開關標籤修正為「主語言」；側邊欄及全站語言代碼統一大寫顯示。',
            '載入思源字體 SC/TC 並支援離線快取；最佳化主題三態切換列、自動換行文字方塊、例句 IPA 置頂對齊及行動端二級編輯頁沉浸視野。',
            '補齊頁面切換、行動端二級頁滑入、對話框/彈出層與摺疊面板動效（遵循 prefers-reduced-motion）。',
          ],
        },
      ],
    },
    {
      version: 'v0.1.0-alpha',
      date: '2026-12-18',
      summary: 'Konla 首個公開測試版發布：本機優先的人造語言詞典工坊。',
      sections: [
        {
          title: '核心功能',
          items: [
            '多語言專案管理與自訂設定：支援多套文字系統（含 LTR/RTL 書寫方向與自訂字體）、多語言釋義、詞性分類、構詞與語意關聯、專案標籤與自訂欄位。',
            '詞典工作臺：支援卡片清單與可排序資料表雙檢視、多維篩選與即時辭書排版預覽；整合 IPA 音標輸入器、詞形變體、多義項與萊比錫逐詞對齊例句。',
            '本機持久化與多格式匯入匯出：基於瀏覽器 IndexedDB 離線儲存，支援 .konla 語言包、JSON、CSV 與 LIFT 0.13 XML 匯入匯出。',
            '勿忘草（Myosotis）視覺系統：提供日間暖白與夜間暮藍主題，以及 Noto Serif / Noto Sans 詞頭字體切換與離線多文字字體棧。',
          ],
        },
        {
          title: '互動與排版最佳化',
          items: [
            '修復詞條卡片點按空白區域無法選取開啟的互動問題。',
            '最佳化超長詞頭於詞條卡片、資料表、即時預覽列與編輯器頂列的換行與截斷處理。',
            '新增詞條不再預填佔位詞頭，直接進入空白草稿待輸入；IPA 輸入框提示簡化為「輸入IPA音標」。',
            '範例專案明確用於教學體驗與開發除錯，載入後可一鍵「取消範例」並保留自建專案。',
          ],
        },
      ],
    },
  ],
  en: [
    {
      version: 'v0.3.0-alpha',
      date: '2026-12-26',
      summary:
        'Capacitor 9 Android container, hierarchical back navigation, read-first entry view, image attachments, auto-IPA regex rules, standard .zip + Excel / Anki compatibility, and full tri-lingual i18n.',
      sections: [
        {
          title: 'New Features',
          items: [
            'Capacitor 9 Android integration: platform adapter layer, native SQLite storage (SqliteLexiconRepository), native file save/share, status bar theme sync, edge-to-edge safe areas, and GitHub Actions APK build workflow.',
            'Native hierarchical back navigation: mobile List → Detail → Edit synced with router history and Android hardware/gesture back; double-back exit toast on Dashboard.',
            'Read-first entry detail view (EntryDetailView): clicking an entry displays headword, forms, images, senses, interlinear examples, genealogy mind map, and relations in clean dictionary typography; click Edit to modify.',
            'Expandable genealogy mind map: inline 50%–200% zoom plus a fullscreen dialog with 50%–250% zoom, fit-to-view, drag-to-pan, and 2–4 level depth control.',
            'Entry image import & gallery: upload PNG/JPG/WebP/GIF/SVG (auto-compressing large rasters), edit captions, view in lightbox, and bundle inside .zip archives.',
            'Auto-IPA regex generator: suggest starter rules from phonology summaries, reorder/validate rules, test live with step trace, batch-fill missing IPA, and trigger one-click generation in the editor.',
            'Standard .zip archive & Excel/Anki codecs: package exports now use .zip (still importing legacy .konla); added bidirectional Excel (.xlsx) and Anki (.apkg) support with sheet/model detection, column mapping, and embedded image extraction.',
            'UI Scale & system scaling: added Appearance scale setting (85%–130% or Follow System) powered by rem-based typography across the entire app.',
            'Updated sample dataset: refreshed konla-example.json with standardized POS categories, phonology summaries, and working auto-IPA rules.',
          ],
        },
        {
          title: 'Fixes & Improvements',
          items: [
            'Changed default headword font to Noto Sans (still switchable to Noto Serif).',
            'Fixed Traditional Chinese (zh-TW) font fallback to prioritize Noto Sans/Serif SC before system fonts.',
            'Fixed Project Settings tab bar wrapping on mobile: now a single-row horizontally scrollable tablist with edge fades and active underline.',
            'Fixed custom font upload MIME detection (.ttf/.otf/.woff/.woff2), multi-font loading, auto-binding to the primary script, and per-script font selection.',
            'Completed zh-CN, zh-TW, and English UI & changelog localization.',
            'Fixed Android App .apkg / .xlsx import: switched Excel reader to single-thread mode, loaded sql.js WASM via fetch bytes, relaxed Android file picker filtering, and added ZIP magic-byte sniffing.',
            'Streamlined mobile lexicon layout: removed top sub-toolbar, placed List/Table icon switch beside status pills, added a bottom-right M3 FAB for new entries, and unified CSV/TSV export into one card with inline buttons.',
          ],
        },
      ],
    },
    {
      version: 'v0.2.0-alpha',
      date: '2026-12-20',
      summary:
        'Mobile native polish, full IPA 2020 chart, tri-lingual UI, POS templates, resizable desktop split panes, and SVG mind-map root genealogy.',
      sections: [
        {
          title: 'New Features',
          items: [
            'POS Templates: 6 starter templates (Standard, Agglutinative, Indo-European, Analytic, Polysynthetic, Consonantal Root) usable when creating projects or appending/replacing in Project Settings.',
            'Mind-map root & derivation tree with SVG Bezier curves, clickable nodes, and 75%–125% zoom.',
            'Resizable, expandable, and collapsible desktop lexicon editor panes with persisted preferences.',
            'Full IPA 2020 input chart covering pulmonic, vowels, other consonants, diacritics, suprasegmentals, and tones.',
            'Tri-lingual UI (zh-CN, zh-TW, en) and 184-entry ISO 639-1 language picker.',
            '5 lexicon sort modes, timezone/festival greeting headlines, and seasonal switches gated to ±7 days around holidays.',
            'Prompt-based PWA updates with in-app update banner and manual "Check for updates" button.',
          ],
        },
        {
          title: 'Fixes & Improvements',
          items: [
            'Fixed Dialog off-screen centering regression under Tailwind v4.',
            'Unified flex-gap vertical spacing on Settings, Project Settings, and About changelog.',
            'Uppercased language codes across the app and refined mobile root sizing, animations, and auto-growing textareas.',
          ],
        },
      ],
    },
    {
      version: 'v0.1.0-alpha',
      date: '2026-12-18',
      summary: 'First public alpha release of Konla: local-first conlang dictionary studio.',
      sections: [
        {
          title: 'Core Features',
          items: [
            'Multi-project management with custom scripts (LTR/RTL + custom fonts), gloss languages, POS, relations, tags, and custom fields.',
            'Lexicon workspace with card list, sortable data table, live dictionary preview, IPA input, senses, and interlinear gloss examples.',
            'Local IndexedDB persistence with .konla, JSON, CSV/TSV, and LIFT 0.13 XML import/export.',
            'Myosotis Daylight/Twilight themes with Noto Serif/Sans switching and offline multilingual fonts.',
          ],
        },
      ],
    },
  ],
};

export const CHANGELOG_ENTRIES: ChangelogRelease[] = CHANGELOG_BY_LOCALE['zh-CN'];

export function getChangelogEntries(locale: AppLocale): ChangelogRelease[] {
  return CHANGELOG_BY_LOCALE[locale] ?? CHANGELOG_BY_LOCALE['zh-CN'];
}
