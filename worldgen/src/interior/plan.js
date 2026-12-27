/* Plano de interior (Pulido 64). PURO (sin three): planInterior(world, b) -> plan determinista por semilla de mundo + id de edificio.
   Marco local del edificio (origen en el centro de la base, +z fachada). Las plantas se construyen bajo demanda (plan.floor(k)).
   Muros exteriores a 0,25 m por dentro de la fachada; la puerta principal está donde la dibuja el exterior (centro del lado b.door.side). */
import { stream, hashStr } from '../rng.js';
import { R, sn, rw, rd, area, cx, cz, shared, sideNear, EPS, makeFrame, inRect } from './geom.js';
import { archInfo } from './archetypes.js';
import { mainKindFor, specOf, progOf, isHub, isOpenSky, noWindows, floorOf, isSmall } from './program.js';
import { makeSkeleton, coreRects, floorStrips, expandUnits, floorNave, floorCourt, floorTatami, floorTower, resetIds } from './layout.js';
import { styleOf } from './style.js';

export const WALL_EXT = .3, WALL_INT = .15, INSET = .25, DOOR_H = 2.2;
const IND = ['hangar', 'warehouse', 'factory', 'mech_factory', 'heavy_industrial_complex', 'port_crane_shed'];

/* Índice de edificios de todo el mundo (ciudad, granjas, aeródromos, puerto) */
export function buildingIndex(world) {
  if (world._bIndex) return world._bIndex; const m = new Map(); const add = (b) => { if (b && b.id && b.position && b.dimensions && b.archetype) m.set(b.id, b); };
  world.buildings.forEach(add); (world.farmland && world.farmland.buildings || []).forEach(add);
  for (const a of world.airfields || []) (a.buildings || []).forEach(add); if (world.port && world.port.buildings) world.port.buildings.forEach(add);
  Object.defineProperty(world, '_bIndex', { value: m, enumerable: false, writable: true }); return m;
}
export const findBuilding = (world, id) => buildingIndex(world).get(id) || null;

/* Lado de la puerta principal: idéntico al criterio de viewer.js (b.door si ya existe; si no, se recalcula sin mutar b) */
export function doorOf(world, b) {
  if (b.door) return { side: b.door.side || 0, drop: b.door.drop || 0 };
  if (b.farm || b.airfield || !world.terrain) return { side: 0, drop: 0 };
  const hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2, cr = Math.cos(b.rotation), sr = Math.sin(b.rotation), jp = b.archetype === 'jp_house' ? .41 / .5 : 1;
  const gAt = (lx, lz) => world.terrain.heightAt(b.position.x + lx * cr + lz * sr, b.position.z - lx * sr + lz * cr);
  const dps = [0, 1, 3].map((sd) => { const sg = sd === 1 ? 1 : -1; return { side: sd, drop: -((sd ? gAt(sg * (hw * jp + 2.2), 0) : gAt(0, hd * jp + 2.2)) + .15 - b.position.y) }; });
  let best = dps[0]; if (best.drop > 1 || best.drop < -.25) { const ok = dps.filter((q) => q.drop >= -.25).sort((a, q) => a.drop - q.drop); best = ok[0] || dps.sort((a, q) => q.drop - a.drop)[0]; }
  return { side: best.side, drop: Math.max(0, best.drop) };
}
/* ancho de la puerta exterior (misma fórmula que buildingGeo.js) */
export function mainDoorWidth(b, side) {
  const { width: w, height: h, depth: d } = b.dimensions, arc = b.archetype, sd = side % 2 === 1, big = h > 30 || w > 22 || !!b.landmark;
  if (IND.includes(arc)) { const L = sd ? d : w; return Math.min(L, (w + d) * .5) * .42 > 16 ? 16 : Math.max(6, Math.min(L * .42, arc === 'hangar' || arc === 'mech_factory' ? 15 : 9)); }
  return big ? 4.4 : 2.1;
}

const hashPlan = (plan) => { let s = plan.id + '|' + plan.nFloors + '|' + plan.fh.toFixed(2) + '|' + plan.main.x.toFixed(2) + ',' + plan.main.z.toFixed(2); for (let k = 0; k < plan.nFloors; k++) { const f = plan.floor(k); s += '#' + f.rooms.map((r) => r.kind + r.rect.x0 + ',' + r.rect.z0 + ',' + r.rect.x1 + ',' + r.rect.z1).join(';') + '|' + f.doors.map((d) => d.x.toFixed(2) + ',' + d.z.toFixed(2) + d.kind).join(';') + '|' + f.furniture.map((q) => q.type + q.x.toFixed(2) + ',' + q.z.toFixed(2) + ',' + q.yaw.toFixed(2)).join(';'); } return hashStr(s).toString(16).padStart(8, '0'); };

/* ================================================================== planInterior */
export function planInterior(world, b, opt = {}) {
  let info = archInfo(b.archetype); const svc = world.services && world.services.find((q) => q.buildingId === b.id); if (svc && info.lay === 'rows') info = { ...info, prog: svc.kind === 'barracks' ? 'garrison' : svc.kind, svc: svc.kind, svcPrice: svc.price, svcName: svc.name, lobby: false }; /* Pulido 76: hospital / comisaria */
  if (info.lay === 'none') return { enterable: false, id: b.id, archetype: b.archetype, reason: info.reason, fam: info.fam };
  const style = styleOf(b.faction || world.faction), seedKey = 'interior:' + b.id, rngBase = (n) => stream(world.seed >>> 0, seedKey + ':' + n);
  const { width: W0, height: H0, depth: D0 } = b.dimensions, inset = info.inset || 1, door = doorOf(world, b), side = door.side;
  const fx = Math.max(2.2, W0 * inset / 2 - INSET), fz = Math.max(2.2, D0 * inset / 2 - INSET), frame = makeFrame(side, fx, fz);
  const Hb = Math.max(2.4, H0 * (info.body || 1)), fhNom = info.fh || 3.4;
  let nFloors, fh;
  if (info.floors) { nFloors = info.floors; fh = nFloors === 1 ? Math.max(2.4, Math.min(fhNom, Hb - .3)) : Hb / nFloors; }
  else { nFloors = Math.max(1, Math.min(90, Math.round(Hb / fhNom))); fh = Hb / nFloors; if (fh < fhNom * .8 && nFloors > 1) { nFloors--; fh = Hb / nFloors; } }
  if (info.lay === 'hall' || info.lay === 'nave' || info.lay === 'court' || info.lay === 'single') { nFloors = 1; fh = Math.max(2.6, Math.min(Hb - .4, info.lay === 'hall' ? Math.min(Hb - .6, Math.max(fhNom * .8, Hb * .85)) : fhNom > Hb ? Hb - .4 : fhNom)); }
  /* ocho del pasillo de núcleos: casas pequeñas de 1 planta no llevan */
  const dw = mainDoorWidth(b, side), forceFit = ['hotel', 'inn', 'barracks'].includes(info.svc), /* planta baja de tiras (recepcion, comedor...) y no un vestibulo diafano */ rng0 = rngBase('layout'), ta = info.lay === 'hall' ? (['barn', 'stable'].includes(info.prog) ? 0 : undefined) : undefined;
  let sk = makeSkeleton(info, { frame, nFloors, fh, dw, forceFit, rng: rng0, ta, unit: !!b.unit });
  if (forceFit && sk.orient !== 'depth') sk = makeSkeleton(info, { frame, nFloors, fh, dw, rng: rng0, ta, unit: !!b.unit }); /* solo hay recepcion en tiras si la puerta da al pasillo (eje en profundidad) */
  const cores = coreRects(sk);
  const plan = { enterable: true, id: b.id, archetype: b.archetype, faction: b.faction || world.faction, fam: info.fam, lay: info.lay, prog: info.prog, style, info, seed: world.seed, W: W0, D: D0, H: H0, inset, side, drop: door.drop, frame, fx, fz, nFloors, fh, sk, cores, dw, b, big: false };
  plan.big = (W0 * D0 > 500) || nFloors >= 3 || info.lay === 'court';
  /* puerta principal en el eje del muro exterior */
  const mp = frame.pt(0, 0); plan.main = { x: mp[0], z: mp[1], nx: frame.n[0], nz: frame.n[1], w: Math.min(dw, info.lay === 'hall' ? dw : Math.min(dw, 4.4)), h: IND.includes(b.archetype) ? Math.max(4.2, Math.min(b.archetype === 'hangar' ? H0 * .5 : H0 * .72, 13)) : (dw > 3 ? 3.6 : 2.7), kind: IND.includes(b.archetype) ? 'roller' : (style.doorKind === 'slide' && info.fam === 'vivienda' ? 'slide' : 'main') };
  plan.main.h = Math.min(plan.main.h, fh - .3);
  const cache = new Map();
  plan.floor = (k) => { if (k < 0 || k >= nFloors) return null; if (!cache.has(k)) cache.set(k, buildFloor(plan, world, k, rngBase)); return cache.get(k); };
  plan.floors = () => Array.from({ length: nFloors }, (_, k) => plan.floor(k));
  plan.hash = () => hashPlan(plan);
  plan.y = (k) => k * fh;
  return plan;
}

/* ================================================================== planta */
function layoutFloorRooms(plan, k, rngBase) {
  const { sk, info, nFloors } = plan, key = k === 0 ? 'g' : k === nFloors - 1 ? 't' : 'm', rng = rngBase('layout:' + key + (key === 'm' ? '' : ''));
  const spec0 = specOf(info.prog, k, nFloors), mK = k === 0 ? mainKindFor(plan.b) : null, spec = mK ? { ...spec0, M: mK } : spec0, prog = progOf(info.prog), hasCore = sk.caps.length > 0;
  resetIds(); let res;
  const stripsGround = ['hotel', 'inn', 'barracks'].includes(info.svc) && sk.fit; /* Pulido 81: el alojamiento lleva recepcion/comedor/literas en planta baja, no un vestibulo diafano */
  const lobbyOpen = !stripsGround && ((k === 0 && hasCore && (info.lobby || sk.orient === 'mid' || !sk.fit)) || (k === 0 && info.lay === 'rows' && !sk.fit));
  switch (info.lay) {
    case 'nave': res = floorNave(sk, { ...prog.ground, cellW: [4, 7] }, rng); break;
    case 'court': res = floorCourt(sk, prog, rng); break;
    case 'tatami': res = floorTatami(sk, spec, rng); break;
    case 'tower': res = floorTower(sk, spec, rng, hasCore); break;
    case 'single': { const r = { id: 'r1', kind: spec.M || 'storage', rect: sk.fr.rect(-sk.fr.Wf / 2, 0, sk.fr.Wf / 2, sk.fr.Df), hub: true, link: 'root', strip: 'M' }; res = { rooms: [r], hub: r }; break; }
    default: { const sp = { ...spec }; if (k === 0 && lobbyOpen) sp.lobby = spec.lobby || spec.M; const f = floorStrips(sk, sp, rng, { lobbyOpen }); f.rooms = expandUnits(f.rooms, sp, f.hub, rng); res = f; }
  }
  return res;
}

/* nomenclatura de lados */
const SIDE_AX = { x0: 'x', x1: 'x', z0: 'z', z1: 'z' };

function buildFloor(plan, world, k, rngBase) {
  const { fh, nFloors, style, info } = plan, y = k * fh, rng = rngBase('floor:' + k), f = { k, y, fh, top: k === nFloors - 1, rooms: [], doors: [], openEdges: [], windows: [], walls: [], cores: [], stairs: [], surfaces: [], ramps: [], colliders: [], furniture: [], items: [], lights: [], interact: [], occupants: [], failures: [] };
  /* estancias: la planta tipo se comparte por tipo de planta (g, m, t) pero cada planta tiene sus propios objetos */
  const lk = k === 0 ? 'g' : f.top ? 't' : 'm';
  if (!plan._lay) plan._lay = {}; if (!plan._lay[lk]) plan._lay[lk] = layoutFloorRooms(plan, k, rngBase);
  const L = plan._lay[lk]; f.layout = lk;
  f.rooms = L.rooms.map((r) => ({ ...r, rect: { ...r.rect }, floorMat: floorOf(r.kind), floor: k, lit: true, daylight: 0 }));
  const byId = new Map(f.rooms.map((r) => [r.id, r])); f.byId = byId; f.hub = L.hub;
  /* núcleos */
  const cd = plan.sk.cd;
  for (const cr of plan.cores) { const room = f.rooms.find((r) => r.core === cr.idx); if (!room) continue; room.openSide = cr.open; f.cores.push({ idx: cr.idx, rect: room.rect, open: cr.open, room: room.id, end: cr.end }); }
  /* puertas y arcos entre estancias */
  connect(plan, f, rng, L);
  /* puerta principal y salidas */
  if (k === 0) addExits(plan, f, rng);
  /* escaleras (rampas, descansillo, huecos) */
  buildStairs(plan, f, cd);
  if (k === 0) fixExits(plan, f); /* Pulido 82: ninguna salida de emergencia da a peldaños o a un descansillo bajo */
  fixStairDoors(f); fixCoreDoors(f);
  /* ventanas */
  makeWindows(plan, f, rng);
  /* muros */
  buildWalls(plan, f);
  /* superficies caminables */
  for (const r of f.rooms) { if (r.core !== undefined) { if (k === 0) f.surfaces.push({ ...r.rect, y, room: r.id }); continue; } f.surfaces.push({ ...r.rect, y, room: r.id }); }
  f.roomAt = (x, z) => f.rooms.find((r) => inRect(r.rect, x, z, 0)) || null;
  /* mobiliario, objetos, ocupantes, luces (módulos aparte, se registran con setDecorator) */
  if (DECOR.fn) DECOR.fn(plan, f, rng, world);
  return f;
}
export const DECOR = { fn: null };
export const setDecorator = (fn) => { DECOR.fn = fn; };

/* ---------------------------------------------------------------- conexiones */
function doorWidthFor(plan, a, b2, linkKind) {
  const st = plan.style, ak = a.kind, bk = b2.kind;
  if (linkKind === 'arch') return null;
  if (['shop', 'sales', 'reception', 'ceremony', 'throne', 'feast', 'chamber', 'cafe'].includes(ak) || String(ak).startsWith('shop_') || ['shop', 'reception', 'ceremony', 'throne'].includes(bk)) return 1.4;
  if (['wc', 'bath', 'closet', 'storage', 'utility', 'service'].includes(ak)) return .9;
  if (plan.fam === 'oficina' || plan.fam === 'militar' || plan.fam === 'palacio') return 1.1;
  return st.doorKind === 'slide' ? 1.7 : (plan.fam === 'vivienda' || plan.fam === 'apartamentos' ? .95 : 1.0);
}
function connect(plan, f, rng, L) {
  const byId = f.byId, doors = f.doors; let did = 0;
  const kindOfLink = (a, b2, link) => (link === 'arch' ? 'arch' : plan.style.doorKind === 'slide' && (plan.fam === 'vivienda' || a.kind.startsWith('tatami') || b2.kind.startsWith('tatami') || a.kind === 'engawa' || b2.kind === 'engawa' || a.kind === 'prayer' || b2.kind === 'prayer') ? 'slide' : plan.style.doorKind === 'moon' && plan.fam === 'vivienda' && ['patio', 'gate_hall'].includes(b2.kind) ? 'moon' : 'door');
  const place = (a, b2, link, forcedW) => {
    const sh = shared(a.rect, b2.rect); if (!sh) return false; const len = sh.a1 - sh.a0; if (len < 1.15) return false;
    let w = forcedW || doorWidthFor(plan, a, b2, link) || (len > 8 ? Math.min(6, len - 2) : Math.max(1.4, len - 1));
    if (link === 'arch') w = Math.max(1.4, Math.min(len > 14 ? len * .6 : len - .9, len > 30 ? 12 : 8));
    if (w > len - .4) w = Math.max(.9, len - .4); if (w < .9 || w > len - .2) return false;
    const mid = (sh.a0 + sh.a1) / 2, jit = link === 'arch' ? 0 : (rng.next() - .5) * Math.max(0, len - w - .8) * .6, c0 = Math.max(sh.a0 + w / 2 + .2, Math.min(sh.a1 - w / 2 - .2, mid + jit)), kind = kindOfLink(a, b2, link);
    const x = sh.ax === 'x' ? sh.c : c0, z = sh.ax === 'x' ? c0 : sh.c;
    const d = { id: 'd' + f.k + '_' + (++did), a: a.id, b: b2.id, ax: sh.ax, c: sh.c, a0: sn(c0 - w / 2), a1: sn(c0 + w / 2), x, z, w, h: Math.min(plan.fh - .35, link === 'arch' && w > 3 ? Math.min(3.6, plan.fh - .35) : (plan.fh > 4.2 ? 2.6 : DOOR_H)), kind, open: kind === 'arch', locked: null };
    d.nx = sh.ax === 'x' ? (a.rect.x1 <= b2.rect.x0 + EPS ? 1 : -1) : 0; d.nz = sh.ax === 'z' ? (a.rect.z1 <= b2.rect.z0 + EPS ? 1 : -1) : 0; /* normal de a hacia b */
    doors.push(d); return true;
  };
  const conn = new Set();
  const root = f.rooms.find((r) => r.link === 'root') || f.rooms[0]; conn.add(root.id);
  const pending = f.rooms.filter((r) => r !== root);
  for (const r of pending) {
    const p = r.parent && byId.get(r.parent); if (!p) continue;
    if (r.link === 'open') { const sh = shared(r.rect, p.rect); if (sh) f.openEdges.push({ room: r.id, other: p.id, ax: sh.ax, c: sh.c, a0: sh.a0, a1: sh.a1, side: sh.sa }); r.openTo = p.id; continue; }
    if (!place(r, p, r.link === 'arch' ? 'arch' : 'door')) { r._failed = true; }
  }
  /* arcos extra (nave <-> naves laterales: varios arcos entre columnas) */
  if (L.arcs) for (const [ia, ib] of L.arcs) { const a = byId.get(ia), b2 = byId.get(ib), sh = a && b2 && shared(a.rect, b2.rect); if (!sh) continue; const n = Math.max(1, Math.floor((sh.a1 - sh.a0) / 6)), seg = (sh.a1 - sh.a0) / n;
    for (let i = 0; i < n; i++) { const c0 = sh.a0 + seg * (i + .5), w = Math.min(3.4, seg - 1.4); if (w < 1.2) continue; const x = sh.ax === 'x' ? sh.c : c0, z = sh.ax === 'x' ? c0 : sh.c;
      doors.push({ id: 'd' + f.k + '_' + (++did), a: a.id, b: b2.id, ax: sh.ax, c: sh.c, a0: sn(c0 - w / 2), a1: sn(c0 + w / 2), x, z, w, h: Math.min(plan.fh - .5, 4.6), kind: 'arch', open: true, locked: null, nx: sh.ax === 'x' ? 1 : 0, nz: sh.ax === 'z' ? 1 : 0 }); } }
  /* conectividad garantizada: BFS; las estancias sin puerta se unen a cualquier vecina ya alcanzada */
  const adj = () => { const m = new Map(f.rooms.map((r) => [r.id, []])); for (const d of doors) { m.get(d.a).push(d.b); m.get(d.b).push(d.a); } for (const e of f.openEdges) { m.get(e.room).push(e.other); m.get(e.other).push(e.room); } return m; };
  for (let it = 0; it < 6; it++) {
    const A = adj(), seen = new Set([root.id]), q = [root.id]; while (q.length) { const c = q.shift(); for (const n of A.get(c)) if (!seen.has(n)) { seen.add(n); q.push(n); } }
    const un = f.rooms.filter((r) => !seen.has(r.id)); if (!un.length) break;
    let fixed = 0; for (const r of un) { const cands = f.rooms.filter((o) => seen.has(o.id) && shared(r.rect, o.rect)).sort((a, b2) => { const sa = shared(r.rect, a.rect), sb = shared(r.rect, b2.rect); return (sb.a1 - sb.a0) - (sa.a1 - sa.a0); }); for (const o of cands) if (place(r, o, 'door')) { fixed++; break; } }
    if (!fixed) { for (const r of un) f.failures.push('sin conexion: ' + r.id + ' ' + r.kind); break; }
  }
  for (const r of f.rooms) delete r._failed;
}

/* ---------------------------------------------------------------- puerta principal y salidas */
function addExits(plan, f, rng) {
  const m = plan.main, k = 0;
  const px = m.x - m.nx * 1.0, pz = m.z - m.nz * 1.0, room = f.rooms.find((r) => inRect(r.rect, px, pz, 0.02));
  if (!room) { f.failures.push('puerta principal sin estancia'); return; }
  const ax = m.nx ? 'x' : 'z', c = m.nx ? m.x : m.z, a = m.nx ? m.z : m.x, w = Math.min(m.w, (m.nx ? rd(room.rect) : rw(room.rect)) - .24);
  const d = { id: 'main', a: room.id, b: null, ax, c, a0: sn(a - w / 2), a1: sn(a + w / 2), x: m.x, z: m.z, w, h: m.h, kind: m.kind, open: m.kind === 'roller', locked: null, nx: m.nx, nz: m.nz, main: true, exterior: true };
  f.doors.push(d); f.mainDoor = d; room.entry = true; f.entryRoom = room.id;
  /* salida de emergencia en edificios grandes: la escalera (núcleo de la planta baja) o, si no hay, el muro opuesto */
  if (!plan.big) return;
  const fxx = plan.fx, fzz = plan.fz, onB = (r) => { const o = []; if (Math.abs(r.rect.x1 - fxx) < EPS) o.push('x1'); if (Math.abs(r.rect.x0 + fxx) < EPS) o.push('x0'); if (Math.abs(r.rect.z1 - fzz) < EPS) o.push('z1'); if (Math.abs(r.rect.z0 + fzz) < EPS) o.push('z0'); return o; };
  const mainSide = m.nx > 0 ? 'x1' : m.nx < 0 ? 'x0' : m.nz > 0 ? 'z1' : 'z0';
  const cands = []; for (const r of f.rooms) for (const s of onB(r)) { if (s === mainSide) continue; const L = SIDE_AX[s] === 'x' ? rd(r.rect) : rw(r.rect); if (L < 1.6) continue; const pref = r.core !== undefined ? 0 : r.hub ? 1 : isSmall(r.kind) ? 3 : 2; cands.push({ r, s, L, pref, dist: Math.hypot((r.rect.x0 + r.rect.x1) / 2 - m.x, (r.rect.z0 + r.rect.z1) / 2 - m.z) }); }
  cands.sort((p, q) => p.pref - q.pref || q.dist - p.dist);
  const used = new Set(); let n = 0;
  for (const cnd of cands) { if (n >= (plan.nFloors >= 3 || area(plan.cores.length ? plan.cores[0].rect : { x0: 0, x1: 0, z0: 0, z1: 0 }) ? 2 : 1)) break; if (used.has(cnd.r.id)) continue; if (cnd.r.core === undefined && cands.some((o) => o.r.core !== undefined) && n >= 1 && cnd.pref > 1) continue;
    const r = cnd.r, s = cnd.s, ax2 = SIDE_AX[s], cc = s === 'x1' ? r.rect.x1 : s === 'x0' ? r.rect.x0 : s === 'z1' ? r.rect.z1 : r.rect.z0, lo = ax2 === 'x' ? r.rect.z0 : r.rect.x0, hi = ax2 === 'x' ? r.rect.z1 : r.rect.x1, mid = (lo + hi) / 2, ww = Math.min(1.1, hi - lo - .6);
    const x = ax2 === 'x' ? cc : mid, z = ax2 === 'x' ? mid : cc, nn = { x1: [1, 0], x0: [-1, 0], z1: [0, 1], z0: [0, -1] }[s];
    f.doors.push({ id: 'exit' + (++n), a: r.id, b: null, ax: ax2, c: cc, a0: sn(mid - ww / 2), a1: sn(mid + ww / 2), x, z, w: ww, h: 2.2, kind: 'exit', open: false, locked: null, nx: nn[0], nz: nn[1], exterior: true, emergency: true }); used.add(r.id); }
}

/* ---------------------------------------------------------------- salidas libres de escalera (Pulido 82)
   Las salidas de emergencia se colocan antes de trazar las escaleras; si una cae donde el tramo ya ha subido >= 25 cm y aun no pasa de 2,4 m (peldaños o descansillo
   bajo el que no cabe la puerta), se desliza a lo largo del muro hasta un hueco libre o, si no hay, se cambia por otra sala sin escalera. */
const stairBlocks = (f, z) => f.surfaces.some((q) => q.stair && q.y - f.y > .25 && q.y - f.y < 2.4 && q.x0 < z.x1 && q.x1 > z.x0 && q.z0 < z.z1 && q.z1 > z.z0);
const exitZone = (ax, c, a0, a1, nx, nz) => { const D = .95; return ax === 'x' ? { x0: Math.min(c, c - nx * D), x1: Math.max(c, c - nx * D), z0: a0, z1: a1 } : { z0: Math.min(c, c - nz * D), z1: Math.max(c, c - nz * D), x0: a0, x1: a1 }; };
function fixExits(plan, f) {
  const bad = f.doors.filter((d) => d.emergency && stairBlocks(f, exitZone(d.ax, d.c, d.a0, d.a1, d.nx, d.nz)));
  if (!bad.length) return;
  for (const d of bad) {
    const r = f.byId.get(d.a), lo = d.ax === 'x' ? r.rect.z0 : r.rect.x0, hi = d.ax === 'x' ? r.rect.z1 : r.rect.x1, mid = (d.a0 + d.a1) / 2; let moved = false;
    for (let off = .3; off <= (hi - lo) / 2 && !moved; off += .3) for (const sg of [1, -1]) { const m = mid + sg * off; if (m - d.w / 2 < lo + .3 || m + d.w / 2 > hi - .3) continue; const a0 = sn(m - d.w / 2), a1 = sn(m + d.w / 2); if (stairBlocks(f, exitZone(d.ax, d.c, a0, a1, d.nx, d.nz))) continue; d.a0 = a0; d.a1 = a1; if (d.ax === 'x') d.z = m; else d.x = m; moved = true; break; }
    if (moved) continue;
    f.doors.splice(f.doors.indexOf(d), 1); const fxx = plan.fx, fzz = plan.fz, mainSide = plan.main.nx > 0 ? 'x1' : plan.main.nx < 0 ? 'x0' : plan.main.nz > 0 ? 'z1' : 'z0';
    const onB = (q) => { const o = []; if (Math.abs(q.rect.x1 - fxx) < EPS) o.push('x1'); if (Math.abs(q.rect.x0 + fxx) < EPS) o.push('x0'); if (Math.abs(q.rect.z1 - fzz) < EPS) o.push('z1'); if (Math.abs(q.rect.z0 + fzz) < EPS) o.push('z0'); return o; };
    const have = new Set(f.doors.filter((q) => q.emergency).map((q) => q.a)); let placed = false;
    for (const q of [...f.rooms].filter((x) => x.core === undefined && !have.has(x.id)).sort((a, b) => (a.hub ? 0 : 1) - (b.hub ? 0 : 1))) { if (placed) break; for (const sd of onB(q)) { if (sd === mainSide) continue; const ax2 = SIDE_AX[sd], L = ax2 === 'x' ? rd(q.rect) : rw(q.rect); if (L < 1.6) continue;
      const cc = sd === 'x1' ? q.rect.x1 : sd === 'x0' ? q.rect.x0 : sd === 'z1' ? q.rect.z1 : q.rect.z0, lo2 = ax2 === 'x' ? q.rect.z0 : q.rect.x0, hi2 = ax2 === 'x' ? q.rect.z1 : q.rect.x1, m2 = (lo2 + hi2) / 2, ww = Math.min(1.1, hi2 - lo2 - .6), nn = { x1: [1, 0], x0: [-1, 0], z1: [0, 1], z0: [0, -1] }[sd];
      f.doors.push({ id: d.id, a: q.id, b: null, ax: ax2, c: cc, a0: sn(m2 - ww / 2), a1: sn(m2 + ww / 2), x: ax2 === 'x' ? cc : m2, z: ax2 === 'x' ? m2 : cc, w: ww, h: 2.2, kind: 'exit', open: false, locked: null, nx: nn[0], nz: nn[1], exterior: true, emergency: true }); placed = true; break; } }
  }
}

const bothZone = (d) => { const D = .95; return d.ax === 'x' ? { x0: d.c - D, x1: d.c + D, z0: d.a0, z1: d.a1 } : { z0: d.c - D, z1: d.c + D, x0: d.a0, x1: d.a1 }; };
function fixStairDoors(f) {
  const connectedWithout = (skip) => { const m = new Map(f.rooms.map((r) => [r.id, []])); for (const d of f.doors) { if (d === skip || !d.b) continue; m.get(d.a).push(d.b); m.get(d.b).push(d.a); } for (const e of f.openEdges) { m.get(e.room).push(e.other); m.get(e.other).push(e.room); }
    const seen = new Set([f.rooms[0].id]), q = [f.rooms[0].id]; while (q.length) for (const n of m.get(q.pop())) if (!seen.has(n)) { seen.add(n); q.push(n); } return seen.size === f.rooms.length; };
  for (const d of f.doors.filter((q) => q.kind === 'door' && q.b && !q.main && !q.emergency)) {
    if (!stairBlocks(f, bothZone(d))) continue;
    const ra = f.byId.get(d.a), rb = f.byId.get(d.b), lo = Math.max(d.ax === 'x' ? Math.max(ra.rect.z0, rb.rect.z0) : Math.max(ra.rect.x0, rb.rect.x0)), hi = d.ax === 'x' ? Math.min(ra.rect.z1, rb.rect.z1) : Math.min(ra.rect.x1, rb.rect.x1), mid = (d.a0 + d.a1) / 2; let moved = false;
    for (let off = .25; off <= (hi - lo) / 2 && !moved; off += .25) for (const sg of [1, -1]) { const m = mid + sg * off; if (m - d.w / 2 < lo + .25 || m + d.w / 2 > hi - .25) continue; const t = { ...d, a0: sn(m - d.w / 2), a1: sn(m + d.w / 2) }; if (stairBlocks(f, bothZone(t))) continue; d.a0 = t.a0; d.a1 = t.a1; if (d.ax === 'x') d.z = m; else d.x = m; moved = true; break; }
    if (!moved && connectedWithout(d)) f.doors.splice(f.doors.indexOf(d), 1);
  }
}

/* Pulido 89: una estancia privada (salon, dormitorio, cocina...) no abre su puerta al hueco de la escalera/ascensor: su acceso es el pasillo o el vestibulo.
   Se quita esa puerta si la estancia sigue conectada por otra (es el caso de los pisos de los extremos, cuyo "padre" de layout era el nucleo). */
const CORE_OK = new Set(['corridor', 'hall', 'lobby', 'hub', 'landing', 'stair', 'lift', 'reception', 'foyer', 'vestibule', 'gate_hall', 'nave', 'entry']);
function fixCoreDoors(f) {
  const isCore = (r) => r && (r.core !== undefined || r.kind === 'stair' || r.kind === 'landing' || r.kind === 'lift');
  const connectedWithout = (skip) => { const m = new Map(f.rooms.map((r) => [r.id, []])); for (const d of f.doors) { if (d === skip || !d.b) continue; m.get(d.a).push(d.b); m.get(d.b).push(d.a); } for (const e of f.openEdges) { m.get(e.room).push(e.other); m.get(e.other).push(e.room); }
    const seen = new Set([f.rooms[0].id]), q = [f.rooms[0].id]; while (q.length) for (const n of m.get(q.pop())) if (!seen.has(n)) { seen.add(n); q.push(n); } return seen.size === f.rooms.length; };
  for (const d of f.doors.filter((q) => q.kind === 'door' && q.b && !q.main && !q.emergency)) {
    const ra = f.byId.get(d.a), rb = f.byId.get(d.b); if (!ra || !rb) continue; const ca = isCore(ra), cb = isCore(rb); if (ca === cb) continue; const o = ca ? rb : ra; if (CORE_OK.has(o.kind) || o.hub) continue;
    if (connectedWithout(d)) f.doors.splice(f.doors.indexOf(d), 1);
  }
}

/* ---------------------------------------------------------------- escaleras */
function buildStairs(plan, f, cd) {
  const { fh, nFloors } = plan, k = f.k, y0 = f.y, top = f.top;
  for (const cr of f.cores) {
    const R0 = cr.rect, nrm = { x0: [-1, 0], x1: [1, 0], z0: [0, -1], z1: [0, 1] }[cr.open], d = [-nrm[0], -nrm[1]], a = [-d[1], d[0]]; /* d = hacia dentro del núcleo, a = a lo ancho */
    const O = cr.open === 'x0' ? [R0.x0, cz(R0)] : cr.open === 'x1' ? [R0.x1, cz(R0)] : cr.open === 'z0' ? [cx(R0), R0.z0] : [cx(R0), R0.z1];
    const P = (u, v) => [O[0] + a[0] * u + d[0] * v, O[1] + a[1] * u + d[1] * v], rect = (u0, v0, u1, v1) => { const p = P(u0, v0), q = P(u1, v1); return R(p[0], p[1], q[0], q[1]); };
    const wl = WALL_INT / 2, W2 = (cr.open[0] === 'z' ? rw(R0) : rd(R0)) / 2, fw = cd.fw, vA = cd.vA, Lc = cd.Lc, uA0 = -W2 + wl, uB1 = W2 - wl;
    const info = { cr, d, a, O, P, rect, fw, vA, Lc, uA: [uA0, uA0 + fw], uB: [uB1 - fw, uB1], landV: [vA, Lc - wl], y0, fh, cd, uAB: [uA0, uB1] };
    cr.geo = info; f.stairs.push(info);
    const flat = (r, yy, tag) => f.surfaces.push({ ...r, y: yy, room: cr.room, stair: tag });
    if (!top) {
      const rA = rect(info.uA[0], 0, info.uA[1], vA), rB = rect(info.uB[0], 0, info.uB[1], vA), rL = rect(uA0, vA, uB1, Lc - wl);
      f.ramps.push({ rect: rA, axis: Math.abs(d[0]) > 0 ? 'x' : 'z', from: Math.abs(d[0]) > 0 ? O[0] : O[1], dir: Math.abs(d[0]) > 0 ? d[0] : d[1], len: vA, ya: y0, yb: y0 + fh / 2, room: cr.room, tag: 'A' });
      f.ramps.push({ rect: rB, axis: Math.abs(d[0]) > 0 ? 'x' : 'z', from: Math.abs(d[0]) > 0 ? O[0] : O[1], dir: Math.abs(d[0]) > 0 ? d[0] : d[1], len: vA, ya: y0 + fh, yb: y0 + fh / 2, room: cr.room, tag: 'B' });
      flat(rL, y0 + fh / 2, 'landing'); info.rects = { A: rA, B: rB, L: rL };
    }
    /* barandilla en la planta superior (hueco sobre el tramo A) */
    if (top && k > 0) info.rail = rect(info.uA[0] - .05, 0, info.uA[1] + .05, .12);
  }
}
/* altura del suelo caminable en (x, z) para una planta; devuelve el mayor y <= maxY (o null) */
export function floorHeightAt(f, x, z, maxY) {
  let best = null;
  for (const s of f.surfaces) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && s.y <= maxY && (best === null || s.y > best)) best = s.y;
  for (const r of f.ramps) { const q = r.rect; if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue; const t = Math.max(0, Math.min(1, ((r.axis === 'x' ? x : z) - r.from) * r.dir / r.len)), yy = r.ya + (r.yb - r.ya) * t; if (yy <= maxY && (best === null || yy > best)) best = yy; }
  return best;
}

/* ---------------------------------------------------------------- ventanas */
function makeWindows(plan, f, rng) {
  const { style, fx, fz, fh } = plan, W = []; let wid = 0;
  const ext = (r) => ({ x1: Math.abs(r.x1 - fx) < EPS, x0: Math.abs(r.x0 + fx) < EPS, z1: Math.abs(r.z1 - fz) < EPS, z0: Math.abs(r.z0 + fz) < EPS });
  const clere = fh >= 6.5, sill = clere ? fh - 2.7 : (plan.fam === 'vivienda' || plan.fam === 'apartamentos' ? .9 : .85), wh = clere ? 1.5 : (fh > 4.2 ? 1.8 : 1.4);
  const unitFront = plan.b && plan.b.unit ? (plan.main.nz > .5 ? 'z1' : plan.main.nz < -.5 ? 'z0' : plan.main.nx > .5 ? 'x1' : 'x0') : null; /* tienda de hilera: solo el frente tiene escaparate, las medianeras no */
  for (const r of f.rooms) {
    if (noWindows(r.kind) || r.kind === 'closet') continue; const e = ext(r.rect);
    for (const s of ['x0', 'x1', 'z0', 'z1']) {
      if (!e[s]) continue; if (unitFront && s !== unitFront) continue; const ax = SIDE_AX[s], c = s === 'x1' ? r.rect.x1 : s === 'x0' ? r.rect.x0 : s === 'z1' ? r.rect.z1 : r.rect.z0, lo = ax === 'x' ? r.rect.z0 : r.rect.x0, hi = ax === 'x' ? r.rect.z1 : r.rect.x1;
      const Lw = ax === 'x' ? 2 * fz : 2 * fx, n = Math.max(2, Math.round(Lw / 4)), step = Lw / n, small = isSmall(r.kind);
      for (let i = 0; i < n; i++) {
        const a = -Lw / 2 + step * (i + .5), ww = small ? .7 : unitFront ? Math.min(2.6, step * .72) : Math.min(1.7, step * .45); if (a - ww / 2 < lo + .35 || a + ww / 2 > hi - .35) continue;
        if (f.doors.some((d) => d.ax === ax && Math.abs(d.c - c) < .5 && d.a0 < a + ww / 2 + .5 && d.a1 > a - ww / 2 - .5)) continue;
        if (f.openEdges.some((o) => o.ax === ax && Math.abs(o.c - c) < .5 && o.a0 < a + 1 && o.a1 > a - 1)) continue;
        W.push({ id: 'w' + f.k + '_' + (++wid), room: r.id, side: s, ax, c, a, w: ww, y0: small ? Math.min(1.6, fh - 1.2) : unitFront ? .35 : sill, h: small ? .6 : unitFront ? Math.min(2.4, fh - .9) : wh, kind: style.winKind, open: false, blind: false });
      }
    }
  }
  f.windows = W; for (const r of f.rooms) r.nWin = W.filter((q) => q.room === r.id).length;
}

/* ---------------------------------------------------------------- muros */
function buildWalls(plan, f) {
  const { fx, fz } = plan, lines = new Map(); /* clave ax|c -> intervalos */
  const add = (ax, c, a0, a1) => { const key = ax + '|' + c.toFixed(2); (lines.get(key) || lines.set(key, { ax, c, iv: [] }).get(key)).iv.push([a0, a1]); };
  for (const r of f.rooms) { const q = r.rect; add('z', q.z0, q.x0, q.x1); add('z', q.z1, q.x0, q.x1); add('x', q.x0, q.z0, q.z1); add('x', q.x1, q.z0, q.z1); }
  for (const l of lines.values()) { /* se restan los bordes abiertos */
    l.iv.sort((a, b) => a[0] - b[0]); const m = []; for (const v of l.iv) { const t = m[m.length - 1]; if (t && v[0] <= t[1] + EPS) t[1] = Math.max(t[1], v[1]); else m.push([v[0], v[1]]); }
    let spans = m; for (const o of f.openEdges) if (o.ax === l.ax && Math.abs(o.c - l.c) < .02) { const nx = []; for (const sp of spans) { if (o.a1 <= sp[0] + EPS || o.a0 >= sp[1] - EPS) { nx.push(sp); continue; } if (o.a0 > sp[0] + EPS) nx.push([sp[0], o.a0]); if (o.a1 < sp[1] - EPS) nx.push([o.a1, sp[1]]); } spans = nx; }
    const isExt = (l.ax === 'x' && (Math.abs(l.c - fx) < EPS || Math.abs(l.c + fx) < EPS)) || (l.ax === 'z' && (Math.abs(l.c - fz) < EPS || Math.abs(l.c + fz) < EPS));
    for (const sp of spans) { const wall = { ax: l.ax, c: l.c, a0: sp[0], a1: sp[1], ext: isExt, t: isExt ? WALL_EXT : WALL_INT, openings: [] };
      for (const d of f.doors) if (d.ax === l.ax && Math.abs(d.c - l.c) < .03 && d.a0 >= sp[0] - EPS && d.a1 <= sp[1] + EPS) wall.openings.push({ a0: d.a0, a1: d.a1, y0: 0, y1: d.h, type: d.kind === 'arch' ? 'arch' : 'door', ref: d.id });
      for (const w of f.windows) if (w.ax === l.ax && Math.abs(w.c - l.c) < .03 && w.a - w.w / 2 >= sp[0] - EPS && w.a + w.w / 2 <= sp[1] + EPS) wall.openings.push({ a0: w.a - w.w / 2, a1: w.a + w.w / 2, y0: w.y0, y1: w.y0 + w.h, type: 'window', ref: w.id });
      wall.openings.sort((p, q) => p.a0 - q.a0); f.walls.push(wall); }
  }
}
