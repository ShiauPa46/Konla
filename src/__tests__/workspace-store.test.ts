import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBlankEntry } from '@/domain/project-factory';
import { InMemoryLexiconRepository, resetLexiconRepository, setLexiconRepository } from '@/repositories';
import { useWorkspaceStore } from '@/stores/workspace-store';

describe('useWorkspaceStore', () => {
  beforeEach(async () => {
    setLexiconRepository(new InMemoryLexiconRepository());
    useWorkspaceStore.setState({
      initialized: false,
      loading: false,
      error: null,
      projects: [],
      activeProjectId: null,
      entries: [],
      relations: [],
      activeProjectFonts: [],
      entryCountsByProject: {},
    });
  });

  afterEach(() => {
    resetLexiconRepository();
  });

  it('honors empty-with-example-cta policy on initial bootstrap', async () => {
    await useWorkspaceStore.getState().bootstrap(true);
    const state = useWorkspaceStore.getState();
    expect(state.initialized).toBe(true);
    expect(state.projects).toHaveLength(0);
    expect(state.activeProjectId).toBeNull();
    expect(state.entries).toHaveLength(0);
  });

  it('loads example workspace, selects projects, creates and deletes entries cleanly', async () => {
    await useWorkspaceStore.getState().bootstrap(true);
    await useWorkspaceStore.getState().loadExampleWorkspace();

    let state = useWorkspaceStore.getState();
    expect(state.projects).toHaveLength(2);
    expect(state.activeProjectId).toBe('proj_narvean');
    expect(state.entries).toHaveLength(15);

    // Switch to Tarkha
    await useWorkspaceStore.getState().selectProject('proj_tarkha');
    state = useWorkspaceStore.getState();
    expect(state.activeProjectId).toBe('proj_tarkha');
    expect(state.entries).toHaveLength(4);

    // Create new project & entry
    const created = await useWorkspaceStore.getState().createProject({
      name: '晨星语',
      code: 'ASTR',
      autonym: 'Astrel',
    });
    expect(useWorkspaceStore.getState().activeProjectId).toBe(created.id);
    expect(useWorkspaceStore.getState().entries).toHaveLength(0);

    const newEntry = createBlankEntry(created.id, 'astra', 'ˈas.tra');
    await useWorkspaceStore.getState().saveEntry(newEntry);
    expect(useWorkspaceStore.getState().entries).toHaveLength(1);
    expect(useWorkspaceStore.getState().entryCountsByProject[created.id]).toBe(1);

    await useWorkspaceStore.getState().deleteEntry(newEntry.id);
    expect(useWorkspaceStore.getState().entries).toHaveLength(0);

    await useWorkspaceStore.getState().clearAllData();
    expect(useWorkspaceStore.getState().projects).toHaveLength(0);
    expect(useWorkspaceStore.getState().activeProjectId).toBeNull();
  });
});
