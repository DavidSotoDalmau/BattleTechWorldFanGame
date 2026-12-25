/* Arnes Node (Pulido 53): ¿encuentra solar el espaciopuerto grande? 5 facciones x semillas (por defecto 11, 12, 14 y 21..40), sin aerodromo (solo ciudad).
   Uso: node scripts/padSeeds.mjs [desde] [hasta] [faccion|all] [semillas,separadas,por,comas]  -> una linea por mundo y resumen de fallos. */
import { generateWorld, FACTIONS } from '../src/world.js';
import { padIntrusions, padSite } from '../tests/helpers/padMeasure.js';
const a = +process.argv[2] || 21, b = +process.argv[3] || 40, fsel = process.argv[4] && process.argv[4] !== 'all' ? [process.argv[4]] : Object.keys(FACTIONS), seeds = process.argv[5] ? process.argv[5].split(',').map(Number) : [11, 12, 14, ...Array.from({ length: b - a + 1 }, (_, i) => a + i)];
let n = 0, bad = 0; const rows = [];
for (const f of fsel) for (const s of seeds) {
  const w = generateWorld(s, f, { airfield: false }), r = padIntrusions(w), st = padSite(w), nx = r.hits.reduce((q, h) => q + h.n, 0), ok = !!r.pad && !nx && !st.water && !st.outside && !st.buildings && !st.nan && st.maxSlope < .15 && st.maxDh < .5; n++; if (!ok) bad++;
  console.log(`${f}:${s} pad=${r.pad ? r.pad.dimensions.width + 'x' + r.pad.dimensions.depth + '@' + r.pad.position.x.toFixed(0) + ',' + r.pad.position.z.toFixed(0) : 'SIN PAD'} cruces=${nx} agua=${st && st.water} fuera=${st && st.outside} edif=${st && st.buildings} dh=${st && st.maxDh} pend=${st && st.maxSlope} ${ok ? 'OK' : 'FALLA ' + JSON.stringify(r.hits)}`);
}
console.log(`RESUMEN ${n} mundos, ${bad} con problemas`);
