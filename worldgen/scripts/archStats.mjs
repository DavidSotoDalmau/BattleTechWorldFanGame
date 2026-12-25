/* Pulido 59: arnes Node que lista, por facción, los arquetipos culturales/de gobierno/históricos con sus piezas y triángulos (tamaño medio de FOOT).
   Uso: node scripts/archStats.mjs [--json] [--all]   Marca con '*' los que tienen < 25 piezas o < 1500 triángulos. */
import { FACTIONS } from '../src/factions.js';
import { FOOT } from '../src/buildings.js';
import * as geo from '../src/buildingGeo.js';
import { IDENTITY_ARCHETYPES } from '../src/identityGeo.js';

const KINDS = ['historical', 'cultural', 'government'];
export function culturalList() {
  const out = new Map();
  for (const F of Object.values(FACTIONS)) {
    for (const k of KINDS) for (const [a] of (F.families && F.families[k]) || []) if (!out.has(a)) out.set(a, new Set()), out.get(a).add(F.id); else out.get(a).add(F.id);
    for (const L of F.landmarks || []) if (!out.has(L.archetype)) out.set(L.archetype, new Set([F.id])); else out.get(L.archetype).add(F.id);
  }
  for (const a of IDENTITY_ARCHETYPES) if (!out.has(a)) out.set(a, new Set(['davion']));
  return out;
}
export function measureArch(arc, faction, seeds = 6) {
  const F = FACTIONS[faction], f = FOOT[arc] || [20, 30, 20, 30, 12, 20], dims = [[(f[0] + f[1]) / 2, (f[2] + f[3]) / 2, (f[4] + f[5]) / 2]];
  let pcs = 0, tris = 0, n = 0, nan = false;
  for (const [w, d, h] of dims) for (let s = 1; s <= seeds; s++) {
    const b = { archetype: arc, seed: s * 7919 + 13, dimensions: { width: w, depth: d, height: h }, door: { side: 0, drop: 0 }, rotation: 0, position: { x: 0, y: 0, z: 0 } };
    const parts = geo.buildParts(b, F.palette, F); pcs += parts.length + (parts.rawPieces || 0); n++; /* primitivas, contando las fusionadas por mergeRange */
    for (const p of parts) { tris += p.geo.attributes.position.count / 3; for (const v of p.geo.attributes.position.array) if (!Number.isFinite(v)) nan = true; }
  }
  return { arc, faction, pieces: Math.round(pcs / n), tris: Math.round(tris / n), nan };
}
if (process.argv[1] && process.argv[1].endsWith('archStats.mjs')) {
  const rows = []; for (const [a, fs] of culturalList()) { const f = [...fs][0]; try { rows.push({ ...measureArch(a, f), factions: [...fs].join(',') }); } catch (e) { rows.push({ arc: a, faction: f, err: String(e.message).slice(0, 60) }); } }
  rows.sort((x, y) => (x.tris || 0) - (y.tris || 0));
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows)); else for (const r of rows) console.log((r.pieces < 25 || r.tris < 1500 ? '*' : ' '), r.arc.padEnd(24), String(r.pieces).padStart(5), 'pzs', String(r.tris).padStart(6), 'tris', r.factions || '', r.err || '');
}
