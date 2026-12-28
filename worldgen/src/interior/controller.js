/* Controlador del interior (Pulido 64): entrada/salida, vista en primera persona, luces, interactivos, ocupantes, HUD. THREE + DOM opcional.
   Ninguna parte se ejecuta si no se entra a un edificio: el comportamiento por defecto del visor no cambia. */
import * as THREE from 'three';
import { planInterior } from './decorate.js';
import { archInfo } from './archetypes.js';
import { findBuilding, doorOf } from './plan.js';
import { shopUnits } from './units.js';
import { Walker, pickInteract, EYE } from './collide.js';
import { buildStorey, makeMaterials, setRoomLight, DoorSet, OccMesh } from './mesh.js';
import { OccSim, HOURS } from './sim.js';
import { GlbOcc, hasGlbPeople } from './glbOcc.js';
import { noWindows } from './program.js';

const MAX_LIGHTS = 6;
export const ENTER_DIST = 2.3;

/* caché perezosa por mundo: nunca enumerable (no entra en worldDigest ni en JSON) */
export function interiorsOf(world) {
  if (!world.interiors) Object.defineProperty(world, 'interiors', { value: new Map(), enumerable: false, configurable: true });
  return world.interiors;
}
export function getInterior(world, b) { const c = interiorsOf(world); let p = c.get(b.id); if (!p) { p = planInterior(world, b); c.set(b.id, p); if (c.size > 6) { const k = c.keys().next().value; if (k !== b.id) c.delete(k); } } return p; }

function makeHud(doc) {
  if (!doc) return { prompt() {}, msg(t) { this.log.push(t); }, inv() {}, show() {}, fade() {}, dispose() {}, log: [] };
  const el = doc.createElement('div'); el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;font:15px system-ui;color:#fff;display:none';
  el.innerHTML = '<div id="ih_p" style="position:absolute;left:50%;top:60%;transform:translateX(-50%);background:#000a;padding:6px 14px;border-radius:8px;display:none"></div><div id="ih_m" style="position:absolute;left:50%;top:72%;transform:translateX(-50%);max-width:70vw;text-align:center;text-shadow:0 1px 3px #000"></div><div id="ih_i" style="position:absolute;left:10px;bottom:10px;background:#000a;padding:4px 10px;border-radius:8px;display:none"></div><div id="ih_f" style="position:absolute;inset:0;background:#000;opacity:0;transition:opacity .25s"></div>';
  doc.body.appendChild(el); const q = (id) => el.querySelector('#' + id); let mt = 0;
  return { log: [], el, prompt(t) { const p = q('ih_p'); p.style.display = t ? 'block' : 'none'; if (t) p.textContent = t; }, msg(t) { this.log.push(t); const m = q('ih_m'); m.textContent = t; clearTimeout(mt); mt = setTimeout(() => { m.textContent = ''; }, 4500); },
    inv(list) { const i = q('ih_i'); i.style.display = list.length ? 'block' : 'none'; i.textContent = 'Inventario: ' + list.map((x) => x.label).join(', '); }, show(v) { el.style.display = v ? 'block' : 'none'; }, fade(v) { q('ih_f').style.opacity = v ? 1 : 0; }, dispose() { el.remove(); } };
}

export class InteriorController {
  constructor(viewer, opt = {}) {
    this.v = viewer; this.active = false; this.plan = null; this.b = null; this.group = null; this.storeys = new Map(); this.walker = null; this.inv = []; this.roomOn = new Map(); this.t = 0; this.scan = 0; this.nearest = null;
    this.mobile = !!viewer.P; this.lite = this.mobile; this.hud = opt.hud || makeHud(typeof document !== 'undefined' ? document : null); this.mats = null; this.lights = []; this.saved = null; this.busy = false; this.stats = { tris: 0, draws: 0 };
    this._onKey = (e) => { if (e.code === 'KeyE') this.interact(false); else if (e.code === 'KeyQ') this.interact(true); else if (e.code === 'KeyF' && this.active) this.exitNow(); };
    if (typeof addEventListener !== 'undefined') addEventListener('keydown', this._onKey);
  }
  get world() { return this.v.world; }

  /* ---------------- entrada ---------------- */
  /* edificio entrable con la puerta principal a < ENTER_DIST de la posición y mirando hacia ella; devuelve {b, d} */
  doorTarget() {
    const w = this.world, foc = this.v.focus || null, p = foc || this.v.pos, yaw = this.v.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw); let best = null, bd = 1e9; /* Pulido 91: en tercera persona (modo jugable) la referencia es el personaje, no la camara */
    const cand = this._cand || (this._cand = w.buildings.filter((q) => q.archetype !== 'shop_row').concat(shopUnits(w)));
    for (const b of cand) { const dx = p.x - b.position.x, dz = p.z - b.position.z, R = Math.max(b.dimensions.width, b.dimensions.depth); if (dx * dx + dz * dz > (R * .75 + 6) ** 2) continue; if (archInfo(b.archetype).lay === 'none') continue;
      const dd = doorOf(w, b), cr = Math.cos(b.rotation), sr = Math.sin(b.rotation), hw = b.dimensions.width / 2 * (b.archetype === 'jp_house' ? .82 : 1), hd = b.dimensions.depth / 2 * (b.archetype === 'jp_house' ? .82 : 1);
      const lx = [0, hw, 0, -hw][dd.side], lz = [hd, 0, -hd, 0][dd.side], nx = [0, 1, 0, -1][dd.side], nz = [1, 0, -1, 0][dd.side];
      const wx = b.position.x + lx * cr + lz * sr, wz = b.position.z - lx * sr + lz * cr, wnx = nx * cr + nz * sr, wnz = -nx * sr + nz * cr, d = Math.hypot(wx - p.x, wz - p.z);
      if (d > ENTER_DIST || d >= bd) continue; if (!foc && (wx - p.x) * fx + (wz - p.z) * fz < d * .3) continue; if (Math.abs(p.y - 1.7 - (b.position.y - (dd.drop || 0))) > 3) continue; void wnx; void wnz; bd = d; best = { b, d }; }
    return best;
  }
  update(dt) { /* llamado cada fotograma desde Viewer.frame */
    if (this.active) return;
    this.scan -= dt; if (this.scan > 0 || !this.world || (this.v.mode !== 'walk' && this.v.mode !== 'play')) return; this.scan = .2;
    if (this.v.focus === false) { this.nearest = null; this.hud.show(false); return; } /* conduciendo: no se entra a edificios */
    const t = this.doorTarget(); this.nearest = t; this.hud.show(!!t); this.hud.prompt(t ? 'E: entrar' + (t.b.name && t.b.unit ? ' · ' + t.b.name : (this.world.services && (this.world.services.find((q) => q.buildingId === t.b.id) || {}).name ? ' · ' + this.world.services.find((q) => q.buildingId === t.b.id).name : '')) : '');
  }
  async enter(id, opt = {}) {
    if (this.busy) return false; if (String(id).includes('#')) shopUnits(this.world); const b = findBuilding(this.world, id); if (!b) return false; const plan = getInterior(this.world, b); if (!plan.enterable) { this.hud.msg('No se puede entrar: ' + (plan.reason || 'edificio sin interior')); return false; }
    this.busy = true; this.hud.fade(true); if (typeof setTimeout !== 'undefined' && !opt.sync) await new Promise((r) => setTimeout(r, 260));
    if (this.active) this.teardown(); this.setup(b, plan, opt); this.hud.fade(false); this.busy = false; return true;
  }
  setup(b, plan, opt = {}) {
    const v = this.v; this.onEnter?.(b, plan); this.b = b; this.plan = plan; this.active = true; this.mats = this.mats || makeMaterials({ mobile: this.mobile });
    this.exitPos = { x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: v.yaw, pitch: v.pitch }; this.saved = { sun: v.sun.intensity, sunCast: v.sun.castShadow, hemi: v.hemi.intensity, mode: v.mode, sunVis: v.sun.visible };
    this.group = new THREE.Group(); this.group.name = 'interior'; this.group.position.set(b.position.x, b.position.y, b.position.z); this.group.rotation.y = b.rotation; v.scene.add(this.group); v.setCut?.(b);
    this.doors = new DoorSet(plan, this.mats, plan.style); this.occ = new OccSim(plan, plan.seed || 1); this.occMesh = new OccMesh(this.mobile ? 20 : 48); this.group.add(this.occMesh.group); this.occ.setHour(HOURS[v.todKey] ?? 12);
    this.glbOcc = null; if (!this.mobile && hasGlbPeople()) { const go = new GlbOcc(48); this.group.add(go.group); this.glbOcc = go; go.build((v.world && v.world.faction) || 'marik').then((r) => { if (r && this.glbOcc === go) this.occMesh.group.visible = false; }).catch((e) => { console.warn('interior: personas GLB', e); }); } /* Pulido 87 */
    for (let i = 0; i < MAX_LIGHTS; i++) { const l = new THREE.PointLight(0xffe2b0, 0, 11, 1.6); l.position.set(0, -50, 0); this.group.add(l); this.lights.push(l); }
    this.walker = new Walker(plan); const m = plan.main, x = m.x - m.nx * 1.0, z = m.z - m.nz * 1.0; this.walker.place(x, z, 0); this.curK = 0; this.ensure(0);
    if (opt.at) this.walker.place(opt.at.x, opt.at.z, opt.at.y || 0);
    if (opt.floor != null && !opt.at) { /* Pulido 76: acceso por la azotea -> llegas a la escalera de esa planta ('top' = la ultima) */
      const k = opt.floor === 'top' ? plan.nFloors - 1 : Math.max(0, Math.min(plan.nFloors - 1, opt.floor | 0)), sp = this.stairSpot(plan, k);
      this.walker.place(sp.x, sp.z, sp.y); this.curK = k; this.ensure(k); }
    const r = b.rotation; this.localYaw = Math.atan2(m.nx, m.nz); /* mirar hacia dentro: forward = (-sin, -cos) = -normal */ v.yaw = this.localYaw + r; v.pitch = 0;
    v.sun.visible = false; v.sun.castShadow = false; v.mode = 'walk'; this.applyLight(); this.hud.show(true); this.hud.prompt(''); this.hud.inv(this.inv); this.hud.msg(plan.info?.svcName || plan.b?.name || ('Interior: ' + b.archetype)); this.syncCam(); this.sync();
  }
  /* Pulido 89: punto firme junto al hueco de escalera (o al vestibulo si no hay escalera) de la planta k; sirve de llegada desde la azotea y de salida a ella */
  stairSpot(plan, k) {
    const f = plan.floor(k), hubId = f.hub && (f.hub.id || f.hub), room = f.rooms.find((r) => r.kind === 'stair') || f.rooms.find((r) => r.id === hubId) || f.rooms[0], R = room.rect;
    const cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2; let sx = cx, sz = cz, bd = 1e9; /* el hueco de la escalera no tiene suelo en plantas altas: se coloca en el suelo firme mas cercano (superficie con margen de 1 m) */
    for (const sf of f.surfaces) { if (sf.room === room.id) continue; const m = Math.min(1, (sf.x1 - sf.x0) / 2 - .05, (sf.z1 - sf.z0) / 2 - .05), qx = Math.max(sf.x0 + m, Math.min(sf.x1 - m, cx)), qz = Math.max(sf.z0 + m, Math.min(sf.z1 - m, cz)), d = Math.hypot(qx - cx, qz - cz); if (d < bd) { bd = d; sx = qx; sz = qz; } }
    return { x: sx, z: sz, y: f.y, k };
  }
  /* puerta de azotea de este edificio (la registra el anfitrion en viewer.roofDoors: id -> {x,y,z,yaw}) */
  roofDoor() { const m = this.v.roofDoors; return (m && this.b && m.get(this.b.id)) || null; }
  exitRoof() { const rd = this.roofDoor(); if (!rd || !this.active) return; const v = this.v; this.teardown(); v.pos.set(rd.x, rd.y + 1.7, rd.z); v.vel.set(0, 0, 0); v.yaw = rd.yaw; v.pitch = 0; v.onGround = false; v.mode = 'walk'; v.cam.position.copy(v.pos); v.cam.rotation.set(0, v.yaw, 0, 'YXZ'); }
  tod() { return this.v.tod || { win: 0, hemi: 1 }; }
  isDay() { return this.tod().win < .3; }
  lampOn(f, rid) { const s = this.roomOn.get(f.k + ':' + rid); if (s !== undefined) return s; const r = f.byId.get(rid); return !this.isDay() || !!(r && (noWindows(r.kind) || !f.windows.some((w) => w.room === rid))); }
  applyLight() { const v = this.v, t = this.tod(); v.hemi.intensity = Math.max(.55, (t.hemi || 1) * .7); }
  /* storeys visibles: la actual y las contiguas si hay núcleo de escalera/ascensor cerca */
  ensure(k) {
    const want = new Set([k]); const f = this.plan.floor(k); if (f && this.nearCore(f)) { if (k > 0) want.add(k - 1); if (k < this.plan.nFloors - 1) want.add(k + 1); }
    for (const kk of [...this.storeys.keys()]) if (!want.has(kk)) { const s = this.storeys.get(kk); this.group.remove(s.group); s.dispose(); this.storeys.delete(kk); this.occ.dropFloor(kk); }
    let rebuilt = false; for (const kk of want) if (!this.storeys.has(kk)) { const s = buildStorey(this.plan, kk, this.mats, { lite: this.lite }); this.storeys.set(kk, s); this.group.add(s.group); this.occ.addFloor(kk); this.relight(kk); rebuilt = true; }
    if (rebuilt || this._doorK !== k) { this._doorK = k; if (this.doors.mesh) this.group.remove(this.doors.mesh); this.group.add(this.doors.build([...want].map((q) => this.plan.floor(q)))); }
    let tris = 0, draws = 0; for (const s of this.storeys.values()) { tris += s.tris; draws += s.draws; } this.stats = { tris, draws, storeys: this.storeys.size };
  }
  nearCore(f) { const w = this.walker; return f.cores.some((c) => { const q = c.rect || c; return w.x > q.x0 - 7 && w.x < q.x1 + 7 && w.z > q.z0 - 7 && w.z < q.z1 + 7; }) || f.interact.some((i) => i.kind === 'lift' && Math.hypot(i.x - w.x, i.z - w.z) < 9); }
  relight(k) { const f = this.plan.floor(k), s = this.storeys.get(k); if (!s) return; for (const r of f.rooms) { const on = this.lampOn(f, r.id); setRoomLight(s, r.id, on ? 1 : this.isDay() ? .9 : .3, on); } }

  /* ---------------- salida ---------------- */
  exitNow(door) {
    if (!this.active) return; const v = this.v, b = this.b, plan = this.plan, w = this.world; let lx, lz, nx, nz;
    if (door) { lx = door.x + door.nx * 2.2; lz = door.z + door.nz * 2.2; nx = door.nx; nz = door.nz; } else { const m = plan.main; lx = m.x + m.nx * 2.2; lz = m.z + m.nz * 2.2; nx = m.nx; nz = m.nz; }
    const cr = Math.cos(b.rotation), sr = Math.sin(b.rotation), x = b.position.x + lx * cr + lz * sr, z = b.position.z - lx * sr + lz * cr, wnx = nx * cr + nz * sr, wnz = -nx * sr + nz * cr;
    this.teardown(); v.pos.set(x, Math.max(w.terrain.heightAt(x, z), 0.05) + 1.7, z); v.vel.set(0, 0, 0); v.yaw = Math.atan2(-wnx, -wnz) + Math.PI; v.pitch = 0; v.onGround = false; v.mode = 'walk';
    v.cam.position.copy(v.pos); v.cam.rotation.set(0, v.yaw, 0, 'YXZ');
  }
  teardown() {
    if (!this.active) return; const v = this.v, exId = this.b && this.b.id;
    for (const s of this.storeys.values()) s.dispose(); this.storeys.clear(); this.doors?.dispose(); this.occMesh?.dispose(); this.glbOcc?.dispose(); this.glbOcc = null; for (const l of this.lights) l.dispose?.(); this.lights = []; if (this.group) { v.scene.remove(this.group); this.group = null; }
    if (this.saved) { v.setCut?.(null); v.sun.visible = this.saved.sunVis; v.sun.castShadow = this.saved.sunCast; v.hemi.intensity = this.saved.hemi; v.setTod?.(v.todKey); } this.saved = null; this.active = false; this.plan = null; this.b = null; this.doors = null; this.occ = null; this.occMesh = null; this.walker = null;
    this.hud.prompt(''); this.hud.show(false); this.nearest = null; this.scan = 0; this.onExit?.(exId);
  }
  dispose() { this.teardown(); if (typeof removeEventListener !== 'undefined') removeEventListener('keydown', this._onKey); this.mats && Object.values(this.mats).forEach((m) => m.dispose()); this.mats = null; this.hud.dispose(); }

  /* ---------------- bucle ---------------- */
  step(dt) {
    if (!this.active) return; const v = this.v, w = this.walker, k = v.keys, b = this.b, r = b.rotation; this.t += dt;
    const ly = v.yaw - r, f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) + (v.analog ? v.analog.f : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + (v.analog ? v.analog.s : 0), sp = (k.ShiftLeft || k.ShiftRight ? 4.2 : 2.2);
    const fx = -Math.sin(ly), fz = -Math.cos(ly), rx = Math.cos(ly), rz = -Math.sin(ly), n = Math.hypot(f, s) || 1;
    w.step((fx * f + rx * s) / Math.max(1, n) * sp * dt, (fz * f + rz * s) / Math.max(1, n) * sp * dt, dt, !!k.Space);
    if (w.k !== this.curK) { this.curK = w.k; } this.ensure(this.curK); this.localYaw = ly;
    this.occ.step(dt, { x: w.x, z: w.z, k: w.k }); { const L = this.occ.list.filter((o) => this.storeys.has(o.def.floor)).map((o) => ({ ...o, y: o.y })); if (this.glbOcc && this.glbOcc.ready) this.glbOcc.update(L, this.t, 0, dt); else this.occMesh.update(L, this.t, 0); }
    this.doors.update(dt); this.syncCam(); this.updateLights(dt); this.updatePrompt();
  }
  syncCam() { const v = this.v, b = this.b, w = this.walker, c = Math.cos(b.rotation), s = Math.sin(b.rotation), y = w.y + EYE; v.pos.set(b.position.x + w.x * c + w.z * s, b.position.y + y, b.position.z - w.x * s + w.z * c); v.cam.position.copy(v.pos); v.cam.rotation.set(v.pitch, v.yaw, 0, 'YXZ'); }
  sync() { /* alias para pruebas */ }
  updateLights(dt) {
    this._lt = (this._lt || 0) - dt; if (this._lt > 0) return; this._lt = .25; const w = this.walker, f = this.plan.floor(this.curK), cand = [];
    for (const l of f.lights) { if (!this.lampOn(f, l.room)) continue; const d = Math.hypot(l.x - w.x, l.z - w.z); if (d < 16) cand.push([d, l]); } cand.sort((a, c) => a[0] - c[0]);
    this.lights.forEach((pl, i) => { const c = cand[i]; if (!c) { pl.intensity = 0; return; } pl.position.set(c[1].x, c[1].y - .3, c[1].z); pl.intensity = c[1].big ? 40 : 14; });
  }
  updatePrompt() {
    const w = this.walker, ly = this.localYaw, it = pickInteract(this.plan, this.curK, w.x, w.z, w.y, -Math.sin(ly), -Math.cos(ly)), item = this.itemNear(); this.cur = item ? { kind: 'item', item } : it; let t = '';
    if (!this.cur && this.curK === this.plan.nFloors - 1 && this.roofDoor()) { const sp = this.stairSpot(this.plan, this.curK); if (Math.hypot(sp.x - w.x, sp.z - w.z) < 2.6) this.cur = { kind: 'roof' }; }
    const k = this.cur && this.cur.kind;
    if (k === 'item') t = 'E: coger ' + item.label; else if (k === 'roof') t = 'E: salir a la azotea'; else if (k === 'main' || k === 'exit') t = 'E: salir'; else if (k === 'door') t = this.cur.door.locked && !this.hasKey(this.cur.door.locked.keyId) ? 'E: abrir (cerrada con llave)' : this.cur.door.open ? 'E: cerrar puerta' : 'E: abrir puerta';
    else if (k === 'switch') t = 'E: interruptor'; else if (k === 'lift') t = 'E: subir / Q: bajar'; else if (k === 'computer') t = 'E: usar ordenador'; else if (k === 'tv') t = 'E: encender/apagar'; else if (k === 'radio') t = 'E: gramola'; else if (k === 'lore') t = 'E: leer'; else if (k === 'bed' && this.cur.rest) t = 'E: dormir'; else if (k === 'drawer') t = this.cur.opened ? 'E: cajón abierto' : 'E: abrir cajón'; else if (k === 'window') t = 'E: mirar por la ventana'; else if (k === 'bed') t = 'E: examinar';
    this.hud.prompt(t);
  }
  itemNear() { const w = this.walker, f = this.plan.floor(this.curK), ly = this.localYaw; for (const it of f.items) { if (it.taken) continue; const dx = it.x - w.x, dz = it.z - w.z, d = Math.hypot(dx, dz); if (d < 1.4 && (d < .6 || (dx * -Math.sin(ly) + dz * -Math.cos(ly)) / d > .3)) return it; } return null; }
  hasKey(id) { return this.inv.some((q) => q.type === 'key' && q.keyId === id); }
  give(c) { if (!c) return false; this.inv.push(c); this.hud.inv(this.inv); return true; }

  /* ---------------- interacción (E / Q) ---------------- */
  interact(down) {
    if (!this.active) { if (!down && this.nearest && !this.busy) this.enter(this.nearest.b.id); return; }
    const c = this.cur; if (!c) return; const f = this.plan.floor(this.curK);
    if (c.kind === 'item') { c.item.taken = true; this.onItem?.(c.item); this.give({ type: c.item.type, keyId: c.item.keyId, label: c.item.label }); this.hud.msg('Has cogido: ' + c.item.label); this.rebuildFloor(this.curK); return; }
    switch (c.kind) {
      case 'roof': this.exitRoof(); break;
      case 'main': this.exitNow(); break;
      case 'exit': this.exitNow(c.door); break;
      case 'door': { const d = c.door; if (d.locked && !this.hasKey(d.locked.keyId)) { this.hud.msg('Cerrada con llave: ' + d.locked.label); break; } if (d.locked && !d.unlocked) { d.unlocked = true; this.hud.msg('Abres con la ' + d.locked.label.toLowerCase()); } d.open = !d.open; this.doors.set(d.id, d.open); break; }
      case 'switch': { const key = f.k + ':' + c.room, now = !this.lampOn(f, c.room); this.roomOn.set(key, now); this.relight(f.k); this._lt = 0; this.hud.msg(now ? 'Luz encendida' : 'Luz apagada'); break; }
      case 'lift': { const to = down ? this.curK - 1 : this.curK + 1; if (to < 0 || to >= this.plan.nFloors) { this.hud.msg(down ? 'Ya estás en la planta baja' : 'Última planta'); break; } this.liftTo(c, to); break; }
      case 'drawer': { if (c.opened) { this.hud.msg('El cajón está abierto.'); break; } c.opened = true; const o = c.content; if (!o) this.hud.msg('Está vacío.'); else if (o.type === 'doc') this.hud.msg(o.label + ': ' + o.text); else { this.give(o); this.hud.msg('Encuentras: ' + o.label); } break; }
      case 'tv': case 'radio': c.on = !c.on; this.hud.msg(c.on ? c.text : 'Apagado.'); break;
      case 'bed': if (c.rest) { this.sleep(c); break; } this.hud.msg(c.text); break;
      case 'computer': case 'lore': this.hud.msg(c.text); break;
      case 'window': this.hud.msg(c.text || 'Fuera se ve la calle.'); break;
      default: break;
    }
  }
  /* Pulido 81: dormir en una cama de hotel, pension o cuartel. De dia (mañana/mediodia) se echa una siesta hasta el atardecer; al atardecer o de noche se
     duerme hasta la mañana. onSleep({kind, name, price, from, to}) permite al anfitrion (el juego) cobrar o vetar: devuelve false para impedirlo. */
  sleep(c) {
    const v = this.v, info = this.plan.info || {}, from = v.todKey || 'noon', to = from === 'morning' || from === 'noon' ? 'sunset' : 'morning';
    if (this.busy) return; if (this.onSleep && this.onSleep({ kind: info.svc, name: info.svcName, price: info.svcPrice || 0, from, to }) === false) return;
    this.busy = true; this.hud.fade(true);
    const done = () => { v.setTod?.(to); v.sun.visible = false; v.sun.castShadow = false; this.applyLight(); this.occ.setHour(HOURS[to] ?? 12); this.hud.fade(false); this.busy = false;
      this.hud.msg(to === 'morning' ? 'Duermes toda la noche en ' + info.svcName + '. Amanece.' : 'Echas una siesta en ' + info.svcName + '. Se hace de tarde.'); };
    if (typeof setTimeout !== 'undefined' && !this.noWait) setTimeout(done, 700); else done();
  }
  liftTo(c, to) {
    const f2 = this.plan.floor(to), l2 = f2.interact.filter((i) => i.kind === 'lift').sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; if (!l2) { this.hud.msg('El ascensor no llega a esa planta.'); return; }
    const yaw = l2.item ? l2.item.yaw : 0, x = l2.x + Math.sin(yaw) * 1.5, z = l2.z + Math.cos(yaw) * 1.5; this.walker.place(x, z, f2.y); this.curK = to; this.ensure(to); this.hud.msg('Planta ' + to);
  }
  rebuildFloor(k) { const s = this.storeys.get(k); if (!s) return; this.group.remove(s.group); s.dispose(); this.storeys.delete(k); this.ensure(k); }
  /* para pruebas y arneses: recorrido de costes */
  info() { return { id: this.b?.id, floor: this.curK, ...this.stats, inv: this.inv.length }; }
}
