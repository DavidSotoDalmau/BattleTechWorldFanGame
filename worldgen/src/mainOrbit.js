/* Órbita del juego (Pulido 94): salto al hiperespacio -> aparición en órbita del planeta del sistema -> elegir sitio -> descenso de la DropShip -> aviso a la madre.
   Todo el modelo vive en src/planet/*; el protocolo, en src/orbitProtocol.js. Sin madre (?sys=&faccion=&salto=1) funciona suelto para depurar. */
import { generatePlanet } from './planet/planet.js';
import { PlanetViewer } from './planet/planetScene.js';
import { CATS } from './planet/settlements.js';
import { FACTIONS } from './factions.js';
import { parseIn, siteMsg, sizeOfSite, travelOptions } from './orbitProtocol.js';
import { greatCircleKm, VEH } from './planet/travelPhys.js';

const $ = (id) => document.getElementById(id), qs = new URLSearchParams(location.search);
const post = (m) => { try { parent !== window && parent.postMessage(Object.assign({ src: 'btorbit' }, m), '*'); } catch (e) { /* sin madre */ } };
const SIZE_LABEL = { large: 'ciudad grande', medium: 'ciudad mediana', small: 'población pequeña' };
const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
let v = null, model = null, cfg = null, sel = null, phase = 'wait', t0 = 0, landedAt = 0, sent = false, focus = null; const labels = new Map(), rows = new Map();

/* ---------- hiperespacio (canvas 2D) ---------- */
const jc = $('jump'), jg = jc.getContext('2d'); let stars = null;
function fitJump() { jc.width = innerWidth; jc.height = innerHeight; }
function mkStars() { let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); stars = Array.from({ length: 420 }, () => ({ a: r() * Math.PI * 2, d: .02 + r() * .98, z: r(), c: r() })); }
const T_CHARGE = 1.6, T_TUNNEL = 3.4, T_FLASH = .7; let T_ARRIVE = 5.2;
function drawJump(t) { /* t: segundos desde el inicio de la animacion */
  const W = jc.width, H = jc.height, cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2; jg.clearRect(0, 0, W, H);
  const k = t < T_CHARGE ? 0 : Math.min(1, (t - T_CHARGE) / 1.2), tun = t >= T_CHARGE && t < T_CHARGE + T_TUNNEL, tt = t - T_CHARGE;
  if (t < T_CHARGE + T_TUNNEL) { jg.fillStyle = '#02040a'; jg.fillRect(0, 0, W, H); }
  const sp = t < T_CHARGE ? .02 : .02 + Math.pow(Math.min(1, tt / T_TUNNEL), 2.2) * .9;
  for (const s of stars) { s.d += (.15 + s.z) * sp * (.4 + s.d * 2.2) * .05; if (s.d > 1.05) { s.d = .02; s.a = Math.random() * 6.283; } const r1 = s.d * R, r0 = Math.max(0, (s.d - sp * (.25 + s.z) * (.5 + s.d)) * R), x1 = cx + Math.cos(s.a) * r1, y1 = cy + Math.sin(s.a) * r1, x0 = cx + Math.cos(s.a) * r0, y0 = cy + Math.sin(s.a) * r0, hue = 200 + s.c * 70;
    jg.strokeStyle = `hsla(${hue},90%,${70 + s.c * 20}%,${.35 + .65 * Math.min(1, s.d * 1.5)})`; jg.lineWidth = .8 + s.d * (1 + sp * 5); jg.beginPath(); jg.moveTo(x0, y0); jg.lineTo(x1, y1); jg.stroke(); }
  if (tun) { const g = jg.createRadialGradient(cx, cy, 0, cx, cy, R * .55); g.addColorStop(0, `rgba(190,170,255,${.55 * k})`); g.addColorStop(.35, `rgba(90,110,255,${.28 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); jg.fillStyle = g; jg.fillRect(0, 0, W, H);
    const wob = Math.sin(tt * 9) * 2; jg.strokeStyle = `rgba(210,225,255,${.18 * k})`; jg.lineWidth = 2; for (let i = 0; i < 4; i++) { const rr = ((tt * .9 + i / 4) % 1) * R; jg.beginPath(); jg.arc(cx, cy + wob, rr, 0, 7); jg.stroke(); } }
}
function showCap(a, b) { $('capt').textContent = a; $('caps').textContent = b || ''; $('cap').style.opacity = 1; }

/* ---------- carga ---------- */
function start(init) {
  cfg = init; const TR = init.bt === 'travel'; if (TR) T_ARRIVE = 2.6; $('loadt').textContent = (cfg.jump ? 'Calculando las coordenadas de salto…' : TR ? 'Cargando el mapa del planeta…' : 'Estableciendo órbita…') + (cfg.planet.radio >= 240 ? ' (planeta grande, puede tardar unos segundos)' : ''); mkStars(); fitJump();
  setTimeout(() => {
    const t0g = performance.now(); model = generatePlanet(cfg.planet);
    /* campo marcado en todos los sitios: la ciudad de verdad la monta el juego despues de aterrizar */
    for (const s of model.settle.list) s.noEmbed = true;
    v = new PlanetViewer($('c'), { width: innerWidth, height: innerHeight }); window.planetViewer = v; window.viewer = v; window.planet = model; v.size(innerWidth, innerHeight);
    v.load(model, qs.get('calidad') || 'medio'); v.setHour(cfg.hour); v.camMode('orbit', true); window.orbitGenMs = performance.now() - t0g;
    buildUi(); $('load').style.display = 'none'; t0 = performance.now(); phase = cfg.jump ? 'jump' : 'arrive';  if (!cfg.jump) { v.dist = v.R * 16; $('flash').style.opacity = 1; }
    if (cfg.jump) showCap('SALTO AL HIPERESPACIO', 'Hacia ' + cfg.name); post({ bt: 'ready' }); requestAnimationFrame(loop);
  }, 60);
}
function facName() { const F = FACTIONS[cfg.planet.faction]; return F ? F.name : (cfg.planet.faction || 'independiente'); }
const TRV = () => cfg && cfg.bt === 'travel', SRC = { own: 'Propio', rent: 'Alquilar', buy: 'Comprar' }, cb = (n) => n.toLocaleString('es-ES') + ' C';
function fromSite() { return model.settle.list.find((q) => q.id === cfg.from) || null; }
function buildUi() {
  const L = $('list'); L.textContent = ''; let list = model.settle.list.slice().sort((a, b) => a.cat - b.cat || a.id - b.id); const F0 = TRV() ? fromSite() : null;
  if (F0) { list = list.filter((q) => q.id !== F0.id); const km = (q) => greatCircleKm(F0.dir, q.dir, model.P.R); list.forEach((q) => { q._km = km(q); }); list.sort((a, b) => a._km - b._km); $('sideh').textContent = 'Viajar desde ' + F0.name; $('go').style.display = 'none'; $('opts').style.display = 'block'; $('opts').innerHTML = '<span style="opacity:.7">Elige un destino en la lista o en el globo.</span>'; }
  for (const s of list) { const d = document.createElement('div'); d.className = 'it c' + s.cat; d.innerHTML = '<i></i><span></span><em></em>'; d.children[1].textContent = s.name; d.children[2].textContent = (F0 ? Math.round(s._km) + ' km · ' : '') + CATS[s.cat].label + (s.coastal ? ' · costa' : s.river ? ' · río' : ''); d.onclick = () => select(s); L.appendChild(d); rows.set(s.id, d); }
  $('iname').textContent = cfg.name; $('idet').textContent = `${facName()} · ${cfg.planet.clima} · ${cfg.planet.radio} km de radio · ${model.settle.list.length} asentamientos`;
}
function showOpts(s) {
  const F0 = fromSite(), O = $('opts'); if (!F0) return; const opts = travelOptions(F0, s, { vehicles: cfg.vehicles, funds: cfg.funds, R: model.P.R });
  O.textContent = ''; const h = document.createElement('div'); h.innerHTML = '<b></b> · <span></span>'; h.children[0].textContent = s.name; h.children[1].textContent = `${Math.round(opts[0].km)} km · tienes ${cb(cfg.funds)}`; O.appendChild(h);
  for (const o of opts) { const r = document.createElement('div'); r.className = 'op' + (o.ok ? '' : ' no'); const l = document.createElement('b'); l.textContent = o.label; const d = document.createElement('span'); d.style.gridColumn = 'auto'; d.textContent = o.ok ? `${o.days} día${o.days > 1 ? 's' : ''} de viaje` : o.reason; r.append(l, d);
    if (o.ok) { const bt = document.createElement('div'); bt.className = 'bt'; for (const c of o.choices) { const b = document.createElement('button'); b.textContent = `${SRC[c.src]}${c.cost ? ' ' + cb(c.cost) : ''}`; b.disabled = !c.afford; b.onclick = () => startTravel(s, o, c); bt.appendChild(b); } r.appendChild(bt); } O.appendChild(r); }
}
function startTravel(s, o, c) {
  const F0 = fromSite(); if (!F0 || phase !== 'orbit') return; const tv = v.travel; tv.onDone = (res) => arrived(s, o, c, res);
  for (const id of ['info', 'side', 'leave']) $(id).style.display = 'none'; $('labels').style.display = 'none';
  if (!tv.start({ mode: o.mode, from: F0.id, to: s.id, color: 0x5a6a44 })) { for (const id of ['info', 'leave']) $(id).style.display = 'block'; $('side').style.display = 'flex'; $('labels').style.display = 'block'; const m = $('lmsg'); m.style.display = 'block'; m.textContent = o.mode === 'boat' ? 'No hay agua navegable cerca de ' + F0.name : 'No se puede iniciar el viaje'; setTimeout(() => { m.style.display = 'none'; }, 3500); return; }
  phase = 'travel'; sent = false; focus = null;
}
function arrived(s, o, c, res) {
  if (sent) return; const tv = v.travel;
  if (!res || !res.ok) { phase = 'orbit'; tv.stop(true); v.camMode('orbit', true); $('thud').style.display = 'none'; for (const id of ['info', 'leave']) $(id).style.display = 'block'; $('side').style.display = 'flex'; $('labels').style.display = 'block'; focus = { lon: Math.atan2(s.dir[2], s.dir[0]), lat: Math.asin(s.dir[1]), dist: v.R * 2.5 }; return; }
  sent = true; $('fade').style.opacity = 1; const F0 = fromSite(); setTimeout(() => post({ bt: 'arrived', site: siteMsg(s, CATS[s.cat].label), from: F0 ? F0.id : -1, mode: o.mode, pay: c.src, cost: c.cost, days: o.days, km: Math.round(o.km) }), 950);
}
function thud() {
  const t = v.travel, h = t && t.hud, el = $('thud'); if (!h || h.state === 'idle') { el.style.display = 'none'; return; } el.style.display = 'block';
  el.innerHTML = `<div><span class="ar" style="transform:rotate(${h.angDeg || 0}deg)">▲</span><b>${h.label || ''}</b> → ${h.to || ''}</div><div>${h.kmh || 0} km/h · faltan ${(h.kmLeft || 0).toFixed(1)} km${h.alt != null ? ' · alt ' + Math.round(h.alt) + ' m' : ''}${h.road ? ' · carretera' : ''}${h.auto ? ' · AUTO' : ''}${h.boost ? ' · TURBO' : ''}</div><div class="pb"><u style="width:${((h.progress || 0) * 100).toFixed(1)}%"></u></div>` + (h.state === 'llegada' ? '<div>Llegada a destino…</div>' : h.blocked ? `<div class="w">${h.blocked === 'agua' ? 'Agua profunda' : h.blocked === 'pendiente' ? 'Pendiente excesiva' : 'Poco fondo'}</div>` : '') + (t.msg ? `<div style="opacity:.8;font-size:11px">${t.msg}</div>` : '');
}
function select(s) {
  sel = s; for (const [id, r] of rows) r.classList.toggle('on', id === s.id); rows.get(s.id).scrollIntoView({ block: 'nearest' });
  if (TRV()) showOpts(s); else { $('go').disabled = false; $('go').textContent = `Aterrizar en ${s.name} (${SIZE_LABEL[sizeOfSite(s)]})`; }
  focus = { lon: Math.atan2(s.dir[2], s.dir[0]), lat: Math.asin(s.dir[1]), dist: v.R * 2.15 };
}

/* ---------- etiquetas sobre el globo ---------- */
const RANGE = [1e7, 1e7, 2.2e5, 1.1e5];
function updateLabels() {
  const L = $('labels'); if (phase !== 'orbit') { L.style.display = 'none'; return; } L.style.display = 'block'; const R = model.P.R, cp = v.pos, scr = { x: 0, y: 0, d: 0 };
  for (const s of model.settle.list) { let el = labels.get(s.id); const p = { x: s.dir[0] * (R + s.hc), y: s.dir[1] * (R + s.hc), z: s.dir[2] * (R + s.hc) };
    const d = Math.hypot(p.x - cp.x, p.y - cp.y, p.z - cp.z), front = (s.dir[0] * cp.x + s.dir[1] * cp.y + s.dir[2] * cp.z) / Math.max(1, cp.length()) > R / Math.max(R, cp.length()) * 1.0 - .02, o = d < RANGE[s.cat] && front ? v.screenOf(p, scr) : null;
    if (!o) { if (el) el.style.display = 'none'; continue; }
    if (!el) { el = document.createElement('div'); el.className = 'lb c' + s.cat; el.innerHTML = '<i></i>' + s.name; el.onclick = () => select(s); L.appendChild(el); labels.set(s.id, el); }
    el.style.display = 'block'; el.style.left = o.x.toFixed(0) + 'px'; el.style.top = (o.y - 8).toFixed(0) + 'px'; el.style.fontWeight = sel && sel.id === s.id ? 700 : 400; el.style.fontSize = (s.cat <= 1 ? 13 : 11) + 'px'; }
}

/* ---------- bucle ---------- */
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; const t = (now - t0) / 1000, fl = $('flash');
  if (phase === 'jump') { drawJump(t); const e = t - T_CHARGE - T_TUNNEL; if (t > T_CHARGE && t < T_CHARGE + 1.2) showCap('SALTO AL HIPERESPACIO', 'Hacia ' + cfg.name);
    if (e > 0) { fl.style.opacity = Math.min(1, e / (T_FLASH * .5)); if (e > T_FLASH * .5) { phase = 'arrive'; t0 = now; v.dist = v.R * 16; jg.clearRect(0, 0, jc.width, jc.height); $('cap').style.opacity = 0; } } }
  else if (phase === 'arrive') { const k = ease(t / T_ARRIVE); v.dist = v.R * (16 - 12.7 * k); v.lon += dt * .05 * (1 - k); fl.style.opacity = Math.max(0, 1 - t / 1.1);
    if (t > .5 && t < 3.6) showCap(cfg.name, cfg.bt === 'travel' ? 'Elige el destino del viaje' : `Estás en órbita · ${facName()}`); else if (t >= 3.6) $('cap').style.opacity = 0;
    if (t >= T_ARRIVE) { phase = 'orbit'; fl.style.opacity = 0; $('info').style.display = 'block'; $('side').style.display = 'flex'; $('leave').style.display = 'block'; if (TRV()) { const f0 = fromSite(); if (f0) focus = { lon: Math.atan2(f0.dir[2], f0.dir[0]), lat: Math.asin(f0.dir[1]), dist: v.R * 2.6 }; } } }
  else if (phase === 'orbit') { if (focus) { let dl = focus.lon - v.lon; dl = Math.atan2(Math.sin(dl), Math.cos(dl)); const f = 1 - Math.exp(-dt * 3); v.lon += dl * f; v.lat += (focus.lat - v.lat) * f; v.dist += (focus.dist - v.dist) * f; if (Math.abs(dl) < .01 && Math.abs(focus.lat - v.lat) < .01) focus = null; } else v.lon += dt * .012; }
  else if (phase === 'landing') landingTick(dt);
  v.update(dt); v.render(); updateLabels(); if (phase === 'landing') hud(); if (phase === 'travel') thud();
}
document.addEventListener('pointerdown', () => { focus = null; }, true);

/* ---------- descenso ---------- */
function goLanding() {
  if (!sel || phase !== 'orbit') return; phase = 'landing'; sent = false; landedAt = 0; for (const id of ['info', 'side', 'leave']) $(id).style.display = 'none'; $('labels').style.display = 'none';
  if (!v.startLanding(sel.id)) { phase = 'orbit'; for (const id of ['info', 'side', 'leave']) $(id).style.display = ''; $('side').style.display = 'flex'; }
}
function landingTick() {
  const L = v.landing, st = L && L.state; if (!L) return;
  if (st === 'idle' && !sent) { phase = 'orbit'; v.camMode('orbit', true); $('info').style.display = 'block'; $('side').style.display = 'flex'; $('leave').style.display = 'block'; $('hud').style.display = $('lbtn').style.display = 'none'; return; } /* abortado */
  if (st === 'aterrizado') { if (!landedAt) landedAt = performance.now(); if (performance.now() - landedAt > 2600) finish(); }
}
function finish() { if (sent || !sel) return; sent = true; $('fade').style.opacity = 1; setTimeout(() => post({ bt: 'landed', site: siteMsg(sel, CATS[sel.cat].label) }), 950); }
const fmt = (x, n = 0) => (x == null || !Number.isFinite(x) ? '-' : x.toFixed(n));
function hud() {
  const L = v.landing, h = L && L.active ? L.hud : null, hd = $('hud'), lm = $('lmsg'), lb = $('lbtn'); if (!h || h.state === 'idle') { hd.style.display = lm.style.display = lb.style.display = 'none'; return; }
  const dn = h.state === 'aterrizado' || h.state === 'duro', vvw = h.vv < -3 && h.alt != null && h.alt < 60 ? ' class="warn"' : '';
  hd.style.display = 'block'; hd.innerHTML = `<b>${sel ? sel.name : ''}</b>  ${h.phase}  [${h.mode === 'manual' ? 'MANUAL' : 'AUTO'}]\nAltitud   ${fmt(h.alt)} m\nV. vert.  <span${vvw}>${fmt(h.vv, 1)} m/s</span>   (máx. aterrizaje 3)\nVelocidad ${fmt(h.speed)} m/s\nCombust.  ${fmt(h.fuel)} %\n${h.duration && h.state === 'descenso' ? 'Descenso  ' + fmt(h.t) + ' / ' + fmt(h.duration) + ' s' : ''}`;
  lm.style.display = h.msg ? 'block' : 'none'; lm.textContent = h.msg || ''; lb.style.display = 'flex'; $('btake').style.display = h.state === 'duro' ? '' : 'none'; $('bman').style.display = h.state === 'descenso' || h.state === 'manual' ? '' : 'none'; $('bman').style.opacity = h.manualOk ? 1 : .5; $('bskip').style.display = dn && h.state === 'aterrizado' ? 'none' : '';
}
$('go').onclick = goLanding; $('leave').onclick = () => post({ bt: 'leave' });
$('bman').onclick = () => v.landing && v.landing.onKey('KeyM'); $('bcam').onclick = () => v.landing && v.landing.onKey('KeyC'); $('btake').onclick = () => v.landing && v.landing.retry();
$('bskip').onclick = () => finish(); $('bcancel').onclick = () => { if (v.landing) v.landing.abort(); };
addEventListener('resize', () => { if (v) v.size(innerWidth, innerHeight); fitJump(); });
addEventListener('message', (e) => { if (e.source !== parent || cfg) return; const d = parseIn(e.data); if (d) start(d); });
window.orbitTravel = (o) => { const d = parseIn(Object.assign({ bt: 'travel' }, o)); if (d && !cfg) start(d); }; /* depuración: orbitTravel({sys,faction,from,vehicles,funds}) */
window.orbitStart = (o) => { const d = parseIn(Object.assign({ bt: 'init' }, o)); if (d && !cfg) start(d); }; /* depuración */
if (qs.get('sys') || qs.get('semilla')) window.orbitStart({ sys: qs.get('sys') || 'dev', seed: qs.get('semilla'), name: qs.get('nombre') || 'Sistema de pruebas', faction: qs.get('faccion'), jump: qs.get('salto') !== '0' });
else if (parent === window) { /* abierto a mano */ } else post({ bt: 'hello' });
