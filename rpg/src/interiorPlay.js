/* RPG · combate dentro de edificios: guardias con nivel en los edificios hostiles (almacenes, fabricas, bunkeres...), disparo/melee del jugador,
   IA con paredes y vision, sigilo y botin. Vive en el marco LOCAL del edificio del controlador de interiores de worldgen. */
import * as THREE from 'three';
import { Walker, EYE } from '../../worldgen/src/interior/collide.js';
import { enemyMesh } from '../../worldgen/src/play/foot.js';
import { pelletDirs, rayCylinder } from '../../worldgen/src/play/weapons.js';
import { noise, visibility, STATE } from './stealth.js';
import { guardCount, spawnSpots, blockedSeg, rayBoxes, pushOut, localDir } from './interiorFight.js';

export class InteriorFight {
  constructor(rpg) {
    this.rpg = rpg; this.play = rpg.play; this.v = rpg.v; this.ic = this.v.interior; this.list = []; this.pending = null; this.held = false; this.gw = null; this.flash = 0;
    const ic = this.ic; if (!ic) return; const enter0 = ic.onEnter, exit0 = ic.onExit;
    ic.onEnter = (b, plan) => { enter0 && enter0.call(ic, b, plan); this.pending = { b, plan }; }; ic.onExit = (id) => { exit0 && exit0.call(ic, id); this.clear(); };
    this._md = (e) => { if (e.button === 0 && ic.active && document.pointerLockElement) { this.held = true; this.fire(); } }; this._mu = (e) => { if (e.button === 0) this.held = false; };
    this._k = (e) => { if (!ic.active || e.repeat) return; const f = rpg.foot;
      if (e.code === 'KeyR') f.gun && f.gun.reloadNow();
      else if (/^Digit[1-5]$/.test(e.code)) { const id = ['knife', 'sword', 'pistol', 'rifle', 'shotgun'][+e.code.slice(5) - 1]; if (f.owned && f.owned.has(id) && f.guns[id]) { f.cur = id; rpg.toast(f.gun.def.name); } }
      else if (e.code === 'KeyE') this.lootNear(); };
    addEventListener('mousedown', this._md); addEventListener('mouseup', this._mu); addEventListener('keydown', this._k);
  }
  get foot() { return this.rpg.foot; }
  spawnAll() {
    const { b, plan } = this.pending, ic = this.ic, w = ic.walker; this.pending = null; this.gw = new Walker(plan); const rpg = this.rpg;
    const area = (b.dimensions && b.dimensions.width * b.dimensions.depth) || 200, n = guardCount(b.archetype, area); if (!n || !ic.group) return;
    const floors = []; for (let k = 0; k < plan.nFloors; k++) { const f = plan.floor(k); floors.push({ k, rooms: f.rooms, boxes: this.gw.boxes(k) }); }
    const spots = spawnSpots(floors, n, rpg.rnd, { k: 0, x: w.x, z: w.z }), lvl0 = Math.max(1, Math.round(1 + Math.hypot(b.position.x - rpg.cx, b.position.z - rpg.cz) / rpg.lpm) + 1);
    const kinds = ['gunner', 'thug', 'trooper', 'gunner', 'trooper'];
    spots.forEach((s, i) => { const kind = kinds[i % kinds.length], e = rpg.makeEnemy(kind, s.x, plan.fh * s.k, s.z, Math.max(1, lvl0 + Math.round((rpg.rnd() - .5) * 2)));
      e.hd = rpg.rnd() * 6.28; e.k = s.k; e.floorK = s.k; e.mesh = enemyMesh(kind); ic.group.add(e.mesh); this.list.push(e); });
    if (this.list.length) rpg.toast(`Hay ${this.list.length} guardias dentro. Disparas con clic, R recarga, 1-5 arma`);
  }
  clear() { for (const e of this.list) e.mesh && e.mesh.removeFromParent(); this.list = []; this.pending = null; this.held = false; }
  boxesAt(k) { return this.gw.boxes(k); }
  env() {
    if (this._env) return this._env; const me = this, rpg = this.rpg;
    return (this._env = { cur: null, ground: (x, z) => { const e = me._cur, g = me.gw.groundAt(x, z, e.y); return g === null ? e.y : g; },
      collide: (q, r) => { const e = me._cur; pushOut(q, r || .4, me.boxesAt(e.floorK)); },
      blocked: (a, b) => blockedSeg(a, b, me.boxesAt(me._cur.floorK)), los: (a, b) => blockedSeg(a, b, me.boxesAt(me._cur.floorK)), rnd: () => rpg.rnd(),
      onShoot: (e, ok, dmg) => { rpg.foot.sfx && rpg.foot.sfx.shot && rpg.foot.sfx.shot('pistol', .4); if (ok) rpg.foot.hurt(dmg, e); }, onMelee: (e, dmg) => rpg.foot.hurt(dmg, e) });
  }
  update(dt) {
    const ic = this.ic, rpg = this.rpg; if (!ic || !ic.active) { if (this.list.length) this.clear(); return; }
    if (this.pending && ic.group) this.spawnAll(); const w = ic.walker, f = this.foot; if (f.gun && f.gun.update) f.gun.update(dt); if (this.flash > 0) this.flash -= dt;
    if (this.held && f.gun && f.gun.def.auto) this.fire();
    const k = this.v.keys || {}, vis = visibility({ crouch: !!(k.ControlLeft || k.KeyC), mov: (k.KeyW || k.KeyA || k.KeyS || k.KeyD) ? (k.ShiftLeft ? 2 : 1) : 0, light: .7, rank: rpg.ch.ranks.sigilo + rpg.ch.gearBonus('sigilo'), attr: rpg.ch.attrs.des });
    const pl = { x: w.x, y: w.y, z: w.z, hp: f.hp, sneak: !!(k.ControlLeft || k.KeyC) }, env = this.env();
    for (const e of this.list) { this._cur = e; const near = Math.abs(e.floorK - w.k) <= 1;
      if (!e.dead && near) { const g = e.guard; if (g && g.state !== STATE.ALERT) { g.x = e.x; g.z = e.z; g.hd = e.hd; rpg.detect(e, pl, vis, dt, blockedSeg({ x: e.x, z: e.z }, { x: w.x, z: w.z }, this.boxesAt(e.floorK))); }
        e.step(dt, pl, env); } else if (e.dead) e.step(dt, pl, env);
      const m = e.mesh; if (!m) continue; m.visible = ic.storeys.has(e.floorK) && (!e.dead || e.deadT < 9); m.position.set(e.x, e.y, e.z); m.rotation.y = e.hd; const ud = m.userData; if (ud && ud.legL && !e.dead) { const sw = Math.sin(this.rpg.t * 9 + e.x) * (e.speed > .3 ? .7 : 0); ud.legL.rotation.x = sw; ud.legR.rotation.x = -sw; if (!e.k.ranged) { ud.armL.rotation.x = -sw; ud.armR.rotation.x = sw; } else ud.armL.rotation.x = -sw * .4; }
      if (e.dead) { const t = Math.min(1, e.deadT / .45); m.rotation.x = -Math.PI / 2 * t * t; m.position.y = e.y + .2 * t; } }
    if (f.hp <= 0) { this.clear(); ic.exitNow(); }
  }
  /* disparo o golpe desde la camara. Rayos en el marco local del edificio */
  fire() {
    const ic = this.ic, rpg = this.rpg, f = this.foot, g = f.gun; if (!ic.active || !g || f.hp <= 0) return; const def = g.def, w = ic.walker; if (!g.trigger()) return;
    const o = { x: w.x, y: w.y + EYE, z: w.z }, d = localDir(this.v.yaw, this.v.pitch, ic.b.rotation), boxes = this.boxesAt(w.k), live = this.list.filter((e) => !e.dead && Math.abs(e.floorK - w.k) <= 1);
    if (def.melee) { let best = null, bd = def.reach; for (const e of live) { const dx = e.x - o.x, dz = e.z - o.z, dist = Math.hypot(dx, dz), dot = (dx * d.x + dz * d.z) / (dist * Math.hypot(d.x, d.z) || 1); if (dist < bd && dot > Math.cos(def.arc)) { bd = dist; best = e; } }
      f.sfx.shot && f.sfx.shot(def.id, 1); if (best) { const sneak = best.guard && best.guard.state !== STATE.ALERT, dead = best.hit(def.dmg * (sneak ? 3 : 1)); if (dead) f.onKill(best); } return; }
    f.sfx.shot && f.sfx.shot(def.id, 1); this.flash = .05; noise(live.map((e) => e.guard).filter(Boolean), { x: w.x, z: w.z }, 30);
    for (const dir of pelletDirs(def, d, false, rpg.rnd)) { const wall = rayBoxes(o.x, o.z, dir.x, dir.z, boxes, def.range); let best = null, bt = Math.min(def.range, isFinite(wall) ? wall : 1e9);
      for (const e of live) { if (e.floorK !== w.k && Math.abs(e.y - w.y) > 2.5) continue; const t = rayCylinder(o, dir, e.cyl, bt); if (t !== null && t !== undefined && t < bt) { bt = t; best = e; } }
      if (best) { const y = o.y + dir.y * bt, dead = best.hit(def.dmg * (y > best.y + 1.45 ? 2 : 1)); f.hitMarker = .18; if (dead) f.onKill(best); } }
  }
  lootNear() {
    const w = this.ic.walker; for (const e of this.list) if (e.dead && e.loot && !e.loot.taken && Math.hypot(e.x - w.x, e.z - w.z) < 2.2 && Math.abs(e.y - w.y) < 2.5) return this.rpg.lootBody(e);
    return false;
  }
  nearCorpse() { const w = this.ic && this.ic.active && this.ic.walker; if (!w) return null; return this.list.find((e) => e.dead && e.loot && !e.loot.taken && Math.hypot(e.x - w.x, e.z - w.z) < 2.2 && Math.abs(e.y - w.y) < 2.5) || null; }
  dispose() { removeEventListener('mousedown', this._md); removeEventListener('mouseup', this._mu); removeEventListener('keydown', this._k); this.clear(); }
}
