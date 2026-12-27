// Pulido 83: mide los tirones del montaje de la ciudad incrustada: duracion de cada paso de generateWorldAsync y de host.loadSteps (el peor paso = el peor fotograma).
//   npx vite-node scripts/embedStalls.mjs [tamano=large] [faccion=davion] [semilla=11]
import * as THREE from 'three';
import { installFakeDom, fakeCanvas, makeFakeRenderer } from '../tests/helpers/fakeEnv.js';
installFakeDom({ search: '' });
THREE.PMREMGenerator.prototype.fromScene = () => ({ texture: { dispose() {} } });
const { generateWorldAsync } = await import('../src/world.js');
const { Viewer } = await import('../src/viewer.js');
const { embedConfig } = await import('../src/planet/cityEmbed.js');
const sz = process.argv[2] || 'large', fa = process.argv[3] || 'davion', seed = +(process.argv[4] || 11), FR = makeFakeRenderer(THREE), r = new FR({ canvas: fakeCanvas() });
const rep = (name, a) => { const tot = a.reduce((x, y) => x + y.ms, 0), top = [...a].sort((x, y) => y.ms - x.ms).slice(0, 8); console.log(`${name}: ${a.length} pasos, ${Math.round(tot)} ms total, peor ${Math.round(top[0].ms)} ms`); for (const t of top) console.log('   ', Math.round(t.ms).toString().padStart(5), 'ms', t.what); };
let last = performance.now(), gen = [], cur = '';
const w = await generateWorldAsync(seed, fa, embedConfig(sz), (m, f) => { const n = performance.now(); gen.push({ ms: n - last, what: cur }); cur = m + ' ' + Math.round(f * 100) + '%'; last = n; }, () => new Promise((res) => setTimeout(res, 0)));
gen.push({ ms: performance.now() - last, what: cur }); rep('generateWorldAsync', gen);
const host = new Viewer(fakeCanvas(), null, { renderer: r }); host.setCamera = () => {}; host.mode = 'aerial'; const it = host.loadSteps(w, 'none'), st = []; let t = performance.now(), x;
while (!(x = it.next()).done) { const n = performance.now(); st.push({ ms: n - t, what: x.value[0] + ' ' + Math.round(x.value[1] * 100) + '% #' + (x.value[2] ?? '') }); t = performance.now(); }
st.push({ ms: performance.now() - t, what: 'final' }); rep('host.loadSteps', st);
