import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { generateWorld, FACTIONS } from '../src/world.js';
import { worldDigest } from './helpers/worldHash.js';
import { VENUE_TYPES, FURN_TRIS, BUDGET } from '../src/venues.js';
import { venuePrims } from '../src/venueGeo.js';

/* Pulido 54: locales de ocio y restauracion */
const cnt = () => { const o = { t: 0 }; return { o, box() { o.t += 12; }, disc() { o.t += 14; } }; };
const worlds = {}; const W = (f, s = 11) => worlds[f + s] || (worlds[f + s] = generateWorld(s, f, { airfield: false }));

for (const f of Object.keys(FACTIONS)) describe('locales de ocio ' + f, () => {
  it('hay locales variados (>= 5 tipos), con la mezcla de la facción y sin tipos ajenos', () => {
    const w = W(f), types = new Set(w.venues.map((v) => v.type)), own = { kurita: 'izakaya', liao: 'teahouse', davion: 'tavern', steiner: 'biergarten', marik: 'arcade_cafe' }[f];
    expect(w.venues.length).toBeGreaterThan(15); expect(types.size).toBeGreaterThanOrEqual(5); expect(types.has(own)).toBe(true); expect(types.has('cafe') && types.has('restaurant') && types.has('pub')).toBe(true);
    for (const o of ['izakaya', 'teahouse', 'tavern', 'biergarten', 'arcade_cafe']) if (o !== own) expect(types.has(o)).toBe(false);
    for (const v of w.venues) expect(VENUE_TYPES[v.type]).toBeTruthy();
  }, 120000);
  it('fraccion de tiendas sustituidas razonable, nombres con icono y rotulo', () => {
    const w = W(f), names = new Set(w.venues.map((v) => v.name)); expect(names.size).toBeGreaterThan(w.venues.length * .4);
    for (const v of w.venues) { expect(v.name.length).toBeGreaterThan(2); expect(v.icon).toBeTruthy(); expect(v.signs.length).toBeGreaterThan(0); }
    for (const b of w.buildings) if (b.venueSlots) expect(b.archetype).toBe('shop_row');
  });
  it('sin NaN, mobiliario fuera de calzada y de edificios, y dentro de presupuesto', () => {
    const w = W(f), sdf = w.roads._sdf;
    for (const v of w.venues) { let tt = 0; for (const q of [...v.furn, ...v.queue]) { for (const k of ['x', 'y', 'z']) expect(Number.isFinite(q[k])).toBe(true); expect(sdf.at(q.x, q.z)).toBeGreaterThan(1.4);
        for (const b of w.buildings) { if (b.id === v.building) continue; const dx = q.x - b.position.x, dz = q.z - b.position.z; if (Math.abs(dx) > 70 || Math.abs(dz) > 70) continue; const c = Math.cos(b.rotation), s = Math.sin(b.rotation); expect(Math.abs(dx * c - dz * s) < b.dimensions.width / 2 && Math.abs(dx * s + dz * c) < b.dimensions.depth / 2, `${v.id} dentro de ${b.id}`).toBe(false); } }
      for (const q of v.furn) tt += FURN_TRIS[q.k]; expect(tt).toBeLessThanOrEqual(BUDGET.terrace);
      const c = cnt(); venuePrims(c, v, { glow: [], halo: [], pool: [] }); expect(c.o.t).toBeLessThanOrEqual(BUDGET.facade); }
    expect(w.venueSitters.length).toBeLessThanOrEqual(40); for (const v of w.venues) expect(v.queue.length).toBeLessThanOrEqual(8);
  });
  it('edificios propios: sin solapes con otros edificios ni con la calzada', () => {
    const w = W(f), sdf = w.roads._sdf, own = w.buildings.filter((b) => b.archetype === 'venue');
    for (const b of own) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2; for (const [a, d] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [1, 0]]) { const x = b.position.x + c * hw * a + s * hd * d, z = b.position.z - s * hw * a + c * hd * d; expect(sdf.at(x, z)).toBeGreaterThan(3); expect(Number.isFinite(b.position.y)).toBe(true); } }
  });
});

describe('determinismo y compatibilidad', () => {
  it('mismo resultado dos veces', () => { const a = generateWorld(14, 'steiner', { airfield: false }), b = generateWorld(14, 'steiner', { airfield: false }); expect(JSON.stringify(a.venues)).toBe(JSON.stringify(b.venues)); expect(JSON.stringify(a.venueSitters)).toBe(JSON.stringify(b.venueSitters)); }, 120000);
  const base = JSON.parse(readFileSync(new URL('./fixtures/noVenuesHash.json', import.meta.url), 'utf8'));
  for (const [f, s] of [['kurita', 11], ['davion', 12]]) it(`config.venues=false reproduce la ciudad de antes (${f}:${s}) y con locales solo cambian stats/buildings`, () => {
    const off = generateWorld(s, f, { venues: false, parks: false }), on = generateWorld(s, f, { parks: false }), d0 = worldDigest(off), d1 = worldDigest(on);
    expect(d0).toEqual(base[f + ':' + s]); expect(off.venues).toEqual([]);
    for (const k of Object.keys(d0)) if (!['stats', 'buildings', 'all'].includes(k)) expect(d1[k], k).toBe(d0[k]);
    const orig = on.buildings.filter((b) => b.archetype !== 'venue'); expect(orig.map((b) => b.id)).toEqual(off.buildings.map((b) => b.id));
    expect(on.airfields.length).toBe(off.airfields.length);
  }, 240000);
});
