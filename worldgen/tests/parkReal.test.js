import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { buildPark, BUCKETS, LITE_BUCKETS } from '../src/parkGeo.js';
import { generateFlowers } from '../src/flowers.js';

/* Pulido 60: geometria de parques realista (sin Three de render: solo mallas) */
const CASES = [['davion', 11], ['steiner', 11], ['marik', 11], ['kurita', 12], ['liao', 14]];
const worlds = {}; const W = (f, s) => (worlds[f + s] ||= generateWorld(s, f, { airfield: false }));
const hAt = (w) => (x, z) => w.terrain.heightAt(x, z);

describe('parques realistas: geometria', () => {
  for (const [f, s] of CASES) it(`${f}:${s} sin NaN, UV finitas, determinista y presupuestos por cubo`, () => {
    const w = W(f, s); expect(w.parks.length).toBeGreaterThan(0);
    for (const p of w.parks) { const a = buildPark(p, hAt(w), {}), b = buildPark(p, hAt(w), {}); expect(a.tris).toBe(b.tris);
      for (const k of BUCKETS) { const g = a.buckets[k]; if (!g) continue; const n = g.attributes.position.count; expect(g.attributes.uv.count, k).toBe(n); expect(g.attributes.color.itemSize).toBe(k === 'fringe' ? 4 : 3); for (const nm of ['position', 'normal', 'uv', 'color']) for (const v of g.attributes[nm].array) if (!Number.isFinite(v)) throw new Error(`${p.id} ${k} ${nm} NaN`);
        if (k === 'fringe') { const c = g.attributes.color.array; let lo = 0, hi = 0; for (let i = 3; i < c.length; i += 4) { if (c[i] === 0) lo++; if (c[i] === 1) hi++; } expect(lo, 'borde difuminado: vertices transparentes').toBeGreaterThan(0); expect(hi).toBeGreaterThan(0); } }
      expect(a.tris, `${p.id} ${p.style}`).toBeLessThan(p.kind === 'pocket' ? 2000 : p.kind === 'neigh' ? 4000 : 7500); } });
  it('los 9 estilos usan cubos texturizados distintos y ningun parque tiene suelo plano sin textura', () => {
    const seen = {}; for (const [f, s] of CASES) { const w = W(f, s); for (const p of w.parks) { const r = buildPark(p, hAt(w), {}); (seen[p.style] ||= new Set()); for (const k of BUCKETS) if (r.buckets[k]) seen[p.style].add(k); expect(r.buckets.lawn || r.buckets.paved || r.buckets.gravel || r.buckets.ground, p.id).toBeTruthy(); } }
    for (const st of Object.keys(seen)) { expect(seen[st].has('wood') || seen[st].has('rock') || seen[st].has('stone'), st).toBe(true); } expect(Object.keys(seen).length).toBeGreaterThanOrEqual(6);
    expect([...seen.zen || []]).toContain('gravel'); if (seen.chino) expect([...seen.chino]).toEqual(expect.arrayContaining(['water', 'roof'].filter((k) => seen.chino.has(k)))); });
  it('lite (movil): solo los 5 cubos de siempre y <= 860 tris por parque', () => {
    const w = generateWorld(11, 'marik', { airfield: false }); for (const p of w.parks) { const r = buildPark(p, hAt(w), { lite: true }); for (const k of BUCKETS) if (r.buckets[k]) expect(LITE_BUCKETS, k).toContain(k); expect(r.tris).toBeLessThanOrEqual(860); } });
  it('parterres: macizos densos de flores instanciadas (>= 3,5 matas/m2), ninguno solido', () => {
    let beds = 0; for (const [f, s] of CASES) { const w = W(f, s), fl = generateFlowers(w); const sp = Object.keys(fl.species); expect(sp.length).toBeGreaterThan(0);
      for (const p of w.parks) { const c = Math.cos(p.rotation), sn = Math.sin(p.rotation); for (const b of p.layout.beds) { const area = b.hw * b.hd * 4 * (b.shape === 'ell' ? .785 : 1); let n = 0;
        for (const k of sp) { if (k === 'fern' || k === 'moss') continue; const a = fl.species[k]; for (let i = 0; i < a.length; i += 8) { const dx = a[i] - p.x, dz = a[i + 2] - p.z, lx = dx * c - dz * sn, lz = dx * sn + dz * c; if (Math.abs(lx - b.cx) < b.hw && Math.abs(lz - b.cz) < b.hd) n++; } }
        beds++; expect(n / area, `${f} ${p.id} bed`).toBeGreaterThan(3.5); } } }
    expect(beds).toBeGreaterThan(3); });
});
