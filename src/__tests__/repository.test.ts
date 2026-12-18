import { beforeEach, describe, expect, it } from 'vitest';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { createBlankEntry, createBlankProject } from '@/domain/project-factory';
import { InMemoryLexiconRepository } from '@/repositories';

describe('LexiconRepository (InMemoryLexiconRepository)', () => {
  let repo: InMemoryLexiconRepository;

  beforeEach(() => {
    repo = new InMemoryLexiconRepository();
  });

  it('imports konla-example.json losslessly and supports replace/merge modes', async () => {
    const first = await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'merge');
    expect(first.projectsImported).toBe(2);
    expect(first.entriesImported).toBe(19);
    expect(first.relationsImported).toBe(8);

    const narveanEntries = await repo.listEntries('proj_narvean');
    expect(narveanEntries).toHaveLength(15);

    const exported = await repo.exportWorkspace(['proj_narvean']);
    expect(exported.projects).toHaveLength(1);
    expect(exported.entries).toHaveLength(15);
    expect(exported.schemaVersion).toBe(1);

    const second = await repo.importWorkspace(exported, 'replace');
    expect(second.projectsImported).toBe(1);
    expect(await repo.listProjects()).toHaveLength(1);
  });

  it('preserves unknown external extraFields across save and export round-trip', async () => {
    const project = createBlankProject({ name: '测试语', code: 'TST' });
    await repo.saveProject(project);

    const entry = createBlankEntry(project.id, 'kalen', 'ˈka.lɛn');
    entry.extraFields = {
      legacyFlexGuid: 'abc-123-xyz',
      swadesh207: true,
      nestedCustom: { toneClass: 'H-L' },
    };
    await repo.saveEntry(entry);

    const fetched = await repo.getEntry(entry.id);
    expect(fetched?.extraFields).toEqual({
      legacyFlexGuid: 'abc-123-xyz',
      swadesh207: true,
      nestedCustom: { toneClass: 'H-L' },
    });

    const exported = await repo.exportWorkspace();
    expect(exported.entries[0]?.extraFields).toEqual(fetched?.extraFields);
  });

  it('cascades deletes for entries -> relations and projects -> entries/relations/assets', async () => {
    await repo.importWorkspace(KONLA_EXAMPLE_DATASET, 'replace');
    const narveanRelationsBefore = await repo.listRelations('proj_narvean');
    expect(narveanRelationsBefore.length).toBeGreaterThan(0);

    // Deleting an entry removes relations referencing it as source or target
    const targetEntryId = narveanRelationsBefore[0]!.targetEntryId;
    await repo.deleteEntry(targetEntryId);
    const narveanRelationsAfter = await repo.listRelations('proj_narvean');
    expect(
      narveanRelationsAfter.some(
        (rel) => rel.sourceEntryId === targetEntryId || rel.targetEntryId === targetEntryId
      )
    ).toBe(false);

    // Register an asset then cascade delete the entire project
    await repo.saveAsset({
      id: 'asset_test_font',
      projectId: 'proj_narvean',
      kind: 'custom-font',
      name: 'narvean.woff2',
      mimeType: 'font/woff2',
      data: new Uint8Array([1, 2, 3]).buffer,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    expect(await repo.listAssets('proj_narvean', 'custom-font')).toHaveLength(1);

    await repo.deleteProject('proj_narvean');
    expect(await repo.getProject('proj_narvean')).toBeUndefined();
    expect(await repo.listEntries('proj_narvean')).toHaveLength(0);
    expect(await repo.listRelations('proj_narvean')).toHaveLength(0);
    expect(await repo.listAssets('proj_narvean')).toHaveLength(0);
  });

  it('stores and clears settings cleanly', async () => {
    await repo.setSetting('workspace.activeProjectId', 'proj_tarkha');
    expect(await repo.getSetting<string>('workspace.activeProjectId')).toBe('proj_tarkha');

    await repo.clearWorkspace();
    expect(await repo.getSetting('workspace.activeProjectId')).toBeUndefined();
    expect(await repo.listProjects()).toHaveLength(0);
  });
});
