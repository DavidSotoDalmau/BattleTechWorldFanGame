import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';
import { buildParts } from '../src/buildingGeo.js';
import { IDENTITY_ARCHETYPES } from '../src/identityGeo.js';
import { marikStyleAt } from '../src/identityBuildings.js';

const count = (w, a) => w.buildings.filter((b) => b.archetype === a).length;
const lm = (w, a) => w.landmarks.filter((l) => l.archetype === a);
const sig = (w) => JSON.stringify([w.stats, w.identity.stats, w.buildings.filter((b) => b.id.startsWith('building_i')).map((b) => [b.archetype, b.position.x.toFixed(2), b.position.z.toFixed(2)]), w.landmarks.map((l) => [l.key, l.x.toFixed(1), l.z.toFixed(1), (l.rot || 0).toFixed(3)])]);

describe('Pulido 39: geometria de arquetipos de identidad', () => {
  const pal = { wall: ['#6e6a62', '#d9cfba'], roof: ['#2a2630'], accent: '#2f5fa8', banner: ['#2f5fa8', '#e8ecf2'] };
  const DIM = { norman_castle: [60, 34, 50], gothic_cathedral: [38, 36, 68], tudor_house: [11, 9, 12], shrine_compound: [36, 12, 30], jp_ministry: [28, 16, 18], jp_palace_compound: [72, 14, 72], jp_plaza: [34, 10, 34], baroque_palace: [56, 26, 36], baroque_block: [30, 20, 18], corp_complex: [72, 28, 50], parliament_hall: [41, 30, 34], terrace_house: [12, 10, 12], pailou: [42, 15, 3], city_gate: [56, 24, 14], ceremonial_square: [64, 3, 60], terrace_wall: [12, 3, 1], smokestack: [7, 45, 7], rail_siding: [30, .6, 5] };
  for (const arc of IDENTITY_ARCHETYPES) it(arc + ': sin NaN, triangulos razonables y sin ventanas en tapas', () => {
    expect(DIM[arc]).toBeDefined();
    for (const seed of [1, 2, 3]) { const [w, h, d] = DIM[arc]; const parts = buildParts({ archetype: arc, seed, position: { x: seed * 13, z: 7 }, dimensions: { width: w, height: h, depth: d }, door: { side: 0, drop: 0 } }, pal, {}); let tris = 0;
      for (const p of parts) { const pos = p.geo.attributes.position; tris += pos.count / 3; for (let i = 0; i < pos.array.length; i++) if (!Number.isFinite(pos.array[i])) throw new Error('NaN en ' + arc); if (p.kind === 'win' || p.kind === 'glass') { const n = p.geo.attributes.normal; for (let i = 0; i < n.count; i++) expect(n.getY(i)).toBeLessThan(.5); } }
      expect(tris).toBeGreaterThan(20); expect(tris).toBeLessThan(arc === 'gothic_cathedral' || arc === 'norman_castle' ? 9000 : 5000); }
  });
});

for (const seed of [11, 12]) describe('identidad urbana semilla ' + seed, () => {
  const W = {}; const get = (f) => W[f] || (W[f] = generateWorld(seed, f));
  it('Davion: castillo normando, catedral gotica y plaza en el eje, casas tudor', () => { const w = get('davion'); expect(lm(w, 'norman_castle').length).toBe(1); expect(lm(w, 'gothic_cathedral').length).toBe(1); expect(w.landmarks.some((l) => l.key === 'grand_plaza')).toBe(true);
    const c = lm(w, 'norman_castle')[0], k = lm(w, 'gothic_cathedral')[0]; expect(Math.hypot(c.x - k.x, c.z - k.z)).toBeLessThan(330); expect(count(w, 'tudor_house')).toBeGreaterThanOrEqual(5); expect(w.roads.edges.some((e) => e.kind === 'castle_ring')).toBe(true); /* Pulido 45: perimetral en lugar de anillos */ });
  it('Kurita: recintos ceremoniales, muros de contencion, mas torii y megaciudad', () => { const w = get('kurita'); expect(lm(w, 'shrine_compound').length).toBe(2); expect(count(w, 'terrace_wall')).toBeGreaterThanOrEqual(3); expect(count(w, 'torii')).toBeGreaterThanOrEqual(6); expect(w.identity.stats.megaTowers).toBeGreaterThan(0); });
  it('Steiner: palacio barroco, bloques barrocos, ejes industriales anchos, chimeneas y vias', () => { const w = get('steiner'); expect(lm(w, 'baroque_palace').length).toBe(1); expect(count(w, 'baroque_block')).toBeGreaterThanOrEqual(8);
    const ax = w.roads.edges.filter((e) => e.kind === 'axis'); expect(ax.length).toBeGreaterThanOrEqual(2); for (const e of ax) { expect(e.width).toBeGreaterThanOrEqual(24); expect(e.lanes).toBe(6); } expect(count(w, 'smokestack')).toBeGreaterThanOrEqual(1); expect(count(w, 'rail_siding')).toBeGreaterThanOrEqual(1); });
  it('Marik: parlamento junto a la plaza, soportales, barrios heterogeneos', () => { const w = get('marik'); const p = lm(w, 'parliament_hall'), pl = lm(w, 'civic_plaza'); expect(p.length).toBe(1); expect(pl.length).toBe(1); expect(Math.hypot(p[0].x - pl[0].x, p[0].z - pl[0].z)).toBeLessThan(90);
    expect(w.buildings.filter((b) => b.plazaArcade).length).toBeGreaterThanOrEqual(2); const styles = new Set(w.buildings.filter((b) => !b.landmark).map((b) => marikStyleAt(w.core, b.position.x, b.position.z).style)); expect(styles.size).toBe(4);
    expect(count(w, 'terrace_house')).toBeGreaterThanOrEqual(10); expect(count(w, 'renaissance')).toBeGreaterThanOrEqual(5); expect(count(w, 'euro_historic') + count(w, 'baroque_block')).toBeGreaterThanOrEqual(10); expect(count(w, 'modern_residential') + count(w, 'fut_apartment') + count(w, 'glass_tower')).toBeGreaterThanOrEqual(8); });
  it('Liao: avenida ceremonial de 28 m con arboleda, pailou, puerta de ciudad y plaza monumental', () => { const w = get('liao'); expect(lm(w, 'imperial_palace').length).toBe(1); expect(lm(w, 'ceremonial_square').length).toBe(1); expect(lm(w, 'cn_admin_mega').length).toBe(2);
    const av = w.roads.edges.filter((e) => e.kind === 'avenue'); expect(av.length).toBeGreaterThanOrEqual(3); expect(av.reduce((a, e) => a + e.length, 0)).toBeGreaterThan(250); for (const e of av) expect(e.width).toBe(28);
    expect(count(w, 'pailou')).toBeGreaterThanOrEqual(1); expect(count(w, 'city_gate')).toBe(1); expect(w.props.filter((p) => p.red).length).toBeGreaterThanOrEqual(3); expect(w.props.filter((p) => p.type === 'tree' && (p.kind === 'cypress' || p.kind === 'willow')).length).toBeGreaterThan(20);
    const A = lm(w, 'imperial_palace')[0], G = w.buildings.find((b) => b.archetype === 'city_gate'); expect(Math.hypot(A.x - G.position.x, A.z - G.position.z)).toBeGreaterThan(300); expect(count(w, 'cn_courtyard')).toBeGreaterThanOrEqual(10); });
  for (const f of Object.keys(FACTIONS)) it(f + ': los elementos de identidad no pisan agua, calzada ni espaciopuerto y no tienen NaN', () => { const w = get(f), pad = w.landmarks.find((l) => l.archetype === 'landing_pad'), ID = new Set(IDENTITY_ARCHETYPES);
    for (const b of w.buildings) { for (const v of [b.position.x, b.position.y, b.position.z, b.rotation, b.dimensions.width, b.dimensions.height, b.dimensions.depth]) expect(Number.isFinite(v)).toBe(true); if (!ID.has(b.archetype)) continue; expect(w.terrain.heightAt(b.position.x, b.position.z)).toBeGreaterThan(1);
      expect(Math.hypot(b.position.x - pad.x, b.position.z - pad.z)).toBeGreaterThan(pad.radius + Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 - 6);
      if (!b.landmark) expect(w.roadMask.at(b.position.x, b.position.z)).toBe(0); }
    for (const e of w.roads.edges) if (e.kind === 'avenue' || e.kind === 'axis') { const A = w.roads.nodes[e.a], B = w.roads.nodes[e.b]; if (!e.bridge) expect(w.terrain.heightAt((A.x + B.x) / 2, (A.z + B.z) / 2)).toBeGreaterThan(.15); } });
  it('determinismo de identidad (Liao y Marik)', () => { for (const f of ['liao', 'marik', 'davion']) expect(sig(generateWorld(seed, f))).toBe(sig(get(f))); });
});
