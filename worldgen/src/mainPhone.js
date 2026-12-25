/* Entrada del perfil movil (indexphone.html, o index.html?movil=1): pantalla de carga con progreso, errores visibles, controles tactiles
   (joystick izquierdo, arrastre derecho para mirar, pellizco en la camara aerea), panel de ajustes plegable y manejo de perdida de contexto WebGL.
   Nada de esto se ejecuta en el perfil de escritorio. */
import { Viewer } from './viewer.js';
import { generateWorldAsync } from './world.js';
import { FACTIONS } from './factions.js';
import { levelProfile, clampLevel, nextLevel, MAX_UI_LEVEL, LEVELS } from './mobileProfile.js';

const CSS = `
:root{--bg:#0b0e13;--pn:rgba(10,14,20,.88);--ln:#2a3442;--tx:#dfe6ee;--ac:#e0a33a;--b:56px}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;height:100%;background:var(--bg);color:var(--tx);font:16px system-ui,sans-serif;overflow:hidden;overscroll-behavior:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#c{position:fixed;left:0;top:0;width:100%;height:100vh;height:100dvh;display:block;touch-action:none}
.hud{position:fixed;z-index:5}
#fps{left:calc(8px + env(safe-area-inset-left));top:calc(6px + env(safe-area-inset-top));font:12px ui-monospace,monospace;background:rgba(0,0,0,.45);padding:2px 6px;border-radius:4px;white-space:pre;display:none;pointer-events:none}
#gear{right:calc(10px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));width:var(--b);height:var(--b);border-radius:50%;font-size:28px;background:var(--pn);border:1px solid var(--ln);color:var(--tx)}
#joyZone{left:0;bottom:0;width:50%;height:68%;z-index:3;position:fixed}
#lookZone{right:0;top:0;width:50%;height:100%;z-index:2;position:fixed}
#base{position:fixed;z-index:4;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(255,255,255,.07);display:none;pointer-events:none}
#knob{position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:rgba(224,163,58,.8)}
#btns{right:calc(10px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));display:flex;flex-direction:column-reverse;flex-wrap:wrap-reverse;gap:10px;max-height:calc(100dvh - 90px);align-content:flex-end;z-index:6}
.bt{min-width:var(--b);height:var(--b);padding:0 12px;border-radius:14px;background:var(--pn);border:1px solid var(--ln);color:var(--tx);font:700 15px system-ui,sans-serif}
.bt:active,.bt.on{background:#3a2e14;border-color:var(--ac)}
#hint{left:50%;transform:translateX(-50%);bottom:calc(8px + env(safe-area-inset-bottom));background:var(--pn);padding:6px 10px;border-radius:8px;font-size:13px;opacity:.9;pointer-events:none;text-align:center;max-width:60%}
#panel{position:fixed;z-index:20;left:0;right:0;top:0;max-height:88dvh;overflow:auto;background:rgba(8,11,16,.96);border-bottom:1px solid var(--ln);padding:calc(14px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right)) 16px calc(16px + env(safe-area-inset-left));display:none;touch-action:pan-y;user-select:auto;-webkit-user-select:auto}
#panel.open{display:block}
#panel label{display:grid;grid-template-columns:42% 1fr;gap:10px;align-items:center;margin:0 0 12px;font-size:18px}
#panel select,#panel input[type=number]{height:48px;font-size:18px;background:#151c26;color:var(--tx);border:1px solid #2f3b4c;border-radius:10px;padding:0 10px;width:100%}
#panel .row{display:flex;gap:10px;margin-top:6px}#panel .row .bt{flex:1;height:54px;font-size:18px}
#panel .chk{display:flex;gap:10px;align-items:center;font-size:18px;margin:4px 0 12px}#panel .chk input{width:26px;height:26px}
#load{position:fixed;inset:0;z-index:30;background:var(--bg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center}
#load h1{font-size:22px;margin:0}#load .bar{width:min(80vw,420px);height:14px;border-radius:8px;background:#1a222e;overflow:hidden}#load .bar i{display:block;height:100%;width:0;background:var(--ac)}
#msg{font-size:16px;min-height:1.4em}
#err{position:fixed;z-index:40;left:12px;right:12px;bottom:12px;max-height:55dvh;overflow:auto;background:#2a0f12;border:1px solid #a33;border-radius:10px;padding:12px;font:13px ui-monospace,monospace;white-space:pre-wrap;display:none;user-select:text;-webkit-user-select:text;touch-action:pan-y}
#toast{position:fixed;z-index:35;left:50%;top:calc(76px + env(safe-area-inset-top));transform:translateX(-50%);background:rgba(40,28,8,.95);border:1px solid var(--ac);border-radius:10px;padding:10px 14px;font-size:15px;max-width:86vw;text-align:center;display:none;pointer-events:none}
#err b{font:700 16px system-ui}
body.rm *{transition:none!important;animation:none!important}
`;
const $ = (id) => document.getElementById(id);
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const param = (k, d = null) => { const m = new RegExp('[?&]' + k + '=([^&#]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : d; };
const TODS = ['morning', 'noon', 'sunset', 'night'], TODN = { morning: 'Mañana', noon: 'Mediodía', sunset: 'Atardecer', night: 'Noche' };

/* Capacidades del GPU antes de crear el renderer real */
export function probeCaps() {
  /* Sondeo de WebGL robusto: prueba varios atributos/contextos y recoge el motivo del fallo (webglcontextcreationerror). */
  const why = [];
  const tries = [['webgl2', {}], ['webgl', {}], ['webgl', { failIfMajorPerformanceCaveat: false, powerPreference: 'default', antialias: false }], ['experimental-webgl', {}]];
  for (const [kind, attrs] of tries) {
    try {
      const c = document.createElement('canvas'); c.addEventListener('webglcontextcreationerror', (e) => why.push(kind + ': ' + (e.statusMessage || 'sin mensaje')));
      const gl = c.getContext(kind, attrs); if (!gl) { why.push(kind + ': null'); continue; }
      const caps = { webgl: true, webgl2: typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext, maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE), maxVertexUniforms: gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) * 4 };
      caps.uint32 = caps.webgl2 || !!gl.getExtension('OES_element_index_uint');
      try { const dbg = gl.getExtension('WEBGL_debug_renderer_info'); caps.gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : String(gl.getParameter(gl.RENDERER)); } catch (e) { /* sin info de GPU */ }
      gl.getExtension('WEBGL_lose_context')?.loseContext(); return caps;
    } catch (e) { why.push(kind + ': ' + String(e)); }
  }
  return { webgl: false, why: why.join(' | ') };
}

export function startPhone() {
  const d = document;
  d.head.querySelectorAll('meta[name=viewport]').forEach((m) => m.remove());
  const mv = d.createElement('meta'); mv.name = 'viewport'; mv.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover'; d.head.appendChild(mv);
  d.title = 'BattleTech WorldGen (móvil)';
  const st = d.createElement('style'); st.textContent = CSS; d.head.appendChild(st);
  const reduce = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.body.className = reduce ? 'rm' : ''; d.body.innerHTML = `
<canvas id="c"></canvas>
<div id="lookZone"></div><div id="joyZone"></div><div id="base"><div id="knob"></div></div>
<div class="hud" id="fps"></div>
<button class="hud" id="gear" aria-label="Ajustes">⚙</button>
<div class="hud" id="btns"><button class="bt" id="bCam">Cámara: Aérea</button><button class="bt" id="bTod">Hora</button><button class="bt" id="bUp" hidden>Subir</button><button class="bt" id="bDn" hidden>Bajar</button><button class="bt" id="bRun" hidden>Correr</button></div>
<div class="hud" id="hint"></div>
<div id="panel">
 <label>Facción<select id="faction"></select></label>
 <label>Semilla<input id="seed" type="number" inputmode="numeric" value="11"></label>
 <label>Hora<select id="tod">${TODS.map((t) => `<option value="${t}">${TODN[t]}</option>`).join('')}</select></label>
 <label>Nivel<select id="lvl"><option value="0">0 · Alta (por defecto)</option><option value="1">1 · Normal (segura)</option><option value="2">2 · Ligera</option></select></label>
 <div class="row"><button class="bt" id="lvlGo">Cambiar nivel (recarga)</button></div>
 <label>Río<select id="river"><option value="auto">Auto (semilla)</option><option value="si">Sí</option><option value="no">No</option></select></label>
 <div class="chk"><input type="checkbox" id="chkFps"><span>Mostrar FPS y métricas</span></div>
 <div class="chk"><input type="checkbox" id="chkDyn" checked><span>Resolución dinámica (mantiene 30 fps)</span></div>
 <div class="row"><button class="bt" id="gen">Generar</button><button class="bt" id="rnd">Semilla aleatoria</button><button class="bt" id="close">Cerrar</button></div>
</div>
<div id="load"><h1>BattleTech WorldGen</h1><div class="bar"><i id="pb"></i></div><div id="msg">Iniciando…</div></div>
<div id="toast"></div><div id="err"></div>`;
  const canvas = $('c'), msg = $('msg'), pb = $('pb'), loadEl = $('load'), errEl = $('err'), hint = $('hint');
  const fs = $('faction'); for (const f of Object.values(FACTIONS)) { const o = d.createElement('option'); o.value = f.id; o.textContent = f.name; fs.appendChild(o); }
  const S = { viewer: null, world: null, level: 0, busy: false, mode: 'aerial', tod: 'sunset', caps: null, run: false };
  try { const l = sessionStorage.getItem('wgLevel'); if (l != null) S.level = clampLevel(l); } catch (e) { /* sin almacenamiento */ }
  if (param('nivel') != null) S.level = clampLevel(param('nivel')); /* por defecto 0 = alto; ?nivel=1 es el perfil seguro de Pulido 47 */
  fs.value = FACTIONS[param('faccion')] ? param('faccion') : 'davion'; $('seed').value = +param('semilla', 11) || 11; S.tod = TODS.includes(param('hora')) ? param('hora') : 'sunset'; $('tod').value = S.tod; $('lvl').value = Math.min(MAX_UI_LEVEL, S.level); if (['auto', 'si', 'no'].includes(param('rio'))) $('river').value = param('rio');
  if (param('fps') === '1') { $('chkFps').checked = true; $('fps').style.display = 'block'; }
  if (param('camara') && ['aerial', 'walk', 'fly'].includes(param('camara'))) S.mode = param('camara');

  /* ---------- errores visibles ---------- */
  const showErr = (title, e) => { const t = e && (e.stack || e.message || e) || ''; errEl.style.display = 'block'; errEl.innerHTML = '<b></b>\n'; errEl.firstChild.textContent = title; errEl.appendChild(d.createTextNode('\n' + String(t).slice(0, 1500) + '\n' + navigator.userAgent)); };
  addEventListener('error', (e) => showErr('Error de JavaScript', e.error || e.message));
  addEventListener('unhandledrejection', (e) => showErr('Promesa rechazada', e.reason));
  const toast = (t, ms = 3000) => { const el = $('toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => { el.style.display = 'none'; }, ms); };
  /* cambio de nivel en caliente: recarga conservando los parametros (el antialias y el DPR base se fijan al crear el renderer) */
  const goLevel = (n) => { try { sessionStorage.setItem('wgLevel', String(n)); } catch (e) { /* */ } const u = new URL(location.href); u.searchParams.set('nivel', String(n)); u.searchParams.set('faccion', fs.value); u.searchParams.set('semilla', String(+$('seed').value || 1)); u.searchParams.set('hora', S.tod); u.searchParams.set('rio', $('river').value); u.searchParams.set('camara', S.mode); if ($('chkFps').checked) u.searchParams.set('fps', '1'); location.href = u.toString(); };
  const progress = (txt, f) => { msg.textContent = txt; pb.style.width = Math.round(Math.max(0, Math.min(1, f)) * 100) + '%'; };

  /* ---------- construccion del mundo (por fases, sin bloquear) ---------- */
  async function build(level) {
    if (S.busy) return; S.busy = true; loadEl.style.display = 'flex'; errEl.style.display = 'none'; $('panel').classList.remove('open');
    const seed = +$('seed').value || 1, faction = fs.value;
    try {
      S.caps = S.caps || probeCaps(); if (!S.caps.webgl) { /* el sondeo falla pero el renderer real aún puede crearse: se sigue con límites conservadores y, si también falla, el error incluye el motivo */ S.diag = S.caps.why || ''; S.caps = { webgl: true, webgl2: false, maxTextureSize: 4096, maxVertexUniforms: 1024, uint32: false, probeFailed: true }; }
      const P = levelProfile(level, S.caps); S.level = level; $('lvl').value = Math.min(MAX_UI_LEVEL, level);
      if (S.viewer) S.viewer.paused = true;
      progress('Generando el mundo…', 0);
      const world = await generateWorldAsync(seed, faction, { river: $('river').value, profile: P, citySize: param('tam') }, (t, f) => progress(t + '…', f * .55), () => tick(0));
      if (!S.viewer) { progress('Iniciando gráficos…', .56); await tick(30); try { S.viewer = new Viewer(canvas, P); } catch (e) { try { e.message = String(e.message || e) + ' [WebGL: ' + (S.diag || 'sin detalle del sondeo') + '; pantalla ' + innerWidth + 'x' + innerHeight + ' dpr ' + devicePixelRatio + ']'; } catch (_) { /* mensaje de solo lectura */ } throw Object.assign(e, { fatal: true, gfx: true }); } S.viewer.paused = true; wireViewer(S.viewer); }
      const v = S.viewer; v.P = P; v.noDynRes = !$('chkDyn').checked; v.noUint32 = S.caps.uint32 === false;
      await v.loadAsync(world, 'none', (t, f) => progress(t + '…', .6 + f * .4), () => tick(0));
      S.world = world; window.world = world; window.viewer = v; v.setTod(S.tod); v.setQuality('low'); setMode(S.mode, true);
      v._warm = performance.now() + 4000; v.paused = false; loadEl.style.display = 'none'; S.busy = false; showHint('Toca ⚙ para ajustes · Cámara para cambiar de modo');
    } catch (e) {
      S.busy = false; console.error(e);
      const nl = nextLevel(level); if (!e.fatal && nl != null) { progress('Falló (' + String(e.message || e).slice(0, 80) + '). Reintentando con menos calidad (nivel ' + nl + ')…', .5); await tick(600); return build(nl); } /* 0 -> 1 -> 2 (-> 3 de emergencia) */
      loadEl.style.display = 'none'; showErr(e.gfx ? 'No se pudo iniciar WebGL' : 'No se pudo generar el mundo', e);
    }
  }

  /* ---------- visor: contexto perdido, visibilidad, fps ---------- */
  function wireViewer(v) {
    window.viewer = v;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); v.paused = true; progress('Se perdió el contexto gráfico (poca memoria de GPU). Recuperando…', .5); loadEl.style.display = 'flex'; S.lostT = setTimeout(() => goLevel(nextLevel(S.level) ?? S.level), 4000); });
    canvas.addEventListener('webglcontextrestored', () => { clearTimeout(S.lostT); v.paused = false; loadEl.style.display = 'none'; showHint('Gráficos recuperados'); });
    d.addEventListener('visibilitychange', () => { if (S.viewer && !S.busy) { S.viewer.paused = d.hidden; S.viewer.last = performance.now(); } });
    v.onLowFps = (fps) => { const n = nextLevel(S.level, MAX_UI_LEVEL); if (n == null) { toast('Rendimiento bajo incluso en el nivel mínimo'); return; } toast('Rendimiento bajo (' + Math.round(fps) + ' fps): cambiando al nivel ' + n + ' · ' + LEVELS[n].name + '…', 2400); setTimeout(() => goLevel(n), 2000); };
    setInterval(() => { if ($('fps').style.display === 'none' || !v.world) return; const i = v.r.info; $('fps').textContent = `${(v.fpsMeasured || 0).toFixed(0)} fps · nivel ${S.level} · res ${(v.P.dprMax * v.resScale).toFixed(2)}x (${(v.resScale * 100).toFixed(0)}%)\n${i.render.calls} calls · ${(i.render.triangles / 1000).toFixed(0)}k tris`; }, 500);
  }

  /* ---------- camara y botones ---------- */
  const showHint = (t) => { hint.textContent = t; hint.style.opacity = .9; clearTimeout(showHint.t); showHint.t = setTimeout(() => { hint.style.opacity = 0; }, 3500); };
  const CAMN = { aerial: 'Aérea', walk: 'Infantería', fly: 'Libre' };
  function setMode(m, reset) {
    S.mode = m; const v = S.viewer; if (v) { v.keys = {}; v.analog = null; v.setCamera(m, reset); }
    $('bCam').textContent = 'Cámara: ' + CAMN[m]; const free = m !== 'aerial';
    $('joyZone').style.display = $('lookZone').style.display = free ? 'block' : 'none';
    $('bUp').hidden = m === 'aerial'; $('bDn').hidden = m !== 'fly'; $('bRun').hidden = !free; $('bUp').textContent = m === 'walk' ? 'Saltar' : 'Subir';
    showHint(m === 'aerial' ? 'Un dedo: orbitar · pellizco: zoom · dos dedos: desplazar' : 'Izquierda: mover · derecha: mirar');
  }
  $('bCam').onclick = () => setMode(S.mode === 'aerial' ? 'walk' : S.mode === 'walk' ? 'fly' : 'aerial', true);
  $('bTod').onclick = () => { S.tod = TODS[(TODS.indexOf(S.tod) + 1) % TODS.length]; $('tod').value = S.tod; S.viewer?.setTod(S.tod); showHint(TODN[S.tod]); };
  const hold = (id, fn) => { const el = $(id); const on = (e) => { e.preventDefault(); el.classList.add('on'); fn(true); }, off = () => { el.classList.remove('on'); fn(false); }; el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off); };
  hold('bUp', (b) => { if (S.viewer) S.viewer.keys.Space = b; }); hold('bDn', (b) => { if (S.viewer) S.viewer.keys.ControlLeft = b; });
  $('bRun').onclick = () => { const v = S.viewer; if (!v) return; v.keys.ShiftLeft = !v.keys.ShiftLeft; $('bRun').classList.toggle('on', !!v.keys.ShiftLeft); };
  $('gear').onclick = () => $('panel').classList.toggle('open'); $('close').onclick = () => $('panel').classList.remove('open');
  const lv = () => clampLevel($('lvl').value, MAX_UI_LEVEL); $('lvlGo').onclick = () => goLevel(lv());
  $('gen').onclick = () => { if (S.viewer && lv() !== S.level) goLevel(lv()); else build(lv()); }; $('rnd').onclick = () => { $('seed').value = Math.floor(Math.random() * 1e6); if (S.viewer && lv() !== S.level) goLevel(lv()); else build(lv()); }; /* la semilla del usuario es entrada de UI, no generacion */
  $('tod').onchange = (e) => { S.tod = e.target.value; S.viewer?.setTod(S.tod); };
  $('chkFps').onchange = (e) => { $('fps').style.display = e.target.checked ? 'block' : 'none'; };
  $('chkDyn').onchange = (e) => { if (S.viewer) { S.viewer.noDynRes = !e.target.checked; if (!e.target.checked) S.viewer.setRes(1); } };

  /* ---------- joystick flotante (izquierda) y mirada (derecha) ---------- */
  { const zone = $('joyZone'), base = $('base'), knob = $('knob'), R = 56; let id = null, cx = 0, cy = 0;
    const set = (x, y) => { const v = S.viewer; if (v) v.analog = { s: x, f: -y }; knob.style.transform = `translate(${x * R}px,${y * R}px)`; };
    zone.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; zone.setPointerCapture(id); cx = e.clientX; cy = e.clientY; base.style.left = cx + 'px'; base.style.top = cy + 'px'; base.style.display = 'block'; set(0, 0); e.preventDefault(); });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } const dz = .12; set(Math.abs(dx) < dz ? 0 : dx, Math.abs(dy) < dz ? 0 : dy); });
    const end = (e) => { if (e.pointerId !== id) return; id = null; base.style.display = 'none'; if (S.viewer) S.viewer.analog = null; };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); }
  { const zone = $('lookZone'); let id = null, lx = 0, ly = 0;
    zone.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; zone.setPointerCapture(id); lx = e.clientX; ly = e.clientY; e.preventDefault(); });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId !== id || !S.viewer) return; const v = S.viewer, k = .0052; v.yaw -= (e.clientX - lx) * k; v.pitch = Math.max(-1.5, Math.min(1.5, v.pitch - (e.clientY - ly) * k)); lx = e.clientX; ly = e.clientY; });
    const end = (e) => { if (e.pointerId === id) id = null; }; zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); }
  for (const ev of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) d.addEventListener(ev, (e) => e.preventDefault());

  progress('Preparando…', 0);
  setTimeout(() => build(S.level), 50);
  window.__phone = S;
}

/* arranque automatico desde phone.html (indexphone.html); index.html lo llama a mano con ?movil=1 */
if (typeof document !== 'undefined' && document.getElementById('boot')) startPhone();
