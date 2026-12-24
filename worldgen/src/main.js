import { Viewer } from './viewer.js';
import { generateWorld } from './world.js';
import { FACTIONS } from './factions.js';

const $ = (id) => document.getElementById(id), fs = $('faction');
for (const f of Object.values(FACTIONS)) { const o = document.createElement('option'); o.value = f.id; o.textContent = f.name; fs.appendChild(o); }
const v = new Viewer($('c')); window.viewer = v;
function gen() { const t = performance.now(); const w = generateWorld(+$('seed').value || 1, fs.value, { river: $('river').value }); window.world = w; const t1 = performance.now(); v.load(w, $('dbgmode').value); v.setTod($('tod').value); v.setQuality($('quality').value); v.genMs = [t1 - t, performance.now() - t1]; }
$('gen').onclick = gen; $('rnd').onclick = () => { $('seed').value = Math.floor(Math.random() * 1e6); gen(); }; // la semilla del usuario es entrada de UI, no generacion
$('cam').onchange = (e) => v.setCamera(e.target.value, true); $('tod').onchange = (e) => v.setTod(e.target.value); $('quality').onchange = (e) => v.setQuality(e.target.value); $('dbgmode').onchange = gen; $('river').onchange = gen;
fs.onchange = gen;
setInterval(() => { const w = v.world; if (!w) return; const p = v.cam.position, d = w.districtAt(p.x, p.z), i = v.r.info;
  $('dbg').textContent = `FPS ${v.fps.toFixed(0)}  ${(1000 / v.fps).toFixed(1)} ms\nllamadas ${i.render.calls}  tris ${(i.render.triangles / 1000).toFixed(0)}k\nedificios ${w.stats.buildings}\ngranjas ${w.stats.farms} campos ${w.stats.fields}  río ${w.stats.river ? 'sí' : 'no'}\ncarreteras ${w.stats.roadEdges} (${w.stats.roadLengthKm} km)\ncam ${p.x.toFixed(0)}, ${p.y.toFixed(0)}, ${p.z.toFixed(0)}\ndistrito ${d >= 0 ? w.districts[d].type : '-'}\nsemilla ${w.seed}  ${w.faction}\ngen ${v.genMs ? v.genMs.map((x) => x.toFixed(0)).join('+') : ''} ms`; }, 250);
gen();
