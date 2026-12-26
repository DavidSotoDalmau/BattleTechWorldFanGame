import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { planSites, insideBuilding, POI_RULES, ENC_RULES } from '../src/sites.js';

const REQ = { poi: Object.keys(POI_RULES).filter((k) => k !== 'arena').map((id) => ({ id })), lm: [{ id: 'grifos' }, { id: 'nama' }, { id: 'palav' }],
  jobs: ['bnt', 'ban', 'esc', 'crg', 'hos', 'inf', 'sab', 'def'].map((k, i) => ({ id: 'j' + i, k })), encs: ['hack', 'subasta', 'sabot'].map((op, i) => ({ id: 'e' + i, op })), esites: Object.keys(ENC_RULES).map((op, i) => ({ id: 'x' + i, op })) };

describe('emplazamientos para el juego antiguo', () => {
  for (const f of ['davion', 'liao', 'kurita', 'steiner', 'marik']) {
    it(`${f}: todo se coloca, fuera de edificios, separado y determinista`, () => {
      const w = generateWorld(7, f, { citySize: 'small', airfield: false, sea: false }), a = planSites(w, REQ), b = planSites(w, REQ);
      expect(a.stats.missing).toEqual([]); expect(JSON.stringify(a.sites)).toBe(JSON.stringify(b.sites));
      const need = REQ.poi.length + REQ.lm.length + REQ.jobs.length + REQ.encs.length + REQ.esites.length + 5; expect(a.sites.length).toBe(need);
      for (const s of a.sites) { expect(Number.isFinite(s.x + s.y + s.z)).toBe(true); expect(w.buildings.some((q) => !q.farm && insideBuilding(q, s.x, s.z, .3))).toBe(false); if (s.enterId) { expect(w.buildings.find((q) => q.id === s.enterId.split('#')[0])).toBeTruthy(); } }
      for (let i = 0; i < a.sites.length; i++) for (let j = i + 1; j < a.sites.length; j++) expect(Math.hypot(a.sites[i].x - a.sites[j].x, a.sites[i].z - a.sites[j].z)).toBeGreaterThanOrEqual(6.9);
      const disco = a.sites.find((s) => s.kind === 'poi' && s.id === 'disco'); expect(disco).toBeTruthy();
      const ent = a.sites.filter((s) => s.kind === 'poi' && s.enterId); expect(ent.filter((s) => s.enter).length).toBeGreaterThan(ent.length * .7);
    });
  }
  it('cambia con la semilla y los lugares de interes usan locales de ocio cuando los hay', () => {
    const w1 = generateWorld(7, 'davion', { citySize: 'small', airfield: false, sea: false }), w2 = generateWorld(8, 'davion', { citySize: 'small', airfield: false, sea: false });
    expect(JSON.stringify(planSites(w1, REQ).sites)).not.toBe(JSON.stringify(planSites(w2, REQ).sites));
    const bar = planSites(w1, { poi: [{ id: 'bar' }] }).sites[0]; expect(['pub', 'izakaya', 'tavern']).toContain((w1.venues.find((v) => v.id === bar.venueId) || {}).type);
  });
});

describe('emplazamientos incrementales', () => {
  it('conservar los sitios previos no los mueve y las marcas nuevas no se solapan', () => {
    const w = generateWorld(7, 'kurita', { citySize: 'small', airfield: false, sea: false }), a = planSites(w, REQ);
    const REQ2 = { ...REQ, jobs: [...REQ.jobs, { id: 'jn', k: 'bnt' }], encs: [...REQ.encs, { id: 'en', op: 'torre' }] }, b = planSites(w, REQ2, { keep: a.all });
    expect(b.sites.map((s) => s.id).sort()).toEqual(['en', 'jn']); expect(b.all.length).toBe(a.all.length + 2);
    expect(JSON.stringify(b.all.slice(0, a.all.length))).toBe(JSON.stringify(a.all));
    for (const s of b.sites) for (const o of a.all) expect(Math.hypot(s.x - o.x, s.z - o.z)).toBeGreaterThanOrEqual(6.9);
  });
});
