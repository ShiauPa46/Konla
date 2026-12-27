import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { decompress as zstdDecompress } from 'fzstd';
import { createId } from '@/domain/project-factory';
import { lexicalEntrySchema } from '@/domain/schemas';
import type { EntryImage, LexicalEntry, Project, Tag } from '@/domain/types';
import { inferImageMimeType } from '@/lib/image-asset-loader';
import type { ProjectAssetRecord } from '@/repositories/lexicon-repository';
import { guessColumnMapping } from './excel-codec';
import type { AnkiModelInspection, AnkiPackageInspection, TabularTargetField } from './types';

let sqlModulePromise: Promise<typeof import('sql.js').default extends (...args: never[]) => Promise<infer R> ? R : never> | null = null;

async function getSqlEngine() {
  if (!sqlModulePromise) {
    sqlModulePromise = (async () => {
      const initSqlJsMod = await import('sql.js');
      const initSqlJs = initSqlJsMod.default ?? (initSqlJsMod as unknown as typeof initSqlJsMod.default);
      // In Node/Vitest (including jsdom), load wasm bytes directly to avoid Vite ?url path issues
      const isNodeOrTest =
        typeof process !== 'undefined' &&
        Boolean(process.versions?.node) &&
        (typeof window === 'undefined' || import.meta.env?.MODE === 'test');
      if (isNodeOrTest) {
        try {
          const fsName = 'node:fs';
          const modName = 'node:module';
          const fs = (await import(/* @vite-ignore */ fsName)) as typeof import('node:fs');
          const { createRequire } = (await import(/* @vite-ignore */ modName)) as typeof import('node:module');
          const req = createRequire(import.meta.url);
          const wasmPath = req.resolve('sql.js/dist/sql-wasm.wasm');
          const wasmBuf = fs.readFileSync(wasmPath);
          return initSqlJs({
            wasmBinary: Uint8Array.from(wasmBuf).buffer,
          });
        } catch {
          return initSqlJs();
        }
      }
      try {
        const wasmMod = await import('sql.js/dist/sql-wasm.wasm?url');
        const wasmUrl = wasmMod.default;
        // Fetch raw bytes to bypass WebAssembly.instantiateStreaming MIME-type failures on Capacitor Android WebViewLocalServer
        try {
          const response = await fetch(wasmUrl);
          if (response.ok) {
            const wasmBinary = await response.arrayBuffer();
            return initSqlJs({ wasmBinary });
          }
        } catch {
          // Fall through to locateFile
        }
        return initSqlJs({
          locateFile: () => wasmUrl,
        });
      } catch {
        return initSqlJs();
      }
    })();
    sqlModulePromise.catch(() => {
      sqlModulePromise = null;
    });
  }
  return sqlModulePromise;
}

/**
 * 使用惰性 DOMParser 安全提取 Anki 字段中的纯文本与内嵌图片文件名，绝不注入真实 DOM。
 */
export function extractTextAndMediaFromAnkiHtml(html: string): {
  text: string;
  images: string[];
} {
  const images: string[] = [];
  if (!html) return { text: '', images };

  // Remove [sound:...] markers
  const withoutSound = html.replace(/\[sound:[^\]]+\]/gi, '');

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${withoutSound}</div>`, 'text/html');
    const root = doc.body.firstElementChild ?? doc.body;

    root.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src')?.trim();
      if (src) images.push(src);
      img.remove();
    });
    root.querySelectorAll('br').forEach((br) => {
      br.replaceWith(doc.createTextNode('\n'));
    });
    root.querySelectorAll('div, p, li, tr').forEach((el) => {
      el.append(doc.createTextNode('\n'));
    });
    root.querySelectorAll('script, style').forEach((el) => el.remove());

    const rawText = root.textContent ?? '';
    const cleaned = rawText
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return { text: cleaned, images };
  }

  // Fallback tokenizer for non-DOM environments
  let fallback = withoutSound.replace(/<img[^>]*src=["']([^"']+)["'][^>]*>/gi, (_m, src: string) => {
    if (src.trim()) images.push(src.trim());
    return '';
  });
  fallback = fallback
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(div|p|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { text: fallback, images };
}

function parseMediaMap(zipFiles: Record<string, Uint8Array>): Record<string, string> {
  const mediaBytes = zipFiles['media'];
  if (!mediaBytes || mediaBytes.byteLength === 0) return {};

  const tryParseJson = (bytes: Uint8Array): Record<string, string> | null => {
    try {
      const text = strFromU8(bytes).trim();
      if (!text.startsWith('{')) return null;
      const obj = JSON.parse(text) as Record<string, unknown>;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(obj)) {
        if (typeof v === 'string') out[k] = v;
      }
      return out;
    } catch {
      return null;
    }
  };

  const direct = tryParseJson(mediaBytes);
  if (direct) return direct;

  try {
    const decompressed = zstdDecompress(mediaBytes);
    const asJson = tryParseJson(decompressed);
    if (asJson) return asJson;
  } catch {
    // Some Anki 2.1b packages use protobuf media maps; ignore gracefully
  }
  return {};
}

function extractCollectionDbBytes(zipFiles: Record<string, Uint8Array>): Uint8Array {
  if (zipFiles['collection.anki21b']) {
    return zstdDecompress(zipFiles['collection.anki21b']);
  }
  if (zipFiles['collection.anki21']) {
    return zipFiles['collection.anki21'];
  }
  if (zipFiles['collection.anki2']) {
    return zipFiles['collection.anki2'];
  }
  throw new Error('无效的 .apkg 文件：缺少 Anki SQLite 数据库文件（collection.anki2）。');
}

function tableExists(db: { exec: (sql: string) => Array<{ values: unknown[][] }> }, name: string): boolean {
  const res = db.exec(`SELECT name FROM sqlite_master WHERE type='table' AND name='${name}'`);
  return res.length > 0 && res[0]!.values.length > 0;
}

function readAnkiSchema(
  db: { exec: (sql: string) => Array<{ columns: string[]; values: unknown[][] }> }
): {
  decks: string[];
  modelDefs: Map<string, { name: string; fields: string[] }>;
} {
  const decks: string[] = [];
  const modelDefs = new Map<string, { name: string; fields: string[] }>();

  // Modern Anki 2.1.50+ schema (notetypes / fields / decks tables)
  if (tableExists(db, 'notetypes') && tableExists(db, 'fields')) {
    const ntRes = db.exec('SELECT id, name FROM notetypes');
    const fldRes = db.exec('SELECT ntid, ord, name FROM fields ORDER BY ntid, ord');
    if (ntRes[0]) {
      for (const row of ntRes[0].values) {
        modelDefs.set(String(row[0]), { name: String(row[1]), fields: [] });
      }
    }
    if (fldRes[0]) {
      for (const row of fldRes[0].values) {
        const nt = modelDefs.get(String(row[0]));
        if (nt) nt.fields.push(String(row[2]));
      }
    }
  }

  if (tableExists(db, 'decks')) {
    const deckRes = db.exec('SELECT name FROM decks');
    if (deckRes[0]) {
      for (const row of deckRes[0].values) {
        decks.push(String(row[0]));
      }
    }
  }

  // Legacy Anki col.models / col.decks JSON schema
  if (tableExists(db, 'col')) {
    const colRes = db.exec('SELECT models, decks FROM col LIMIT 1');
    if (colRes[0]?.values[0]) {
      const [modelsRaw, decksRaw] = colRes[0].values[0];
      if (modelDefs.size === 0 && typeof modelsRaw === 'string' && modelsRaw.trim().startsWith('{')) {
        try {
          const parsedModels = JSON.parse(modelsRaw) as Record<
            string,
            { name?: string; flds?: Array<{ name?: string }> }
          >;
          for (const [id, info] of Object.entries(parsedModels)) {
            modelDefs.set(id, {
              name: info.name ?? `Model ${id}`,
              fields: (info.flds ?? []).map((f) => f.name ?? ''),
            });
          }
        } catch {
          // Ignore malformed JSON
        }
      }
      if (decks.length === 0 && typeof decksRaw === 'string' && decksRaw.trim().startsWith('{')) {
        try {
          const parsedDecks = JSON.parse(decksRaw) as Record<string, { name?: string }>;
          for (const info of Object.values(parsedDecks)) {
            if (info.name) decks.push(info.name);
          }
        } catch {
          // Ignore malformed JSON
        }
      }
    }
  }

  return { decks, modelDefs };
}

/**
 * 检视 Anki .apkg 文件结构：列出牌组名、笔记类型、字段列表、智能映射建议与媒体数量。
 */
export async function inspectAnkiPackage(bytes: Uint8Array): Promise<AnkiPackageInspection> {
  const zipFiles = unzipSync(bytes);
  const dbBytes = extractCollectionDbBytes(zipFiles);
  const mediaMap = parseMediaMap(zipFiles);
  const SQL = await getSqlEngine();
  const db = new SQL.Database(dbBytes);

  try {
    const { decks, modelDefs } = readAnkiSchema(db);
    const notesRes = db.exec('SELECT mid, flds FROM notes');
    const allNoteRows = notesRes[0]?.values ?? [];

    const countByModel = new Map<string, number>();
    const samplesByModel = new Map<string, string[][]>();

    for (const row of allNoteRows) {
      const mid = String(row[0]);
      const flds = String(row[1] ?? '').split('\x1f');
      countByModel.set(mid, (countByModel.get(mid) ?? 0) + 1);
      const samples = samplesByModel.get(mid) ?? [];
      if (samples.length < 5) {
        samples.push(flds.map((f) => extractTextAndMediaFromAnkiHtml(f).text.slice(0, 120)));
        samplesByModel.set(mid, samples);
      }
    }

    const models: AnkiModelInspection[] = [];
    for (const [id, info] of modelDefs.entries()) {
      const noteCount = countByModel.get(id) ?? 0;
      if (noteCount === 0 && modelDefs.size > 1) continue;
      const suggested = guessColumnMapping(info.fields);
      // Anki-specific hints for common Chinese deck field names
      info.fields.forEach((rawName, idx) => {
        const lower = rawName.toLowerCase();
        if (lower.includes('音标') || lower.includes('ipa')) suggested[idx] = 'ipa';
        else if (lower.includes('例句') || lower.includes('原句')) suggested[idx] = 'example';
        else if (lower.includes('来源')) suggested[idx] = 'etymology';
        else if (lower.includes('单词') || lower === 'front') suggested[idx] = 'headword';
        else if (lower.includes('释义') || lower === 'back') suggested[idx] = 'gloss';
      });

      models.push({
        id,
        name: info.name,
        fields: info.fields,
        noteCount,
        sampleNotes: samplesByModel.get(id) ?? [],
        suggestedMapping: suggested,
      });
    }

    models.sort((a, b) => b.noteCount - a.noteCount);

    return {
      decks: decks.filter((d) => d !== 'Default' || decks.length === 1),
      models,
      suggestedModelId: models[0]?.id ?? '',
      totalNotes: allNoteRows.length,
      mediaCount: Object.keys(mediaMap).length,
    };
  } finally {
    db.close();
  }
}

/**
 * 将 Anki .apkg 文件解析为 Konla 词条、自动创建的标签与内嵌图片资产。
 */
export async function parseAnkiPackage(
  bytes: Uint8Array,
  targetProject: Project,
  options?: {
    modelId?: string;
    fieldMapping?: Record<number, TabularTargetField>;
    importImages?: boolean;
  }
): Promise<{
  entries: LexicalEntry[];
  addedTags: Tag[];
  assets: ProjectAssetRecord[];
  unknownFields: string[];
  warnings: string[];
}> {
  const zipFiles = unzipSync(bytes);
  const dbBytes = extractCollectionDbBytes(zipFiles);
  const mediaMap = parseMediaMap(zipFiles);
  const reverseMedia = new Map<string, string>();
  for (const [zipKey, origName] of Object.entries(mediaMap)) {
    reverseMedia.set(origName, zipKey);
  }

  const inspection = await inspectAnkiPackage(bytes);
  const chosenModelId = options?.modelId || inspection.suggestedModelId;
  const chosenModel =
    inspection.models.find((m) => m.id === chosenModelId) ?? inspection.models[0];
  if (!chosenModel) {
    throw new Error('未在 .apkg 中找到可导入的笔记类型。');
  }

  const mapping = options?.fieldMapping ?? chosenModel.suggestedMapping;
  const importImages = options?.importImages ?? true;
  const primaryGlossLang =
    targetProject.glossLanguages.find((l) => l.isPrimary)?.code ??
    targetProject.glossLanguages[0]?.code ??
    'zh-CN';

  const SQL = await getSqlEngine();
  const db = new SQL.Database(dbBytes);
  const entries: LexicalEntry[] = [];
  const addedTags: Tag[] = [];
  const assets: ProjectAssetRecord[] = [];
  const importedAssetByName = new Map<string, ProjectAssetRecord>();
  const tagMap = new Map(targetProject.tags.map((t) => [t.name.toLowerCase(), t.id]));
  const unknownFields = new Set<string>();
  const warnings: string[] = [];

  try {
    const notesRes = db.exec(`SELECT mid, tags, flds FROM notes`);
    const rows = notesRes[0]?.values ?? [];
    const now = new Date().toISOString();

    for (const row of rows) {
      const mid = String(row[0]);
      if (mid !== chosenModel.id) continue;

      const rawTags = String(row[1] ?? '')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      const rawFields = String(row[2] ?? '').split('\x1f');

      let headword = '';
      let ipa = '';
      let gloss = '';
      let example = '';
      let etymology = '';
      let notes = '';
      const imageNames: string[] = [];
      const extraFields: Record<string, unknown> = {};

      chosenModel.fields.forEach((fieldName, idx) => {
        const rawHtml = rawFields[idx] ?? '';
        if (!rawHtml.trim()) return;

        const { text, images } = extractTextAndMediaFromAnkiHtml(rawHtml);
        for (const imgName of images) {
          imageNames.push(imgName);
        }
        if (!text) return;

        const target = mapping[idx] ?? 'ignore';
        switch (target) {
          case 'headword':
            headword = text;
            break;
          case 'ipa':
            ipa = text.replace(/^[/[]|[/\]]$/g, '').trim();
            break;
          case 'gloss':
            gloss = gloss ? `${gloss}\n${text}` : text;
            break;
          case 'example':
            example = example ? `${example}\n${text}` : text;
            break;
          case 'etymology':
            etymology = etymology ? `${etymology} · ${text}` : text;
            break;
          case 'notes':
            notes = notes ? `${notes}\n${text}` : text;
            break;
          case 'ignore':
          default: {
            const key = fieldName.trim() || `field_${idx + 1}`;
            extraFields[key] = text;
            unknownFields.add(key);
            break;
          }
        }
      });

      if (!headword) {
        warnings.push('跳过一条缺少词头的 Anki 笔记。');
        continue;
      }

      const tagIds: string[] = [];
      for (const rawTag of rawTags) {
        const normalized = rawTag.replace(/::/g, '/');
        let tid = tagMap.get(normalized.toLowerCase());
        if (!tid) {
          const created: Tag = {
            id: createId('tag'),
            name: normalized,
            colorTone: 'mist',
          };
          addedTags.push(created);
          tagMap.set(normalized.toLowerCase(), created.id);
          tid = created.id;
        }
        tagIds.push(tid);
      }

      const entryImages: EntryImage[] = [];
      if (importImages && imageNames.length > 0) {
        for (const origName of Array.from(new Set(imageNames))) {
          const zipKey = reverseMedia.get(origName);
          const rawBytes = zipKey ? zipFiles[zipKey] : undefined;
          if (!rawBytes) continue;
          const mimeType = inferImageMimeType(origName);
          if (!mimeType.startsWith('image/')) continue;

          let asset = importedAssetByName.get(origName);
          if (!asset) {
            const copy = new Uint8Array(rawBytes.byteLength);
            copy.set(rawBytes);
            asset = {
              id: createId('imgasset'),
              projectId: targetProject.id,
              kind: 'image',
              name: origName,
              mimeType,
              data: copy.buffer,
              createdAt: now,
              updatedAt: now,
            };
            importedAssetByName.set(origName, asset);
            assets.push(asset);
          }

          entryImages.push({
            id: createId('img'),
            assetId: asset.id,
            caption: '',
            alt: origName.replace(/\.[^.]+$/, ''),
            createdAt: now,
          });
        }
      }

      entries.push(
        lexicalEntrySchema.parse({
          id: createId('entry'),
          projectId: targetProject.id,
          headword,
          ipa,
          forms: [],
          posIds: [],
          senses:
            gloss || example || notes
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
          images: entryImages,
          etymologyNote: etymology,
          customFieldValues: {},
          extraFields: Object.keys(extraFields).length > 0 ? extraFields : undefined,
          status: 'draft',
          starred: false,
          createdAt: now,
          updatedAt: now,
        })
      );
    }
  } finally {
    db.close();
  }

  if (entries.length === 0) {
    throw new Error('未能从 Anki 牌组中解析出有效词条。');
  }

  return {
    entries,
    addedTags,
    assets,
    unknownFields: Array.from(unknownFields),
    warnings,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * 将 Konla 项目词条导出为标准 Anki .apkg 文件（含 collection.anki2 与 media JSON）。
 */
export async function serializeProjectToAnkiPackage(
  project: Project,
  entries: LexicalEntry[]
): Promise<Uint8Array> {
  const SQL = await getSqlEngine();
  const db = new SQL.Database();
  const nowSec = Math.floor(Date.now() / 1000);
  const nowMs = Date.now();
  const deckId = String(nowMs);
  const modelId = String(nowMs + 1);

  try {
    db.run(`
      CREATE TABLE col (
        id integer primary key,
        crt integer not null,
        mod integer not null,
        scm integer not null,
        ver integer not null,
        dty integer not null,
        usn integer not null,
        ls integer not null,
        conf text not null,
        models text not null,
        decks text not null,
        dconf text not null,
        tags text not null
      );
      CREATE TABLE notes (
        id integer primary key,
        guid text not null,
        mid integer not null,
        mod integer not null,
        usn integer not null,
        tags text not null,
        flds text not null,
        sfld integer not null,
        csum integer not null,
        flags integer not null,
        data text not null
      );
      CREATE TABLE cards (
        id integer primary key,
        nid integer not null,
        did integer not null,
        ord integer not null,
        mod integer not null,
        usn integer not null,
        type integer not null,
        queue integer not null,
        due integer not null,
        ivl integer not null,
        factor integer not null,
        reps integer not null,
        lapses integer not null,
        left integer not null,
        odue integer not null,
        odid integer not null,
        flags integer not null,
        data text not null
      );
      CREATE TABLE revlog (
        id integer primary key,
        cid integer not null,
        usn integer not null,
        ease integer not null,
        ivl integer not null,
        lastIvl integer not null,
        factor integer not null,
        time integer not null,
        type integer not null
      );
      CREATE TABLE graves (
        usn integer not null,
        oid integer not null,
        type integer not null
      );
    `);

    const fields = ['Headword', 'IPA', 'POS', 'Gloss', 'Example', 'Etymology'];
    const models = {
      [modelId]: {
        id: Number(modelId),
        name: 'Konla Basic',
        type: 0,
        mod: nowSec,
        usn: -1,
        sortf: 0,
        did: Number(deckId),
        tmpls: [
          {
            name: 'Card 1',
            ord: 0,
            qfmt: '<div style="font-size:28px;font-weight:700">{{Headword}}</div>{{#IPA}}<div style="opacity:0.75;margin-top:6px">/{{IPA}}/</div>{{/IPA}}',
            afmt: '{{FrontSide}}<hr><div>{{#POS}}<i>{{POS}}</i> {{/POS}}{{Gloss}}</div>{{#Example}}<div style="margin-top:10px;opacity:0.85">{{Example}}</div>{{/Example}}{{#Etymology}}<div style="margin-top:8px;font-size:12px;opacity:0.7">{{Etymology}}</div>{{/Etymology}}',
            bqfmt: '',
            bafmt: '',
            did: null,
            bfont: '',
            bsize: 0,
          },
        ],
        flds: fields.map((name, ord) => ({
          name,
          ord,
          sticky: false,
          rtl: false,
          font: 'sans-serif',
          size: 18,
          media: [],
        })),
        css: '.card { font-family: sans-serif; font-size: 18px; text-align: center; color: #263746; background-color: #f8f7f2; }',
        latexPre: '',
        latexPost: '',
        latexsvg: false,
        req: [[0, 'any', [0]]],
        tags: [],
      },
    };

    const decks = {
      '1': { id: 1, name: 'Default', mod: nowSec, usn: 0, lrnToday: [0, 0], revToday: [0, 0], newToday: [0, 0], timeToday: [0, 0], collapsed: false, browserCollapsed: false, desc: '', dyn: 0, conf: 1, extendNew: 0, extendRev: 0 },
      [deckId]: { id: Number(deckId), name: `${project.name} (${project.code.toUpperCase()})`, mod: nowSec, usn: -1, lrnToday: [0, 0], revToday: [0, 0], newToday: [0, 0], timeToday: [0, 0], collapsed: false, browserCollapsed: false, desc: project.description, dyn: 0, conf: 1, extendNew: 0, extendRev: 0 },
    };

    const conf = {
      nextPos: entries.length + 1,
      estTimes: true,
      activeDecks: [Number(deckId)],
      sortType: 'noteFld',
      timeLim: 0,
      sortBackwards: false,
      addToCur: true,
      curDeck: Number(deckId),
      newBury: true,
      newSpread: 0,
      dueCounts: true,
      curModel: modelId,
      collapseTime: 1200,
    };

    const dconf = {
      '1': {
        id: 1,
        name: 'Default',
        mod: 0,
        usn: 0,
        maxTaken: 60,
        autoplay: true,
        timer: 0,
        replayq: true,
        new: { bury: false, delays: [1, 10], initialFactor: 2500, ints: [1, 4, 7], order: 1, perDay: 20, separate: true },
        lapse: { delays: [10], leechAction: 0, leechFails: 8, minInt: 1, mult: 0 },
        rev: { bury: false, ease4: 1.3, fuzz: 0.05, ivlFct: 1, maxIvl: 36500, minSpace: 1, perDay: 200 },
      },
    };

    db.run(
      'INSERT INTO col VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        1,
        nowSec,
        nowMs,
        nowMs,
        11,
        0,
        0,
        0,
        JSON.stringify(conf),
        JSON.stringify(models),
        JSON.stringify(decks),
        JSON.stringify(dconf),
        '{}',
      ]
    );

    const posMap = new Map(project.posCategories.map((p) => [p.id, p]));
    const tagMap = new Map(project.tags.map((t) => [t.id, t]));
    const primaryGlossLang =
      project.glossLanguages.find((l) => l.isPrimary)?.code ??
      project.glossLanguages[0]?.code ??
      'zh-CN';

    entries.forEach((entry, idx) => {
      const noteId = nowMs + 10 + idx * 2;
      const cardId = noteId + 1;
      const posText = entry.posIds.map((id) => posMap.get(id)?.abbr ?? id).join(' ');
      const glossText = entry.senses
        .map((s) => s.glosses[primaryGlossLang] ?? Object.values(s.glosses)[0] ?? '')
        .filter(Boolean)
        .join('<br>');
      const exampleText = entry.senses[0]?.examples[0]?.text ?? '';
      const flds = [
        escapeHtml(entry.headword),
        escapeHtml(entry.ipa),
        escapeHtml(posText),
        glossText,
        escapeHtml(exampleText),
        escapeHtml(entry.etymologyNote),
      ].join('\x1f');

      const tagsStr = entry.tagIds
        .map((id) => (tagMap.get(id)?.name ?? id).replace(/\s+/g, '_'))
        .join(' ');
      const paddedTags = tagsStr ? ` ${tagsStr} ` : '';

      db.run(
        'INSERT INTO notes VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          noteId,
          `konla_${entry.id}_${idx}`,
          Number(modelId),
          nowSec,
          -1,
          paddedTags,
          flds,
          entry.headword,
          0,
          0,
          '',
        ]
      );

      db.run(
        'INSERT INTO cards VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [cardId, noteId, Number(deckId), 0, nowSec, -1, 0, 0, idx + 1, 0, 0, 0, 0, 0, 0, 0, 0, '']
      );
    });

    const dbBytes = db.export();
    return zipSync({
      'collection.anki2': dbBytes,
      media: strToU8('{}'),
    });
  } finally {
    db.close();
  }
}
