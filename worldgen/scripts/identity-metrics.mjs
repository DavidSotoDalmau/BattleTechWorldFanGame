/* Arnes Node de auditoria de identidad: cuenta edificios por arquetipo/distrito, calles anchas, plazas y recintos por facción y semilla.
   Uso: node scripts/identity-metrics.mjs [salida.json] [semillas separadas por coma] */
import { writeFileSync } from 'node:fs';
import { generateWorld, FACTIONS } from '../src/world.js';
const out = process.argv[2], seeds = (process.argv[3] || '11,12').split(',').map(Number);
const PLAZAS = new Set(['civic_plaza', 'ceremonial_square', 'garden', 'monument_plaza']);
const ENCL = new Set(['shrine_compound', 'norman_castle', 'jp_castle', 'imperial_palace', 'mountain_fortress', 'cn_courtyard', 'temple']);
const res = {};
for (const seed of seeds) for (const f of Object.keys(FACTIONS)) {
  const t0 = Date.now(), w = generateWorld(seed, f), ms = Date.now() - t0, byA = {}, byD = {};
  for (const b of w.buildings) { byA[b.archetype] = (byA[b.archetype] || 0) + 1; const d = b.district || '?'; (byD[d] = byD[d] || {})[b.archetype] = ((byD[d] || {})[b.archetype] || 0) + 1; }
  let wide = 0, cer = 0, ind = 0, avenue = 0, total = 0, rad = 0; const E = w.roads.edges;
  for (const e of E) { total += e.length; if (e.width >= 20) wide += e.length; if (e.width >= 24) cer += e.length; if (e.type === 'industrial' && e.width >= 20) ind += e.length; if (e.kind === 'avenue' || e.kind === 'axis') avenue += e.length; }
  const lmk = {}; for (const l of w.landmarks) lmk[l.archetype] = (lmk[l.archetype] || 0) + 1;
  const n = w.buildings.length, tri = (k) => +(100 * (byA[k] || 0) / n).toFixed(1);
  res[f + ':' + seed] = { ms, buildings: n, roadKm: +(total / 1000).toFixed(2), wideKm: +(wide / 1000).toFixed(2), ceremonialKm: +(cer / 1000).toFixed(2), industrialWideKm: +(ind / 1000).toFixed(2), axisKm: +(avenue / 1000).toFixed(2),
    plazas: w.buildings.filter((b) => PLAZAS.has(b.archetype)).length, enclosures: w.buildings.filter((b) => ENCL.has(b.archetype)).length, landmarks: lmk, byArchetype: byA, byDistrict: byD };
}
if (out) writeFileSync(out, JSON.stringify(res, null, 1));
for (const [k, v] of Object.entries(res)) console.log(k, v.ms + 'ms', 'bld', v.buildings, 'km', v.roadKm, 'wide', v.wideKm, 'cer', v.ceremonialKm, 'axis', v.axisKm, 'plazas', v.plazas, 'encl', v.enclosures);
