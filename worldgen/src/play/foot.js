/* Pulido 78: COMBATE A PIE del modo jugable. Armas (cuchillo, katana, pistola, fusil, escopeta), apuntar (clic derecho), disparo con rayo desde la camara,
   cuerpo a cuerpo en arco, vida y recarga, enemigos con IA (enemies.js) y sus mallas. Logica pura en weapons.js / enemies.js; aqui va lo que toca THREE y el DOM. */
import * as THREE from 'three';
import { WEAPONS, START_WEAPONS, ORDER, Gun, pelletDirs, rayCylinder, meleeTargets, backstab } from './weapons.js';
import { Enemy, ENEMY_KINDS } from './enemies.js';
import { easeYaw } from './physics.js';
import { buildCrowd } from '../crowd.js';
import { Sfx } from './sfx.js';

const AMMO_DROP = { pistol: 8, rifle: 20, shotgun: 3 };
const Z = new THREE.Vector3(0, 0, 1);
const mats = (() => { let M = null; return () => M || (M = { metal: new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: .38, metalness: .85 }), poly: new THREE.MeshStandardMaterial({ color: '#17191c', roughness: .7, metalness: .1 }), steel: new THREE.MeshStandardMaterial({ color: '#d4d9e0', roughness: .18, metalness: .95 }), wood: new THREE.MeshStandardMaterial({ color: '#6a452a', roughness: .65, metalness: .05 }), flash: new THREE.MeshBasicMaterial({ color: '#ffd36a' }), glow: new THREE.MeshBasicMaterial({ color: '#7fe6ff' }), skin: new THREE.MeshStandardMaterial({ color: '#c99a78', roughness: .8 }) }); })();
/* perfil lateral (x = hacia delante, y = arriba) extruido a lo ancho (z) con bisel, orientado para que delante sea +z local */
const prof = (pts, w, m, bev = .004) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); return new THREE.Mesh(g, m); };
const cyl = (r, len, m, x, y, z, seg = 14) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m); q.rotation.x = Math.PI / 2; q.position.set(x, y, z); return q; }; /* eje a lo largo de z */
const blob = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); return q; };

/* arma en la mano (apunta a +z local; origen en la empuñadura). Siluetas extruidas, cañones cilíndricos: nada de cajas */
export function weaponMesh(id) {
  const M = mats(), g = new THREE.Group(); let muz = .3;
  if (id === 'pistol') {
    g.add(prof([[-.06, .035], [.2, .035], [.215, .02], [.215, -.005], [.09, -.005], [.085, -.03], [.045, -.035], [.05, -.15], [.0, -.16], [-.045, -.15], [-.05, -.03], [-.07, .0]], .045, M.metal));
    g.add(prof([[-.055, -.03], [.05, -.03], [.052, -.14], [.0, -.15], [-.04, -.14]], .052, M.poly, .006)); g.add(cyl(.011, .06, M.metal, 0, .028, .235, 10)); g.add(blob(.008, M.metal, 0, .045, .19)); muz = .27;
  } else if (id === 'rifle') {
    g.add(prof([[-.3, .05], [-.12, .06], [-.1, .09], [.0, .09], [.0, .07], [.34, .07], [.34, .0], [.1, -.01], [.08, -.075], [.03, -.09], [.02, -.01], [-.1, -.02], [-.12, -.05], [-.3, -.09]], .06, M.poly));
    g.add(prof([[.1, -.01], [.2, -.01], [.2, -.2], [.15, -.21], [.095, -.07]], .045, M.metal, .005)); g.add(cyl(.016, .36, M.metal, 0, .045, .52, 12)); g.add(cyl(.026, .3, M.poly, 0, .035, .3, 12)); g.add(cyl(.02, .09, M.metal, 0, .045, .72, 10)); g.add(prof([[.0, .09], [.0, .13], [.07, .13], [.07, .09]], .02, M.metal, .003)); muz = .79;
  } else if (id === 'shotgun') {
    g.add(prof([[-.34, .03], [-.12, .045], [-.09, .02], [.0, .02], [.0, -.01], [-.05, -.06], [-.11, -.08], [-.34, -.1]], .05, M.wood)); g.add(prof([[-.09, .055], [.1, .055], [.1, -.02], [.0, -.03], [-.09, -.01]], .05, M.metal));
    g.add(cyl(.017, .78, M.metal, 0, .04, .46, 12)); g.add(cyl(.017, .62, M.metal, 0, .0, .38, 12)); g.add(cyl(.026, .2, M.wood, 0, -.02, .24, 12)); g.add(blob(.012, M.steel, 0, .066, .84)); muz = .86;
  } else if (id === 'knife') {
    g.add(prof([[0, .014], [.19, .014], [.27, -.004], [.19, -.026], [.0, -.016]], .006, M.steel, .002)); g.add(cyl(.016, .12, M.poly, 0, 0, -.04, 10)); g.add(prof([[-.005, .03], [.01, .03], [.01, -.03], [-.005, -.03]], .03, M.metal, .002)); muz = 0;
  } else if (id === 'sword') {
    g.add(prof([[0, .016], [.82, .012], [.97, -.006], [.82, -.018], [0, -.014]], .008, M.steel, .0025)); const e = prof([[.02, -.012], [.82, -.016], [.9, -.012], [.02, -.009]], .003, M.glow, .0005); g.add(e);
    g.add(cyl(.045, .016, M.metal, 0, 0, -.005, 20).rotateOnAxis(new THREE.Vector3(0, 0, 1), 0)); g.add(cyl(.018, .22, M.poly, 0, 0, -.12, 10)); g.add(blob(.026, M.metal, 0, 0, -.245)); muz = 0;
  }
  if (muz) { const f = new THREE.Mesh(new THREE.ConeGeometry(.06, .22, 8), M.flash); f.rotation.x = Math.PI / 2; f.visible = false; f.name = 'flash'; f.position.z = muz + .1; g.add(f); } return g;
}
/* respaldo SIN modelos (tests, PC sin GLB): humanoide de capsulas y esferas */
export function enemyMesh(kind) {
  const k = ENEMY_KINDS[kind], M = mats(), body = new THREE.MeshStandardMaterial({ color: k.color, roughness: .8 }), pants = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: .9 }), g = new THREE.Group();
  const lim = (r, len, m, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); const q = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 8), m); q.position.y = -(len / 2 + r); p.add(q); g.add(p); return p; };
  const legL = lim(.1, .62, pants, -.13, .92, 0), legR = lim(.1, .62, pants, .13, .92, 0), armL = lim(.07, .45, body, -.33, 1.5, 0), armR = lim(.07, .45, body, .33, 1.5, 0);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.23, .38, 4, 10), body); torso.position.y = 1.25; torso.scale.z = .75; g.add(torso); g.add(blob(.12, M.skin, 0, 1.75, 0, 1, 1.12, 1));
  let wm = null; if (k.ranged) { wm = weaponMesh(kind === 'trooper' ? 'rifle' : 'pistol'); wm.position.set(.28, 1.22, .3); g.add(wm); armR.rotation.x = -1.35; }
  g.rotation.order = 'YXZ'; g.userData = { legL, legR, armL, armR, torso, body, wm, mats: [body, pants] }; return g;
}
const PREF = { thug: ['man-in-t-shirt', 'cyberpunk-character', 'man-base-character'], gunner: ['mechanic', 'jungle-explorer', 'fisherman', 'hiker'], trooper: ['female-soldier', 'female-pilot', 'ninja', 'kunoichi'] };
const TINT = { thug: '#ff9d8a', gunner: '#e6a0a0', trooper: '#b8c8a0' };

export class FootCombat {
  constructor(play) {
    this.pl = play; this.owned = new Set(START_WEAPONS); this.guns = {}; for (const id of ORDER) this.guns[id] = new Gun(WEAPONS[id], id === 'pistol' ? 48 : id === 'rifle' ? 90 : 18); this.cur = 'pistol'; this.hp = 100; this.maxHp = 100; this.hurtT = 0; this.sinceHit = 99; this.btn = { l: false, r: false }; this.aiming = false;
    this.sfx = new Sfx(); this.pools = {}; this.enemies = []; this.nextId = 1; this.swing = 0; this.swingKind = 'knife'; this.kills = 0; this.deadT = 0; this.hitMarker = 0; this.fov = 70; this.rnd = Math.random; this.dying = false; this.env = null;
    this.grp = new THREE.Group(); play.grp.add(this.grp); this.hand = null; this.handId = ''; this.buildHud();
    this._v = new THREE.Vector3(); this._key = (e) => { if (play.active) this.sfx.unlock(); if (!play.active || e.repeat || play.veh) return; if (e.code === 'KeyR') this.reload(); const m = /^Digit([1-5])$/.exec(e.code); if (m) { const id = ORDER.find((q) => WEAPONS[q].key === +m[1]); if (id) this.select(id); } }; addEventListener('keydown', this._key);
  }
  /* modelos GLB animados para los enemigos: una reserva de instancias por tipo (se reparten al aparecer); sin modelos se usa el humanoide de respaldo */
  async init() {
    const pl = this.pl, names = Object.keys(pl.people || {}); for (const kind of Object.keys(ENEMY_KINDS)) { const nm = (PREF[kind] || []).find((n) => names.some((k) => k.endsWith('/' + n + '.glb'))); if (!nm) continue;
      const items = Array.from({ length: 8 }, (_, i) => ({ x: 0, z: 0, hd: 0, mode: 'wait', sp: 0, yo: 0, dy: 0, tilt: 0, hide: true, hsc: .97 + (i % 3) * .035 }));
      try { const crowd = await buildCrowd(pl.v, items, this.grp, pl.people, pl.faction, { only: nm, combat: true }); if (crowd) { for (const m of Object.values(crowd.ims)) m.im.material.color.set(TINT[kind]); this.pools[kind] = { crowd, free: items.slice() }; } } catch (e) { console.warn('enemigos', kind, e); } }
  }
  get gun() { return this.guns[this.cur]; }
  select(id) { if (!this.owned.has(id)) { this.pl.say('Aún no tienes: ' + WEAPONS[id].name); return false; } this.cur = id; this.pl.say(WEAPONS[id].name); return true; }
  unlock(id, ammo = 0) { if (!id) return; if (!this.owned.has(id)) { this.owned.add(id); this.pl.say('Arma nueva: ' + WEAPONS[id].name + ' (tecla ' + WEAPONS[id].key + ')'); } if (ammo) this.guns[id].addAmmo(ammo); }
  reload() { if (this.gun.reloadNow()) { this.pl.say('Recargando…'); this.sfx.reload(); } }
  /* ---- interfaz ---- */
  buildHud() {
    const mk = (css, html = '') => { const d = document.createElement('div'); d.style.cssText = css; d.innerHTML = html; document.body.appendChild(d); return d; };
    this.el = mk('position:fixed;left:14px;bottom:18px;pointer-events:none;font:13px system-ui,sans-serif;color:#fff;text-shadow:0 0 4px #000,0 0 8px #000;min-width:210px', '<div id="fw" style="font-weight:700;font-size:15px"></div><div id="fa" style="font-size:22px;font-weight:700"></div><div style="width:200px;height:9px;background:#0009;border:1px solid #fff6;margin-top:4px"><div id="fh" style="height:100%;background:#5fd36b;width:100%"></div></div>');
    this.dot = mk('position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px #000,0 0 6px #000;pointer-events:none;display:none');
    this.ring = mk('position:fixed;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:2px solid #fffa;pointer-events:none;display:none');
    this.vig = mk('position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 160px 40px #d00;opacity:0;transition:opacity .15s');
    this.mark = mk('position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;pointer-events:none;opacity:0;color:#fff;font:700 22px/22px system-ui;text-align:center;text-shadow:0 0 3px #000', '✕');
  }
  /* ---- enemigos ---- */
  spawn(kind, x, z, tag) {
    const pl = this.pl, y = pl.ground(x, z), e = new Enemy(kind, x, y, z, 'e' + this.nextId++), pool = this.pools[kind], it = pool && pool.free.pop(); e.tag = tag;
    if (it) { e.it = it; e.pool = pool; Object.assign(it, { hide: false, tilt: 0, dy: 0, mode: 'wait', x, z, hd: e.hd }); const wm = weaponMesh(ENEMY_KINDS[kind].ranged ? (kind === 'trooper' ? 'rifle' : 'pistol') : 'knife'); this.grp.add(wm); e.wm = wm; }
    else { e.mesh = enemyMesh(kind); this.grp.add(e.mesh); } this.enemies.push(e); return e;
  }
  release(e) { e.mesh?.removeFromParent(); e.wm?.removeFromParent(); if (e.it) { e.it.hide = true; e.it.tilt = 0; e.it.dy = 0; e.pool.free.push(e.it); e.it = null; } }
  clear(tag) { this.enemies = this.enemies.filter((e) => { if (tag && e.tag !== tag) return true; this.release(e); return false; }); }
  alive(tag) { return this.enemies.filter((e) => !e.dead && (!tag || e.tag === tag)); }
  spawnMission(m) { this.clear(m.id); for (const s of m.spawns || []) { const q = { x: s.x, y: 0, z: s.z }; this.pl.v.collide(q, .6); this.spawn(s.kind, q.x, q.z, m.id).hd = s.hd || 0; } }
  /* ---- daño recibido ---- */
  hurt(dmg, from) { if (this.hp <= 0) return; const k = this.pl.veh ? .35 : 1; this.hp = Math.max(0, this.hp - dmg * k); this.sinceHit = 0; this.hitAnim = .3; this.sfx.hurt(); this.vig.style.opacity = Math.min(.95, .35 + dmg / 25); setTimeout(() => { this.vig.style.opacity = this.hp < 30 ? .35 : 0; }, 180); if (this.hp <= 0) this.die(); void from; }
  die() { this.dying = true; this.deadT = 2.2; this.btn.l = this.btn.r = false; this.pl.say('Has caído…'); }
  revive() { this.hp = this.maxHp; this.dying = false; this.sinceHit = 99; this.vig.style.opacity = 0; for (const e of this.enemies) if (!e.dead) { e.state = 'idle'; } this.pl.onFootDeath && this.pl.onFootDeath(); }
  /* ---- armas ---- */
  muzzle() { const pl = this.pl; if (pl.fp && !pl.veh) { const c = pl.v.cam, r = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion), f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), m = c.position.clone().addScaledVector(f, .75).addScaledVector(r, .16 * (this.aiming ? 0 : 1)).addScaledVector(u, -.11); return { x: m.x, y: m.y, z: m.z }; } const p = this.pl.p, hd = p.hd; return { x: p.x + Math.sin(hd) * .55 + Math.cos(hd) * .22, y: p.y + 1.35, z: p.z + Math.cos(hd) * .55 - Math.sin(hd) * .22 }; }
  aimRay() { const pl = this.pl, c = pl.v.cam.position, yaw = pl.camYaw, pt = pl.camPitch, cp = Math.cos(pt); return { o: { x: c.x, y: c.y, z: c.z }, d: { x: -Math.sin(yaw) * cp, y: Math.sin(pt), z: -Math.cos(yaw) * cp } }; }
  /* primer impacto a lo largo de (o,d): enemigo, edificio/terreno; devuelve { t, enemy?, point } */
  castRay(o, d, range) {
    const pl = this.pl; let best = { t: range, enemy: null, entry: null, hit: false };
    for (const e of this.enemies) { if (e.dead) continue; const t = rayCylinder(o, d, e.cyl, best.t); if (t !== null && t < best.t) best = { t, enemy: e, entry: null, hit: true }; }
    const h = pl.destruct.raycast(o, d, best.t); if (h && h.t < best.t) best = { t: h.t, enemy: null, entry: h.entry, hit: true, ground: !h.entry };
    best.point = { x: o.x + d.x * best.t, y: o.y + d.y * best.t, z: o.z + d.z * best.t }; return best;
  }
  shoot() {
    const pl = this.pl, g = this.gun, def = g.def, { o, d } = this.aimRay(), m = this.muzzle(), dirs = pelletDirs(def, d, this.aiming, this.rnd); let hitAny = false; pl.p.hd = pl.camYaw + Math.PI;
    for (const dir of dirs) { const r = this.castRay(o, dir, def.range); pl.fx.beam(m, r.point, def.tracer, .05);
      if (r.enemy) { const head = r.point.y > r.enemy.y + 1.45; const dead = r.enemy.hit(def.dmg * (head ? 2 : 1)); hitAny = true; pl.fx.spark(r.point.x, r.point.y, r.point.z, 2, .5); if (dead) this.onKill(r.enemy); }
      else { pl.fx.spark(r.point.x, r.point.y, r.point.z, 1, .4); if (r.entry) pl.destruct.damage(r.entry, def.dmg * .4, r.point); else pl.fx.smokeAt(r.point.x, r.point.y + .1, r.point.z, .35, 1.2); } }
    this.sfx.shot(def.id, 1); if (hitAny) { this.hitMarker = .18; this.sfx.hit(true); } this.flash = .05; this.recoil = def.id === 'shotgun' ? .06 : .03; pl.bump = Math.max(pl.bump || 0, def.id === 'shotgun' ? .25 : .08);
  }
  melee() {
    const pl = this.pl, def = this.gun.def, p = pl.p; p.hd = pl.camYaw + Math.PI; this.sfx.whoosh(def.id === 'sword'); this.swing = def.rate * .7; this.swingKind = def.id; const hits = meleeTargets(p, p.hd, this.enemies, def.reach, def.arc).slice(0, def.id === 'sword' ? 2 : 1);
    for (const e of hits) { const back = backstab(p, e), quiet = e.state === 'idle', dmg = def.dmg * (quiet ? 4 : back ? (def.stab || 1) * 1.8 : 1); const dead = e.hit(dmg); if (quiet && dead) pl.say('Eliminación silenciosa'); this.hitMarker = .2; this.sfx.hit(true); pl.fx.spark(e.x, e.y + 1.2, e.z, 3, .6); if (back && !dead) pl.say('¡Golpe por la espalda!'); if (dead) this.onKill(e); }
    if (!hits.length) { /* golpe al aire: pequeña chispa si hay pared delante */ }
  }
  onKill(e) { this.kills++; const ids = [...this.owned].filter((q) => AMMO_DROP[q]); for (const id of ids) this.guns[id].addAmmo(Math.max(1, Math.round(AMMO_DROP[id] * (.5 + Math.random() * .5)))); this.pl.onEnemyKilled && this.pl.onEnemyKilled(e); }
  /* ---- fotograma ---- */
  camDist() { return this.aiming ? 2.4 : 4.2; }
  update(dt) {
    const pl = this.pl, p = pl.p, v = pl.v, busy = pl.veh || (v.interior && v.interior.active);
    this.sinceHit += dt; if (this.hp > 0 && this.hp < this.maxHp && this.sinceHit > 6) this.hp = Math.min(this.maxHp, this.hp + 4 * dt);
    if (this.dying) { this.deadT -= dt; if (this.deadT <= 0) { pl.respawn(); this.revive(); } }
    for (const k of Object.values(this.guns)) k.update(dt);
    const g = this.gun, def = g.def, ranged = !def.melee && !busy && !this.dying; this.aiming = ranged && this.btn.r;
    if (!busy && !this.dying) { if (this.btn.l && (def.melee ? g.trigger() : (def.auto || !this._held) && g.trigger())) { if (def.melee) this.melee(); else this.shoot(); this._held = true; } if (!this.btn.l) this._held = false; if (this.btn.l && !def.melee && g.mag <= 0 && !g.reloading && g.reserve <= 0 && !this._dry) { this._dry = true; pl.say('Sin munición'); this.sfx.empty(); } if (!this.btn.l) this._dry = false; }
    if (this.aiming || this.swing > 0 || (this.btn.l && !busy)) p.hd = easeYaw(p.hd, pl.camYaw + Math.PI, Math.min(1, 16 * dt));
    this.swing = Math.max(0, this.swing - dt); this.flash = Math.max(0, (this.flash || 0) - dt); this.recoil = Math.max(0, (this.recoil || 0) - dt * .4); this.hitMarker = Math.max(0, this.hitMarker - dt);
    /* camara: acerca y cierra el campo al apuntar */
    const tf = this.aiming ? (def.id === 'rifle' ? 46 : 56) : 70; this.fov += (tf - this.fov) * Math.min(1, 12 * dt); if (Math.abs(v.cam.fov - this.fov) > .05) { v.cam.fov = this.fov; v.cam.updateProjectionMatrix(); }
    this.playerClip(dt); this.updateEnemies(dt); for (const q of Object.values(this.pools)) q.crowd.update(dt); this.updateHand(); this.updateHud(busy);
  }
  updateEnemies(dt) {
    const pl = this.pl, p = pl.p, v = pl.v; if (!this.env) this.env = { ground: pl.ground, collide: (q, r) => { v.collide(q, r); const L = pl.half; q.x = Math.max(pl.cx - L + 1, Math.min(pl.cx + L - 1, q.x)); q.z = Math.max(pl.cz - L + 1, Math.min(pl.cz + L - 1, q.z)); }, rnd: () => this.rnd(),
      blocked: (a, b) => { const e = this.env.cur; if (e) { if (e._bk && e._bk.t > 0) return e._bk.v; } const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1, h = pl.destruct.raycast(a, { x: dx / L, y: dy / L, z: dz / L }, L); const r = !!(h && h.t < L - 1); if (e) e._bk = { t: .25, v: r }; return r; },
      onShoot: (e, ok, dmg) => { const a = e.head, tgt = { x: p.x + (ok ? 0 : (this.rnd() - .5) * 3), y: p.y + 1.2 + (ok ? 0 : (this.rnd() - .5) * 1.5), z: p.z + (ok ? 0 : (this.rnd() - .5) * 3) }; pl.fx.beam(a, tgt, '#ff7a5a', .06); const dd = Math.hypot(e.x - p.x, e.z - p.z); this.sfx.shot(e.kind === 'trooper' ? 'rifle' : 'pistol', Math.max(.15, 1 - dd / 70)); if (ok) this.hurt(dmg, e); },
      onMelee: (e, dmg) => { this.hurt(dmg, e); },
      los: (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1, h = pl.destruct.raycast(a, { x: dx / L, y: dy / L, z: dz / L }, L); return !!(h && h.t < L - 1); },
      /* cobertura: el punto cercano (hasta 15 m) que un edificio oculta de la vista del jugador, no demasiado lejos de el y sin salirse del trozo */
      findCover: (e, pp) => { const eye = { x: pp.x, y: pp.y + 1.4, z: pp.z }; let best = null, bs = 1e9; for (const R of [5, 9, 14]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + e.slot, q = { x: e.x + Math.cos(a) * R, y: 0, z: e.z + Math.sin(a) * R }; const x0 = q.x, z0 = q.z; v.collide(q, .5); if (Math.hypot(q.x - x0, q.z - z0) > .5) continue; if (Math.abs(q.x - pl.cx) > pl.half - 2 || Math.abs(q.z - pl.cz) > pl.half - 2) continue; const dp = Math.hypot(q.x - pp.x, q.z - pp.z); if (dp < 7 || dp > e.k.ranged.range * .9) continue; q.y = pl.ground(q.x, q.z); if (!this.env.los({ x: q.x, y: q.y + 1.4, z: q.z }, eye)) continue; const sc = R + dp * .15 + Math.abs(Math.atan2(q.x - e.x, q.z - e.z) - e.hd) * .5; if (sc < bs) { bs = sc; best = q; } } return best; } };
    const k = pl.v.keys || {}, st = { x: p.x, y: p.y, z: p.z, hp: this.hp, sneak: !pl.veh && !!(k.ControlLeft || k.KeyC) && !this.btn.l };
    for (const e of this.enemies) { if (e._bk) e._bk.t -= dt; this.env.cur = e; e.step(dt, st, this.env); if (e.state === 'idle') e.shout = false; else if (!e.shout && !e.dead) { e.shout = true; for (const o of this.enemies) if (!o.dead && o.state === 'idle' && Math.hypot(o.x - e.x, o.z - e.z) < 28) o.state = 'chase'; } this.poseEnemy(e, dt); }
    for (let i = this.enemies.length - 1; i >= 0; i--) { const e = this.enemies[i]; if (e.dead && e.deadT > 9) { this.release(e); this.enemies.splice(i, 1); } }
  }
  poseEnemy(e, dt) {
    const it = e.it, f = (c) => Math.sin(e.hd) * c, r = (c) => Math.cos(e.hd) * c;
    if (it) { it.x = e.x; it.z = e.z; it.hd = e.hd; it.mode = e.dead || e.speed < .3 ? 'wait' : 'walk'; it.sp = Math.max(.9, e.speed * .9); it.tilt = 0; it.dy = 0;
      if (e.dead) { it.clip = 'die'; it.ct = Math.min(1, e.deadT / .9); } else if (e.swing > 0) { it.clip = 'swing'; it.ct = 1 - e.swing / .25; } else if (e.hitT > 0) { it.clip = 'hit'; it.ct = 1 - e.hitT / .3; } else if (e.k.ranged && e.state !== 'idle') { it.clip = e.kind === 'trooper' ? 'aim2' : 'aim1'; it.ct = 0; } else it.clip = null;
      const w = e.wm; if (w) { w.rotation.order = 'YXZ'; const hp = e.pool.crowd.handAt && e.pool.crowd.handAt(it, this._h || (this._h = {}));
        if (e.dead) { w.visible = true; w.position.set(e.x + r(.5) + f(.2), e.y + .06, e.z - f(.5) + r(.2)); w.rotation.set(0, e.hd + 1, 0); w.quaternion.setFromEuler(w.rotation); }
        else if (hp) { w.visible = true; this.place(w, hp); } else { w.position.set(e.x + f(.36) + r(.27), e.y + (e.k.ranged ? 1.12 : .95), e.z + r(.36) - f(.27)); w.rotation.y = e.hd; w.rotation.x = 0; }
        const fl = w.getObjectByName('flash'); if (fl) fl.visible = e.shot > 0; } return; }
    const m = e.mesh, u = m.userData; m.position.set(e.x, e.y, e.z); m.rotation.y = e.hd;
    if (e.dead) { const t = Math.min(1, e.deadT / .45); m.rotation.x = -Math.PI / 2 * t * t; m.position.y = e.y + .2 * t; return; }
    const w = Math.sin(e.t * 9) * Math.min(1, e.speed / 3) * .7; u.legL.rotation.x = w; u.legR.rotation.x = -w; u.armL.rotation.x = -w * .8; if (!e.k.ranged) u.armR.rotation.x = w * .8 + (e.swing > 0 ? -1.6 * (e.swing / .25) : 0);
    if (u.wm) { const fl = u.wm.getObjectByName('flash'); if (fl) fl.visible = e.shot > 0; } u.body.emissive?.setHex(e.flash > 0 ? 0xaa3322 : 0); void dt;
  }
  /* pega un arma a la mano del modelo: origen en la mano, +z a lo largo del antebrazo (pitch opcional para apuntar con la camara) */
  place(w, h, pitch = null) { let dx = h.dx, dy = h.dy, dz = h.dz; if (pitch !== null) { const hl = Math.hypot(dx, dz) || 1; dy = Math.tan(pitch) * hl; } const l = Math.hypot(dx, dy, dz) || 1; w.position.set(h.x, h.y, h.z); w.quaternion.setFromUnitVectors(Z, this._v.set(dx / l, dy / l, dz / l)); }
  playerClip(dt) {
    const pl = this.pl, it = pl.item; if (!it || !pl.crowd) return; const def = this.gun.def, busy = pl.veh || (pl.v.interior && pl.v.interior.active); this.hitAnim = Math.max(0, (this.hitAnim || 0) - dt);
    if (this.dying) { it.clip = 'die'; it.ct = Math.min(1, (2.2 - Math.max(0, this.deadT)) / .9); } else if (busy) it.clip = null;
    else if (this.swing > 0 && def.melee) { it.clip = 'swing'; it.ct = 1 - this.swing / (def.rate * .7); } else if (this.hitAnim > 0) { it.clip = 'hit'; it.ct = 1 - this.hitAnim / .3; } else if (!def.melee) { it.clip = def.id === 'pistol' ? 'aim1' : 'aim2'; it.ct = 0; } else it.clip = null;
  }
  /* Pulido 96: arma en primera persona: colgada de la camara (derecha-abajo-delante), centrada al apuntar, con retroceso, vaiven al andar y golpe del cuerpo a cuerpo */
  fpHand(dt) {
    const pl = this.pl, h = this.hand; if (!h || this.dying || pl.veh) return; const cam = pl.v.cam, def = WEAPONS[this.cur], V = THREE.Vector3;
    const r = new V(1, 0, 0).applyQuaternion(cam.quaternion), u = new V(0, 1, 0).applyQuaternion(cam.quaternion), f = new V(0, 0, -1).applyQuaternion(cam.quaternion);
    const ads = this.aiming && !def.melee ? 1 : 0; this._ads = (this._ads || 0) + (ads - (this._ads || 0)) * Math.min(1, dt * 14); const a = this._ads, walk = pl.item && pl.item.mode === 'walk' ? Math.min(1, (pl.item.sp || 0) / 4) : 0, bt = pl.bobT;
    let ox = .21 * (1 - a), oy = -.2 + .075 * a, oz = def.id === 'pistol' ? .5 : def.id === 'knife' ? .44 : def.id === 'sword' ? .5 : .38, rx = 0, rz = 0, ry = 0; const rec = this.recoil || 0;
    ox += Math.sin(bt * .5) * .012 * walk * (1 - a); oy += Math.abs(Math.cos(bt * .5)) * .012 * walk * (1 - a) - rec * .9; oz -= rec * 2.4; rx = rec * 5;
    if (def.melee) { ox = .24; oy = -.24; if (this.swing > 0) { const t = 1 - this.swing / (def.rate * .7), s = Math.sin(t * Math.PI); if (def.id === 'sword') { ox = .35 - t * .75; oy = -.18 - s * .05; oz = .5 + s * .15; rz = .9 - t * 1.8; rx = -.3; } else { oz += s * .55; oy += s * .04; ox -= s * .12; } } else { rx = .12; ry = -.15; } }
    h.position.copy(cam.position).addScaledVector(r, ox).addScaledVector(u, oy).addScaledVector(f, oz); h.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, Math.PI + ry, rz, 'YXZ'))); h.visible = true;
    const fl = h.getObjectByName('flash'); if (fl) fl.visible = this.flash > 0;
  }
  updateHand() {
    const pl = this.pl, p = pl.p, busy = pl.veh || (pl.v.interior && pl.v.interior.active) || this.dying; if (this.handId !== this.cur) { this.hand?.removeFromParent(); this.hand = weaponMesh(this.cur); this.grp.add(this.hand); this.handId = this.cur; }
    const h = this.hand; h.visible = !busy; if (busy) return; const ha = pl.crowd && pl.crowd.handAt && pl.crowd.handAt(pl.item, this._hp || (this._hp = {})); if (ha) { this.place(h, ha, WEAPONS[this.cur].melee ? null : (this.aiming || this.btn.l ? pl.camPitch : pl.camPitch * .3)); const f2 = h.getObjectByName('flash'); if (f2) f2.visible = this.flash > 0; return; } const hd = p.hd, def = WEAPONS[this.cur], pitch = pl.camPitch;
    h.position.set(p.x + Math.sin(hd) * .38 + Math.cos(hd) * .26, p.y + 1.2, p.z + Math.cos(hd) * .38 - Math.sin(hd) * .26 + 0); h.rotation.order = 'YXZ'; h.rotation.y = hd; h.rotation.x = 0;
    if (!def.melee) { h.rotation.x = -(this.aiming || this.btn.l ? pitch : pitch * .3) - (this.recoil || 0) * 3; h.position.y = p.y + (this.aiming ? 1.38 : 1.2); }
    else if (this.swing > 0) { const t = 1 - this.swing / (def.rate * .7); if (def.id === 'sword') { h.rotation.x = -1.3 + t * 2.6; h.rotation.z = .5 - t; } else { h.position.x += Math.sin(hd) * Math.sin(t * Math.PI) * .5; h.position.z += Math.cos(hd) * Math.sin(t * Math.PI) * .5; } } else { h.rotation.x = .35; }
    const f = h.getObjectByName('flash'); if (f) f.visible = this.flash > 0;
  }
  updateHud(busy) {
    if (!this.el.querySelector || !this.el.querySelector('#fh').style) return; const g = this.gun, def = g.def, q = (s) => this.el.querySelector(s); q('#fw').textContent = def.name; q('#fa').textContent = this.dying ? 'ABATIDO' : def.melee ? '— cuerpo a cuerpo —' : g.reloading ? 'recargando…' : `${g.mag} / ${g.reserve}`; q('#fh').style.width = (this.hp / this.maxHp * 100) + '%'; q('#fh').style.background = this.hp < 30 ? '#e05252' : this.hp < 60 ? '#e0b24a' : '#5fd36b';
    this.el.style.display = this.pl.active ? 'block' : 'none'; const show = !busy && !def.melee && this.pl.active; this.dot.style.display = show ? 'block' : 'none'; this.ring.style.display = show && !this.aiming ? 'block' : 'none'; this.ring.style.width = this.ring.style.height = (def.spread * 1200 + 14) + 'px'; this.ring.style.margin = `-${(def.spread * 1200 + 14) / 2 + 2}px 0 0 -${(def.spread * 1200 + 14) / 2 + 2}px`;
    this.mark.style.opacity = this.hitMarker > 0 ? 1 : 0;
  }
  dispose() { removeEventListener('keydown', this._key); for (const e of [this.el, this.dot, this.ring, this.vig, this.mark]) e?.remove(); for (const q of Object.values(this.pools)) q.crowd.ims && Object.values(q.crowd.ims).forEach((m) => m.im.removeFromParent()); this.grp.removeFromParent(); }
}
