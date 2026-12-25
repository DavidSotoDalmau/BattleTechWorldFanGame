import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';
import { PARK_STYLES, FOUNTAIN_DESIGNS, parkObb, inPark } from '../src/parks.js';
import { buildPark, islandDecor } from '../src/parkGeo.js';
import { generateFlowers } from '../src/flowers.js';
import { levelProfile } from '../src/mobileProfile.js';
import { worldDigest } from './helpers/worldHash.js';

/* Pulido 52: parques, plazas y fuentes. La ciudad sin parques (config.parks=false) es la de siempre (desktopUnchanged.test.js). */
const ids = Object.keys(FACTIONS), cache = new Map(), W = (f, s = 11) => { const k = f + s; if (!cache.has(k)) cache.set(k, generateWorld(s, f, { airfield: false })); return cache.get(k); };
const OFF = new Map(), W0 = (f, s = 11) => { const k = f + s; if (!OFF.has(k)) OFF.set(k, generateWorld(s, f, { airfield: false, parks: false })); return OFF.get(k); };
const sat = (a, b) => { const ax = [[a.tx, a.tz], [-a.tz, a.tx]], bx = [[b.tx, b.tz], [-b.tz, b.tx]], dx = b.x - a.x, dz = b.z - a.z; for (const q of ax.concat(bx)) { const ra = a.hw * Math.abs(q[0] * a.tx + q[1] * a.tz) + a.hd * Math.abs(q[0] * -a.tz + q[1] * a.tx), rb = b.hw * Math.abs(q[0] * b.tx + q[1] * b.tz) + b.hd * Math.abs(q[0] * -b.tz + q[1] * b.tx); if (Math.abs(dx * q[0] + dz * q[1]) > ra + rb) return false; } return true; };
const bobb = (b) => ({ x: b.position.x, z: b.position.z, tx: Math.cos(b.rotation), tz: -Math.sin(b.rotation), hw: b.dimensions.width / 2, hd: b.dimensions.depth / 2 });
const finite = (o) => { let ok = true; const walk = (v) => { if (typeof v === 'number') { if (!Number.isFinite(v)) ok = false; } else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(o); return ok; };

for (const f of ids) describe('parques ' + f, () => {
  const w = W(f);
  it('hay entre 3 y 12 parques con >= 4 estilos distintos y >= 3 diseños de fuente', () => { expect(w.parks.length).toBeGreaterThanOrEqual(5); expect(w.parks.length).toBeLessThanOrEqual(12); expect(new Set(w.parks.map((p) => p.style)).size).toBeGreaterThanOrEqual(4); expect(new Set(w.parks.flatMap((p) => p.fountains)).size).toBeGreaterThanOrEqual(3); for (const p of w.parks) { expect(PARK_STYLES).toContain(p.style); for (const d of p.fountains) expect(FOUNTAIN_DESIGNS).toContain(d); } });
  it('campos de world.parks y sin NaN', () => { for (const p of w.parks) { for (const k of ['id', 'kind', 'x', 'z', 'w', 'd', 'rotation', 'style', 'district']) expect(p[k]).toBeDefined(); expect(['pocket', 'neigh', 'large']).toContain(p.kind); expect(finite(p)).toBe(true); } expect(w.stats.parks).toBe(w.parks.length); });
  it('tamanos por clase', () => { for (const p of w.parks) { const m = Math.min(p.w, p.d), M = Math.max(p.w, p.d); if (p.kind === 'pocket') { expect(m).toBeGreaterThanOrEqual(19.9); expect(M).toBeLessThanOrEqual(40); } else if (p.kind === 'neigh') { expect(m).toBeGreaterThanOrEqual(29.9); expect(M).toBeLessThanOrEqual(70); } else expect(M).toBeLessThanOrEqual(120); } expect(w.parks.filter((p) => p.kind === 'large').length).toBeLessThanOrEqual(2); });
  it('sin solapes: edificios, calzada, agua, espaciopuerto y otros parques', () => { const sdf = w.roads._sdf;
    for (const p of w.parks) { const r = parkObb(p, .2), c = Math.cos(p.rotation), s = Math.sin(p.rotation);
      for (const b of w.buildings) { if (Math.hypot(b.position.x - p.x, b.position.z - p.z) > 160) continue; expect(sat(r, bobb(b)), `${p.id} pisa ${b.id} (${b.archetype})`).toBe(false); }
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const lx = (i / 8 - .5) * p.w, lz = (j / 8 - .5) * p.d, x = p.x + lx * c + lz * s, z = p.z - lx * s + lz * c; expect(w.roadMask.at(x, z)).not.toBe(2); expect(sdf.at(x, z)).toBeGreaterThan(.2); expect(w.terrain.heightAt(x, z)).toBeGreaterThan(1.3); }
      for (const q of w.parks) if (q !== p) expect(sat(parkObb(p, 0), parkObb(q, 0))).toBe(false);
      for (const q of w.zones) { if (!q.hard) continue; expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(q.r); } } });
  it('accesibles: junto a una calle', () => { for (const p of w.parks) { const sdf = w.roads._sdf, c = Math.cos(p.rotation), s = Math.sin(p.rotation); let m = 1e9; for (let i = 0; i <= 10; i++) { const lx = (i / 10 - .5) * p.w, lz = p.d / 2 + .3, x = p.x + lx * c + lz * s, z = p.z - lx * s + lz * c; m = Math.min(m, sdf.at(x, z)); } expect(m).toBeLessThan(8); } });
  it('solo cambian los solares de los parques: calles iguales, edificios solo retirados bajo un parque', () => { const w0 = W0(f); expect(w.roads.nodes.length).toBe(w0.roads.nodes.length); expect(JSON.stringify(w.roads.edges.map((e) => [e.id, e.a, e.b, e.width]))).toBe(JSON.stringify(w0.roads.edges.map((e) => [e.id, e.a, e.b, e.width])));
    const nv = (a) => a.filter((b) => b.archetype !== 'venue'), ids1 = new Set(nv(w.buildings).map((b) => b.id)); for (const b of nv(w.buildings)) expect(nv(w0.buildings).some((q) => q.id === b.id)).toBe(true); const gone = nv(w0.buildings).filter((b) => !ids1.has(b.id)); expect(gone.length).toBeGreaterThan(0); for (const b of gone) expect(w.parks.some((p) => sat(parkObb(p, 1.5), bobb(b))), b.id).toBe(true); expect(w.landmarks).toEqual(w0.landmarks); });
  it('los props solo cambian dentro de los parques (arboles/farolas nuevos con park)', () => { const w0 = W0(f), k = (p) => p.type + ':' + p.x.toFixed(2) + ':' + p.z.toFixed(2), s1 = new Set(w.props.filter((p) => !p.park).map(k));
    for (const p of w0.props) if (!s1.has(k(p))) expect(inPark(w.parks, p.x, p.z, 3.2), k(p)).toBeTruthy(); for (const p of w.props.filter((q) => q.park)) { expect(['tree', 'lamp']).toContain(p.type); expect(inPark(w.parks, p.x, p.z, .01)).toBeTruthy(); } });
  it('geometria: sin NaN y dentro del presupuesto de triangulos', () => { for (const p of w.parks) { const r = buildPark(p, (x, z) => w.terrain.heightAt(x, z), {}); expect(r.tris).toBeGreaterThan(100); expect(r.tris, `${p.id} ${p.style}`).toBeLessThan(p.kind === 'pocket' ? 2000 : p.kind === 'neigh' ? 4000 : 7500); for (const g of Object.values(r.buckets)) if (g) for (const v of g.attributes.position.array) if (!Number.isFinite(v)) throw new Error('NaN en ' + p.id); } });
  it('flores: los parterres del parque generan plantas dentro del parque', () => { const fl = generateFlowers(w), fl0 = generateFlowers(W0(f)); expect(fl.total).toBeGreaterThan(fl0.total); });
});

describe('parques: determinismo y opciones', () => {
  it('determinista', () => { const a = generateWorld(12, 'marik', { airfield: false }), b = generateWorld(12, 'marik', { airfield: false }); expect(JSON.stringify(a.parks)).toBe(JSON.stringify(b.parks)); expect(a.buildings.length).toBe(b.buildings.length); });
  it('semillas distintas dan parques distintos', () => { expect(JSON.stringify(W('davion', 11).parks.map((p) => [p.x, p.z]))).not.toBe(JSON.stringify(W('davion', 12).parks.map((p) => [p.x, p.z]))); });
  it('config.parks=false: sin parques y mundo identico al de antes (huella)', () => { const w = W0('kurita'); expect(w.parks).toEqual([]); expect(w.stats.parks).toBeUndefined(); expect(worldDigest(generateWorld(11, 'kurita', { parks: false }))).toEqual(worldDigest(w)); });
  it('los aerodromos no se ven afectados por los parques', () => { const a = generateWorld(11, 'davion'), b = generateWorld(11, 'davion', { parks: false }); expect(JSON.stringify(a.airfields)).toBe(JSON.stringify(b.airfields)); expect(JSON.stringify(a.spawns.runway)).toBe(JSON.stringify(b.spawns.runway)); });
  it('estilos propios de cada faccion en las 3 semillas', () => { const need = { kurita: 'zen', liao: 'chino', davion: 'parterre', steiner: 'parterre', marik: 'soportales' }; let hits = {}; for (const f of ids) for (const s of [11, 12, 14]) if (generateWorld(s, f, { airfield: false }).parks.some((p) => p.style === need[f])) hits[f] = (hits[f] || 0) + 1; for (const f of ids) expect(hits[f] || 0, f).toBeGreaterThanOrEqual(1); }, 180000);
  it('las siete fuentes y islandDecor generan piezas finitas', () => { for (const k of [...FOUNTAIN_DESIGNS, 'monument', 'obelisk']) { const d = islandDecor(k, { next: () => .3 }); expect(d.parts.length).toBeGreaterThan(0); expect(d.tris).toBeGreaterThan(10); for (const pt of d.parts) for (const v of pt.geo.attributes.position.array) expect(Number.isFinite(v)).toBe(true); } });
});

describe('parques en el perfil movil', () => {
  it('nivel 0: <= 6 parques pequenos sin props; nivel 1 y 2: ninguno', () => { const w = generateWorld(11, 'marik', { profile: levelProfile(0, {}) }); expect(w.parks.length).toBeGreaterThanOrEqual(1); expect(w.parks.length).toBeLessThanOrEqual(6); for (const p of w.parks) { expect(p.kind).toBe('pocket'); expect(p.lite).toBe(true); }
    expect(w.props.some((p) => p.park)).toBe(false); for (const p of w.parks) expect(buildPark(p, (x, z) => w.terrain.heightAt(x, z), { lite: true }).tris).toBeLessThanOrEqual(860);
    for (const lv of [1, 2]) expect(generateWorld(11, 'marik', { profile: levelProfile(lv, {}) }).parks).toEqual([]); }, 120000);
});
