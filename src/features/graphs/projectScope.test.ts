import { describe, expect, it } from 'vitest';
import { seedProjects } from '@/data/projectFactory';
import { datasetFromProject } from '@/data/demo/tileAdhesive';
import type { Project, Result } from '@/types';

const tile = (): Project => {
  const p = seedProjects().find((x) => x.id === 'p-tile');
  if (!p) throw new Error('seed p-tile missing');
  return p;
};

describe('graphs are bound to the project', () => {
  it('p-tile dataset is its own project, never the cosmetic-cream fixture', () => {
    const p = tile();
    const ds = datasetFromProject(p);
    expect(ds.id).toBe(`project:${p.id}`);
    expect(ds.title).toBe(p.name);
    expect(ds.title).not.toMatch(/cosmetic cream/i);
    expect(ds.demo).toBeUndefined();
    expect(ds.trials.map((t) => t.id)).toEqual(p.trials.map((t) => t.id));
  });

  it('pending lab results produce no measured values (cost is computed from recipe prices, not measured)', () => {
    const ds = datasetFromProject(tile());
    expect(ds.trials.length).toBeGreaterThan(0);
    expect(ds.trials.filter((t) => t.status === 'complete')).toHaveLength(0);
    for (const t of ds.trials) for (const [k, v] of Object.entries(t.results)) if (k !== 'cost') expect(v).toBeNull();
  });

  it('drops results that reference a trial outside the project', () => {
    const p = tile();
    const foreign: Result = { trialId: 'X-other-project', propertyId: 'heat', readings: [9, 9], mean: 9, status: 'pass' } as Result;
    const ds = datasetFromProject({ ...p, results: [...p.results, foreign] });
    expect(ds.trials.some((t) => t.id === 'X-other-project')).toBe(false);
    expect(ds.trials.flatMap((t) => Object.values(t.results))).not.toContain(9);
  });
});
