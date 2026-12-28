/* Ciudad anfitriona del juego antiguo (Pulido 74): iframe de BattleTech. Recibe del juego las marcas (lugares, trabajos, encargos),
   las coloca con planSites sobre la ciudad generada y devuelve lo que hace el jugador (activar, entrar, salir). Ver src/cityProtocol.js. */
import * as THREE from 'three';
import { Viewer } from './viewer.js';
import { generateWorld } from './world.js';
import { FACTIONS } from './factions.js';
import { planSites } from './sites.js';
import { parseIn, requestOf, interiorAnchor } from './cityProtocol.js';
import { CITY_PEOPLE, CITY_CARS, CITY_PLAY_PEOPLE, CITY_CAR_META } from './cityAssets.js';
import { Play } from './play/play.js';
import { levelProfile } from './mobileProfile.js';
import { cityTouch } from './cityTouch.js';
import { CROWD_ASSETS } from './crowdAssets.js';
import { CAR_ASSETS } from './carAssets.js';
/* Pulido 79: gente y coches con modelo GLB tambien dentro del juego (objetos mutables que el visor lee al cargar el mundo) */
const MOB = /Android|iPhone|iPad|Mobile/i.test((typeof navigator !== 'undefined' && navigator.userAgent) || ''); /* Pulido 80: en el movil se usa el perfil movil (sin GLB, sin interiores) y controles tactiles */
let play = null;
if (!MOB) { Object.assign(CROWD_ASSETS, CITY_PEOPLE); Object.assign(CAR_ASSETS, CITY_CARS); }

const $ = (id) => document.getElementById(id), post = (m) => { try { parent.postMessage(Object.assign({ bt: m.bt, src: 'btcity' }, m), '*'); } catch (e) { /* sin madre */ } };
const PROF = MOB ? levelProfile(1) : null, v = new Viewer($('c'), PROF); window.viewer = v; v.noCrowd = MOB; if (MOB) { v.P = PROF; cityTouch(v); }
const KC = { poi: '#2fd36a', lm: '#c9a227', job: '#2f6fe0', enc: '#ffd23f', esite: '#ff7a3c', jobsite: '#2f6fe0' }, KI = { job: '📄', enc: '!', esite: '🎯', jobsite: '🎯' };
let world = null, marks = null, sites = [], objs = [], paused = false, near = null, wasIn = false, anchorObj = null, nameOf = new Map(), openOf = new Map();
const prompt = document.createElement('div'); prompt.style.cssText = 'position:fixed;left:0;right:0;bottom:64px;text-align:center;font:600 17px system-ui,sans-serif;color:#fff;text-shadow:0 0 5px #000,0 0 10px #000;pointer-events:none'; document.body.appendChild(prompt);
const leave = document.createElement('button'); leave.textContent = '✕ Volver al juego'; leave.style.cssText = 'position:fixed;top:10px;right:10px;background:#151c26cc;color:#dfe6ee;border:1px solid #2f3b4c;border-radius:6px;padding:6px 10px;font:inherit;cursor:pointer;z-index:5'; leave.onclick = () => { document.exitPointerLock?.(); post({ bt: 'leave' }); }; document.body.appendChild(leave);
const hint = document.createElement('div'); hint.style.cssText = 'position:fixed;left:10px;bottom:10px;font:12px system-ui,sans-serif;color:#cfd8e3;text-shadow:0 0 4px #000;pointer-events:none'; hint.textContent = MOB ? 'WASD mover · ratón mirar (clic) · Mayús correr · E interactuar/entrar · F salir del edificio' : 'WASD mover · ratón mirar · Mayús correr · Espacio saltar · E interactuar/entrar/subir · mantén E sobre un coche aparcado para puentearlo · clic disparar · 1-5 armas · R recargar · F salir del edificio'; document.body.appendChild(hint);

function icon(kind, ic, open) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), col = open === false ? '#e5383b' : KC[kind] || '#fff';
  g.fillStyle = col; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = kind === 'enc' ? '#222' : '#fff'; g.stroke();
  g.fillStyle = kind === 'enc' ? '#222' : '#fff'; g.font = (kind === 'enc' ? '900 84px' : '60px') + ' system-ui,"Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ic || KI[kind] || '★', 64, 70);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function clearMarks() { for (const o of objs) { v.scene.remove(o.sp); v.scene.remove(o.ring); if (o.guy) v.scene.remove(o.guy); o.sp.material.map.dispose(); o.sp.material.dispose(); o.ring.geometry.dispose(); o.ring.material.dispose(); } objs = []; }
function labelOf(s) { return nameOf.get(s.kind + ':' + s.id) || s.venueName || s.id; }
function buildMarks() {
  clearMarks();
  for (const s of sites) {
    const client = s.kind === 'job' || s.kind === 'enc', open = openOf.get(s.kind + ':' + s.id) !== false, ic = (marks.poi.concat(marks.lm).find((q) => q.id === s.id && (s.kind === 'poi' || s.kind === 'lm')) || {}).ic;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: icon(s.kind, ic, s.kind === 'poi' || s.kind === 'lm' ? open : true), transparent: true, depthTest: false, fog: false })); const h = client ? 3.6 : 6.2; sp.scale.set(client ? 2.6 : 3.2, client ? 2.6 : 3.2, 1); sp.position.set(s.x, s.y + h, s.z); sp.renderOrder = 9; v.scene.add(sp);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.0, 32), new THREE.MeshBasicMaterial({ color: open ? KC[s.kind] : '#e5383b', transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(s.x, s.y + .15, s.z); v.scene.add(ring);
    const o = { s, sp, ring, open }; if (client) { const g = new THREE.Mesh(new THREE.CapsuleGeometry(.28, 1.0, 4, 8), new THREE.MeshStandardMaterial({ color: s.kind === 'enc' ? '#8a6a1c' : '#1f4f9a', roughness: .8 })); g.position.set(s.x, s.y + .9, s.z); v.scene.add(g); o.guy = g; } objs.push(o);
  }
}
function applyMarks(m, fresh) {
  marks = m; nameOf = new Map(); openOf = new Map();
  for (const q of m.poi) { nameOf.set('poi:' + q.id, q.name); openOf.set('poi:' + q.id, q.open); } for (const q of m.lm) { nameOf.set('lm:' + q.id, q.name); openOf.set('lm:' + q.id, q.open); }
  for (const q of m.jobs) nameOf.set('job:' + q.id, q.name); for (const q of m.encs) nameOf.set('enc:' + q.id, q.name); for (const q of m.esites) nameOf.set('esite:' + q.id, q.name);
  const ids = (k, a) => new Set(a.map((q) => k + ':' + q.id)), want = new Set([...ids('poi', m.poi), ...ids('lm', m.lm), ...ids('job', m.jobs), ...ids('enc', m.encs), ...ids('esite', m.esites)]);
  const keep = fresh ? [] : sites.filter((s) => want.has(s.kind + ':' + s.id) || s.kind === 'jobsite');
  const r = planSites(world, requestOf(m), { keep }); sites = r.all; buildMarks(); post({ bt: 'loaded', n: sites.length, missing: r.stats.missing });
}
async function init(d) {
  const f = FACTIONS[d.faction] ? d.faction : 'davion'; $('st').style.display = 'grid'; $('st').textContent = 'Generando ciudad…'; await new Promise((r) => setTimeout(r, 30));
  try {
    world = generateWorld(d.seed, f, MOB ? { citySize: 'small', airfield: false, sea: false, river: 'auto', profile: PROF } : { citySize: d.size, airfield: d.size === 'large', sea: false, river: 'auto' }); window.world = world;
    v.load(world, 'none'); if (v.interior) v.interior.onSleep = (q) => { post({ bt: 'slept', kind: String(q.kind), name: String(q.name || ''), price: Math.max(0, +q.price || 0), to: String(q.to) }); }; v.setTod(d.tod); v.setQuality(MOB ? 'low' : 'high'); v.setCamera('walk', true); wrap(); applyMarks(d.marks, true); if (!MOB) await startPlay(d, f); $('st').style.display = 'none'; $('c').requestPointerLock?.();
  } catch (e) { post({ bt: 'error', msg: String(e && e.message || e) }); $('st').textContent = 'Error: ' + (e && e.message); }
}
/* Pulido 89: modo jugable dentro del juego (conducir cualquier coche aparcado con una tirada de habilidad, VTOL en el espaciopuerto y los aerodromos, mech, armas) */
const JP = ['ninja', 'kunoichi'], pickPerson = (f, seed) => (f === 'kurita' || f === 'liao' ? JP[seed % 2] : ['hiker', 'man-in-t-shirt', 'mechanic', 'business-woman'][seed % 4]);
async function startPlay(d, f) {
  try {
    $('st').textContent = 'Preparando vehículos y personaje…'; v.noCrowd = false; v.mode = 'play';
    play = new Play(v, { people: CITY_PLAY_PEOPLE, cars: CITY_CARS, carMeta: CITY_CAR_META, faction: f, person: pickPerson(f, d.seed | 0), whole: true, skill: d.skill, missions: false, spawnVehicles: false, gateE: () => paused || !!near, onHijack: (r) => post({ bt: 'hijack', ok: !!r.ok, skill: r.skill }) });
    window.play = play; await play.init(); play.active = true;
  } catch (e) { console.warn('modo jugable', e); try { play && play.dispose(); } catch (e2) { /* */ } play = null; window.play = null; v.mode = 'walk'; }
}
let wrapped = false;
function wrap() { if (wrapped) return; wrapped = true; const orig = v.step.bind(v);
  v.step = (dt) => { if (paused) return; const I = v.interior, inI = !!(I && I.active);
    if (play && play.active) { if (inI && !play._wasInt) { play._wasInt = true; play.grp.visible = false; } if (!inI) { play.resumeFromInterior(); play.step(dt); } else orig(dt); } else orig(dt);
    tick(dt); }; }
const R = { poi: 4.6, lm: 5.4, esite: 4.6, jobsite: 4.6, job: 3.2, enc: 3.2 };
function tick(dt) {
  const I = v.interior, inside = !!(I && I.active); if (inside !== wasIn) { wasIn = inside; if (!inside) { if (anchorObj) { anchorObj.parent && anchorObj.parent.remove(anchorObj); anchorObj = null; } post({ bt: 'exited' }); } }
  for (const o of objs) { o.sp.visible = !inside; o.ring.visible = !inside; if (o.guy) o.guy.visible = !inside; if (!inside) { o.sp.position.y = o.s.y + (o.guy ? 3.6 : 6.2) + Math.sin(performance.now() / 400 + o.s.x) * .15; } }
  near = null; let t = '';
  if (inside) {
    const eid = I.b.id, so = sites.find((s) => s.enterId === eid && s.kind !== 'job' && s.kind !== 'enc');
    if (so && !anchorObj) { const a = interiorAnchor(I.plan); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: icon(so.kind, (marks.poi.concat(marks.lm).find((q) => q.id === so.id) || {}).ic, true), transparent: true, depthTest: false, fog: false })); sp.scale.set(.9, .9, 1); sp.position.set(a.x, 2.0, a.z); sp.renderOrder = 9; I.group.add(sp); anchorObj = sp; anchorObj.userData = { a, so }; }
    if (so && anchorObj) { const a = anchorObj.userData.a, w = I.walker, d = Math.hypot(w.x - a.x, w.z - a.z); if (d < 2.6) { near = { s: so, inside: true }; t = 'E: ' + labelOf(so); } }
  } else {
    const pl = play && play.active ? play.p : v.pos; let bd = 1e9; if (!(play && play.veh)) for (const o of objs) { const s = o.s, d = Math.hypot(s.x - pl.x, s.z - pl.z); if (d < R[s.kind] && d < bd && Math.abs(pl.y - s.y) < 5) { bd = d; near = { s, o }; } }
    if (near) { const s = near.s, open = near.o.open; t = !open ? labelOf(s) + ' · cerrado a esta hora' : (s.enterId ? 'E: entrar · ' : 'E: ') + labelOf(s); }
  }
  prompt.textContent = t;
}
function activate(s) { paused = true; document.exitPointerLock?.(); post({ bt: 'activate', kind: s.kind, id: s.id }); }
addEventListener('keydown', (e) => {
  if (e.code !== 'KeyE' || paused || !near) return; const s = near.s;
  if (near.inside) { activate(s); return; }
  if (near.o && !near.o.open) return;
  if (v.enterBuilding && s.enterId && s.enter && (s.kind === 'poi' || s.kind === 'lm' || s.kind === 'esite' || s.kind === 'jobsite')) { const ok = v.enterBuilding(s.enterId); if (ok !== false) post({ bt: 'entered', kind: s.kind, id: s.id }); else activate(s); return; }
  activate(s);
}, true);
addEventListener('message', (e) => {
  const d = parseIn(e.data); if (!d) return;
  if (d.bt === 'init') init(d); else if (!world) return;
  else if (d.bt === 'marks') applyMarks(d.marks, false); else if (d.bt === 'tod') v.setTod(d.key);
  else if (d.bt === 'pause') { paused = d.on; if (!paused) $('c').requestPointerLock?.(); } else if (d.bt === 'tp') { v.pos.set(d.x, world.terrain.heightAt(d.x, d.z) + 1.7, d.z); if (play) { play.exitVeh(true); Object.assign(play.p, { x: d.x, z: d.z, y: world.terrain.heightAt(d.x, d.z), vx: 0, vz: 0, vy: 0 }); } }
});
post({ bt: 'ready' });
const qs = new URLSearchParams(location.search); if (qs.get('demo')) { const f = FACTIONS[qs.get('faccion')] ? qs.get('faccion') : 'davion'; window.postMessage({ bt: 'init', seed: +qs.get('semilla') || 7, faction: f, tod: 'noon', marks: { poi: [{ id: 'cafe', name: 'Cafetería', ic: '☕', open: true }, { id: 'bar', name: 'Bar de copas', ic: '🍸', open: true }, { id: 'armeria', name: 'Armería', ic: '🔫', open: true }, { id: 'disco', name: 'Discoteca', ic: '🪩', open: false }], lm: [], jobs: [{ id: 'j1', k: 'bnt', name: 'Cazarrecompensas' }], encs: [{ id: 'e1', op: 'hack', name: 'Hackeo' }], esites: [] } }, '*'); }
