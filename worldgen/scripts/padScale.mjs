/* Arnes Node (Pulido 53): escala del espaciopuerto frente a una DropShip Leopard, antes/despues, y cruces de calzadas con el pad.
   Uso: node scripts/padScale.mjs [faccion|all] [semillas separadas por comas]   (BASE=/ruta/a/worldgen-antiguo para medir tambien los cruces "antes") */
import { generateWorld, FACTIONS } from '../src/world.js';
import { padMetrics, LEOPARD } from '../src/padLayout.js';
import { padIntrusions, padSite, MARGIN } from '../tests/helpers/padMeasure.js';
const fs = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : Object.keys(FACTIONS), seeds = (process.argv[3] || '11,12,14').split(',').map(Number), BASE = process.env.BASE;
/* diseño anterior (Pulido 24): 156 x 130 m, dos circulos de rr = min(w*.21, d*.4) con centros a +-.24 w */
function legacy(w, d) { const rr = Math.min(w * .21, d * .4), cs = [-1, 1].map((s) => ({ x: s * w * .24, z: -d * .02 })), ext = rr + 1.9 + .2, diag = Math.hypot(LEOPARD.cvLen, LEOPARD.cvWid);
  const objs = [[w * .42, -d * .4, 6], [-w * .4, -d * .4, 5], ...[-w * .12, w * .06, w * .15].map((x) => [x, -d * .4, 1.5]), ...[0, 1, 2].map((q) => [-w * .4 + q * 7.5, d * .36, 3.2]), ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => [i * w * .1, d * .47, .3])];
  let og = 1e9; for (const o of objs) for (const c of cs) og = Math.min(og, Math.hypot(o[0] - c.x, o[1] - c.z) - o[2] - rr);
  return { w, d, circles: 2, diam: 2 * rr, freeDiam: 2 * ext, ringGap: 2 * w * .24 - 2 * rr, edgeGap: w / 2 - w * .24 - ext, objGap: og, marginDiag: rr - diag / 2, marginAxis: rr - LEOPARD.cvLen / 2 }; }
const f1 = (v) => (v === null || v === undefined ? '  - ' : (+v).toFixed(1).padStart(6));
const L0 = legacy(156, 130), L1 = padMetrics(280, 180);
console.log('== Diseño (independiente de la semilla): Leopard CV 70,2 x 53 m, diagonal ' + Math.hypot(70.2, 53).toFixed(1) + ' m (caso peor); Leopard 65,5 x 51,6 m');
console.log('            pad(w x d)  circ  diam  libre  entreAnillos  alValla  aObjetos  margenDiagCV  margenEjeCV  cabeCV');
for (const [n, m] of [['ANTES ', L0], ['DESPUES', L1]]) console.log(`${n.padEnd(11)} ${m.w}x${m.d}`.padEnd(24), String(m.circles).padStart(3), f1(m.diam), f1(m.freeDiam), f1(m.ringGap), '    ', f1(m.edgeGap), f1(m.objGap), '   ', f1(m.marginDiag), '    ', f1(m.marginAxis), '   ', m.marginDiag >= 0 ? 'SI' : 'NO');
for (const [n, [l, a]] of Object.entries({ 'Union (ref.)': [100, 80], 'Overlord (ref.)': [127, 90] })) console.log(`  ref. ${n}: diagonal ${Math.hypot(l, a).toFixed(0)} m -> ${2 * 55 >= Math.hypot(l, a) ? 'cabe' : 'NO cabe'} en el circulo nuevo (solo referencia)`);
console.log('\n== Mundos (margen de cruce ' + MARGIN + ' m, muestreo cada 2 m; enlace=twy_f_pad)');
console.log('faccion:semilla  gen(s)  pad(w x d)  pos(x,z)        cruces[despues]  enlace  agua  fuera  dh  pend  edif   cruces[antes]');
const bases = {}; if (BASE) { const m = await import(BASE + '/src/world.js'), pm = await import(BASE + '/tests/helpers/padMeasure.js').catch(() => null); bases.gen = m.generateWorld; bases.pm = pm; }
let tot = 0, fail = 0;
for (const f of fs) for (const s of seeds) {
  const t0 = performance.now(), w = generateWorld(s, f), dt = (performance.now() - t0) / 1000, r = padIntrusions(w), st = padSite(w), af = w.airfields.find((a) => a.kind === 'fighter'), nx = r.hits.reduce((n, h) => n + h.n, 0); tot++; if (nx || st.water || st.outside || st.buildings) fail++;
  let before = ''; if (BASE) { const wb = bases.gen(s, f); const rb = padIntrusions(wb); before = rb.hits.map((h) => h.kind + ':' + h.n).join(',') || '0'; }
  console.log(`${(f + ':' + s).padEnd(15)} ${dt.toFixed(1).padStart(6)}  ${r.pad.dimensions.width}x${r.pad.dimensions.depth}  (${r.pad.position.x.toFixed(0)},${r.pad.position.z.toFixed(0)})`.padEnd(54), String(nx).padStart(4), '  ', (af && af.linkedToPad ? 'si ' + af.padLink.length + ' m' : 'NO').padEnd(10), st.water, '   ', st.outside, '  ', st.maxDh, ' ', st.maxSlope, ' ', st.buildings, '   ', before);
}
console.log(`\n${tot} mundos, ${fail} con problemas (cruces/agua/fuera/edificios)`);
