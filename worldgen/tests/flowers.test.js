import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { generateWorld, FACTIONS } from '../src/world.js';
import { generateFlowers, courtyardStyle, buildSpeciesGeometry, SPECIES, STRIDE } from '../src/flowers.js';
import { buildParts } from '../src/buildingGeo.js';

const sum = (f) => SPECIES.map((s) => { let h = 0; const a = f.species[s]; for (let i = 0; i < a.length; i += 3) h = (h * 31 + Math.round(a[i] * 10) + Math.round(a[i + 2] * 7)) | 0; return s + ':' + a.length / STRIDE + ':' + h; }).join('|');
const inObb = (b, x, z, m = 0) => { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = x - b.position.x, dz = z - b.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < b.dimensions.width / 2 + m && Math.abs(lz) < b.dimensions.depth / 2 + m; };

describe('flores: planificacion determinista', () => {
  it('misma semilla => mismas flores', () => { const w = generateWorld(11, 'davion'); expect(sum(generateFlowers(w))).toBe(sum(generateFlowers(generateWorld(11, 'davion')))); });
  for (const id of Object.keys(FACTIONS)) it('facción ' + id + ': datos validos, fuera de calzada y de edificios (parques)', () => {
    const w = generateWorld(11, id), f = generateFlowers(w); expect(f.total).toBeGreaterThan(500);
    const inner = w.buildings.filter((b) => b.archetype === 'garden' || b.archetype === 'cn_courtyard'); let bad = 0, n = 0;
    for (const s of SPECIES) { const a = f.species[s]; expect(a.length % STRIDE).toBe(0);
      for (let i = 0; i < a.length; i += STRIDE) { const x = a[i], y = a[i + 1], z = a[i + 2]; expect(Number.isFinite(x + y + z + a[i + 4])).toBe(true); expect(a[i + 5]).toBeGreaterThanOrEqual(0); expect(a[i + 5]).toBeLessThan(4);
        if (inner.some((b) => inObb(b, x, z, 1))) continue; n++; if (w.roadMask.at(x, z) !== 0 || w.buildings.some((b) => inObb(b, x, z, 0))) bad++; } }
    expect(n).toBeGreaterThan(300); expect(bad).toBe(0);
  });
  it('liao: patios zen con bambu/musgo/helechos/arces/cerezos y sin flores en la grava', () => {
    const w = generateWorld(11, 'liao'), f = generateFlowers(w); for (const s of ['moss', 'fern', 'bamboo', 'maple', 'cherry']) expect(f.species[s].length).toBeGreaterThan(0);
    const zen = w.buildings.filter((b) => b.archetype === 'cn_courtyard' && courtyardStyle(b) === 'zen'); expect(zen.length).toBeGreaterThan(5);
    const FLOWER = ['daisy', 'tulip', 'poppy', 'lavender', 'rose', 'cosmos', 'azalea', 'iris', 'lily', 'hydrangea'];
    for (const b of zen.slice(0, 12)) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), W = b.dimensions.width, D = b.dimensions.depth, tw = Math.max(2.2, W * .15), zfN = -D / 2 + .6 + D * .26, zg = D / 2 - 1.8, cw = W - 2 * (.6 + tw) - 1.6, c0 = (zfN + 1.4 + zg - .6) / 2, cl = zg - .6 - zfN - 1.4;
      for (const sp of SPECIES) { const a = f.species[sp]; for (let i = 0; i < a.length; i += STRIDE) { const dx = a[i] - b.position.x, dz = a[i + 2] - b.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) > W / 2 || Math.abs(lz) > D / 2) continue;
        if (FLOWER.includes(sp)) throw new Error('flor vistosa ' + sp + ' en patio zen');
        expect(Math.abs(lx) < cw * .36 && Math.abs(lz - c0) < cl * .33 && sp !== 'cherry' && sp !== 'bamboo' && sp !== 'maple').toBe(false); } } }
  });
  it('courtyardStyle coincide con el estilo dibujado por buildingGeo', () => {
    const F = FACTIONS.liao, w = generateWorld(11, 'liao'), cols = { zen: new THREE.Color('#e4e0d4'), garden: new THREE.Color('#5f9a4a') }; const seen = new Set();
    for (const b of w.buildings.filter((q) => q.archetype === 'cn_courtyard').slice(0, 60)) { const parts = buildParts(b, F.palette, F); const has = (c) => parts.some((p) => { const a = p.geo.attributes.color; return Math.abs(a.getX(0) - c.r) < 1e-4 && Math.abs(a.getY(0) - c.g) < 1e-4 && Math.abs(a.getZ(0) - c.b) < 1e-4; });
      const real = has(cols.zen) ? 'zen' : has(cols.garden) ? 'garden' : 'tatami'; seen.add(real); expect(courtyardStyle(b)).toBe(real); }
    expect(seen.size).toBe(3);
  });
});

describe('flores: geometria', () => {
  for (const s of SPECIES) it('especie ' + s + ': presupuesto de triangulos y atributos', () => {
    for (const lod of [0, 1]) { const g = buildSpeciesGeometry(s, lod), t = g.userData.tris; expect(t).toBeGreaterThan(5); expect(t).toBeLessThan(lod ? 160 : 600); for (const k of ['position', 'normal', 'uv', 'color', 'aFx']) expect(g.attributes[k].count).toBe(g.attributes.position.count);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { expect(uv.getX(i)).toBeGreaterThanOrEqual(0); expect(uv.getX(i)).toBeLessThanOrEqual(.25); expect(uv.getY(i)).toBeGreaterThanOrEqual(0); expect(uv.getY(i)).toBeLessThanOrEqual(1); } }
  });
});
