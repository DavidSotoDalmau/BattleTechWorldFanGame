/* Validador de planos de interior (Pulido 64). PURO. Devuelve una lista de problemas (vacía = plano válido). Lo usan los tests y scripts/interiorMetrics.mjs. */
import { isSmall } from './program.js';
import { mainDoorWidth } from './plan.js';

const ov = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > .02 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > .02;
const inside = (a, q, e = .03) => a.x0 >= q.x0 - e && a.x1 <= q.x1 + e && a.z0 >= q.z0 - e && a.z1 <= q.z1 + e;
const area = (r) => (r.x1 - r.x0) * (r.z1 - r.z0);

/* alcanzabilidad (plantas, puertas, arcos, huecos abiertos, núcleos) con las puertas de `closed` cerradas */
export function reach(plan, floors, closed = new Set()) {
  const f0 = floors[0], start = '0:' + f0.entryRoom, seen = new Set([start]), q = [[0, f0.entryRoom]];
  const push = (k, r) => { const n = k + ':' + r; if (!seen.has(n)) { seen.add(n); q.push([k, r]); } };
  while (q.length) { const [k, rid] = q.shift(), f = floors[k];
    for (const d of f.doors) { if (d.exterior || closed.has(d.id) || !(d.a === rid || d.b === rid)) continue; push(k, d.a === rid ? d.b : d.a); }
    for (const e of f.openEdges) { if (e.room === rid) push(k, e.other); else if (e.other === rid) push(k, e.room); }
    const room = f.byId.get(rid); if (room && room.core !== undefined) { const up = floors[k + 1], dn = floors[k - 1]; if (up) { const r2 = up.rooms.find((x) => x.core === room.core); if (r2) push(k + 1, r2.id); } if (dn) { const r2 = dn.rooms.find((x) => x.core === room.core); if (r2) push(k - 1, r2.id); } } }
  return seen;
}

export function validatePlan(plan, maxFloors = 6) {
  const P = [], tag = (s) => P.push(s); if (!plan.enterable) return P;
  const nf = Math.min(plan.nFloors, maxFloors), floors = []; for (let k = 0; k < nf; k++) floors.push(plan.floor(k));
  for (const f of floors) {
    const T = (s) => tag(`p${f.k}: ${s}`); for (const s of f.failures || []) T('fallo ' + s);
    const rs = f.rooms.filter((r) => r.rect);
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) if (ov(rs[i].rect, rs[j].rect)) T(`solape ${rs[i].id}(${rs[i].kind}) ${rs[j].id}(${rs[j].kind})`);
    for (const r of rs) if (area(r.rect) < 6 - 1e-6 && !isSmall(r.kind) && r.core === undefined && r.kind !== 'stair' && !['closet', 'utility', 'service', 'wc', 'bath', 'storage', 'kiosk', 'locker', 'guard', 'cell', 'server', 'vestibule', 'entry', 'genkan', 'corridor', 'hall', 'engawa'].includes(r.kind)) T(`habitacion pequena ${r.id} ${r.kind} ${area(r.rect).toFixed(1)} m2`);
    for (const d of f.doors) { if (d.kind === 'door' && d.w < .9 - 1e-6) T(`puerta estrecha ${d.id} ${d.w}`); if (d.kind === 'arch' && d.w < .9 - 1e-6) T(`arco estrecho ${d.id}`); if (!(d.h >= 2)) T(`puerta baja ${d.id}`); }
    /* mobiliario dentro de la estancia y sin pisar la zona de puertas */
    for (const it of f.furniture) { const r = f.byId.get(it.room); if (!r) { T(`mueble sin estancia ${it.id}`); continue; } if (it.box && !it.wall && !inside(it.box, r.rect, .08)) T(`mueble fuera ${it.id} ${it.type} en ${r.id}`); }
    for (const d of f.doors) { if (d.kind === 'arch') continue; for (const s of [-1, 1]) { const px = d.x + d.nx * .55 * s, pz = d.z + d.nz * .55 * s; for (const c of f.colliders) if (px > c.x0 && px < c.x1 && pz > c.z0 && pz < c.z1 && (c.y1 === undefined || c.y1 > .3)) T(`mueble bloquea puerta ${d.id}`); } }
    for (const o of f.occupants) { const r = f.byId.get(o.room); if (!r) T(`ocupante sin estancia ${o.id}`); }
    for (const e of f.openEdges) if (!f.byId.get(e.room) || !f.byId.get(e.other)) T('hueco abierto roto');
  }
  /* conectividad total (todas las estancias alcanzables desde la entrada) */
  const seen = reach(plan, floors); for (const f of floors) for (const r of f.rooms) if (r.rect && !seen.has(f.k + ':' + r.id)) tag(`p${f.k}: inalcanzable ${r.id} ${r.kind}`);
  /* escaleras: cada núcleo existe en la planta contigua */
  for (let k = 0; k + 1 < floors.length; k++) for (const r of floors[k].rooms) if (r.core !== undefined) { const r2 = floors[k + 1].rooms.find((x) => x.core === r.core); if (!r2) tag(`p${k}: nucleo ${r.core} sin continuacion`); else if (Math.abs(r2.rect.x0 - r.rect.x0) > .02 || Math.abs(r2.rect.z0 - r.rect.z0) > .02) tag(`p${k}: nucleo ${r.core} desalineado`); }
  /* llaves: la puerta cerrada existe y su llave es alcanzable con las puertas posteriores cerradas */
  const locks = plan.locks || [];
  locks.forEach((L, i) => { const closed = new Set(locks.slice(i).map((q) => q.doorId)); const s = reach(plan, floors, closed); const f = floors[L.keyAt.floor]; if (!f) { if (L.keyAt.floor < plan.nFloors) return; tag('llave fuera'); return; } if (!s.has(L.keyAt.floor + ':' + L.keyAt.room)) tag(`llave ${L.keyId} inalcanzable antes de su puerta`); const d = floors[L.floor].doors.find((q) => q.id === L.doorId); if (!d || !d.locked) tag(`candado ${L.doorId} no marcado`); });
  /* puerta principal = exterior (+-0,3 m en anchura y centrado en el lado) */
  const m = plan.main, b = plan.b; if (!m) tag('sin puerta principal'); else { const f0 = floors[0], d = f0.doors.find((q) => q.main); if (!d) tag('puerta principal ausente en planta 0'); else { const dw = mainDoorWidth(b, plan.side); if (Math.abs(d.w - dw) > .3 + 1e-6) tag(`puerta principal ${d.w} vs exterior ${dw}`); const lat = Math.abs(m.nx) > .5 ? m.z : m.x; if (Math.abs(lat) > .3 + 1e-6) tag(`puerta principal descentrada ${lat.toFixed(2)}`); } }
  return P;
}
