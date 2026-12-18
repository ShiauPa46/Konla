import { createId } from '@/domain/project-factory';
import { lexicalEntrySchema } from '@/domain/schemas';
import type {
  CustomFieldValue,
  EntryStatus,
  ExampleSentence,
  LexicalEntry,
  LexicalRelation,
  Project,
  Sense,
  WordForm,
} from '@/domain/types';

function escapeXml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/**
 * 将项目导出为 SIL FLEx 兼容的 LIFT 0.13 XML 格式。
 */
export function serializeProjectToLiftXml(
  project: Project,
  entries: LexicalEntry[],
  relations: LexicalRelation[]
): string {
  const primaryWs =
    project.writingSystems.find((w) => w.isPrimary) ?? project.writingSystems[0];
  const primaryWsCode = primaryWs?.code ?? project.code.toLowerCase();
  const wsById = new Map(project.writingSystems.map((w) => [w.id, w]));
  const posById = new Map(project.posCategories.map((p) => [p.id, p]));
  const tagById = new Map(project.tags.map((t) => [t.id, t]));
  const relTypeById = new Map(project.relationTypes.map((rt) => [rt.id, rt]));

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<lift version="0.13" producer="Konla">`,
  ];

  for (const entry of entries) {
    lines.push(
      `  <entry id="${escapeXml(entry.id)}" dateCreated="${escapeXml(entry.createdAt)}" dateModified="${escapeXml(entry.updatedAt)}">`
    );
    lines.push('    <lexical-unit>');
    lines.push(
      `      <form lang="${escapeXml(primaryWsCode)}"><text>${escapeXml(entry.headword)}</text></form>`
    );
    lines.push('    </lexical-unit>');

    if (entry.ipa) {
      lines.push('    <pronunciation>');
      lines.push(
        `      <form lang="${escapeXml(`${primaryWsCode}-fonipa`)}"><text>${escapeXml(entry.ipa)}</text></form>`
      );
      lines.push('    </pronunciation>');
    }

    for (const wf of entry.forms) {
      const wsCode = wsById.get(wf.writingSystemId)?.code ?? wf.writingSystemId;
      lines.push('    <variant>');
      lines.push(
        `      <form lang="${escapeXml(wsCode)}"><text>${escapeXml(wf.form)}</text></form>`
      );
      if (wf.label) {
        lines.push(`      <trait name="variant-label" value="${escapeXml(wf.label)}" />`);
      }
      lines.push('    </variant>');
    }

    if (entry.etymologyNote) {
      lines.push('    <etymology type="inherited" source="Konla">');
      lines.push(
        `      <gloss lang="zh-CN"><text>${escapeXml(entry.etymologyNote)}</text></gloss>`
      );
      lines.push('    </etymology>');
    }

    lines.push(`    <trait name="status" value="${escapeXml(entry.status)}" />`);
    if (entry.starred) {
      lines.push('    <trait name="starred" value="true" />');
    }

    for (const tagId of entry.tagIds) {
      const tagName = tagById.get(tagId)?.name ?? tagId;
      lines.push(`    <trait name="tag" value="${escapeXml(tagName)}" />`);
    }

    const sortedSenses = [...entry.senses].sort((a, b) => a.order - b.order);
    for (const sense of sortedSenses) {
      lines.push(`    <sense id="${escapeXml(sense.id)}">`);
      const firstPos = entry.posIds[0] ? posById.get(entry.posIds[0]) : undefined;
      if (firstPos) {
        lines.push(`      <grammatical-info value="${escapeXml(firstPos.abbr)}" />`);
      }
      if (sense.semanticDomain) {
        lines.push(
          `      <trait name="semantic-domain-ddp4" value="${escapeXml(sense.semanticDomain)}" />`
        );
      }
      for (const [langCode, glossText] of Object.entries(sense.glosses)) {
        if (!glossText) continue;
        lines.push(
          `      <gloss lang="${escapeXml(langCode)}"><text>${escapeXml(glossText)}</text></gloss>`
        );
      }
      if (sense.definitionNotes) {
        lines.push('      <definition>');
        lines.push(
          `        <form lang="zh-CN"><text>${escapeXml(sense.definitionNotes)}</text></form>`
        );
        lines.push('      </definition>');
      }
      for (const ex of sense.examples) {
        lines.push('      <example>');
        lines.push(
          `        <form lang="${escapeXml(primaryWsCode)}"><text>${escapeXml(ex.text)}</text></form>`
        );
        if (ex.morphemeGloss) {
          lines.push(
            `        <note type="interlinear-gloss"><form lang="en"><text>${escapeXml(ex.morphemeGloss)}</text></form></note>`
          );
        }
        for (const [tLang, tText] of Object.entries(ex.translations)) {
          if (!tText) continue;
          lines.push(
            `        <translation><form lang="${escapeXml(tLang)}"><text>${escapeXml(tText)}</text></form></translation>`
          );
        }
        lines.push('      </example>');
      }
      lines.push('    </sense>');
    }

    const outgoingRels = relations.filter((r) => r.sourceEntryId === entry.id);
    for (const rel of outgoingRels) {
      const rt = relTypeById.get(rel.relationTypeId);
      lines.push(
        `    <relation type="${escapeXml(rt?.name ?? rel.relationTypeId)}" ref="${escapeXml(rel.targetEntryId)}" />`
      );
    }

    for (const [k, v] of Object.entries(entry.customFieldValues)) {
      lines.push(`    <field type="${escapeXml(k)}">`);
      lines.push(`      <form lang="x-konla"><text>${escapeXml(String(v))}</text></form>`);
      lines.push('    </field>');
    }

    if (entry.extraFields) {
      for (const [k, v] of Object.entries(entry.extraFields)) {
        const serialized = typeof v === 'string' ? v : JSON.stringify(v);
        lines.push(`    <field type="${escapeXml(`extra:${k}`)}">`);
        lines.push(
          `      <form lang="x-extra"><text>${escapeXml(serialized)}</text></form>`
        );
        lines.push('    </field>');
      }
    }

    lines.push('  </entry>');
  }

  lines.push('</lift>');
  return lines.join('\n');
}

function getDirectChildrenByTag(el: Element, tagName: string): Element[] {
  return Array.from(el.children).filter(
    (child) => child.tagName.toLowerCase() === tagName.toLowerCase()
  );
}

function readFormTextMap(container: Element): Record<string, string> {
  const result: Record<string, string> = {};
  for (const form of getDirectChildrenByTag(container, 'form')) {
    const lang = form.getAttribute('lang')?.trim() || 'und';
    const textEl = getDirectChildrenByTag(form, 'text')[0];
    const value = (textEl?.textContent ?? form.textContent ?? '').trim();
    if (value) {
      result[lang] = value;
    }
  }
  return result;
}

/**
 * 解析 LIFT XML 词典文件并映射至指定项目，未知 `<trait>` / `<field>` 节点自动存入 `extraFields`。
 */
export function parseLiftXml(
  rawText: string,
  targetProject: Project
): {
  entries: LexicalEntry[];
  unknownFields: string[];
  warnings: string[];
} {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawText, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('LIFT XML 解析失败，请确认文件为合法 XML 格式。');
  }

  const entryEls = Array.from(doc.getElementsByTagName('entry'));
  if (entryEls.length === 0) {
    throw new Error('LIFT XML 中未找到任何 <entry> 词条节点。');
  }

  const primaryWsId =
    targetProject.writingSystems.find((w) => w.isPrimary)?.id ??
    targetProject.writingSystems[0]?.id ??
    'ws_latin';
  const posLookup = new Map<string, string>();
  for (const pos of targetProject.posCategories) {
    posLookup.set(pos.abbr.toLowerCase(), pos.id);
    posLookup.set(pos.name.toLowerCase(), pos.id);
    posLookup.set(pos.id.toLowerCase(), pos.id);
  }
  const tagLookup = new Map<string, string>();
  for (const tag of targetProject.tags) {
    tagLookup.set(tag.name.toLowerCase(), tag.id);
    tagLookup.set(tag.id.toLowerCase(), tag.id);
  }
  const customFieldByKey = new Map(
    targetProject.customFields.map((f) => [f.key.toLowerCase(), f])
  );

  const unknownSet = new Set<string>();
  const warnings: string[] = [];
  const entries: LexicalEntry[] = [];

  for (const entryEl of entryEls) {
    const now = new Date().toISOString();
    const id = entryEl.getAttribute('id')?.trim() || createId('entry');
    const createdAt = entryEl.getAttribute('dateCreated')?.trim() || now;
    const updatedAt = entryEl.getAttribute('dateModified')?.trim() || now;

    const lexicalUnit = getDirectChildrenByTag(entryEl, 'lexical-unit')[0];
    const lexicalMap = lexicalUnit ? readFormTextMap(lexicalUnit) : {};
    const headword = Object.values(lexicalMap)[0] || id;
    if (!Object.values(lexicalMap)[0]) {
      warnings.push(`词条 ${id} 缺少 <lexical-unit>，已临时使用 ID 作为词头。`);
    }

    const pronEl = getDirectChildrenByTag(entryEl, 'pronunciation')[0];
    const pronMap = pronEl ? readFormTextMap(pronEl) : {};
    const ipa = Object.values(pronMap)[0] ?? '';

    const forms: WordForm[] = getDirectChildrenByTag(entryEl, 'variant')
      .map((variantEl): WordForm | null => {
        const vMap = readFormTextMap(variantEl);
        const formText = Object.values(vMap)[0];
        if (!formText) return null;
        const labelTrait = getDirectChildrenByTag(variantEl, 'trait').find(
          (t) => t.getAttribute('name') === 'variant-label'
        );
        return {
          id: createId('wf'),
          writingSystemId: primaryWsId,
          form: formText,
          label: labelTrait?.getAttribute('value')?.trim() ?? '',
          isPrimary: false,
        };
      })
      .filter((item): item is WordForm => item !== null);

    const etymEl = getDirectChildrenByTag(entryEl, 'etymology')[0];
    let etymologyNote = '';
    if (etymEl) {
      const etymGloss = getDirectChildrenByTag(etymEl, 'gloss')[0];
      const textEl = etymGloss ? getDirectChildrenByTag(etymGloss, 'text')[0] : null;
      etymologyNote = (textEl?.textContent ?? etymEl.textContent ?? '').trim();
    }

    let status: EntryStatus = 'draft';
    let starred = false;
    const tagIds: string[] = [];
    const posIds: string[] = [];
    const customFieldValues: Record<string, CustomFieldValue> = {};
    const extraFields: Record<string, unknown> = {};

    for (const traitEl of getDirectChildrenByTag(entryEl, 'trait')) {
      const tName = traitEl.getAttribute('name')?.trim() ?? '';
      const tValue = traitEl.getAttribute('value')?.trim() ?? '';
      if (!tName) continue;

      if (tName === 'status') {
        if (tValue === 'complete' || tValue === 'review' || tValue === 'draft') {
          status = tValue;
        }
      } else if (tName === 'starred') {
        starred = tValue === 'true';
      } else if (tName === 'tag') {
        const matchedTag = tagLookup.get(tValue.toLowerCase());
        if (matchedTag) {
          tagIds.push(matchedTag);
        } else if (tValue) {
          extraFields[`lift_tag_${tValue}`] = true;
          unknownSet.add(`lift_tag_${tValue}`);
        }
      } else if (tValue) {
        const key = `lift_trait_${tName}`;
        extraFields[key] = tValue;
        unknownSet.add(key);
      }
    }

    for (const fieldEl of getDirectChildrenByTag(entryEl, 'field')) {
      const fType = fieldEl.getAttribute('type')?.trim() ?? '';
      const fMap = readFormTextMap(fieldEl);
      const val = Object.values(fMap)[0] ?? fieldEl.textContent?.trim() ?? '';
      if (!fType || val === '') continue;

      if (fType.startsWith('extra:')) {
        const key = fType.slice('extra:'.length);
        extraFields[key] = val;
        unknownSet.add(key);
      } else if (customFieldByKey.has(fType.toLowerCase())) {
        const def = customFieldByKey.get(fType.toLowerCase())!;
        if (def.type === 'boolean') {
          customFieldValues[def.key] = val === 'true';
        } else if (def.type === 'number' && !Number.isNaN(Number(val))) {
          customFieldValues[def.key] = Number(val);
        } else {
          customFieldValues[def.key] = val;
        }
      } else {
        const key = `lift_field_${fType}`;
        extraFields[key] = val;
        unknownSet.add(key);
      }
    }

    const senses: Sense[] = getDirectChildrenByTag(entryEl, 'sense').map((senseEl, idx) => {
      const gram = getDirectChildrenByTag(senseEl, 'grammatical-info')[0];
      const posVal = gram?.getAttribute('value')?.trim();
      if (posVal) {
        const matchedPos = posLookup.get(posVal.toLowerCase());
        if (matchedPos && !posIds.includes(matchedPos)) {
          posIds.push(matchedPos);
        } else if (!matchedPos) {
          extraFields.liftGrammaticalInfo = posVal;
          unknownSet.add('liftGrammaticalInfo');
        }
      }

      const semanticTrait = getDirectChildrenByTag(senseEl, 'trait').find(
        (t) => t.getAttribute('name') === 'semantic-domain-ddp4'
      );

      const glosses: Record<string, string> = {};
      for (const glossEl of getDirectChildrenByTag(senseEl, 'gloss')) {
        const lang = glossEl.getAttribute('lang')?.trim() || 'en';
        const textEl = getDirectChildrenByTag(glossEl, 'text')[0];
        const text = (textEl?.textContent ?? glossEl.textContent ?? '').trim();
        if (text) {
          glosses[lang] = text;
        }
      }

      const defEl = getDirectChildrenByTag(senseEl, 'definition')[0];
      const defMap = defEl ? readFormTextMap(defEl) : {};
      const definitionNotes = Object.values(defMap)[0] || undefined;

      const examples: ExampleSentence[] = getDirectChildrenByTag(senseEl, 'example')
        .map((exEl): ExampleSentence | null => {
          const exMap = readFormTextMap(exEl);
          const text = Object.values(exMap)[0];
          if (!text) return null;

          const glossNote = getDirectChildrenByTag(exEl, 'note').find(
            (n) => n.getAttribute('type') === 'interlinear-gloss'
          );
          const glossNoteMap = glossNote ? readFormTextMap(glossNote) : {};
          const morphemeGloss = Object.values(glossNoteMap)[0] || undefined;

          const translations: Record<string, string> = {};
          for (const trEl of getDirectChildrenByTag(exEl, 'translation')) {
            Object.assign(translations, readFormTextMap(trEl));
          }

          return {
            id: createId('ex'),
            text,
            morphemeGloss,
            translations,
          };
        })
        .filter((ex): ex is ExampleSentence => ex !== null);

      return {
        id: senseEl.getAttribute('id')?.trim() || createId('sense'),
        order: idx,
        semanticDomain: semanticTrait?.getAttribute('value')?.trim() || undefined,
        glosses,
        definitionNotes,
        examples,
      };
    });

    entries.push(
      lexicalEntrySchema.parse({
        id,
        projectId: targetProject.id,
        headword,
        ipa,
        forms,
        posIds,
        senses,
        tagIds: Array.from(new Set(tagIds)),
        etymologyNote,
        customFieldValues,
        extraFields: Object.keys(extraFields).length > 0 ? extraFields : undefined,
        status,
        starred,
        createdAt,
        updatedAt,
      })
    );
  }

  return {
    entries,
    unknownFields: Array.from(unknownSet),
    warnings,
  };
}
