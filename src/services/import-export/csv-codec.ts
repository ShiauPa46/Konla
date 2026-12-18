import { createId } from '@/domain/project-factory';
import { lexicalEntrySchema } from '@/domain/schemas';
import type {
  CustomFieldValue,
  EntryStatus,
  LexicalEntry,
  Project,
} from '@/domain/types';

export type Delimiter = ',' | '\t';

function escapeCell(value: string, delimiter: Delimiter): string {
  if (
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r')
  ) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

/**
 * RFC 4180 兼容 CSV / TSV 解析器：支持 UTF-8 BOM、双引号转义与单元格内换行。
 */
export function parseDelimitedText(text: string, delimiter: Delimiter): string[][] {
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') {
        i += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

function formatCustomValue(value: CustomFieldValue | undefined): string {
  if (value === undefined) return '';
  return String(value);
}

function formatExtraValue(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return JSON.stringify(value);
}

/**
 * 将项目词条导出为 CSV 或 TSV 文本，包含多语释义、自定义字段及未知保留字段（extra_ 前缀）。
 */
export function serializeEntriesDelimited(
  project: Project,
  entries: LexicalEntry[],
  delimiter: Delimiter
): string {
  const posById = new Map(project.posCategories.map((p) => [p.id, p]));
  const tagById = new Map(project.tags.map((t) => [t.id, t]));

  const extraKeys = Array.from(
    new Set(
      entries.flatMap((entry) =>
        entry.extraFields ? Object.keys(entry.extraFields) : []
      )
    )
  ).sort();

  const headers: string[] = [
    'id',
    'headword',
    'ipa',
    'pos',
    'status',
    'starred',
    ...project.glossLanguages.map((lang) => `gloss_${lang.code}`),
    'tags',
    'etymologyNote',
    'example',
    ...project.customFields.map((field) => `custom_${field.key}`),
    ...extraKeys.map((key) => `extra_${key}`),
  ];

  const lines: string[] = [headers.map((h) => escapeCell(h, delimiter)).join(delimiter)];

  for (const entry of entries) {
    const posText = entry.posIds
      .map((id) => posById.get(id)?.abbr ?? id)
      .join('; ');
    const tagText = entry.tagIds
      .map((id) => tagById.get(id)?.name ?? id)
      .join('; ');
    const firstSense = entry.senses[0];
    const firstExample = firstSense?.examples[0]?.text ?? '';

    const cells: string[] = [
      entry.id,
      entry.headword,
      entry.ipa,
      posText,
      entry.status,
      entry.starred ? 'true' : 'false',
      ...project.glossLanguages.map((lang) => {
        const parts = entry.senses
          .map((sense) => sense.glosses[lang.code]?.trim() ?? '')
          .filter(Boolean);
        return parts.join(' | ');
      }),
      tagText,
      entry.etymologyNote,
      firstExample,
      ...project.customFields.map((field) =>
        formatCustomValue(entry.customFieldValues[field.key])
      ),
      ...extraKeys.map((key) => formatExtraValue(entry.extraFields?.[key])),
    ];

    lines.push(cells.map((c) => escapeCell(c, delimiter)).join(delimiter));
  }

  return lines.join('\r\n');
}

function normalizeStatus(raw: string): EntryStatus {
  const s = raw.trim().toLowerCase();
  if (s === 'complete' || s === '已完稿' || s === 'done') return 'complete';
  if (s === 'review' || s === '待校订') return 'review';
  return 'draft';
}

function splitMultiToken(raw: string): string[] {
  return raw
    .split(/[;|,、]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * 解析 CSV / TSV 词表并映射到指定项目，所有未能识别的列无损写入 LexicalEntry.extraFields。
 */
export function parseEntriesDelimited(
  rawText: string,
  delimiter: Delimiter,
  targetProject: Project
): {
  entries: LexicalEntry[];
  unknownColumns: string[];
  warnings: string[];
} {
  const rows = parseDelimitedText(rawText, delimiter);
  if (rows.length < 2) {
    throw new Error('表格文件内容为空，至少需要表头行与一条词条记录。');
  }

  const headers = rows[0]!.map((h) => h.trim());
  const dataRows = rows.slice(1);
  const warnings: string[] = [];
  const unknownColumnsSet = new Set<string>();

  const primaryGlossLang =
    targetProject.glossLanguages.find((l) => l.isPrimary)?.code ??
    targetProject.glossLanguages[0]?.code ??
    'zh-CN';

  const posLookup = new Map<string, string>();
  for (const pos of targetProject.posCategories) {
    posLookup.set(pos.id.toLowerCase(), pos.id);
    posLookup.set(pos.abbr.toLowerCase(), pos.id);
    posLookup.set(pos.name.toLowerCase(), pos.id);
  }

  const tagLookup = new Map<string, string>();
  for (const tag of targetProject.tags) {
    tagLookup.set(tag.id.toLowerCase(), tag.id);
    tagLookup.set(tag.name.toLowerCase(), tag.id);
  }

  const customFieldByKey = new Map(
    targetProject.customFields.map((field) => [field.key.toLowerCase(), field])
  );

  const entries: LexicalEntry[] = [];

  dataRows.forEach((cells, rowIdx) => {
    const now = new Date().toISOString();
    let id = '';
    let headword = '';
    let ipa = '';
    let status: EntryStatus = 'draft';
    let starred = false;
    let etymologyNote = '';
    let exampleText = '';
    const posIds: string[] = [];
    const tagIds: string[] = [];
    const glossesByLang: Record<string, string> = {};
    const customFieldValues: Record<string, CustomFieldValue> = {};
    const extraFields: Record<string, unknown> = {};

    headers.forEach((header, colIdx) => {
      const value = (cells[colIdx] ?? '').trim();
      if (!header) return;
      const lower = header.toLowerCase();

      if (lower === 'id') {
        id = value;
      } else if (['headword', 'word', 'lemma', '词头', '主词头'].includes(lower)) {
        headword = value;
      } else if (['ipa', 'pronunciation', 'phonetic', '音标'].includes(lower)) {
        ipa = value;
      } else if (['pos', 'partofspeech', 'part_of_speech', '词性'].includes(lower)) {
        for (const token of splitMultiToken(value)) {
          const matched = posLookup.get(token.toLowerCase());
          if (matched) {
            posIds.push(matched);
          } else {
            extraFields.importedPosText = extraFields.importedPosText
              ? `${String(extraFields.importedPosText)}; ${token}`
              : token;
            unknownColumnsSet.add('importedPosText');
          }
        }
      } else if (['status', '状态'].includes(lower)) {
        status = normalizeStatus(value);
      } else if (['starred', '星标'].includes(lower)) {
        starred = value === 'true' || value === '1' || value === '是';
      } else if (['tags', 'tag', '标签'].includes(lower)) {
        for (const token of splitMultiToken(value)) {
          const matched = tagLookup.get(token.toLowerCase());
          if (matched) {
            tagIds.push(matched);
          } else {
            extraFields.importedTags = extraFields.importedTags
              ? `${String(extraFields.importedTags)}; ${token}`
              : token;
            unknownColumnsSet.add('importedTags');
          }
        }
      } else if (['etymology', 'etymologynote', '词源', '词源笔记'].includes(lower)) {
        etymologyNote = value;
      } else if (['example', 'examples', '例句'].includes(lower)) {
        exampleText = value;
      } else if (lower.startsWith('gloss_')) {
        const lang = header.slice('gloss_'.length).trim();
        if (lang && value) glossesByLang[lang] = value;
      } else if (['gloss', 'meaning', 'definition', '释义', '中文释义'].includes(lower)) {
        if (value) glossesByLang[primaryGlossLang] = value;
      } else if (
        targetProject.glossLanguages.some((l) => l.code.toLowerCase() === lower)
      ) {
        const exactCode = targetProject.glossLanguages.find(
          (l) => l.code.toLowerCase() === lower
        )!.code;
        if (value) glossesByLang[exactCode] = value;
      } else if (lower.startsWith('custom_')) {
        const key = header.slice('custom_'.length).trim();
        const def = customFieldByKey.get(key.toLowerCase());
        if (def && value !== '') {
          if (def.type === 'boolean') {
            customFieldValues[def.key] = value === 'true' || value === '1' || value === '是';
          } else if (def.type === 'number' && !Number.isNaN(Number(value))) {
            customFieldValues[def.key] = Number(value);
          } else {
            customFieldValues[def.key] = value;
          }
        } else if (value !== '') {
          extraFields[header] = value;
          unknownColumnsSet.add(header);
        }
      } else if (lower.startsWith('extra_')) {
        const rawKey = header.slice('extra_'.length).trim() || header;
        if (value !== '') {
          extraFields[rawKey] = value;
          unknownColumnsSet.add(rawKey);
        }
      } else if (value !== '') {
        extraFields[header] = value;
        unknownColumnsSet.add(header);
      }
    });

    if (!headword) {
      warnings.push(`第 ${rowIdx + 2} 行缺少词头（headword），已跳过。`);
      return;
    }

    const hasGlossOrExample = Object.keys(glossesByLang).length > 0 || exampleText.length > 0;
    const entry = lexicalEntrySchema.parse({
      id: id || createId('entry'),
      projectId: targetProject.id,
      headword,
      ipa,
      forms: [],
      posIds: Array.from(new Set(posIds)),
      senses: hasGlossOrExample
        ? [
            {
              id: createId('sense'),
              order: 0,
              glosses:
                Object.keys(glossesByLang).length > 0
                  ? glossesByLang
                  : { [primaryGlossLang]: '' },
              examples: exampleText
                ? [
                    {
                      id: createId('ex'),
                      text: exampleText,
                      translations: {},
                    },
                  ]
                : [],
            },
          ]
        : [],
      tagIds: Array.from(new Set(tagIds)),
      etymologyNote,
      customFieldValues,
      extraFields: Object.keys(extraFields).length > 0 ? extraFields : undefined,
      status,
      starred,
      createdAt: now,
      updatedAt: now,
    });

    entries.push(entry);
  });

  if (entries.length === 0) {
    throw new Error('未能从表格中解析出有效词条，请检查是否包含 headword / 词头 列。');
  }

  return {
    entries,
    unknownColumns: Array.from(unknownColumnsSet),
    warnings,
  };
}
