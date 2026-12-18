import { describe, expect, it } from 'vitest';
import rawExampleJson from '../../konla-example.json';
import { KONLA_EXAMPLE_DATASET } from '@/domain/example-data';
import { konlaWorkspaceExportSchema } from '@/domain/schemas';
import { DEFAULT_WORKSPACE_INIT_POLICY } from '@/domain/types';

describe('Konla Domain Schemas & Example Dataset', () => {
  it('validates konla-example.json 100% against konlaWorkspaceExportSchema', () => {
    const result = konlaWorkspaceExportSchema.safeParse(rawExampleJson);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.projects).toHaveLength(2);
      expect(result.data.entries).toHaveLength(19);
      expect(result.data.relations).toHaveLength(8);
    }
  });

  it('preserves Narvëa and Tarkha projects with custom writing systems and fields', () => {
    const narvean = KONLA_EXAMPLE_DATASET.projects.find((p) => p.id === 'proj_narvean');
    const tarkha = KONLA_EXAMPLE_DATASET.projects.find((p) => p.id === 'proj_tarkha');

    expect(narvean?.name).toBe('纳尔维语');
    expect(narvean?.writingSystems).toHaveLength(2);
    expect(narvean?.customFields.length).toBeGreaterThanOrEqual(4);

    expect(tarkha?.name).toBe('塔尔卡语');
    expect(tarkha?.autonym).toBe('Тарха');
    expect(tarkha?.ipaQuickBar).toContain('q');
  });

  it('enforces empty-with-example-cta as the default workspace startup policy', () => {
    expect(DEFAULT_WORKSPACE_INIT_POLICY).toBe('empty-with-example-cta');
  });
});
