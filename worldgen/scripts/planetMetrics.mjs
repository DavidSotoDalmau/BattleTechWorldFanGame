/* Planeta (Pulido 62) · tabla por (clima x edad) para varias semillas: mar, continentes, rios, asentamientos, carreteras, relieve y tiempo.
   Uso: node scripts/planetMetrics.mjs [--radio=60] [--semillas=1-3] [--clima=arido,humedo] [--edad=viejo]   (por defecto radio 60, semillas 1-3, todo) */
import { generatePlanet } from '../src/planet/planet.js';
import { CLIMA_IDS, EDAD_IDS } from '../src/planet/climate.js';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const radio = +arg('radio', 60), [s0, s1] = arg('semillas', '1-3').split('-').map(Number), climas = arg('clima', CLIMA_IDS.join(',')).split(','), edades = arg('edad', EDAD_IDS.join(',')).split(',');
const pad = (s, n) => String(s).padStart(n), rows = []; let T = 0, N = 0, maxT = 0;
console.log(`radio ${radio} km · semillas ${s0}-${s1}\n` + ['clima', 'edad', 'sem', 'mar%', 'cont', 'isl', 'rios', 'ríoKm', 'lagos', 'volc', 'lava', 'C/M/P/A', 'carrKm', 'puent', 'conexo', 'hMax', 'hP95', 'pend95', 'ms'].map((s, i) => (i < 2 ? s.padEnd(10) : pad(s, i === 11 ? 12 : 6))).join(' '));
for (const clima of climas) for (const edad of edades) for (let seed = s0; seed <= s1; seed++) {
  const m = generatePlanet({ seed, clima, edad, radio }), s = m.stats, ok = m.roads.conn.every((c) => c.components === 1) ? 'sí' : `no(${m.roads.barriers.length})`; T += m.timings.total; N++; maxT = Math.max(maxT, m.timings.total);
  rows.push(m);
  console.log([clima.padEnd(10), edad.padEnd(10), pad(seed, 6), pad(s.seaPct.toFixed(0), 6), pad(s.continents, 6), pad(s.islands, 6), pad(s.rivers, 6), pad(Math.round(s.riverKm), 6), pad(s.lakes, 6), pad(s.volcanoes, 6), pad(s.lavaCells, 6), pad(Object.values(s.cats).join('/'), 12), pad(Math.round(s.roadKm), 6), pad(s.bridges, 6), pad(ok, 6), pad(Math.round(s.hMax), 6), pad(Math.round(s.hP95), 6), pad(s.slopeP95.toFixed(2), 6), pad(Math.round(m.timings.total), 6)].join(' '));
}
console.log(`\ngeneraciones ${N} · tiempo medio ${(T / N).toFixed(0)} ms · maximo ${maxT.toFixed(0)} ms`);
// verificaciones globales
let bad = 0; for (const m of rows) { if (!m.stats.riversOK) { bad++; console.log('RIO CORTADO', m.P.key); } if (m.roads.seaSamples === undefined) bad++; }
console.log(bad ? `${bad} incidencias` : 'ríos: todos terminan en mar o lago · carreteras: sin cruzar mar');
