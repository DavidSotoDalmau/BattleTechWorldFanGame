/* Planeta · UI (selectores, etiquetas, panel de asentamiento, HUD). Todo el modelo vive en src/planet/*. */
import { generatePlanet } from './planet/planet.js';
import { PlanetViewer } from './planet/planetScene.js';
import { CLIMAS, CLIMA_IDS, EDADES, EDAD_IDS } from './planet/climate.js';
import { CATS } from './planet/settlements.js';
import { FACTIONS } from './factions.js';
import { BIOME_NAMES, biomeOf } from './planet/climate.js';

const $ = (id) => document.getElementById(id), qs = new URLSearchParams(location.search);
for (const id of CLIMA_IDS) { const o = document.createElement('option'); o.value = id; o.textContent = CLIMAS[id].label; $('clima').appendChild(o); }
for (const id of EDAD_IDS) { const o = document.createElement('option'); o.value = id; o.textContent = EDADES[id].label; $('edad').appendChild(o); }
const setSel = (id, v) => { const e = $(id); if (v != null && [...e.options].some((o) => o.value === String(v))) e.value = String(v); };
setSel('clima', 'templado'); setSel('edad', 'normal');
setSel('clima', qs.get('clima')); setSel('edad', qs.get('edad')); setSel('radio', qs.get('radio')); setSel('mar', qs.get('mar')); setSel('hora', qs.get('hora')); setSel('calidad', qs.get('calidad'));
if (qs.get('semilla') && Number.isFinite(+qs.get('semilla'))) $('seed').value = Math.floor(+qs.get('semilla'));

const canvas = $('c'); const v = new PlanetViewer(canvas, { width: innerWidth, height: innerHeight }); window.viewer = v; window.planetViewer = v; /* Pulido 63: depuracion (planetViewer.landingState, planetViewer.startLanding(id)) */ v.size(innerWidth, innerHeight);
let firstGen = true, model = null, selected = null; const labels = new Map();

function opts() { return { seed: Math.floor(+$('seed').value) || 1, clima: $('clima').value, edad: $('edad').value, radio: +$('radio').value, mar: $('mar').value }; }
function gen() {
  $('gen').style.display = 'flex'; setTimeout(() => {
    const o = opts(); const t0 = performance.now(); model = generatePlanet(o); window.planet = model; const t1 = performance.now(); v.load(model, $('calidad').value); v.setHour($('hora').value); const t2 = performance.now(); v.genInfo = [t1 - t0, t2 - t1];
    for (const l of labels.values()) l.remove(); labels.clear(); selected = null; $('sel').style.display = 'none';
    const sel = $('goto'); sel.length = 1; model.settle.list.slice().sort((a, b) => a.cat - b.cat || a.id - b.id).forEach((s) => { const op = document.createElement('option'); op.value = s.id; op.textContent = `${s.name} · ${CATS[s.cat].label}`; sel.appendChild(op); });
    const lt = $('landto'); lt.length = 1; model.settle.list.slice().sort((a, b) => a.cat - b.cat || a.id - b.id).forEach((s) => { const op = document.createElement('option'); op.value = s.id; op.textContent = `${s.name} · ${CATS[s.cat].label}${s.cat <= 1 ? ' (ciudad real)' : ' (campo)'}`; lt.appendChild(op); });
    $('cam').value = 'orbit'; statsPanel(); history.replaceState(null, '', `?semilla=${o.seed}&clima=${o.clima}&edad=${o.edad}&radio=${o.radio}&mar=${o.mar}&hora=${$('hora').value}&calidad=${$('calidad').value}`); $('gen').style.display = 'none'; if (firstGen) { firstGen = false; if (qs.get('aterriza') != null && Number.isFinite(+qs.get('aterriza'))) v.startLanding(+qs.get('aterriza'), { cam: qs.get('cam') }); } /* ?aterriza=<id>&cam=lejana|lateral|cabina */
  }, 30);
}
function statsPanel() {
  const s = model.stats, T = model.timings, cc = model.roads.conn, ok = cc.every((c) => c.components === 1), kmc = Object.entries(s.roadKmByCont).map(([k, v]) => `#${k}:${Math.round(v)}`).join(' ');
  $('stats').textContent = `mar ${s.seaPct.toFixed(0)} %  continentes ${s.continentes ?? s.continents}  islas ${s.islands}\nríos ${s.rivers} (${Math.round(s.riverKm)} km)  lagos ${s.lakes}\nvolcanes ${s.volcanoes}  relieve máx ${Math.round(s.hMax)} m\nciudades ${s.cats.ciudad}  medianas ${s.cats.mediana}\npueblos ${s.cats.pueblo}  aldeas ${s.cats.aldea}\ncarreteras ${Math.round(s.roadKm)} km  puentes ${s.bridges}\n  por continente ${kmc}\nconexo por continente: ${ok ? 'sí' : 'NO (' + s.barriers + ' barreras)'}\ngeneración global ${Math.round(T.total)} ms\nhuella ${model.digest}`;
}
$('genb').onclick = gen; $('rnd').onclick = () => { $('seed').value = Math.floor(Math.random() * 1e6); gen(); }; // la semilla aleatoria es entrada de UI, no generacion
for (const id of ['clima', 'edad', 'radio', 'mar']) $(id).onchange = gen;
$('hora').onchange = () => v.setHour($('hora').value); $('calidad').onchange = () => v.setQuality($('calidad').value); $('cam').onchange = () => v.camMode($('cam').value);
$('rds').onchange = () => { v.showRoads = $('rds').checked; }; $('rvs').onchange = () => { v.showRivers = $('rvs').checked; };
$('goto').onchange = (e) => { const s = model && model.settle.list.find((x) => x.id === +e.target.value); if (s) { v.goTo(s.dir, s.cat <= 1 ? 1100 : 420, s.cat <= 1 ? 2200 : 900); $('cam').value = 'fly'; select(s); } e.target.value = ''; };
$('landto').onchange = (e) => { const id = e.target.value; if (id !== '' && model) { v.startLanding(+id); } e.target.value = ''; };
addEventListener('resize', () => { v.size(innerWidth, innerHeight); });
/* ---- HUD de aterrizaje (Pulido 63) ---- */
$('bman').onclick = () => v.landing && v.landing.onKey('KeyM'); $('bcam').onclick = () => v.landing && v.landing.onKey('KeyC'); $('bcancel').onclick = () => { if (v.landing) { v.landing.abort(); $('cam').value = 'orbit'; } };
$('btake').onclick = () => { const L = v.landing; if (!L) return; if (L.state === 'duro') L.retry(); else L.takeoff(); }; $('bwalk').onclick = () => { if (v.landing) { v.landing.explore(); if (v.startWalk()) $('cam').value = 'fly'; } }; $('bexp').onclick = () => { if (v.landing) { v.landing.explore(); $('cam').value = 'fly'; } };
const fmt = (x, n = 0) => (x == null || !Number.isFinite(x) ? '-' : x.toFixed(n));
function hudTick() {
  { const wh = $('walkhud'), w = v.mode === 'walk', ic = w && v.embed && v.embed.host && v.embed.host.interior && v.embed.host.interior.active; wh.style.display = w ? 'block' : 'none'; $('hint').style.display = w ? 'none' : ''; if (w) wh.textContent = (ic ? 'Dentro del edificio · ' : 'A pie · ') + 'WASD mover · ratón (clic) mirar · Shift correr · Espacio saltar · E entrar/usar · F salir del edificio' + (ic ? '' : ' · T volver al vuelo'); }
  const L = v.landing, h = L && L.active ? L.hud : null, hud = $('hud'), lm = $('lmsg'), lb = $('lbtn'), ll = $('lload');
  if (!h || h.state === 'idle') { hud.style.display = lm.style.display = lb.style.display = ll.style.display = 'none'; return; }
  const dn = h.state === 'aterrizado' || h.state === 'duro', loading = h.state === 'preparando';
  ll.style.display = loading ? 'flex' : 'none'; if (loading && h.loading) { $('lloadt').textContent = `Cargando ciudad… ${h.loading[0]}`; $('lloadb').style.width = Math.round(h.loading[1] * 100) + '%'; }
  hud.style.display = 'block'; const vvw = h.vv < -3 && h.alt != null && h.alt < 60 ? ' class="warn"' : '';
  hud.innerHTML = `<b>${h.city ? h.city.name : ''}</b>  ${h.phase}  [${h.mode === 'manual' ? 'MANUAL' : 'AUTO'}]  cám ${h.cam}\nAltitud   ${fmt(h.alt)} m\nV. vert.  <span${vvw}>${fmt(h.vv, 1)} m/s</span>   (máx. aterrizaje 3)\nVelocidad ${fmt(h.speed)} m/s\nCombust.  ${fmt(h.fuel)} %\nDist. pad ${fmt(h.dist)} m (anillo 55)\nTren      ${h.gear}${h.state === 'manual' ? '\nEstabiliz. ' + (h.assist ? 'sí' : 'no') : ''}\n${h.duration && h.state === 'descenso' ? 'Descenso  ' + fmt(h.t) + ' / ' + fmt(h.duration) + ' s' : ''}`;
  lm.style.display = h.msg ? 'block' : 'none'; lm.textContent = h.msg || '';
  lb.style.display = 'flex'; $('btake').style.display = dn || h.state === 'manual' ? '' : 'none'; $('btake').textContent = h.state === 'duro' || h.state === 'manual' ? 'Reintentar' : 'Despegar'; $('bexp').style.display = dn ? '' : 'none'; $('bwalk').style.display = dn && v.canWalk() ? '' : 'none'; $('bman').style.display = h.state === 'descenso' || h.state === 'manual' ? '' : 'none'; $('bman').style.opacity = h.manualOk ? 1 : .5;
  const a = $('bcity'); a.style.display = dn && L.city ? '' : 'none'; if (dn && L.city) { const s = model && model.settle.list.find((q) => q.id === L.city.id); if (s) a.href = cityUrl(s); }
}
setInterval(hudTick, 100);

function cityUrl(s) { return `index.html?faccion=${s.faction}&semilla=${s.citySeed}&tam=${s.size}`; }
function select(s) {
  selected = s; const p = $('sel'); if (!s) { p.style.display = 'none'; return; } const F = FACTIONS[s.faction], cont = model.cont.list[s.cont];
  p.style.display = 'grid'; p.innerHTML = `<b>${s.name}</b><span>${CATS[s.cat].label} · ${F ? F.name : s.faction}</span><span>Tamaño de ciudad: ${s.size}${s.aldea ? ' (aldea)' : ''}</span><span>${cont ? cont.kind + ' ' + cont.id + ' · ' + Math.round(cont.areaKm2) + ' km²' : ''}${s.coastal ? ' · costera' : ''}${s.river ? ' · fluvial' : ''}${s.mouth ? ' · desembocadura' : ''}</span><span>altitud ${Math.round(s.hc)} m</span>`
    + `<div><button id="selgo">Ir</button><button id="sella" title="Descenso desde la órbita con una DropShip Leopard">Aterrizar</button><a href="${cityUrl(s)}" target="_blank" rel="noopener" title="Abre el visor de ciudades (index.html) con esta facción, semilla y tamaño">Entrar en la ciudad ↗</a></div><small style="opacity:.6">El enlace usa index.html del mismo directorio (visor de ciudades).</small>`;
  $('sella').onclick = () => { v.startLanding(s.id); };
  $('selgo').onclick = () => { v.goTo(s.dir, s.cat <= 1 ? 1100 : 420, s.cat <= 1 ? 2200 : 900); $('cam').value = 'fly'; };
}
const RANGE = [6e5, 1.4e5, 4.5e4, 1.3e4];
function updateLabels() {
  const L = $('labels'); if (!model || !$('lbl').checked || v.mode === 'walk') { L.style.display = 'none'; return; } L.style.display = 'block'; const R = model.P.R, cp = v.pos, scr = { x: 0, y: 0, d: 0 }; let shown = 0; const cand = [];
  for (const s of model.settle.list) { const p = { x: s.dir[0] * (R + s.hc), y: s.dir[1] * (R + s.hc), z: s.dir[2] * (R + s.hc) }, d = Math.hypot(p.x - cp.x, p.y - cp.y, p.z - cp.z); if (d > RANGE[s.cat] * (s.size === 'metropolis' ? 1.4 : 1)) continue; const o = v.screenOf(p, scr); if (o) cand.push({ s, x: o.x, y: o.y - 8, d }); }
  cand.sort((a, b) => a.d - b.d); const keep = new Set();
  for (const c of cand.slice(0, 70)) { let el = labels.get(c.s.id); if (!el) { el = document.createElement('div'); el.className = 'lb c' + c.s.cat; el.innerHTML = `<i></i>${c.s.name}<small>${CATS[c.s.cat].label}</small>`; el.onclick = () => select(c.s); L.appendChild(el); labels.set(c.s.id, el); } el.style.display = 'block'; el.style.left = c.x.toFixed(0) + 'px'; el.style.top = c.y.toFixed(0) + 'px'; el.style.fontSize = (c.s.cat <= 1 ? 13 : 11) + 'px'; el.querySelector('small').style.display = c.d < 3e4 || c.s.cat === 0 ? 'inline' : 'none'; keep.add(c.s.id); shown++; }
  for (const [id, el] of labels) if (!keep.has(id)) el.style.display = 'none';
}
let last = performance.now(), fps = 60;
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; fps += (1 / Math.max(dt, 1e-3) - fps) * .08; if (!model) return;
  v.update(dt); v.render(); updateLabels(); }
setInterval(() => { if (!model) return; const i = v.r.info, st = v.stats, pr = v.probe(), F = model.F, cl = pr ? { t: pr.t, m: pr.m } : { t: 0, m: 0 }; const bio = pr ? BIOME_NAMES[biomeOf({ h: pr.h, t: pr.t, m: pr.m, slope: 0, lava: 0, ash: 0, salt: 0, ice: 0 })] : '-', ct = pr && model.cont.list[pr.cont];
  $('dbg').textContent = `FPS ${fps.toFixed(0)}  ${(1000 / fps).toFixed(1)} ms\nllamadas ${i.render.calls}  tris ${(i.render.triangles / 1000).toFixed(0)}k (est ${(st.tris / 1000).toFixed(0)}k)\nparches ${st.patches} (cache ${st.cached}, cola ${st.pending})\ngen parche ${st.genMs.toFixed(1)} ms  árboles ${st.trees}  ciudades ${st.towns}\nsemilla ${model.P.seed}  ${model.P.clima}/${model.P.edad}/${model.P.mar}  R ${model.P.radio} km\ncámara ${v.mode}  alt ${Math.round(v.alt)} m\nlat ${pr ? pr.lat.toFixed(2) : '-'}  lon ${pr ? pr.lon.toFixed(2) : '-'}\naltura ${pr ? Math.round(pr.h) : '-'} m  bioma ${bio}\nT ${pr ? pr.t.toFixed(2) : '-'}  H ${pr ? pr.m.toFixed(2) : '-'}\ncontinente ${ct ? ct.kind + ' ' + ct.id : (pr && pr.h <= 0 ? 'mar' : '-')}\ncercano ${pr && pr.near ? pr.near.name + ' ' + (pr.nearD / 1000).toFixed(1) + ' km' : '-'}\ngen global ${v.genInfo ? v.genInfo.map((x) => x.toFixed(0)).join('+') : ''} ms`; }, 250);
gen(); requestAnimationFrame(loop);
