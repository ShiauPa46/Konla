import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/konlaDb';
import { backupRepo, entryRepo, projectRepo } from '@/repositories';

describe('Konla Local-first Repositories & Data Layer', () => {
  beforeEach(async () => {
    await db.transaction('rw', db.projects, db.entries, db.relations, db.meta, async () => {
      await db.relations.clear();
      await db.entries.clear();
      await db.projects.clear();
      await db.meta.clear();
    });
  });

  it('seeds two demo conlang projects once on first boot and respects user deletion', async () => {
    const firstSeeded = await backupRepo.ensureSeeded();
    expect(firstSeeded).toBe(true);

    const projects = await projectRepo.listProjects();
    expect(projects.length).toBe(2);
    expect(projects.map((p) => p.code).sort()).toEqual(['nrv', 'trk']);

    const nrvEntries = await entryRepo.listEntries('proj_narvean');
    expect(nrvEntries.length).toBe(15);

    // Calling ensureSeeded again should be a no-op
    const secondSeeded = await backupRepo.ensureSeeded();
    expect(secondSeeded).toBe(false);

    // Deleting all projects must NOT cause re-seeding on next launch
    await projectRepo.deleteProject('proj_narvean');
    await projectRepo.deleteProject('proj_tarkha');
    expect((await projectRepo.listProjects()).length).toBe(0);
    const thirdSeeded = await backupRepo.ensureSeeded();
    expect(thirdSeeded).toBe(false);
    expect((await projectRepo.listProjects()).length).toBe(0);
  });

  it('supports Unicode NFC normalization, IPA, PUA script forms, and multi-field search', async () => {
    await backupRepo.ensureSeeded();
    // Decomposed NFD input: a + combining acute + combining tilde
    const decomposedHeadword = 'a\u0301\u0303lna';
    const puaForm = '\uE001\uE002\uE003';

    const created = await entryRepo.createEntry({
      projectId: 'proj_narvean',
      headword: decomposedHeadword,
      ipa: 'ˈãːl.na',
      forms: [
        {
          id: 'wf_pua',
          writingSystemId: 'ws_nrv_insc',
          form: puaForm,
          label: '私用区铭刻',
          isPrimary: true,
        },
      ],
      posIds: ['pos_nrv_anim'],
      senses: [
        {
          id: 's_pua',
          order: 0,
          glosses: {
            'zh-CN': '拂晓水雾中的白鹭',
            en: 'egret in dawn lake mist',
          },
          examples: [],
        },
      ],
      tagIds: ['tag_nrv_hydro'],
      etymologyNote: '',
      customFieldValues: { swadeshCore: false },
      status: 'complete',
      starred: true,
    });

    expect(created.headword).toBe(decomposedHeadword.normalize('NFC'));

    const byPua = await entryRepo.listEntries('proj_narvean', { search: puaForm });
    expect(byPua.some((e) => e.id === created.id)).toBe(true);

    const byGlossEn = await entryRepo.listEntries('proj_narvean', { search: 'egret' });
    expect(byGlossEn.some((e) => e.id === created.id)).toBe(true);

    const byIpa = await entryRepo.listEntries('proj_narvean', { search: 'ˈãːl' });
    expect(byIpa.some((e) => e.id === created.id)).toBe(true);
  });

  it('maintains bidirectional etymology/derivation relations and cleans up on entry deletion', async () => {
    await backupRepo.ensureSeeded();
    const nrv = (await projectRepo.getProjectById('proj_narvean'))!;

    const rootEntry = await entryRepo.createEntry({
      projectId: nrv.id,
      headword: '*kel-',
      ipa: 'kɛl',
      forms: [],
      posIds: ['pos_nrv_root'],
      senses: [{ id: 's1', order: 0, glosses: { 'zh-CN': '流动' }, examples: [] }],
      tagIds: [],
      etymologyNote: '',
      customFieldValues: {},
      status: 'complete',
      starred: false,
    });

    const derivedEntry = await entryRepo.createEntry({
      projectId: nrv.id,
      headword: 'kéla',
      ipa: 'ˈkɛ.la',
      forms: [],
      posIds: ['pos_nrv_inan'],
      senses: [{ id: 's2', order: 0, glosses: { 'zh-CN': '溪涧' }, examples: [] }],
      tagIds: [],
      etymologyNote: '*kel- + -a',
      customFieldValues: {},
      status: 'complete',
      starred: false,
    });

    await entryRepo.addRelation({
      projectId: nrv.id,
      sourceEntryId: derivedEntry.id,
      targetEntryId: rootEntry.id,
      relationTypeId: 'rt_nrv_der',
      notes: '流水名词化',
    });

    const fromDerived = await entryRepo.listResolvedRelations(derivedEntry.id, nrv);
    expect(fromDerived).toHaveLength(1);
    expect(fromDerived[0].displayLabel).toBe('派生自');
    expect(fromDerived[0].otherEntry.id).toBe(rootEntry.id);

    const fromRoot = await entryRepo.listResolvedRelations(rootEntry.id, nrv);
    expect(fromRoot).toHaveLength(1);
    expect(fromRoot[0].displayLabel).toBe('派生出');
    expect(fromRoot[0].otherEntry.id).toBe(derivedEntry.id);

    // Deleting derivedEntry cleans up relation on rootEntry automatically
    await entryRepo.deleteEntry(derivedEntry.id);
    const afterDelete = await entryRepo.listResolvedRelations(rootEntry.id, nrv);
    expect(afterDelete).toHaveLength(0);
  });

  it('validates and round-trips full JSON backup exports and restores idempotently', async () => {
    await backupRepo.ensureSeeded();
    const exported = await backupRepo.exportAll();
    expect(exported.app).toBe('Konla');
    expect(exported.projects.length).toBe(2);
    expect(exported.entries.length).toBe(19);
    expect(exported.relations.length).toBe(8);

    // Malformed payload should throw Zod validation error
    await expect(
      backupRepo.importBackup({ invalid: true }, 'merge')
    ).rejects.toThrow();

    // Clear DB and restore from backup
    await projectRepo.deleteProject('proj_narvean');
    await projectRepo.deleteProject('proj_tarkha');
    expect(await entryRepo.countAllEntries()).toBe(0);

    const summary = await backupRepo.importBackup(exported, 'replace');
    expect(summary.projectsImported).toBe(2);
    expect(summary.entriesImported).toBe(19);
    expect(summary.relationsImported).toBe(8);
    expect(await entryRepo.countAllEntries()).toBe(19);
    expect(await entryRepo.countAllRelations()).toBe(8);
  });
});
