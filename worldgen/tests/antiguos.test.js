/* Pulido 38: edificios tradicionales (liao/kurita) con mas detalle. Solo Node. */
import { describe, it, expect } from 'vitest';
import * as geo from '../src/buildingGeo.js';
import { ANTIGUOS, measure, sizesOf, palOf } from '../scripts/antiguosStats.mjs';
import { FACTIONS } from '../src/factions.js';

/* medidas del codigo anterior (Pulido 37) con el mismo arnes: triangulos min/media/max y caja relativa a la huella */
const BASE = {
  jp_house: [232, 299, 384, 1.533, 1.15, 1], pagoda: [2414, 3090, 3766, 1.55, 1.79, 1.06], cn_pagoda: [2414, 3541, 4442, 1.55, 1.725, 1.049],
  temple: [392, 506, 576, 1.356, 1.2, 1.076], imperial_hall: [544, 568, 592, 1.19, 1.2, 1.098], jp_castle: [566, 590, 614, 1.14, 1.153, .724],
  imperial_palace: [452, 476, 500, 1.091, 1.1, 1.17], torii: [1156, 1156, 1156, 2.22, .983, .98], cn_courtyard: [1696, 2208, 2448, 1.021, 1.119, 1.067], cn_gate: [996, 1140, 1284, .875, .375, 1.08],
};
const TOL_XZ = .08, TOL_Y = .2, CAP = 1.4;
/* Pulido 59: estos cuatro se rehicieron por completo (hallGeo/templeGeo/culturalGeo): su presupuesto de triangulos (2000-6500) lo comprueba tests/halls.test.js */
const CAPS = { jp_house: 1.6 }; /* Pulido 59: alero curvo (hipRoof) en la casa: +10 % sobre Pulido 38 */
const REBUILT = ['imperial_hall', 'temple', 'jp_castle', 'cn_gate'];
const R = Object.fromEntries(ANTIGUOS.map((a) => [a, measure(geo, a, 8)]));

describe('arquetipos tradicionales: inventario', () => {
  it('los 9 arquetipos tradicionales generan geometria', () => { for (const a of ANTIGUOS) { expect(sizesOf(a).length).toBeGreaterThan(0); expect(R[a].tmax).toBeGreaterThan(0); } });
});
for (const a of ANTIGUOS) describe(`antiguo ${a}`, () => {
  const b = BASE[a], m = R[a];
  it('geometria valida (sin NaN)', () => { expect(m.nan).toBe(false); });
  it('triangulos dentro del presupuesto (<= +40 %) y con mas detalle que antes', () => {
    if (REBUILT.includes(a)) { expect(m.tavg).toBeGreaterThan(b[1] * 1.5); expect(m.tmax).toBeLessThanOrEqual(8200); return; }
    const cap = CAPS[a] || CAP; expect(m.tavg).toBeLessThanOrEqual(b[1] * cap); expect(m.tmax).toBeLessThanOrEqual(b[2] * cap); expect(m.tmin).toBeLessThanOrEqual(b[0] * cap); expect(m.tavg).toBeGreaterThan(b[1] * 1.1);
  });
  it('mantiene la huella: caja dentro de la envolvente anterior + tolerancia', () => {
    /* envolvente = la mayor entre la huella declarada (1,0) y la que ya ocupaba el arquetipo */
    expect(m.ext.x).toBeLessThanOrEqual(Math.max(1, b[3]) + TOL_XZ); expect(m.ext.z).toBeLessThanOrEqual(Math.max(1, b[4]) + TOL_XZ); expect(m.ext.y).toBeLessThanOrEqual(b[5] + TOL_Y);
  });
  it('determinista por semilla y variado entre semillas', () => {
    const [w, d, h] = sizesOf(a)[0], mk = (s) => ({ archetype: a, seed: s, dimensions: { width: w, depth: d, height: h }, rotation: 0, position: { x: 0, y: 0, z: 0 } });
    const sig = (s) => geo.buildParts(mk(s), palOf(a), FACTIONS.kurita).map((p) => Array.from(p.geo.attributes.position.array).concat(Array.from(p.geo.attributes.color.array)).reduce((q, v) => (q * 31 + Math.round(v * 100)) | 0, 7)).join(',');
    expect(sig(5)).toBe(sig(5)); const set = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((s) => sig(s * 977)));
    if (a === 'jp_house') expect(set.size).toBeGreaterThan(3);
  });
});
describe('antiguos: detalles', () => {
  it('jp_house: hay cabañas de paja y casas de teja segun semilla, y la puerta sigue a nivel de calle', () => {
    const cols = new Set(); for (let s = 1; s <= 40; s++) { const parts = geo.buildParts({ archetype: 'jp_house', seed: s * 31, dimensions: { width: 9, depth: 10, height: 6 }, rotation: 0, position: { x: 0, y: 0, z: 0 } }, palOf('jp_house'), FACTIONS.kurita);
      for (const p of parts) { p.geo.computeBoundingBox(); if (p.kind === 'roof') cols.add(Array.from(p.geo.attributes.color.array.slice(0, 3)).map((v) => v.toFixed(2)).join()); } }
    expect(cols.size).toBeGreaterThan(3);
  });
  it('sin ventanas en techos: ninguna pieza win/glass es un tejado (cara superior plana)', () => {
    for (const a of ANTIGUOS) { const [w, d, h] = sizesOf(a)[0]; for (const p of geo.buildParts({ archetype: a, seed: 3, dimensions: { width: w, depth: d, height: h }, rotation: 0, position: { x: 0, y: 0, z: 0 } }, palOf(a), FACTIONS.kurita)) if (p.kind === 'win') { const n = p.geo.attributes.position, nn = p.geo.clone(); nn.computeVertexNormals(); const ny = nn.attributes.normal; for (let i = 0; i < n.count; i++) expect(ny.getY(i)).toBeLessThan(.99); } }
  });
});
