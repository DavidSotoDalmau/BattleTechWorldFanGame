/* Objetos interactivos, textos de ambiente, objetos recogibles, llaves y plantillas de ocupantes (Pulido 64). PURO. */
import { CAT } from './catalog.js';
import { EPS, sn, inRect } from './geom.js';
import { isHub } from './program.js';

export const FACTION_NAMES = { kurita: 'el Condominio del Dragón (Draconis Combine)', steiner: 'la Mancomunidad Lirana', davion: 'los Soles Federados', liao: 'la Confederación Capelense', marik: 'la Liga de Mundos Libres' };
const SHORT = { kurita: 'Draconis Combine', steiner: 'Mancomunidad Lirana', davion: 'Soles Federados', liao: 'Confederación Capelense', marik: 'Liga de Mundos Libres' };
const RULER = { kurita: 'el Coordinador', steiner: 'la Archiduquesa', davion: 'el Primer Príncipe', liao: 'el Canciller', marik: 'el Capitán-General' };
export const shortName = (f) => SHORT[f] || f;
const pick = (rng, a) => a[Math.floor(rng.next() * a.length)];

/* ------------------------------------------------------------ textos */
export function loreText(plan, item, room, rng) {
  const F = shortName(plan.faction), R = RULER[plan.faction] || 'el gobernante';
  switch (item.type) {
    case 'plaque': return pick(rng, [`Placa conmemorativa: «Este edificio fue levantado bajo el mandato de ${R}, para mayor gloria de ${F}.»`, `Placa: «Ciudadano, ${F} vela por ti. Respeta el orden y la ley.»`, `Placa de bronce: «Fundado en el año 3025 de la Era Estelar.»`]);
    case 'map': return pick(rng, [`Mapa estratégico de la región: marcas rojas en los pasos de montaña y una anotación a mano: «Reforzar el perímetro antes del invierno».`, `Plano de la ciudad con las rutas de suministro de ${F} subrayadas.`]);
    case 'map_table': return `Mesa de mando con el mapa holográfico del sector. Varias unidades marcadas en rojo, una flecha apunta al espaciopuerto.`;
    case 'directory': return `Directorio: ${plan.nFloors > 1 ? 'plantas 0 a ' + (plan.nFloors - 1) + ' (escaleras al fondo)' : 'planta única'}. ${F}.`;
    case 'statue': return pick(rng, [`Estatua de un antiguo héroe de ${F}. La inscripción está gastada.`, `Una estatua de piedra pulida mira hacia la entrada.`]);
    case 'altar': return room.kind === 'chancel' || room.kind === 'altar' || room.kind === 'shrine' || room.kind === 'prayer' ? `Un altar cuidado: velas encendidas, ofrendas frescas y un silencio profundo.` : `Un altar discreto.`;
    case 'throne': return `El trono de ${F}. Nadie se atreve a sentarse en él.`;
    case 'pulpit': return `Un atril con un libro de oraciones abierto.`;
    case 'tokonoma': return `Un tokonoma: un rollo caligrafiado («Armonía») y un pequeño arreglo floral.`;
    case 'mech': return `Un BattleMech en revisión, con los paneles de blindaje abiertos. Huele a refrigerante y soldadura.`;
    default: return `Nada especial.`;
  }
}
export function computerText(plan, room, rng) {
  const F = shortName(plan.faction), fam = plan.fam, k = room.kind;
  if (k === 'server') return `Terminal del servidor de ${F}. Registro: «Copia de seguridad completada. 0 intrusiones.»`;
  if (k === 'command' || k === 'control') return `Consola táctica de ${F}: estado «Alerta verde». Sin movimientos hostiles en el sector.`;
  if (fam === 'militar') return pick(rng, [`Pantalla de mando de ${F}: turnos de guardia y parte de bajas semanal.`, `Parte de armería: «Inventario correcto. Faltan 2 cargadores de práctica.»`]);
  if (fam === 'oficina' || fam === 'palacio') return pick(rng, [`Correo en pantalla: «Recordatorio: la revisión trimestral de ${F} es el viernes.»`, `Hoja de cálculo de presupuestos de ${F}. Los números no cuadran del todo.`, `Salvapantallas con el emblema de ${F}.`]);
  if (fam === 'comercio') return `Caja registradora: ventas del día en créditos de ${F}.`;
  return pick(rng, [`Un ordenador antiguo con la bandeja de entrada llena.`, `Pantalla con noticias de ${F}: «Los precios del grano suben otra vez».`]);
}
export const tvText = (plan, rng) => pick(rng, [`Noticiario de ${shortName(plan.faction)}: «Nuevo envío de suministros llega al espaciopuerto».`, `Concurso de preguntas en la tele. Una familia aplaude.`, `Retransmisión de un combate de BattleMechs de exhibición.`, `Predicción del tiempo: despejado, viento del oeste.`]);
export const docText = (plan, room, rng) => pick(rng, [`Documento: «Orden de servicio nº ${rng.int(100, 999)} de ${shortName(plan.faction)}. Confidencial.»`, `Carta manuscrita: «No olvides pasar por el mercado antes de que cierren.»`, `Informe de mantenimiento: «Ascensor y calefacción revisados.»`, `Albarán de entrega con el sello de ${shortName(plan.faction)}.`]);
export const FOODS = ['una manzana', 'un trozo de pan', 'una lata de ración', 'una taza de té frío', 'unas galletas'];

/* ------------------------------------------------------------ interactivos de una planta */
export function buildInteractives(plan, f, rng) {
  const I = f.interact;
  for (const d of f.doors) {
    if (d.kind === 'arch') continue;
    I.push({ id: 'i_' + d.id, kind: d.main ? 'main' : d.emergency ? 'exit' : 'door', ref: d.id, x: d.x, z: d.z, y: f.y + 1.1, r: 1.9, room: d.a, door: d });
  }
  for (const w of f.windows) I.push({ id: 'i_' + w.id, kind: 'window', ref: w.id, x: w.ax === 'x' ? w.c + (w.side === 'x1' ? -.45 : .45) : w.a, z: w.ax === 'x' ? w.a : w.c + (w.side === 'z1' ? -.45 : .45), y: f.y + w.y0 + w.h / 2, r: 1.3, room: w.room, win: w });
  const lodging = ['hotel', 'inn', 'barracks'].includes(plan.info && plan.info.svc);
  for (const it of f.furniture) {
    const room = f.byId.get(it.room), t = it.tags || [];
    const base = { ref: it.id, x: it.x, z: it.z, y: f.y + Math.min(1.2, it.h * .7), r: Math.max(1.7, Math.max(it.w, it.d) / 2 + 1.3), room: it.room, item: it };
    if (it.type === 'switch_') I.push({ id: 'i_' + it.id, kind: 'switch', ...base, r: 1.5 });
    else if (it.type === 'lift') I.push({ id: 'i_' + it.id, kind: 'lift', ...base, r: 2.2 });
    else if (t.includes('computer')) I.push({ id: 'i_' + it.id, kind: 'computer', ...base, text: computerText(plan, room, rng) });
    else if (it.type === 'tv' || it.type === 'screen_big') I.push({ id: 'i_' + it.id, kind: 'tv', ...base, on: false, text: tvText(plan, rng) });
    else if (it.type === 'jukebox') I.push({ id: 'i_' + it.id, kind: 'radio', ...base, on: false, text: `La gramola suena una balada antigua.` });
    else if (t.includes('lore')) I.push({ id: 'i_' + it.id, kind: 'lore', ...base, text: loreText(plan, it, room, rng) });
    else if (t.includes('drawer')) I.push({ id: 'i_' + it.id, kind: 'drawer', ...base, opened: false, content: null });
    else if (lodging && (it.type === 'bed' || it.type === 'bed_single' || t.includes('bed'))) I.push({ id: 'i_' + it.id, kind: 'bed', ...base, rest: true, svc: plan.info.svc, text: 'Dormir en ' + plan.info.svcName });
    else if (it.type === 'bed' || it.type === 'bed_single') I.push({ id: 'i_' + it.id, kind: 'bed', ...base, text: 'Una cama bien hecha. No es momento de dormir.' });
  }
  /* interruptores junto a cada puerta de acceso a una estancia (lado interior) */
  const seen = new Set();
  for (const d of f.doors) { if (d.kind === 'arch' || d.main || d.emergency) continue; for (const rid of [d.a, d.b]) { if (!rid || seen.has(rid)) continue; const room = f.byId.get(rid); if (!room || room.kind === 'stair' || room.kind === 'patio') continue; seen.add(rid);
      const inw = rid === d.a ? (d.ax === 'x' ? (d.nx > 0 ? -1 : 1) : (d.nz > 0 ? -1 : 1)) : (d.ax === 'x' ? (d.nx > 0 ? 1 : -1) : (d.nz > 0 ? 1 : -1)); const off = d.w / 2 + .3, a = d.ax === 'x' ? d.z + off : d.x + off;
      const x = d.ax === 'x' ? d.c + inw * .1 : a, z = d.ax === 'x' ? a : d.c + inw * .1;
      if (!inRect(room.rect, x, z, 0.05) && !inRect(room.rect, d.ax === 'x' ? x : a - 2 * off, d.ax === 'x' ? a - 2 * off : z, 0.05)) continue;
      const sw = { id: 'sw_' + rid, type: 'switch_', x, z, y: f.y, yaw: Math.atan2(d.ax === 'x' ? inw : 0, d.ax === 'x' ? 0 : inw), w: .1, d: .03, h: .14, wall: true, wallH: 1.25, room: rid, tags: [], solid: false, flat: false, ceil: false, box: { x0: x, x1: x, z0: z, z1: z } }; f.furniture.push(sw); I.push({ id: 'i_sw_' + rid, kind: 'switch', ref: sw.id, x, z, y: f.y + 1.25, r: 1.5, room: rid, item: sw }); } }
  return I;
}

/* ------------------------------------------------------------ llaves y candados */
const LOCKABLE = ['armory', 'command', 'server', 'director', 'treasury', 'archive', 'hq_office', 'cell', 'throne'];
const KEY_NAMES = { armory: 'del arsenal', command: 'de la sala de mando', server: 'de la sala de servidores', director: 'del despacho de dirección', treasury: 'del tesoro', archive: 'del archivo', hq_office: 'del despacho del estado mayor', cell: 'de la celda', throne: 'de la sala del trono' };
export function planLocks(plan, rng) {
  plan.locks = []; if (!['militar', 'oficina', 'palacio'].includes(plan.fam)) return;
  const K = Math.min(plan.nFloors - 1, 5), floors = []; for (let k = 0; k <= K; k++) floors.push(plan.floor(k));
  const roomDoors = (f, rid) => f.doors.filter((d) => (d.a === rid || d.b === rid) && !d.exterior);
  const cand = []; for (const f of floors) for (const r of f.rooms) { if (!LOCKABLE.includes(r.kind) || r.core !== undefined) continue; const ds = roomDoors(f, r.id); if (ds.length !== 1 || f.openEdges.some((e) => e.room === r.id || e.other === r.id)) continue; if (f.entryRoom === r.id) continue; cand.push({ f, r, d: ds[0] }); }
  if (!cand.length) return; const nL = Math.min(cand.length, plan.fam === 'militar' ? 3 : 2); const chosen = []; for (let i = 0; i < nL; i++) chosen.push(cand.splice(rng.int(0, cand.length - 1), 1)[0]);
  const lockedSet = new Set();
  const nodeId = (k, rid) => k + ':' + rid;
  const reach = (open) => { /* BFS: puertas con llave cerradas salvo las de `open` */
    const f0 = floors[0], start = nodeId(0, f0.entryRoom), seen = new Set([start]), q = [[0, f0.entryRoom]];
    while (q.length) { const [k, rid] = q.shift(), f = floors[k]; const push = (k2, r2) => { const n = nodeId(k2, r2); if (!seen.has(n)) { seen.add(n); q.push([k2, r2]); } };
      for (const d of f.doors) { if (d.exterior || !(d.a === rid || d.b === rid)) continue; if (lockedSet.has(d.id) && !open.has(d.id)) continue; push(k, d.a === rid ? d.b : d.a); }
      for (const e of f.openEdges) { if (e.room === rid) push(k, e.other); else if (e.other === rid) push(k, e.room); }
      const room = f.byId.get(rid); if (room && room.core !== undefined) { if (k + 1 < floors.length) { const r2 = floors[k + 1].rooms.find((x) => x.core === room.core); if (r2) push(k + 1, r2.id); } if (k > 0) { const r2 = floors[k - 1].rooms.find((x) => x.core === room.core); if (r2) push(k - 1, r2.id); } } }
    return seen; };
  chosen.forEach((c) => lockedSet.add(c.d.id));
  const open = new Set();
  chosen.forEach((c, i) => {
    const seen = reach(open); const cands = []; for (const n of seen) { const [ks, rid] = n.split(':'), k = +ks, f = floors[k], r = f.byId.get(rid); if (!r || r.core !== undefined || r.id === c.r.id) continue; if (['bath', 'wc', 'storage', 'service'].includes(r.kind) && cands.length > 3) continue; cands.push({ f, r }); }
    const spots = cands.filter((q) => q.f.furniture.some((it) => it.room === q.r.id && it.tags.includes('drawer'))); const pool = spots.length ? spots : cands; const at = pool[rng.int(0, pool.length - 1)];
    const keyId = 'key_' + (i + 1), label = 'Llave ' + (KEY_NAMES[c.r.kind] || 'de una sala'); c.d.locked = { keyId, label }; c.d.open = false;
    const furn = at.f.furniture.filter((it) => it.room === at.r.id && it.tags.includes('drawer'));
    const holder = furn.length ? furn[rng.int(0, furn.length - 1)] : null; let x, z, y;
    if (holder) { x = holder.x; z = holder.z; y = at.f.y + holder.h; holder.holds = keyItem(holder.holds, keyId, label); const ia = at.f.interact.find((q) => q.ref === holder.id); if (ia) ia.content = holder.holds; }
    else { const q = at.r.inner || at.r.rect; x = (q.x0 + q.x1) / 2 + .6; z = (q.z0 + q.z1) / 2 + .6; y = at.f.y; at.f.items.push({ id: 'it_' + keyId, type: 'key', keyId, label, x, z, y, room: at.r.id, taken: false }); }
    plan.locks.push({ doorId: c.d.id, floor: c.f.k, room: c.r.id, keyId, label, keyAt: { floor: at.f.k, room: at.r.id, x, z, y, holder: holder && holder.id } });
    open.add(c.d.id);
  });
}
const keyItem = (prev, keyId, label) => ({ type: 'key', keyId, label });

/* objetos pequeños (documentos, comida) dentro de cajones y sobre muebles */
export function scatterItems(plan, f, rng) {
  let n = 0; for (const it of f.furniture) { if (!it.tags.length) continue; const ia = f.interact.find((q) => q.ref === it.id && q.kind === 'drawer'); if (!ia) continue;
    if (it.holds) { ia.content = it.holds; continue; }
    const t = rng.next(); ia.content = t < .25 ? { type: 'doc', label: 'Documento', text: docText(plan, f.byId.get(it.room), rng) } : t < .4 && (it.tags.includes('food') || it.type === 'cabinet') ? { type: 'food', label: pick(rng, FOODS) } : t < .5 ? { type: 'doc', label: 'Nota', text: docText(plan, f.byId.get(it.room), rng) } : null; n++; }
  return n;
}

/* ------------------------------------------------------------ ocupantes (plantillas deterministas; las activa la hora) */
const D = [8, 20], DAY = [9, 18], ALL = [0, 24], EVE = [17, 24], NIGHT = [22, 7], MORN = [6, 10];
/* kind -> [[rol, h0, h1, pose, cuántos, opciones]]  (h0 > h1 = cruza medianoche) */
export const OCC = {
  living: [['familia', 17, 23, 'sit', 2], ['familia', 7, 9, 'stand', 1]], tatami_living: [['familia', 17, 23, 'sit', 2]], dining: [['familia', 7, 9, 'sit', 2], ['familia', 19, 21, 'sit', 2]], kitchen: [['familia', 6, 10, 'stand', 1], ['familia', 17, 20, 'stand', 1]],
  bedroom: [['durmiente', 22, 7, 'sleep', 1]], hotel_room: [['huésped', 21, 8, 'sleep', 1], ['huésped', 8, 12, 'sit', 1]], tatami: [['durmiente', 22, 7, 'sleep', 1]], study: [['familia', 15, 22, 'work', 1]],
  flat: [['vecino', 17, 23, 'sit', 1]], guest: [['huésped', 22, 7, 'sleep', 1]],
  cafe: [['camarero', 7, 22, 'counter', 1], ['cliente', 8, 22, 'sit', 4]], shop_grocery: [['dependiente', 8, 21, 'counter', 1], ['cliente', 10, 20, 'stand', 3]], shop_clothes: [['dependiente', 9, 20, 'counter', 1], ['cliente', 11, 19, 'stand', 3]], shop_tech: [['dependiente', 9, 20, 'counter', 1], ['cliente', 11, 19, 'stand', 2]], shop_pharmacy: [['farmacéutico', 9, 20, 'counter', 1], ['cliente', 10, 18, 'stand', 2]], shop_bakery: [['panadero', 6, 19, 'counter', 1], ['cliente', 8, 12, 'stand', 3]], shop_flower: [['florista', 9, 19, 'counter', 1], ['cliente', 11, 18, 'stand', 2]], shop_books: [['librero', 9, 20, 'counter', 1], ['cliente', 11, 20, 'sit', 2]], shop_hardware: [['dependiente', 8, 19, 'counter', 1], ['cliente', 9, 18, 'stand', 2]],
  shop: [['dependiente', 8, 21, 'counter', 1], ['cliente', 10, 20, 'stand', 2]], sales: [['dependiente', 8, 21, 'counter', 1], ['cliente', 10, 20, 'stand', 3]], backroom: [['almacenero', 8, 18, 'stand', 1]], kiosk: [['dependiente', 8, 21, 'counter', 1]], reception: [['recepcionista', 8, 19, 'work', 1]],
  lobby: [['recepcionista', 7, 21, 'counter', 1], ['visitante', 9, 18, 'stand', 2], ['guardia', 0, 24, 'stand', 1]], office: [['oficinista', 9, 18, 'work', 1]], open_office: [['oficinista', 9, 18, 'work', 4]], meeting: [['oficinista', 10, 17, 'sit', 3]], director: [['directivo', 9, 18, 'work', 1]], hq_office: [['oficial', 8, 20, 'work', 1]],
  breakroom: [['oficinista', 12, 15, 'sit', 2]], server: [['técnico', 9, 18, 'stand', 1]], archive: [['archivero', 9, 17, 'stand', 1]], classroom: [['estudiante', 9, 17, 'sit', 4], ['profesor', 9, 17, 'stand', 1]], library: [['estudiante', 9, 20, 'sit', 2]], lab: [['científico', 8, 19, 'work', 2]],
  command: [['oficial', 0, 24, 'work', 2]], armory: [['armero', 6, 22, 'stand', 1]], barracks: [['soldado', 21, 6, 'sleep', 3], ['soldado', 8, 19, 'stand', 2]], mess: [['soldado', 6, 9, 'sit', 3], ['soldado', 12, 14, 'sit', 4], ['soldado', 18, 20, 'sit', 3]], guard: [['guardia', 0, 24, 'work', 1]], cell: [['preso', 0, 24, 'sit', 1]], infirmary: [['médico', 7, 20, 'stand', 1], ['paciente', 0, 24, 'sleep', 1]],
  gate: [['guardia', 0, 24, 'stand', 2]], gate_hall: [['guardia', 0, 24, 'stand', 2]], throne: [['guardia', 0, 24, 'stand', 2], ['cortesano', 10, 18, 'stand', 2]], ceremony: [['cortesano', 10, 18, 'stand', 3], ['guardia', 0, 24, 'stand', 2]], feast: [['cortesano', 18, 22, 'sit', 4]], chamber: [['cortesano', 10, 17, 'sit', 4]],
  bar: [['camarero', 12, 3, 'counter', 1], ['cliente', 17, 3, 'sit', 4]], clubfloor: [['camarero', 21, 6, 'counter', 1], ['cliente', 22, 6, 'stand', 6]], restaurant: [['camarero', 12, 23, 'stand', 1], ['cliente', 13, 23, 'sit', 4]], venue_kitchen: [['cocinero', 11, 23, 'stand', 1]], teahouse: [['camarero', 9, 22, 'stand', 1], ['cliente', 10, 21, 'sit', 3]], cinema_hall: [['cliente', 17, 24, 'sit', 6]],
  annex_office: [['capataz', 7, 19, 'work', 1]], locker: [['obrero', 6, 8, 'stand', 1]], canteen: [['obrero', 12, 14, 'sit', 3]], factory_floor: [['obrero', 7, 19, 'stand', 4]], mainhall: [['obrero', 7, 19, 'stand', 2]], hangar_floor: [['mecánico', 7, 19, 'stand', 2]], mechbay: [['técnico', 7, 21, 'stand', 3]], stall_row: [['granjero', 6, 19, 'stand', 1]], mill_room: [['molinero', 7, 18, 'stand', 1]],
  altar: [['sacerdote', 6, 20, 'pray', 1], ['fiel', 8, 19, 'pray', 2]], chancel: [['sacerdote', 6, 20, 'stand', 1]], nave: [['fiel', 8, 20, 'sit', 4]], shrine: [['monje', 6, 20, 'pray', 1]], prayer: [['monje', 5, 21, 'pray', 2]], priest_room: [['sacerdote', 22, 6, 'sleep', 1]], narthex: [['fiel', 8, 19, 'stand', 1]],
  checkin: [['empleado', 6, 23, 'counter', 2], ['pasajero', 6, 23, 'stand', 4]], waiting: [['pasajero', 6, 23, 'sit', 6]], control: [['controlador', 0, 24, 'work', 2]], concourse: [['visitante', 9, 21, 'walk', 5]], corridor: [['transeúnte', 8, 19, 'walk', 1]], hall: [['transeúnte', 8, 20, 'walk', 1]], patio: [['transeúnte', 8, 19, 'walk', 1]], engawa: [['familia', 7, 20, 'walk', 1]],
};
/* Pulido 76b: hospital y comisaria (estancias propias de plan.prog 'hospital' / 'police') */
Object.assign(OCC, { ward: [['paciente', 0, 24, 'sleep', 2], ['enfermero', 7, 21, 'stand', 1]], operating: [['cirujano', 0, 24, 'stand', 2]], interrogation: [['agente', 0, 24, 'stand', 1], ['detenido', 0, 24, 'sit', 1]], evidence: [['agente', 8, 20, 'stand', 1]] });
OCC.hq_office = [['agente', 0, 24, 'work', 2]]; OCC.infirmary = [['enfermero', 7, 21, 'stand', 1], ['médico', 7, 20, 'stand', 1]];
export const hourActive = (h, h0, h1) => (h0 === h1 ? true : h0 < h1 ? h >= h0 && h < h1 : h >= h0 || h < h1);
const TONES = { SHIRT: ['#c0392b', '#2f5a7a', '#3d6b4a', '#d9a441', '#6a3a6e', '#e6e1d6', '#33363c', '#e07a5f'], PANTS: ['#2a2d33', '#3a4a6a', '#5a4a3a', '#6b6f75', '#1d2a44'], SKIN: ['#f0c8a0', '#d8a47a', '#b07850', '#8a5a3a', '#5e3b26'], HAIR: ['#1a1410', '#2b2118', '#5a3a1e', '#8a6a3a', '#8a8a8a'] };
const UNIFORM = { paciente: ['#9fc4d6', '#9fc4d6'], enfermero: ['#4fa7a0', '#3c8680'], cirujano: ['#2f7d6f', '#2f7d6f'], 'médico': ['#f0f0ec', '#2a2d33'], agente: ['#1b3f94', '#14264f'], detenido: ['#e08a2a', '#e08a2a'], soldado: ['#4a5a3a', '#2d3a28'], guardia: ['#2a2d33', '#1d2a44'], oficial: ['#3a4a2a', '#222428'], camarero: ['#e6e1d6', '#222428'], dependiente: ['#2f5a7a', '#2a2d33'], sacerdote: ['#6a3a6e', '#2a2d33'], monje: ['#c9792a', '#7a4a1c'], cortesano: ['#a3141c', '#2a2d33'], obrero: ['#d9a441', '#2f3f5a'], médico: ['#e6e1d6', '#e6e1d6'], técnico: ['#2f5a7a', '#33363c'], mecánico: ['#d9a441', '#2f3f5a'], controlador: ['#e6e1d6', '#1d2a44'], armero: ['#4a5a3a', '#2a2d33'], cocinero: ['#e6e1d6', '#e6e1d6'], científico: ['#e6e1d6', '#3a4a6a'] };
export function planOccupants(plan, f, rng) {
  const out = []; let cap = Math.min(18, 4 + Math.round(f.rooms.reduce((a, r) => a + (r.rect.x1 - r.rect.x0) * (r.rect.z1 - r.rect.z0), 0) / 120));
  const seatsBy = (rid) => f.furniture.filter((it) => it.room === rid && it.tags.includes('seat'));
  const taken = new Set();
  for (const room of f.rooms) {
    const specs = OCC[room.kind]; if (!specs || cap <= 0) continue;
    for (const [role, h0, h1, pose, cnt] of specs) {
      const n = Math.min(cnt, 1 + Math.floor(((room.rect.x1 - room.rect.x0) * (room.rect.z1 - room.rect.z0)) / 12) + (cnt > 3 ? 2 : 0)); if (cap <= 0) break;
      for (let i = 0; i < n && cap > 0; i++) {
        const u = UNIFORM[role], o = { id: 'o' + f.k + '_' + out.length, floor: f.k, room: room.id, role, h0, h1, pose, shirt: u ? u[0] : pick(rng, TONES.SHIRT), pants: u ? u[1] : pick(rng, TONES.PANTS), skin: pick(rng, TONES.SKIN), hair: pick(rng, TONES.HAIR), scale: .92 + rng.next() * .16, speed: .9 + rng.next() * .4 };
        let a = null;
        if (pose === 'sit' || pose === 'work' || pose === 'pray') { const pool = seatsBy(room.id).filter((s) => !taken.has(s.id)); const s = pool[rng.int(0, Math.max(0, pool.length - 1))]; if (s) { taken.add(s.id); const cat = CAT[s.type](plan.style), st = (cat.sit || [[0, .5, 0]])[0], c = Math.cos(s.yaw), sn2 = Math.sin(s.yaw); a = { x: s.x + st[0] * c + st[2] * sn2, z: s.z - st[0] * sn2 + st[2] * c, y: f.y + st[1] - (pose === 'pray' ? 0 : .36), /* Pulido 87: la raiz del ocupante esta en el suelo y la cadera a +.46: antes se sumaba la altura del asiento ENCIMA (sentados a ~1 m, sobre el respaldo) */ yaw: s.yaw, seat: s.id }; if (s.type === 'cushion' && pose === 'pray') a.pose = 'pray'; } else if (pose === 'work') o.pose = 'stand'; else if (pose === 'sit') o.pose = 'stand'; }
        if (pose === 'sleep') { const beds = f.furniture.filter((it) => it.room === room.id && it.tags.includes('bed') && !taken.has(it.id)); const b = beds[0]; if (b) { taken.add(b.id); const cat = CAT[b.type](plan.style), sl = cat.sleep || [0, .7, 0]; a = { x: b.x, z: b.z, y: f.y + sl[1], yaw: b.yaw }; } else o.pose = 'stand'; }
        if (pose === 'counter') { const c = f.furniture.find((it) => it.room === room.id && (it.type === 'counter' || it.type === 'reception' || it.type === 'barcounter' || it.type === 'checkin')); if (c) { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), back = (CAT[c.type](plan.style).d / 2 + .5); a = { x: c.x - fx * back + Math.cos(c.yaw) * (i - .5) * 1.4, z: c.z - fz * back - Math.sin(c.yaw) * (i - .5) * 1.4, y: f.y, yaw: c.yaw }; o.pose = 'stand'; } else o.pose = 'stand'; }
        o.anchor = a; if (a && a.pose) o.pose = a.pose; o.wander = pose === 'walk' || (pose === 'stand' && !a && room.rect && isHub(room.kind));
        out.push(o); cap--; } } }
  f.occupants = out;
}
