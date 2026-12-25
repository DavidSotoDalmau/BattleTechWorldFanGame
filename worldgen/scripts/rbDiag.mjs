/* Diagnostico (Pulido 51): causas por las que un nudo de grado >= 5 (o cruce multicarril) no es rotonda. Uso: node scripts/rbDiag.mjs [semillas=11,12,14] */
import { generateWorld, FACTIONS } from '../src/world.js';
import { crossings } from './roundaboutMetrics.mjs';
const seeds = (process.argv[2] || '11,12,14').split(',').map(Number); const tot = {};
for (const f of Object.keys(FACTIONS)) for (const s of seeds) { const t0 = Date.now(), w = generateWorld(s, f), ms = Date.now() - t0, c = crossings(w); const g5 = c.rep.filter((r) => r.deg >= 5), cs = {}, c5 = {};
  for (const r of c.rep) cs[r.result] = (cs[r.result] || 0) + 1; for (const r of g5) { c5[r.result] = (c5[r.result] || 0) + 1; tot[r.result] = (tot[r.result] || 0) + 1; }
  const deg5 = g5.length;
  console.log(JSON.stringify({ f, s, ms, rb: w.roundabouts.length, deg5, g5: g5.length, g5ok: c5.ok || 0, g5causes: c5, all: cs })); }
console.log('TOTAL grado>=5', JSON.stringify(tot));
