// Pulido 63: tiempos de generacion de la ciudad incrustada por tamano y faccion + presupuesto de triangulos del montaje (Viewer incrustado).
//   npx vite-node scripts/landingMetrics.mjs [tamano|all] [faccion|all] [semilla=11]     (sin GPU: renderer y PMREM falsos)
import * as THREE from 'three';
import { installFakeDom, fakeCanvas, makeFakeRenderer } from '../tests/helpers/fakeEnv.js';
installFakeDom({ search: '' });
THREE.PMREMGenerator.prototype.fromScene = () => ({ texture: { dispose() {} } });
const { generateWorld, FACTIONS } = await import('../src/world.js');
const { Viewer } = await import('../src/viewer.js');
const { embedConfig } = await import('../src/planet/cityEmbed.js');
const { cityRefHeight, padTarget, landingPlan, cityEmbedFrame } = await import('../src/planet/landing.js');
const { generatePlanet } = await import('../src/planet/planet.js');
const sizes = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['medium', 'large', 'metropolis'];
const facs = process.argv[3] && process.argv[3] !== 'all' ? [process.argv[3]] : Object.keys(FACTIONS);
const seed = +(process.argv[4] || 11), FR = makeFakeRenderer(THREE), r = new FR({ canvas: fakeCanvas() });
const planet = generatePlanet({ radio: 40, seed: 3, clima: 'templado', edad: 'normal' }), city = planet.settle.list.find((s) => s.cat <= 1);
const tris = (root, onlyVisible) => { let t = 0, d = 0; root.traverse((o) => { if (!o.isMesh) return; if (onlyVisible) { for (let p = o; p; p = p.parent) if (!p.visible) return; } const g = o.geometry, n = o.isInstancedMesh ? o.count : 1; t += (g.index ? g.index.count : g.attributes.position.count) / 3 * n; d++; }); return [Math.round(t), d]; };
console.log('tamano     faccion  gen(ms)  build(ms)  tris total   tris cerca  draws cerca  padOK  anillo/pad(m)  plan(ms)');
for (const sz of sizes) for (const fa of facs) {
  const t0 = performance.now(); let w; try { w = generateWorld(seed, fa, embedConfig(sz)); } catch (e) { console.log(sz, fa, 'ERROR', e.message); continue; } const gen = Math.round(performance.now() - t0);
  const t1 = performance.now(), host = new Viewer(fakeCanvas(), null, { renderer: r }); host.setCamera = () => {}; host.mode = 'aerial'; host.load(w, 'none'); const build = Math.round(performance.now() - t1);
  host.cam.position.set(w.core.x, 60, w.core.z); for (const c of host.chunks || []) { const far = Math.hypot(c.x - w.core.x, c.z - w.core.z) > 560; for (const m of c.lod0) m.visible = !far; for (const m of c.lod1) m.visible = far; }
  const [all] = tris(host.worldGroup, false), [near, draws] = tris(host.worldGroup, true), pad = padTarget(w, 1);
  let pl = '-', t2 = performance.now(); if (pad) { const f = Object.assign(cityEmbedFrame(planet, city, { size: sz }), { hRef: cityRefHeight(w.terrain) }), plan = landingPlan(planet, city, pad, { frame: f }); pl = Math.round(performance.now() - t2) + ' (vv ' + plan.touchdown.vv.toFixed(2) + ')'; }
  console.log(sz.padEnd(10), fa.padEnd(8), String(gen).padStart(7), String(build).padStart(9), String(all).padStart(12), String(near).padStart(11), String(draws).padStart(11), pad ? ' si ' : ' NO ', pad ? ' ' + pad.r + ' / ' + pad.circles.length + ' circ' : '', pl);
}
