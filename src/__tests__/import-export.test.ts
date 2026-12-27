import { unzipSync } from 'fflate';
import { beforeEach, describe, expect, it } from 'vitest';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { createBlankProject } from '@/domain/project-factory';
import { InMemoryLexiconRepository } from '@/repositories';
import {
  buildKonlaArchive,
  exportFromRepository,
  importIntoRepository,
  parseEntriesDelimited,
  parseKonlaArchive,
  parseLiftXml,
  parseWorkspaceJson,
  serializeEntriesDelimited,
  serializeProjectToLiftXml,
  serializeWorkspaceJson,
} from '@/services/import-export';

describe('v1 Import / Export Engine', () => {
  let repo: InMemoryLexiconRepository;

  beforeEach(async () => {
    repo = new InMemoryLexiconRepository();
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
  });

  it('round-trips JSON workspace exports preserving extraFields', () => {
    const narveanEntries = KONLA_EXAMPLE_DATASET.entries.filter(
      (e) => e.projectId === 'proj_narvean'
    );
    narveanEntries[0] = {
      ...narveanEntries[0]!,
      extraFields: { dialectOrigin: 'North Shore', attestedYear: 412 },
    };

    const json = serializeWorkspaceJson({
      ...KONLA_EXAMPLE_DATASET,
      entries: narveanEntries,
    });
    const parsed = parseWorkspaceJson(json);
    expect(parsed.entries[0]?.extraFields).toEqual({
      dialectOrigin: 'North Shore',
      attestedYear: 412,
    });
  });

  it('round-trips CSV and TSV with quoted cells and preserves unknown columns in extraFields', () => {
    const project = KONLA_EXAMPLE_DATASET.projects.find((p) => p.id === 'proj_narvean')!;
    const entries = KONLA_EXAMPLE_DATASET.entries.filter(
      (e) => e.projectId === 'proj_narvean'
    );

    const tsv = serializeEntriesDelimited(project, entries, '\t');
    const parsedTsv = parseEntriesDelimited(tsv, '\t', project);
    expect(parsedTsv.entries).toHaveLength(15);

    const csvWithUnknown = [
      'headword,ipa,pos,gloss_zh-CN,gloss_en,swadeshRank,conworkshopId',
      '"kálë, north",ˈkaː.lɛ,n.inan.,"清晨, 薄雾",morning mist,42,cws-901',
    ].join('\n');
    const parsedCsv = parseEntriesDelimited(csvWithUnknown, ',', project);
    expect(parsedCsv.entries).toHaveLength(1);
    expect(parsedCsv.entries[0]?.headword).toBe('kálë, north');
    expect(parsedCsv.entries[0]?.extraFields).toEqual({
      swadeshRank: '42',
      conworkshopId: 'cws-901',
    });
    expect(parsedCsv.unknownColumns).toEqual(['swadeshRank', 'conworkshopId']);
  });

  it('serializes and parses LIFT 0.13 XML preserving custom and unknown traits/fields', () => {
    const project = KONLA_EXAMPLE_DATASET.projects.find((p) => p.id === 'proj_narvean')!;
    const entries = KONLA_EXAMPLE_DATASET.entries.filter(
      (e) => e.projectId === 'proj_narvean'
    );
    const relations = KONLA_EXAMPLE_DATASET.relations.filter(
      (r) => r.projectId === 'proj_narvean'
    );

    const xml = serializeProjectToLiftXml(project, entries, relations);
    expect(xml).toContain('<lift version="0.13" producer="Konla">');

    const parsed = parseLiftXml(xml, project);
    expect(parsed.entries).toHaveLength(15);

    const customLiftXml = `<?xml version="1.0" encoding="UTF-8"?>
<lift version="0.13">
  <entry id="lift_1">
    <lexical-unit><form lang="nrv"><text>sélë</text></form></lexical-unit>
    <pronunciation><form lang="nrv-fonipa"><text>ˈseː.lɛ</text></form></pronunciation>
    <trait name="morph-type" value="stem" />
    <field type="importedSource"><form lang="en"><text>SIL Notebook</text></form></field>
    <sense id="s_1">
      <grammatical-info value="n.inan." />
      <gloss lang="zh-CN"><text>静泊湖湾</text></gloss>
      <example>
        <form lang="nrv"><text>Sélë na.</text></form>
        <note type="interlinear-gloss"><form lang="en"><text>cove PTC</text></form></note>
      </example>
    </sense>
  </entry>
</lift>`;
    const customParsed = parseLiftXml(customLiftXml, project);
    expect(customParsed.entries[0]?.headword).toBe('sélë');
    expect(customParsed.entries[0]?.extraFields).toEqual({
      'lift_trait_morph-type': 'stem',
      lift_field_importedSource: 'SIL Notebook',
    });
    expect(customParsed.entries[0]?.senses[0]?.examples[0]?.morphemeGloss).toBe('cove PTC');
  });

  it('builds and unpacks .konla ZIP archives with manifest, project.json, README, and binary assets', async () => {
    const dummyFontBytes = new Uint8Array([0x77, 0x4f, 0x46, 0x32, 0x00, 0x01, 0x02]);
    await repo.saveAsset({
      id: 'font_narv',
      projectId: 'proj_narvean',
      kind: 'custom-font',
      name: 'narvean.woff2',
      mimeType: 'font/woff2',
      fontFamily: 'NarveanScript',
      data: dummyFontBytes.buffer,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const workspace = await repo.exportWorkspace(['proj_narvean']);
    const assets = await repo.listAssets('proj_narvean');
    const archiveBytes = await buildKonlaArchive(workspace, assets);

    const rawEntries = unzipSync(archiveBytes);
    expect(rawEntries['manifest.json']).toBeDefined();
    expect(rawEntries['project.json']).toBeDefined();
    expect(rawEntries['README.md']).toBeDefined();

    const unpacked = parseKonlaArchive(archiveBytes);
    expect(unpacked.manifest.format).toBe('konla-archive');
    expect(unpacked.workspace.projects).toHaveLength(1);
    expect(unpacked.workspace.entries).toHaveLength(15);
    expect(unpacked.assets).toHaveLength(1);
    expect(new Uint8Array(unpacked.assets[0]!.data as ArrayBuffer)).toEqual(dummyFontBytes);
  });

  it('exports and re-imports CSV/ZIP/Konla through repository helpers', async () => {
    const exported = await exportFromRepository(repo, 'zip', 'proj_tarkha');
    expect(exported.filename.endsWith('.zip')).toBe(true);
    const legacyExported = await exportFromRepository(repo, 'konla', 'proj_tarkha');
    expect(legacyExported.filename.endsWith('.zip')).toBe(true);

    const blankRepo = new InMemoryLexiconRepository();
    const blankProject = await blankRepo.saveProject(
      createBlankProject({ name: '新建导入语', code: 'NEW' })
    );

    const csvText = 'headword,ipa,gloss_zh-CN,customTag\nvelen,ˈvɛ.lɛn,微风,poetic';
    const summary = await importIntoRepository(
      blankRepo,
      { filename: 'words.csv', bytes: new TextEncoder().encode(csvText) },
      { mode: 'merge', targetProjectId: blankProject.id }
    );

    expect(summary.entriesImported).toBe(1);
    expect(summary.unknownFieldsPreserved).toEqual(['customTag']);
    const entries = await blankRepo.listEntries(blankProject.id);
    expect(entries[0]?.extraFields).toEqual({ customTag: 'poetic' });
  });
});
