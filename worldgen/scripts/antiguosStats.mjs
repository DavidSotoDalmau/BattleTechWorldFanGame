/* Pulido 38: arnes Node de costes y cajas de los arquetipos tradicionales (liao/kurita).
   Uso: node scripts/antiguosStats.mjs [ruta/a/buildingGeo.js] [--json]
   Cuenta triangulos por arquetipo (min/media/max sobre 3 tamaños × 16 semillas) y la caja envolvente relativa a la huella. */
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { FACTIONS } from '../src/factions.js';
import { FOOT } from '../src/buildings.js';

/* Pulido 56: `imperial_palace` sale del inventario: ahora es el complejo palacial de palaceCompound.js (ver tests/palace.test.js) */
export const ANTIGUOS = ['jp_house', 'pagoda', 'cn_pagoda', 'temple', 'imperial_hall', 'jp_castle', 'torii', 'cn_courtyard', 'cn_gate'];
/* huellas de los hitos (buildings.js: w = radio*1.2, d = radio, h segun tabla) */
const LM = { jp_castle: [[40.8, 34, 42]], temple: [[36, 30, 16]], torii: [[7.2, 6, 12]] };
export function sizesOf(arc) {
  const f = FOOT[arc], out = [];
  if (f) for (const k of [0, .5, 1]) out.push([f[0] + (f[1] - f[0]) * k, f[2] + (f[3] - f[2]) * k, f[4] + (f[5] - f[4]) * k]);
  if (LM[arc]) out.push(...LM[arc]);
  return out;
}
export const palOf = (arc) => (['jp_house', 'pagoda', 'temple', 'jp_castle', 'torii'].includes(arc) ? FACTIONS.kurita : FACTIONS.liao).palette;
export function measure(mod, arc, seeds = 16) {
  let tmin = 1e9, tmax = 0, tsum = 0, n = 0, nan = false, ext = { x: 0, z: 0, y: 0 }, bad = [];
  for (const [w, d, h] of sizesOf(arc)) for (let s = 1; s <= seeds; s++) for (const door of [undefined, { side: 1, drop: .6 }]) {
    const b = { archetype: arc, seed: s * 7919 + 13, dimensions: { width: w, depth: d, height: h }, door, rotation: 0, position: { x: 0, y: 0, z: 0 } };
    const parts = mod.buildParts(b, palOf(arc), FACTIONS.kurita); let tr = 0;
    for (const p of parts) { const a = p.geo.attributes.position, c = a.count; tr += c / 3; for (let i = 0; i < a.array.length; i++) if (!Number.isFinite(a.array[i])) nan = true; p.geo.computeBoundingBox(); const bb = p.geo.boundingBox;
      ext.x = Math.max(ext.x, Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x)) * 2 / w); ext.z = Math.max(ext.z, Math.max(Math.abs(bb.min.z), Math.abs(bb.max.z)) * 2 / d); ext.y = Math.max(ext.y, bb.max.y / h); }
    tmin = Math.min(tmin, tr); tmax = Math.max(tmax, tr); tsum += tr; n++; }
  return { arc, tmin, tavg: Math.round(tsum / n), tmax, nan, ext: { x: +ext.x.toFixed(3), z: +ext.z.toFixed(3), y: +ext.y.toFixed(3) } };
}
if (process.argv[1] && process.argv[1].endsWith('antiguosStats.mjs')) {
  const file = process.argv.find((a, i) => i > 1 && !a.startsWith('--')) || '../src/buildingGeo.js';
  const mod = await import(file.startsWith('.') ? file : pathToFileURL(path.resolve(file)).href);
  const rows = ANTIGUOS.map((a) => measure(mod, a));
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows)); else for (const r of rows) console.log(r.arc.padEnd(16), 'tri min/avg/max', r.tmin, r.tavg, r.tmax, 'bbox rel', JSON.stringify(r.ext), r.nan ? 'NaN!' : '');
}
