/* Arnes Node (Pulido 50): aerodromos por faccion x semilla. Uso: node scripts/airfieldMetrics.mjs [faccion] [segundosTrafico] */
import { generateWorld, FACTIONS } from '../src/world.js';
import { measureAirfield } from '../tests/helpers/airfieldMeasure.js';
import { measure } from './driveMetrics.mjs';
const fs = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : Object.keys(FACTIONS), secs = +process.argv[3] || 0;
for (const f of fs) for (const s of [11, 12, 14]) {
  const t0 = performance.now(); const w0 = generateWorld(s, f, { airfield: false }); const t1 = performance.now(); const w = generateWorld(s, f); const t2 = performance.now();
  const T = w.terrain, ext = T.exts.reduce((n, e) => n + (e.w - 1) * (e.h - 1) * 2, 0);
  console.log(`## ${f}:${s} gen sin aerodromo ${((t1 - t0) / 1000).toFixed(2)} s, con ${((t2 - t1) / 1000).toFixed(2)} s; triangulos de terreno periferia ${ext}; stats`, JSON.stringify(w.airfieldStats));
  for (const m of measureAirfield(w)) console.log(JSON.stringify(m));
  if (secs) { const r = measure(f, s, secs); console.log('trafico', r.movPct + '% en marcha, solapes', r.overlap, 'cars', r.cars); }
}
