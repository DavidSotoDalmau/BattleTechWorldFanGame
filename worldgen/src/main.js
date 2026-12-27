import { Viewer } from './viewer.js';
import { generateWorld } from './world.js';
import { FACTIONS } from './factions.js';
import { detectMobile } from './mobileProfile.js';
import { startPhone } from './mainPhone.js';
import { resolveCitySize } from './citySize.js';
import { Play } from './play/play.js';
import { CROWD_ASSETS } from './crowdAssets.js';
import { CAR_ASSETS, CAR_META, loadCarPack } from './carAssets.js';

/* Perfil movil solo con ?movil=1 (o desde indexphone.html). En pantallas tactiles estrechas solo se ofrece un aviso opcional: nada cambia sin que el usuario lo pida. */
const det = detectMobile({ search: location.search, userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints, width: innerWidth, height: innerHeight, coarse: matchMedia('(pointer:coarse)').matches });
if (det.mobile) startPhone(); else { startDesktop(); if (det.suggest) suggestPhone(); }
function suggestPhone() { const b = document.createElement('div'); b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;background:#10161f;border:1px solid #2a3442;border-radius:10px;padding:10px;font:15px system-ui;color:#dfe6ee;display:flex;gap:10px;align-items:center'; b.innerHTML = '<span style="flex:1">¿Abrir la versión móvil (más ligera, con controles táctiles)?</span>'; const a = document.createElement('a'); a.href = '?movil=1'; a.textContent = 'Abrir'; a.style.cssText = 'color:#e0a33a;font-weight:700;padding:8px'; const x = document.createElement('button'); x.textContent = '✕'; x.style.cssText = 'background:none;border:0;color:#dfe6ee;font-size:18px;padding:8px'; x.onclick = () => b.remove(); b.append(a, x); document.body.appendChild(b); }
function startDesktop() {
const $ = (id) => document.getElementById(id), fs = $('faction');
for (const f of Object.values(FACTIONS)) { const o = document.createElement('option'); o.value = f.id; o.textContent = f.name; fs.appendChild(o); }
/* Pulido 57: tamano de ciudad (#size, ?tam=small|medium|large|metropolis; por defecto Grande) */
const tamQ = /[?&]tam=([^&#]*)/.exec(location.search); $('size').value = resolveCitySize(tamQ ? decodeURIComponent(tamQ[1]) : 'large').id;
/* Pulido 62: enlace desde el planeta (indexplanet.html): ?faccion=<id>&semilla=<n>&tam=<small|medium|large|metropolis>. Sin parametros nada cambia. */
const facQ = /[?&]faccion=([^&#]*)/.exec(location.search); if (facQ && FACTIONS[decodeURIComponent(facQ[1])]) fs.value = decodeURIComponent(facQ[1]);
const semQ = /[?&]semilla=(\d+)/.exec(location.search); if (semQ) $('seed').value = String(Math.min(2147483647, +semQ[1]));
const v = new Viewer($('c')); window.viewer = v;
function gen() { const t = performance.now(); const w = generateWorld(+$('seed').value || 1, fs.value, { river: $('river').value, citySize: $('size').value }); window.world = w; const t1 = performance.now(); v.load(w, $('dbgmode').value); v.setTod($('tod').value); v.setQuality($('quality').value); v.genMs = [t1 - t, performance.now() - t1]; }
/* Pulido 75: modo juego sobre TODO el mapa (jugador, coches con colisiones, VTOL, mech y edificios destruibles; ver src/play/play.js) */
let play = null; const pbtn = $('play');
const person = (f) => (f === 'kurita' || f === 'liao' ? ['ninja', 'kunoichi'][(+$('seed').value || 1) % 2] : ['hiker', 'man-in-t-shirt', 'mechanic', 'business-woman'][(+$('seed').value || 1) % 4]);
function stopPlay() { if (!play) return; play.active = false; play.dispose(); play = null; window.play = null; document.exitPointerLock?.(); pbtn.textContent = '▶ Jugar en este mapa'; v.setCamera('aerial', true); }
async function startPlay() {
  if (play) { stopPlay(); return; } if (!v.world) return; pbtn.disabled = true; pbtn.textContent = 'Preparando…'; await new Promise((r) => setTimeout(r, 30));
  try { v.setCamera('walk', true); v.mode = 'play'; const f = v.world.faction || fs.value; await loadCarPack(); play = new Play(v, { people: CROWD_ASSETS, cars: CAR_ASSETS, carMeta: CAR_META, faction: f, person: person(f), whole: true }); window.play = play; await play.init();
    if (!v._playWrapped) { v._playWrapped = true; const orig = v.step.bind(v); v.step = (dt) => (window.play && window.play.active && !(v.interior && v.interior.active) ? (window.play.resumeFromInterior(), window.play.step(dt)) : orig(dt)); }
    play.active = true; pbtn.textContent = '✕ Salir del modo juego'; $('c').requestPointerLock?.(); } catch (e) { console.error('modo juego', e); play = null; pbtn.textContent = '▶ Jugar en este mapa'; v.setCamera('aerial', true); }
  pbtn.disabled = false;
}
pbtn.onclick = startPlay;
$('gen').onclick = () => { stopPlay(); gen(); }; $('rnd').onclick = () => { stopPlay(); $('seed').value = Math.floor(Math.random() * 1e6); gen(); }; // la semilla del usuario es entrada de UI, no generacion
$('cam').onchange = (e) => { const c = e.target.value; if (c.startsWith('rw:')) { if (!v.toRunway(c.slice(3))) v.setCamera('fly', true); } else v.setCamera(c, true); }; /* Pulido 50: pistas */ $('tod').onchange = (e) => v.setTod(e.target.value); $('quality').onchange = (e) => v.setQuality(e.target.value); $('dbgmode').onchange = gen; $('river').onchange = gen; $('size').onchange = gen;
fs.onchange = () => { stopPlay(); gen(); };
setInterval(() => { const w = v.world; if (!w) return; const p = v.cam.position, d = w.districtAt(p.x, p.z), i = v.r.info;
  $('dbg').textContent = `FPS ${v.fps.toFixed(0)}  ${(1000 / v.fps).toFixed(1)} ms\nllamadas ${i.render.calls}  tris ${(i.render.triangles / 1000).toFixed(0)}k\nciudad ${w.citySize} ${w.size} m\nedificios ${w.stats.buildings}\ngranjas ${w.stats.farms} campos ${w.stats.fields}  río ${w.stats.river ? 'sí' : 'no'}\ncarreteras ${w.stats.roadEdges} (${w.stats.roadLengthKm} km)\ncam ${p.x.toFixed(0)}, ${p.y.toFixed(0)}, ${p.z.toFixed(0)}\ndistrito ${d >= 0 ? w.districts[d].type : '-'}\nsemilla ${w.seed}  ${w.faction}\ngen ${v.genMs ? v.genMs.map((x) => x.toFixed(0)).join('+') : ''} ms`; }, 250);
gen();
/* Pulido 64: ?interior=<id de edificio> entra directamente (opcional; sin el parametro no cambia nada) */
const intQ = /[?&]interior=([^&#]*)/.exec(location.search); if (intQ) { v.setCamera('walk', true); v.enterBuilding(decodeURIComponent(intQ[1])); }
}
