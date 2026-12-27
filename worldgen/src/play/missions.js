/* Pulido 77: MISIONES del trozo jugable (modulo PURO, sin THREE ni DOM). Se apoya en los helipuertos de azotea y los servicios (Pulido 76).
   - planMissions(ctx) -> lista de misiones deterministas para el mundo: traslado de organo (hospital -> otro helipuerto), traslado de paciente
     (punto en la calle -> helipuerto de hospital) e infiltracion por la azotea (aterrizar, entrar por la caseta, copiar datos, salir).
   - MissionRun: maquina de estados de UNA mision en curso (etapas 'reach' | 'enter' | 'item' | 'exit', cronometro desde la etapa `timed`).
   Play le pasa la posicion cada fotograma y los eventos del motor de interiores (entrar, coger objeto, salir). */

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/* salas poco aptas para esconder unos datos (pasillos, escaleras, aseos...) */
export const BAD_ROOMS = new Set(['stair', 'lift', 'corridor', 'hall', 'lobby', 'wc', 'toilet', 'storage', 'closet', 'core', 'balcony']);
/* sala objetivo de la infiltracion: la mas grande de la planta que no sea de paso; devuelve { room, x, z } en coordenadas LOCALES del edificio */
export function pickDataRoom(plan, k) {
  const f = plan.floor(k); let best = null, ba = 0;
  for (const r of f.rooms) { if (BAD_ROOMS.has(r.kind) || r.core !== undefined) continue; const q = r.inner || r.rect, a = (q.x1 - q.x0) * (q.z1 - q.z0); if (a > ba) { ba = a; best = r; } }
  if (!best) best = f.rooms.find((r) => r.core === undefined) || f.rooms[0]; if (!best) return null;
  const q = best.inner || best.rect; return { room: best, x: (q.x0 + q.x1) / 2 + .6, z: (q.z0 + q.z1) / 2 + .6, k };
}
export const planeFloor = (plan) => Math.max(0, Math.min(plan.nFloors - 1, Math.floor(plan.nFloors * .4)));

const nice = (a) => ({ glass_tower: 'torre de cristal', modern_residential: 'bloque residencial', research_center: 'centro de investigación', research_facility: 'instalación de investigación', university: 'universidad', shopping_mall: 'centro comercial', terminal: 'terminal', warehouse: 'almacén', factory: 'fábrica', hangar: 'hangar', military_academy: 'academia militar' }[a] || String(a || 'edificio').replace(/_/g, ' '));
export const padName = (p) => p.name || ('azotea de ' + nice(p.archetype));

/* ctx = { seed, pads:[{id,x,z,top,archetype,hospital,name,enter}], lz:[{x,y,z}], cx, cz, half } */
export function planMissions(ctx) {
  const { pads = [], lz = [], cx = 0, cz = 0, half = 150, seed = 1 } = ctx, inr = (p) => Math.abs(p.x - cx) < half - 22 && Math.abs(p.z - cz) < half - 22;
  const P = pads.filter(inr).sort((a, b) => (a.id < b.id ? -1 : 1)), H = P.filter((p) => p.hospital), L = lz.filter(inr);
  const pt = (p, r = 9) => ({ x: p.x, z: p.z, y: p.top, r, roof: true, ry: 4.5 }), gp = (q, r = 7) => ({ x: q.x, z: q.z, y: q.y, r, roof: false, ry: 5 });
  const out = [], far = (from, list) => list.filter((q) => dist(from, q) >= 70).sort((a, b) => dist(from, b) - dist(from, a) || (a.id < b.id ? -1 : 1));
  const lim = (d, sp) => Math.round((40 + d / sp) / 5) * 5;
  /* 1. traslado urgente de organo */
  { let from = null, fromName = '', fromT = null;
    if (H.length) { from = H[0]; fromName = padName(from); fromT = pt(from); } else if (L.length) { from = L[0]; fromName = 'punto de recogida del banco de órganos'; fromT = gp(from); }
    if (from) { const pool = far(from, H.filter((p) => p !== from).concat(P.filter((p) => !p.hospital && p !== from))); let to = pool[0], toT = to && pt(to), toName = to && padName(to);
      if (!to) { const g = far(from, L.filter((q) => q !== from)); if (g[0]) { toT = gp(g[0]); toName = 'ambulancia en tierra'; to = g[0]; } }
      if (to) { const d = dist(from, to); out.push({ id: 'organ', kind: 'transfer', title: 'Traslado urgente de órgano', reward: 4000 + Math.round(d * 6 / 50) * 50, limit: lim(d, 16),
        blurb: `Recoge el órgano en ${fromName} y llévalo a ${toName} antes de que se agote el tiempo.`, cargo: 'contenedor de órgano',
        stages: [{ type: 'reach', label: `Recoge el órgano en ${fromName}`, ...fromT, pickup: 'Recoges el contenedor refrigerado' }, { type: 'reach', label: `Entrega el órgano en ${toName}`, ...toT, timed: true }] }); } } }
  /* 2. traslado de paciente: de la calle a un helipuerto de hospital (o a cualquier azotea) */
  { const to = H[H.length - 1] || P[0];
    if (to && L.length) { const g = far(to, L).sort((a, b) => (hash(seed + 'pac' + a.x) - hash(seed + 'pac' + b.x)))[0] || L[0]; const d = dist(g, to);
      out.push({ id: 'patient', kind: 'transfer', title: 'Traslado de paciente', reward: 2500 + Math.round(d * 4 / 50) * 50, limit: lim(d, 11), blurb: `Recoge al herido en la calle y súbelo al helipuerto de ${padName(to)}.`, cargo: 'paciente herido',
        stages: [{ type: 'reach', label: 'Recoge al paciente en la calle (marca dorada)', ...gp(g, 6), pickup: 'El paciente sube contigo' }, { type: 'reach', label: `Llévalo al helipuerto de ${padName(to)}`, ...pt(to), timed: true }] }); } }
  /* 3. infiltracion por la azotea: una torre sin servicio publico */
  { const T = P.filter((p) => !p.hospital && p.enter !== false).sort((a, b) => hash(seed + 'inf' + a.id) - hash(seed + 'inf' + b.id))[0];
    if (T) out.push({ id: 'infil', kind: 'infil', title: 'Infiltración: copiar datos', reward: 6000, limit: 0, buildingId: T.id,
      blurb: `Aterriza en la ${padName(T)}, entra por la caseta de la azotea, copia los datos del servidor y sal sin que te vean.`, cargo: null,
      stages: [{ type: 'reach', label: `Aterriza en la ${padName(T)}`, ...pt(T, 12), ry: 6 }, { type: 'enter', buildingId: T.id, label: 'Entra por la puerta de la caseta (E)' }, { type: 'item', label: 'Copia los datos del servidor (E sobre el objeto dorado)', itemId: 'mission_data' }, { type: 'exit', buildingId: T.id, label: 'Sal del edificio' }] }); }
  /* 4. misiones de combate: grupos hostiles en puntos de la calle (desbloquean armas) */
  { const C = L.slice().sort((a, b) => hash(seed + 'cmb' + a.x + a.z) - hash(seed + 'cmb' + b.x + b.z)), K = [
      { id: 'gang', title: 'Pandilleros en la calle', reward: 2200, unlock: 'sword', ammo: 0, kinds: ['thug', 'thug', 'thug', 'thug', 'thug'], blurb: 'Una banda acecha en la calle. Límpiala a cuchillo o con lo que tengas.' },
      { id: 'patrol', title: 'Patrulla hostil', reward: 3500, unlock: 'rifle', ammo: 60, kinds: ['gunner', 'gunner', 'gunner', 'thug'], blurb: 'Pistoleros armados patrullan la zona. Apunta con el botón derecho.' },
      { id: 'assault', title: 'Asalto a un puesto', reward: 5500, unlock: 'shotgun', ammo: 18, kinds: ['trooper', 'trooper', 'gunner', 'gunner', 'thug'], blurb: 'Soldados atrincherados. Usa las esquinas como cobertura.' }];
    K.forEach((c, j) => { const at = C[j % C.length]; if (!at) return; const spawns = c.kinds.map((kind, i) => { const a = i / c.kinds.length * Math.PI * 2 + hash(seed + c.id) * 6, r = 5 + (i % 2) * 4; return { kind, x: at.x + Math.cos(a) * r, z: at.z + Math.sin(a) * r, hd: a + Math.PI }; });
      out.push({ id: c.id, kind: 'combat', title: c.title, reward: c.reward, limit: 0, unlock: c.unlock, ammo: c.ammo, blurb: c.blurb, cargo: null, spawns,
        stages: [{ type: 'reach', label: 'Acércate a la zona marcada', x: at.x, z: at.z, y: at.y, r: 34, roof: false, ry: 12 }, { type: 'kill', label: 'Neutraliza a los hostiles', count: c.kinds.length, left: c.kinds.length, x: at.x, z: at.z, y: at.y }] }); }); }
  return out;
}

/* -------- mision en curso -------- */
export class MissionRun {
  constructor(m) { this.m = m; this.stages = m.stages.map((s) => ({ ...s })); this.i = 0; this.t = 0; this.status = 'active'; this.cargo = null; this.log = []; }
  get stage() { return this.stages[this.i] || null; }
  get left() { return this.m.limit ? Math.max(0, this.m.limit - this.t) : 0; }
  get timed() { return this.m.limit > 0 && this.stages.findIndex((s) => s.timed) <= this.i && this.stages.some((s) => s.timed); }
  /* marca de la etapa actual (para baliza y flecha) */
  target() { const s = this.stage; return s && s.x !== undefined ? { x: s.x, z: s.z, y: s.y, label: s.label, type: s.type } : null; }
  advance(to) {
    const s = this.stage; if (!s) return; if (s.pickup) { this.cargo = this.m.cargo; this.log.push(s.pickup); }
    this.i = to === undefined ? this.i + 1 : to; if (this.i >= this.stages.length) { this.status = 'done'; this.cargo = null; this.log.push('Misión cumplida: +' + this.m.reward + ' C-bills'); }
  }
  /* pos = { x, y, z } del jugador (o del vehiculo en el que va) */
  update(dt, pos) {
    if (this.status !== 'active') return this.status; if (this.timed) { this.t += dt; if (this.m.limit && this.t >= this.m.limit) { this.status = 'failed'; this.cargo = null; this.log.push('Misión fallida: se acabó el tiempo'); return this.status; } }
    const s = this.stage; if (s && s.type === 'kill' && s.left <= 0) this.advance(); else if (s && s.type === 'reach' && Math.hypot(pos.x - s.x, pos.z - s.z) < s.r && Math.abs(pos.y - s.y) < (s.ry || 5)) this.advance();
    return this.status;
  }
  /* eventos del motor de interiores: 'enter' {id}, 'item' {id}, 'exit' {id}. Avanza a la primera etapa de ese tipo (salta las previas) */
  event(type, d = {}) {
    if (this.status !== 'active') return false; if (type === 'kill') { const k = this.stages.findIndex((q, n) => q.type === 'kill' && n >= this.i); if (k < 0) return false; const q = this.stages[k]; q.left = Math.max(0, q.left - 1); if (q.left <= 0) { this.i = k; this.advance(); } return true; } let j = -1; for (let k = this.i; k < this.stages.length; k++) { const s = this.stages[k]; if (s.type === type && (!s.buildingId || s.buildingId === d.id) && (!s.itemId || s.itemId === d.id)) { j = k; break; } if (s.type === 'item' || s.type === 'exit') break; } /* solo se saltan llegadas y entradas, nunca coger el objeto ni salir */
    if (j < 0) return false; this.i = j; this.advance(); return true;
  }
  abandon() { if (this.status === 'active') { this.status = 'abandoned'; this.cargo = null; } }
}
/* flecha hacia la marca: angulo relativo a la camara (0 = delante, + = derecha) y distancia. yaw = direccion a la que mira la camara (convencion de THREE: delante = (-sin, -cos)) */
export function bearing(from, to, yaw) { const dx = to.x - from.x, dz = to.z - from.z, a = Math.atan2(-dx, -dz) - yaw; let r = ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; r = -r; return { dist: Math.hypot(dx, dz), rel: r, dy: (to.y ?? 0) - (from.y ?? 0) }; }
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
