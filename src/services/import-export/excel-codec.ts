import { createId } from '@/domain/project-factory';
import { lexicalEntrySchema } from '@/domain/schemas';
import type { LexicalEntry, LinguisticTone, PosCategory, Project } from '@/domain/types';
import type { ExcelSheetInspection, ExcelWorkbookInspection, TabularTargetField } from './types';

const PREFERRED_SHEET_NAMES = ['词典', '词汇', '单词', 'lexicon', 'words', 'dictionary', 'vocab'];

const CHINESE_POS_MAP: Record<string, { abbr: string; name: string; tone: LinguisticTone }> = {
  名: { abbr: 'n.', name: '名词', tone: 'sky' },
  名词: { abbr: 'n.', name: '名词', tone: 'sky' },
  动: { abbr: 'v.', name: '动词', tone: 'mist' },
  动词: { abbr: 'v.', name: '动词', tone: 'mist' },
  形: { abbr: 'adj.', name: '形容词', tone: 'sage' },
  形容词: { abbr: 'adj.', name: '形容词', tone: 'sage' },
  副: { abbr: 'adv.', name: '副词', tone: 'sage' },
  副词: { abbr: 'adv.', name: '副词', tone: 'sage' },
  代: { abbr: 'pron.', name: '代词', tone: 'sky' },
  代词: { abbr: 'pron.', name: '代词', tone: 'sky' },
  连: { abbr: 'conj.', name: '连词', tone: 'ink' },
  连词: { abbr: 'conj.', name: '连词', tone: 'ink' },
  介: { abbr: 'prep.', name: '介词', tone: 'mist' },
  介词: { abbr: 'prep.', name: '介词', tone: 'mist' },
  数: { abbr: 'num.', name: '数词', tone: 'amber' },
  数词: { abbr: 'num.', name: '数词', tone: 'amber' },
  量: { abbr: 'clf.', name: '量词', tone: 'amber' },
  量词: { abbr: 'clf.', name: '量词', tone: 'amber' },
  助: { abbr: 'ptc.', name: '助词', tone: 'ink' },
  助词: { abbr: 'ptc.', name: '助词', tone: 'ink' },
  声: { abbr: 'interj.', name: '感叹词', tone: 'amber' },
  叹: { abbr: 'interj.', name: '感叹词', tone: 'amber' },
  感叹词: { abbr: 'interj.', name: '感叹词', tone: 'amber' },
  问: { abbr: 'int.', name: '疑问词', tone: 'ink' },
  词根: { abbr: 'root', name: '词根', tone: 'amber' },
  词缀: { abbr: 'aff.', name: '词缀', tone: 'ink' },
};

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

export function guessColumnMapping(headers: string[]): Record<number, TabularTargetField> {
  const mapping: Record<number, TabularTargetField> = {};
  const assigned = new Set<TabularTargetField>();

  const claim = (idx: number, field: TabularTargetField) => {
    if (mapping[idx] !== undefined) return;
    mapping[idx] = field;
    if (field !== 'ignore') assigned.add(field);
  };

  headers.forEach((rawHeader, idx) => {
    const h = rawHeader.trim();
    const lower = h.toLowerCase();
    if (!h) {
      mapping[idx] = 'ignore';
      return;
    }

    if (
      !assigned.has('headword') &&
      (['headword', 'word', 'lemma', 'lexeme', '词', '词头', '主词头', '单词', '原词'].includes(lower) ||
        h.includes('单词') ||
        h.includes('词头') ||
        (h.endsWith('语') && !h.includes('汉语') && !h.includes('英语') && !h.includes('中文')))
    ) {
      claim(idx, 'headword');
    } else if (
      !assigned.has('ipa') &&
      (['ipa', 'pronunciation', 'phonetic', '音标', '发音', '国际音标'].includes(lower) ||
        h.includes('音标'))
    ) {
      claim(idx, 'ipa');
    } else if (
      !assigned.has('pos') &&
      ['pos', 'partofspeech', 'part_of_speech', '词性', '类别'].includes(lower)
    ) {
      claim(idx, 'pos');
    } else if (
      !assigned.has('gloss') &&
      (['gloss', 'meaning', 'definition', '中文', '汉语', '现代汉语', '释义', '中文释义', '意思', '翻译'].includes(
        lower
      ) ||
        h.includes('释义'))
    ) {
      claim(idx, 'gloss');
    } else if (
      !assigned.has('example') &&
      (['example', 'examples', '例句', '句子'].includes(lower) ||
        h.includes('原句') ||
        (h.includes('例句') && !h.includes('来源')))
    ) {
      claim(idx, 'example');
    } else if (
      !assigned.has('etymology') &&
      ['etymology', 'etymologynote', 'source', 'origin', '来源', '词源', '词源笔记'].includes(lower)
    ) {
      claim(idx, 'etymology');
    } else if (
      !assigned.has('notes') &&
      ['note', 'notes', 'comment', '注', '注释', '备注'].includes(lower)
    ) {
      claim(idx, 'notes');
    } else if (!assigned.has('tags') && ['tag', 'tags', '标签'].includes(lower)) {
      claim(idx, 'tags');
    } else {
      mapping[idx] = 'ignore';
    }
  });

  // Fallback: if no headword was detected by name, treat column 0 as headword and col 1 as gloss
  if (!assigned.has('headword') && headers.length >= 1) {
    mapping[0] = 'headword';
    if (!assigned.has('gloss') && headers.length >= 2 && mapping[1] === 'ignore') {
      mapping[1] = 'gloss';
    }
  }

  return mapping;
}

function splitPosTokens(raw: string): string[] {
  return raw
    .split(/[/,，;；、|]+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

/**
 * 解析 .xlsx 文件并返回各工作表的表头、预览行与智能列映射建议。
 */
export async function inspectExcelWorkbook(bytes: Uint8Array): Promise<ExcelWorkbookInspection> {
  const { default: readXlsxFile } = await import('read-excel-file/universal-single-thread');
  const rawSheets = await readXlsxFile(bytes);

  const sheets: ExcelSheetInspection[] = rawSheets.map((sheet) => {
    const nonEmptyRows = sheet.data
      .map((row) => row.map((cell) => cellToString(cell)))
      .filter((row) => row.some((c) => c.length > 0));
    const headers = nonEmptyRows[0] ?? [];
    const bodyRows = nonEmptyRows.slice(1);
    return {
      name: sheet.sheet,
      rowCount: bodyRows.length,
      headers,
      sampleRows: bodyRows.slice(0, 5),
      suggestedMapping: guessColumnMapping(headers),
    };
  });

  let suggested = sheets[0];
  let bestScore = -1;
  for (const s of sheets) {
    const lower = s.name.trim().toLowerCase();
    const isPreferred = PREFERRED_SHEET_NAMES.some((key) => lower.includes(key));
    const score = (isPreferred ? 10000 : 0) + s.rowCount * Math.max(1, s.headers.length);
    if (score > bestScore && s.headers.length >= 2) {
      bestScore = score;
      suggested = s;
    }
  }

  return {
    sheets,
    suggestedSheetName: suggested?.name ?? sheets[0]?.name ?? '',
  };
}

/**
 * 解析指定 Excel 工作表为 Konla 词条，跳过分隔横幅行，未映射列无损写入 extraFields。
 */
export async function parseExcelWorkbook(
  bytes: Uint8Array,
  targetProject: Project,
  options?: {
    sheetName?: string;
    columnMapping?: Record<number, TabularTargetField>;
    autoCreatePos?: boolean;
  }
): Promise<{
  entries: LexicalEntry[];
  addedPosCategories: PosCategory[];
  unknownColumns: string[];
  warnings: string[];
}> {
  const { default: readXlsxFile } = await import('read-excel-file/universal-single-thread');
  const rawSheets = await readXlsxFile(bytes);
  if (rawSheets.length === 0) {
    throw new Error('Excel 文件不包含任何工作表。');
  }

  const inspection = await inspectExcelWorkbook(bytes);
  const chosenName = options?.sheetName || inspection.suggestedSheetName;
  const targetSheet = rawSheets.find((s) => s.sheet === chosenName) ?? rawSheets[0]!;
  const rows = targetSheet.data
    .map((row) => row.map((cell) => cellToString(cell)))
    .filter((row) => row.some((c) => c.length > 0));

  if (rows.length < 2) {
    throw new Error(`工作表「${targetSheet.sheet}」没有足够的数据行。`);
  }

  const headers = rows[0]!;
  const dataRows = rows.slice(1);
  const mapping = options?.columnMapping ?? guessColumnMapping(headers);
  const autoCreatePos = options?.autoCreatePos ?? true;

  const primaryGlossLang =
    targetProject.glossLanguages.find((l) => l.isPrimary)?.code ??
    targetProject.glossLanguages[0]?.code ??
    'zh-CN';

  const posByKey = new Map<string, string>();
  for (const pos of targetProject.posCategories) {
    posByKey.set(pos.id.toLowerCase(), pos.id);
    posByKey.set(pos.abbr.toLowerCase(), pos.id);
    posByKey.set(pos.name.toLowerCase(), pos.id);
  }
  const addedPosCategories: PosCategory[] = [];

  const tagByName = new Map(targetProject.tags.map((t) => [t.name.toLowerCase(), t.id]));
  const unknownColumns = new Set<string>();
  const warnings: string[] = [];
  const entries: LexicalEntry[] = [];

  dataRows.forEach((cells, rowIdx) => {
    const nonEmptyCount = cells.filter((c) => c.length > 0).length;
    if (nonEmptyCount === 1) {
      const onlyText = cells.find((c) => c.length > 0) ?? '';
      if (onlyText.length >= 2) {
        warnings.push(`第 ${rowIdx + 2} 行为分隔标题行（「${onlyText}」），已跳过。`);
        return;
      }
    }

    let headword = '';
    let ipa = '';
    let gloss = '';
    let example = '';
    let etymology = '';
    let notes = '';
    const posIds: string[] = [];
    const tagIds: string[] = [];
    const extraFields: Record<string, unknown> = {};

    headers.forEach((header, colIdx) => {
      const value = (cells[colIdx] ?? '').trim();
      if (!value) return;
      const target = mapping[colIdx] ?? 'ignore';

      switch (target) {
        case 'headword':
          headword = value;
          break;
        case 'ipa':
          ipa = value.replace(/^[/[]|[/\]]$/g, '').trim();
          break;
        case 'gloss':
          gloss = gloss ? `${gloss}；${value}` : value;
          break;
        case 'example':
          example = example ? `${example}\n${value}` : value;
          break;
        case 'etymology':
          etymology = etymology ? `${etymology} · ${value}` : value;
          break;
        case 'notes':
          notes = notes ? `${notes}\n${value}` : value;
          break;
        case 'pos': {
          for (const token of splitPosTokens(value)) {
            const lower = token.toLowerCase();
            let matchedId = posByKey.get(lower);
            if (!matchedId) {
              const zhMeta = CHINESE_POS_MAP[token];
              if (zhMeta) {
                matchedId =
                  posByKey.get(zhMeta.abbr.toLowerCase()) ??
                  posByKey.get(zhMeta.name.toLowerCase());
                if (!matchedId && autoCreatePos) {
                  const created: PosCategory = {
                    id: createId('pos'),
                    name: zhMeta.name,
                    abbr: zhMeta.abbr,
                    tone: zhMeta.tone,
                    order: targetProject.posCategories.length + addedPosCategories.length,
                  };
                  addedPosCategories.push(created);
                  posByKey.set(lower, created.id);
                  posByKey.set(created.abbr.toLowerCase(), created.id);
                  posByKey.set(created.name.toLowerCase(), created.id);
                  matchedId = created.id;
                }
              } else if (autoCreatePos && token.length <= 12) {
                const created: PosCategory = {
                  id: createId('pos'),
                  name: token,
                  abbr: token.length <= 6 ? token : token.slice(0, 6),
                  tone: 'mist',
                  order: targetProject.posCategories.length + addedPosCategories.length,
                };
                addedPosCategories.push(created);
                posByKey.set(lower, created.id);
                matchedId = created.id;
              }
            }
            if (matchedId) {
              posIds.push(matchedId);
            } else {
              extraFields.importedPosText = extraFields.importedPosText
                ? `${String(extraFields.importedPosText)}; ${token}`
                : token;
              unknownColumns.add('importedPosText');
            }
          }
          break;
        }
        case 'tags': {
          for (const token of splitPosTokens(value)) {
            const matched = tagByName.get(token.toLowerCase());
            if (matched) {
              tagIds.push(matched);
            } else {
              extraFields.importedTags = extraFields.importedTags
                ? `${String(extraFields.importedTags)}; ${token}`
                : token;
              unknownColumns.add('importedTags');
            }
          }
          break;
        }
        case 'ignore':
        default: {
          const key = header.trim() || `col_${colIdx + 1}`;
          extraFields[key] = value;
          unknownColumns.add(key);
          break;
        }
      }
    });

    if (!headword) {
      warnings.push(`第 ${rowIdx + 2} 行缺少词头，已跳过。`);
      return;
    }

    const now = new Date().toISOString();
    const hasSenseData = Boolean(gloss || notes || example);
    entries.push(
      lexicalEntrySchema.parse({
        id: createId('entry'),
        projectId: targetProject.id,
        headword,
        ipa,
        forms: [],
        posIds: Array.from(new Set(posIds)),
        senses: hasSenseData
          ? [
              {
                id: createId('sense'),
                order: 0,
                glosses: gloss ? { [primaryGlossLang]: gloss } : { [primaryGlossLang]: '' },
                definitionNotes: notes || undefined,
                examples: example
                  ? [
                      {
                        id: createId('ex'),
                        text: example,
                        translations: {},
                      },
                    ]
                  : [],
              },
            ]
          : [],
        tagIds: Array.from(new Set(tagIds)),
        images: [],
        etymologyNote: etymology,
        customFieldValues: {},
        extraFields: Object.keys(extraFields).length > 0 ? extraFields : undefined,
        status: 'draft',
        starred: false,
        createdAt: now,
        updatedAt: now,
      })
    );
  });

  if (entries.length === 0) {
    throw new Error('未能从 Excel 工作表中解析出有效词条，请检查列映射。');
  }

  return {
    entries,
    addedPosCategories,
    unknownColumns: Array.from(unknownColumns),
    warnings,
  };
}

/**
 * 将项目词条导出为标准双工作表 .xlsx（Lexicon + Project）。
 */
export async function serializeProjectToXlsx(
  project: Project,
  entries: LexicalEntry[]
): Promise<Blob> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');

  const posById = new Map(project.posCategories.map((p) => [p.id, p]));
  const tagById = new Map(project.tags.map((t) => [t.id, t]));
  const extraKeys = Array.from(
    new Set(entries.flatMap((e) => (e.extraFields ? Object.keys(e.extraFields) : [])))
  ).sort();

  const headerRow = [
    'Headword',
    'IPA',
    'POS',
    'Status',
    'Starred',
    ...project.glossLanguages.map((l) => `Gloss (${l.code})`),
    'Tags',
    'Etymology',
    'Example',
    ...project.customFields.map((f) => f.label),
    ...extraKeys,
  ].map((text) => ({ value: text, fontWeight: 'bold' as const }));

  const dataRows = entries.map((entry) => {
    const posText = entry.posIds.map((id) => posById.get(id)?.abbr ?? id).join('; ');
    const tagText = entry.tagIds.map((id) => tagById.get(id)?.name ?? id).join('; ');
    const firstExample = entry.senses[0]?.examples[0]?.text ?? '';

    const cells: Array<string> = [
      entry.headword,
      entry.ipa,
      posText,
      entry.status,
      entry.starred ? 'true' : 'false',
      ...project.glossLanguages.map((l) =>
        entry.senses
          .map((s) => s.glosses[l.code]?.trim() ?? '')
          .filter(Boolean)
          .join(' | ')
      ),
      tagText,
      entry.etymologyNote,
      firstExample,
      ...project.customFields.map((f) =>
        entry.customFieldValues[f.key] !== undefined ? String(entry.customFieldValues[f.key]) : ''
      ),
      ...extraKeys.map((k) => {
        const val = entry.extraFields?.[k];
        if (val === undefined || val === null) return '';
        return typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean'
          ? String(val)
          : JSON.stringify(val);
      }),
    ];
    return cells.map((value) => ({ value, type: String }));
  });

  const projectRows = [
    [
      { value: 'Property', fontWeight: 'bold' as const },
      { value: 'Value', fontWeight: 'bold' as const },
    ],
    [{ value: 'Name', type: String }, { value: project.name, type: String }],
    [{ value: 'Code', type: String }, { value: project.code.toUpperCase(), type: String }],
    [{ value: 'Autonym', type: String }, { value: project.autonym ?? '', type: String }],
    [{ value: 'Description', type: String }, { value: project.description, type: String }],
    [{ value: 'Phonology', type: String }, { value: project.phonologySummary, type: String }],
    [{ value: 'Entries', type: String }, { value: String(entries.length), type: String }],
  ];

  const output = writeXlsxFile([
    { sheet: 'Lexicon', data: [headerRow, ...dataRows] },
    { sheet: 'Project', data: projectRows },
  ]);

  return output.toBlob();
}
