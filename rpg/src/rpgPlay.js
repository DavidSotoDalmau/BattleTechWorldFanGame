/* RPG · sesion jugable: engancha el personaje al modo Play de worldgen (primera persona, combate a pie, enemigos) SIN tocar worldgen.
   Pone nivel a los enemigos (vida/armadura/dano escalados), deteccion por sigilo en los guardias, terminales que se abren con Informatica,
   ficha de personaje (Tab), XP y HUD con nivel y amenaza. Todo el DOM vive aqui; la logica esta en los modulos puros. */
import * as THREE from 'three';
import { Enemy } from '../../worldgen/src/play/enemies.js';
import { Character, ATTRS, SKILLS, xpTotalFor, xpForLevel } from './character.js';
import { enemyStats, enemyDamage, playerDamage, damageToPlayer, xpReward, threat, zoneLevel } from './combat.js';
import { makeTerminal, hack, runAction, TERMINAL_KINDS } from './terminal.js';
import { ITEMS, SHOP_STOCK, price, sellPrice, canBuy, buy, sell, equip, give, useMedkit, discount } from './items.js';
import { rollLoot, search, take } from './loot.js';
import { planCity, zoneAt } from './cityPlan.js';
import { saveGame } from './save.js';
import { InteriorFight } from './interiorPlay.js';
import { newGuard, detectStep, visibility, noise, STATE } from './stealth.js';

const css = `.rp{position:fixed;font:13px system-ui,sans-serif;color:#dfe6ee;z-index:20;pointer-events:none}
#rpHud{left:14px;top:14px;background:rgba(8,12,18,.72);border:1px solid #2a3442;border-radius:8px;padding:8px 10px;min-width:190px}
#rpHud b{color:#e0a33a}#rpXp{height:5px;background:#1d2633;border-radius:3px;margin:5px 0 3px}#rpXp i{display:block;height:100%;background:#e0a33a;border-radius:3px}
#rpMsg{left:50%;bottom:110px;transform:translateX(-50%);text-align:center;background:rgba(8,12,18,.8);padding:6px 12px;border-radius:6px;display:none}
.rpTag{position:fixed;transform:translate(-50%,-100%);font:11px system-ui;white-space:nowrap;text-shadow:0 1px 2px #000;pointer-events:none;z-index:19;display:none}
.rpTag u{display:block;height:3px;background:#222;margin-top:2px;border-radius:2px}.rpTag u i{display:block;height:100%}
#rpSheet,#rpTerm,#rpShop{left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(10,14,20,.96);border:1px solid #2f3b4c;border-radius:10px;padding:16px 18px;display:none;pointer-events:auto;max-height:86vh;overflow:auto}
#rpSheet{width:560px}#rpTerm{width:380px}#rpShop{width:520px}#rpSheet h3,#rpTerm h3{margin:0 0 8px;color:#e0a33a}
.rpRow{display:grid;grid-template-columns:1fr 34px 26px;gap:6px;align-items:center;padding:2px 0}.rpRow small{color:#8fa1b5;grid-column:1}
.rpBtn{background:#151c26;color:#dfe6ee;border:1px solid #2f3b4c;border-radius:5px;padding:5px 9px;cursor:pointer;font:inherit;margin:2px 3px 2px 0}.rpBtn:disabled{opacity:.35;cursor:default}.rpBtn:hover:not(:disabled){border-color:#e0a33a}
.rpMap{}#rpMap{right:14px;top:14px;display:none;background:rgba(8,12,18,.85);border:1px solid #2a3442;border-radius:8px;padding:6px}#rpMap canvas{display:block}#rpMap small{color:#8fa1b5}
.rpCols{display:grid;grid-template-columns:1fr 1fr;gap:18px}`;

const SHOP_GEAR = (id) => ['armor', 'tool', 'suit', 'tool2'].includes(ITEMS[id].kind);
export class RpgSession {
  constructor(play, ch = new Character(), { levelPerMeters = 28, seed = 1, faction = 'marik', size = 'medium', opened = [], storage = null } = {}) {
    this.faction = faction; this.size = size; this.storage = storage; this.saveT = 0;
    this.play = play; this.ch = ch; this.foot = play.foot; this.v = play.v; this.now = 0; this.terms = []; this.tags = []; this.alarm = 0; this.seed = seed; this.lpm = levelPerMeters; this.open = null; this.t = 0;
    let s = seed >>> 0 || 1; this.rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    this.buildDom(); this.patch(); this.syncHp(true); this.populate(); this.ifight = new InteriorFight(this); this.restore(opened); this.hud();
    this._k = (e) => { if (!play.active) return; if (e.code === 'Tab') { e.preventDefault(); this.toggleSheet(); } if (e.code === 'Escape' && this.open) this.close(); if (e.code === 'KeyM') this.toggleMap(); if (e.code === 'KeyQ' && !this.open && !(this.v.interior && this.v.interior.active)) this.medkit(); };
    addEventListener('keydown', this._k);
  }
  /* ---------- enganche con worldgen ---------- */
  patch() {
    const f = this.foot, pl = this.play, ch = this.ch, me = this;
    const spawn0 = f.spawn.bind(f); f.spawn = (kind, x, z, tag) => { const e = spawn0(kind, x, z, tag); me.level(e, tag === 'rpg' ? zoneLevel(1 + Math.hypot(x - me.cx, z - me.cz) / me.lpm, me.rnd) : 1); return e; };
    const hurt0 = f.hurt.bind(f); f.hurt = (dmg, from) => { const L = (from && from.level) || 1; hurt0(damageToPlayer(dmg, L, { con: ch.attrs.con, vest: ch.vest }), from); ch.hp = f.hp; };
    const onKill0 = pl.onEnemyKilled; pl.onEnemyKilled = (e) => { onKill0 && onKill0.call(pl, e); me.kill(e); };
    const shot0 = f.sfx.shot.bind(f.sfx); f.sfx.shot = (id, ...r) => { shot0(id, ...r); if (id !== 'knife' && id !== 'melee') noise(me.guards(), pl.p, 38); };
    pl.skill = Math.min(10, ch.ranks.mecanica + 2);
    const gate0 = pl.gateE; pl.gateE = () => (gate0 && gate0()) || me.interact();
    this._un = () => { f.spawn = spawn0; f.hurt = hurt0; pl.onEnemyKilled = onKill0; f.sfx.shot = shot0; pl.gateE = gate0; };
  }
  /* nivel + escalado de un enemigo: vida, armadura y dano propios; el golpe del jugador pasa por playerDamage */
  level(e, L) {
    const k0 = e.k0 || (e.k0 = e.k), st = enemyStats(e.kind, L), ch = this.ch, f = this.foot; e.level = L; e.hp = e.maxHp = st.maxHp; e.armor = st.armor; e.guard = newGuard({ x: e.x, z: e.z, hd: e.hd, sight: k0.aggro * .55 });
    e.k = { ...k0, aggro: 0 }; /* la deteccion la decide el sigilo, no el radio fijo */
    e.loot = rollLoot(e.kind, L, this.rnd);
    const hit0 = e.hit0 || (e.hit0 = e.hit.bind(e)); e.hit = (raw) => { const melee = !!(f.gun && f.gun.def && f.gun.def.melee), rank = melee ? ch.ranks.cuerpo : ch.ranks.pistoleo;
      e.guard.state = STATE.ALERT;
      return hit0(playerDamage(raw, { rank, plLevel: ch.level, enLevel: L, armor: e.armor })); };
    const step0 = e.step0 || (e.step0 = e.step.bind(e)); e.step = (dt, p, env) => { if (e.k.aggro === 0 && e.guard.state === STATE.ALERT && e.state === 'idle') e.state = 'chase'; step0(dt, p, env); if (e.dead && e.loot && !e.loot.taken && e.deadT > 8) e.deadT = 8; /* el cadaver se queda hasta registrarlo */ };
  }
  /* enemigo suelto (interiores): Enemy de worldgen + nivel/escalado propios */
  makeEnemy(kind, x, y, z, L) { const e = new Enemy(kind, x, y, z, 'i' + (this.nextI = (this.nextI || 0) + 1)); e.tag = 'rpg'; this.level(e, L); return e; }
  /* deteccion por sigilo de un guardia (compartida exterior/interior) */
  detect(e, p, vis, dt, blocked) { const g = e.guard; detectStep(g, p, vis, dt, blocked); if (g.state === STATE.ALERT) { this.toast('¡Te han visto!'); if (e.state === 'idle') e.state = 'chase'; } }
  /* registrar un cadaver: Percepcion puede darte un extra. E en exterior e interior */
  lootBody(e) {
    if (!e.loot || e.loot.taken) return false; const ex = search(this.ch, e.loot, e.level || 1, Math.random); const txt = take(this.ch, e.loot, this.fx(), ex.extra);
    this.toast(`${e.k.label} nv ${e.level || 1}: ${txt}${ex.ok ? ' (registro a fondo)' : ''}`); e.deadT = Math.max(e.deadT, 5); this.vestSync(); this.hud(); return true; }
  nearCorpse() { const p = this.play.p; let best = null, bd = 2.3; for (const e of this.foot.enemies) if (e.dead && e.loot && !e.loot.taken) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < bd) { bd = d; best = e; } } return best; }
  /* efectos de objetos sobre el motor FPS */
  fx() { const f = this.foot; return { unlockWeapon: (id) => { f.unlock ? f.unlock(id, 60) : f.owned.add(id); this.toast(ITEMS[id] ? ITEMS[id].name : id); }, ammo: (n) => { for (const id of f.owned) if (f.guns[id] && !f.guns[id].def.melee) f.guns[id].addAmmo(f.guns[id].def.mag * 2 * n); } }; }
  /* guardado: al cambiar algo importante y cada 20 s */
  save() { if (this.storage) saveGame(this.storage, { ch: this.ch, faction: this.faction, seed: this.seed, size: this.size, terms: this.terms }); }
  restore(opened) {
    for (const f of this.ch.flags) if (typeof f === 'string' && f.startsWith('w:')) this.fx().unlockWeapon(f.slice(2)); this.foot.maxHp = this.ch.maxHp; this.foot.hp = Math.max(1, this.ch.hp);
    for (const t of this.terms) if (opened.includes(t.id)) { t.state = 'open'; t.loot = 0; } this.vestSync();
  }
  vestSync() { this.save(); this.vest = this.ch.vest; }
  medkit() { const n = useMedkit(this.ch); if (!n) { this.toast(this.ch.inv.botiquin ? 'Ya tienes la vida al máximo' : 'No te quedan botiquines'); return; } this.foot.hp = this.ch.hp; this.toast(`+${n} de vida (botiquín)`); this.hud(); }
  guards() { return this.foot.enemies.filter((e) => !e.dead && e.guard).map((e) => { e.guard.x = e.x; e.guard.z = e.z; e.guard.hd = e.hd; return e.guard; }); }
  kill(e) {
    if (e.post) e.post.killed = true;
    const xp = xpReward(e.kind, e.level || 1, this.ch.level); this.gainXp(xp); if (!this.levelUp) this.toast(`+${xp} XP · ${e.k.label} nv ${e.level || 1}`);
  }
  /* unica puerta de entrada de XP: al subir de nivel sincroniza la vida del jugador (curada del todo) con el motor de combate */
  gainXp(n) { const ch = this.ch, ups = ch.addXp(n); this.save(); this.levelUp = ups.length > 0; if (ups.length) { this.foot.maxHp = ch.maxHp; this.foot.hp = ch.hp; this.toast(`¡Nivel ${ch.level}! Pulsa Tab: tienes puntos por gastar`); } this.hud(); return ups; }
  syncHp(init) { const f = this.foot; if (init) { f.maxHp = this.ch.maxHp; f.hp = this.ch.hp; } else this.ch.hp = f.hp; }
  /* ---------- mundo: guardias con nivel de zona y terminales ---------- */
  /* toda la ciudad: guardias por distrito (aparecen/desaparecen por cercanía), terminales y armeros en cada zona + un puesto de inicio */
  populate() {
    const pl = this.play, w = this.v.world, s = w.spawns.player; this.cx = s.x; this.cz = s.z; this.plan = planCity(w, this.seed); this.posts = this.plan.posts; this.vendors = []; this.streamT = 0;
    const put = (q) => { const o = { x: q.x, y: 0, z: q.z }; this.v.collide(o, .8); return o; }, addTerm = (id, kind, sec, x, z) => { const o = put({ x, z }), t = makeTerminal(id, kind, Math.max(0, sec - TERMINAL_KINDS[kind].sec), this.rnd); t.x = o.x; t.z = o.z; t.y = pl.ground(o.x, o.z); t.mesh = this.termMesh(t); this.terms.push(t); };
    const site = pl.findSite(3, 10) || { x: s.x + 8, z: s.z + 6 }; addTerm('t_ini', 'correo', 1, site.x, site.z);
    for (const t of this.plan.terminals) addTerm(t.id, t.kind, t.sec, t.x, t.z);
    const vs = pl.findSite(4, 6) || { x: s.x - 7, z: s.z + 5 }; for (const q of [{ id: 'v_ini', x: vs.x, z: vs.z }, ...this.plan.vendors]) { const o = put(q), y = pl.ground(o.x, o.z), v = { id: q.id, x: o.x, z: o.z, y }; v.mesh = this.vendorMesh(v); this.vendors.push(v); }
    this.guardCount = this.posts.length; this.stream(99);
  }
  /* aparece el puesto a < 130 m; si su guardia sigue tranquilo y estas a > 210 m, se retira (los muertos no vuelven) */
  stream(dt) {
    this.streamT += dt; if (this.streamT < .5) return; this.streamT = 0; const p = this.play.p, f = this.foot; let alive = f.enemies.filter((e) => !e.dead).length;
    for (const q of this.posts) { if (q.killed) continue; const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (!q.e && d < 130 && alive < 45) { const o = { x: q.x, y: 0, z: q.z }; this.v.collide(o, .6); const e = f.spawn(q.kind, o.x, o.z, 'rpg'); this.level(e, q.level); e.hd = this.rnd() * 6.28; e.post = q; q.e = e; alive++; }
      else if (q.e && d > 210 && !q.e.dead && q.e.state === 'idle' && q.e.guard.state === STATE.UNAWARE) { f.enemies = f.enemies.filter((e) => e !== q.e); f.release(q.e); q.e = null; alive--; } }
  }
  /* nivel de la zona en un punto y su distrito */
  zoneHere(x, z) { return zoneAt(this.plan, this.v.world, x, z); }
  levelAt(x, z) { const q = this.zoneHere(x, z); return q ? q.level : 1; }
  termMesh(t) {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.5, .5), new THREE.MeshStandardMaterial({ color: 0x2b3340, roughness: .6 })), scr = new THREE.Mesh(new THREE.PlaneGeometry(.7, .5), new THREE.MeshBasicMaterial({ color: 0x4dffb0 }));
    body.position.y = .75; scr.position.set(0, 1.1, .26); g.add(body, scr); g.position.set(t.x, t.y, t.z); t.scr = scr; this.v.scene.add(g); return g;
  }
  vendorMesh(q) {
    const g = new THREE.Group(), box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: .7 })); m.position.set(x, y, z); g.add(m); return m; };
    box(2.6, 1, .9, 0x4a3a2a, 0, .5, 0); box(2.9, .12, 1.4, 0xc0862b, 0, 2.3, -.1); box(.1, 2.3, .1, 0x2b2b2b, -1.3, 1.15, .5); box(.1, 2.3, .1, 0x2b2b2b, 1.3, 1.15, .5);
    box(.5, 1.0, .3, 0x5b6b4a, 0, 1.45, -.7); box(.26, .26, .26, 0xd9a98a, 0, 2.1, -.7); box(2.0, .12, .5, 0x222a33, 0, 1.08, .1);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c2 = cv.getContext && cv.getContext('2d'); if (c2) { c2.fillStyle = '#1b1510'; c2.fillRect(0, 0, 256, 64); c2.fillStyle = '#ffd36a'; c2.font = 'bold 34px sans-serif'; c2.textAlign = 'center'; c2.fillText('ARMERO', 128, 44); const t = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })); t.position.set(0, 2.55, .62); g.add(t); }
    g.position.set(q.x, q.y, q.z); g.rotation.y = Math.atan2(this.cx - q.x, this.cz - q.z); this.v.scene.add(g); return g;
  }
  vendorNear() { const p = this.play.p; return (this.vendors || []).find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 3.2) || null; }
  near() { const p = this.play.p; let best = null, bd = 3; for (const t of this.terms) { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < bd) { bd = d; best = t; } } return best; }
  interact() { if (this.open) { this.close(); return true; } const t = this.near(); if (t) { this.showTerm(t); return true; } const c = this.nearCorpse(); if (c) return this.lootBody(c); if (this.vendorNear()) { this.showShop(); return true; } return false; }
  /* ---------- por fotograma ---------- */
  update(dt) {
    this.t += dt; this.now += dt; if ((this.saveT += dt) > 20) { this.saveT = 0; this.save(); } const icx = this.v.interior;
    if (icx && icx.active) { this.ifight.update(dt); this.syncHp(false); this.interiorHud(); this.hud(); this.tagsUpdate(); const nc = this.ifight.nearCorpse(); if (nc && !this.open) this.hint(`E · Registrar cadáver de ${nc.k.label} nv ${nc.level || 1}`); if (this.msgT > 0 && (this.msgT -= dt) <= 0) this.el.msg.style.display = 'none'; return; }
    const pl = this.play, p = pl.p, f = this.foot, ch = this.ch; this.syncHp(false); this.stream(dt); if ((this.zoneT = (this.zoneT || 0) + dt) > .5) { this.zoneT = 0; this.zone = this.zoneHere(p.x, p.z); }
    const k = pl.v.keys || {}, mov = Math.hypot(p.vx || 0, p.vz || 0), night = this.v.todKey === 'night' ? .3 : this.v.todKey === 'sunset' ? .7 : 1;
    const vis = visibility({ crouch: !!(k.ControlLeft || k.KeyC), mov: mov < .3 ? 0 : mov > 5 ? 2 : 1, light: night, rank: ch.ranks.sigilo + ch.gearBonus('sigilo'), attr: ch.attrs.des });
    for (const e of f.enemies) { if (e.dead || !e.guard || e.guard.state === STATE.ALERT) continue; const g = e.guard; g.x = e.x; g.z = e.z; g.hd = e.hd; const blocked = f.env && f.env.los ? f.env.los({ x: e.x, y: e.y + 1.5, z: e.z }, { x: p.x, y: p.y + 1.4, z: p.z }) : false; detectStep(g, p, vis, dt, blocked); if (g.state === STATE.ALERT) this.toast('¡Te han visto!'); }
    if (this.alarmNow) { this.alarmNow = false; for (const e of f.enemies) if (!e.dead && e.guard) { e.guard.state = STATE.ALERT; e.guard.meter = 1; } }
    this.hud(); this.tagsUpdate(); this.interiorHud(); if (this.mapOn && (this.mapT = (this.mapT || 0) + dt) > .3) { this.mapT = 0; this.drawMap(); }
    for (const t of this.terms) if (t.scr) t.scr.material.color.set(t.state === 'open' ? 0x5aa0ff : t.lockUntil > this.now ? 0xff4d4d : 0x4dffb0);
    if (this.msgT > 0 && (this.msgT -= dt) <= 0) this.el.msg.style.display = 'none';
    const nt = this.near(), nc = this.nearCorpse();
    if (!this.open) { if (nt) this.hint(`E · ${nt.label} (seg. ${nt.sec})`); else if (nc) this.hint(`E · Registrar cadáver de ${nc.k.label} nv ${nc.level || 1}`); else if (this.vendorNear()) this.hint('E · Comprar y vender (armero)'); }
  }
  /* ---------- interfaz ---------- */
  buildDom() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); const mk = (id) => { const d = document.createElement('div'); d.id = id; d.className = 'rp'; document.body.appendChild(d); return d; };
    this.el = { hud: mk('rpHud'), msg: mk('rpMsg'), sheet: mk('rpSheet'), term: mk('rpTerm'), shop: mk('rpShop'), ind: mk('rpIn'), map: mk('rpMap'), st };
  }
  interiorHud() { const ic = this.v.interior, d = this.el.ind; if (!ic || !ic.active) { d.style.display = 'none'; return; } const f = this.foot, g = f.gun; d.style.cssText = 'left:14px;bottom:14px;background:rgba(8,12,18,.72);border:1px solid #2a3442;border-radius:8px;padding:8px 10px;display:block'; d.innerHTML = `❤ ${Math.round(f.hp)}/${f.maxHp}${g ? ` · ${g.def.name}${g.def.melee ? '' : ` ${g.mag}/${g.reserve}`}` : ''}`; }
  /* mapa de la ciudad entera (M): distritos coloreados por amenaza respecto a tu nivel, armeros ($), terminales (cuadrados) y tu posición */
  toggleMap() { const m = this.el.map; this.mapOn = !this.mapOn; m.style.display = this.mapOn ? 'block' : 'none'; if (this.mapOn) { if (!this.mapCv) { this.mapCv = document.createElement('canvas'); this.mapCv.width = this.mapCv.height = 360; m.appendChild(this.mapCv); const sm = document.createElement('small'); sm.textContent = 'Verde fácil · amarillo igual · naranja/rojo peligroso · $ armero · ▣ terminal'; m.appendChild(sm); } this.drawMap(); } }
  drawMap() {
    const cv = this.mapCv, c2 = cv && cv.getContext && cv.getContext('2d'); if (!c2) return; const size = this.v.world.terrain.size, sc = 360 / size, X = (x) => (x + size / 2) * sc, Z = (z) => (z + size / 2) * sc, ch = this.ch;
    c2.clearRect(0, 0, 360, 360); c2.fillStyle = '#0c1118'; c2.fillRect(0, 0, 360, 360); c2.lineWidth = 1;
    for (const q of this.plan.zones) { if (!q.polygon) continue; const col = threat(q.level, ch.level).color; c2.beginPath(); q.polygon.forEach(([x, z], i) => (i ? c2.lineTo(X(x), Z(z)) : c2.moveTo(X(x), Z(z)))); c2.closePath(); c2.globalAlpha = .33; c2.fillStyle = col; c2.fill(); c2.globalAlpha = .9; c2.strokeStyle = col; c2.stroke(); c2.globalAlpha = 1; c2.fillStyle = '#dfe6ee'; c2.font = '10px sans-serif'; c2.textAlign = 'center'; c2.fillText(`${q.name.split(' ')[0]} ${q.level}`, X(q.cx), Z(q.cz)); }
    c2.fillStyle = '#ffd36a'; c2.font = 'bold 11px sans-serif'; for (const q of this.vendors) c2.fillText('$', X(q.x), Z(q.z) + 4);
    for (const t of this.terms) { c2.fillStyle = t.state === 'open' ? '#5aa0ff' : '#4dffb0'; c2.fillRect(X(t.x) - 2, Z(t.z) - 2, 4, 4); }
    const p = this.play.p, yw = this.v.yaw, px = X(p.x), pz = Z(p.z), dx = -Math.sin(yw), dz = -Math.cos(yw); c2.fillStyle = '#fff'; c2.beginPath(); c2.moveTo(px + dx * 7, pz + dz * 7); c2.lineTo(px - dx * 4 - dz * 4, pz - dz * 4 + dx * 4); c2.lineTo(px - dx * 4 + dz * 4, pz - dz * 4 - dx * 4); c2.closePath(); c2.fill();
  }
  hint(t) { this.el.msg.textContent = t; this.el.msg.style.display = 'block'; this.msgT = .25; }
  toast(t) { this.el.msg.textContent = t; this.el.msg.style.display = 'block'; this.msgT = 3; }
  hud() {
    const c = this.ch, lo = xpTotalFor(c.level), hi = xpTotalFor(c.level + 1), pct = Math.max(0, Math.min(100, ((c.xp - lo) / Math.max(1, hi - lo)) * 100)), pts = c.points.attr + c.points.skill;
    this.el.hud.innerHTML = `<b>${c.name}</b> · nivel ${c.level}<div id="rpXp"><i style="width:${pct}%"></i></div>XP ${c.xp - lo}/${hi - lo} · ${c.cb} C-bills · 🩹${c.inv.botiquin || 0} (Q)${c.vest ? ` · chaleco -${Math.round(c.vest * 100)} %` : ''}${this.zone ? `<br><span style="color:${threat(this.zone.level, c.level).color}">${this.zone.name} · nv ${this.zone.level}</span> <small>(M mapa)</small>` : ''}${pts ? `<br><b>Tab: ${pts} puntos</b>` : ''}`;
  }
  tagsUpdate() {
    const v = this.v, cam = v.cam, f = this.foot, vec = new THREE.Vector3(), ic = v.interior, inside = !!(ic && ic.active && ic.group), list = inside ? this.ifight.list.filter((e) => !e.dead && ic.storeys.has(e.floorK)) : f.enemies.filter((e) => !e.dead && Math.hypot(e.x - this.play.p.x, e.z - this.play.p.z) < 55); const W = innerWidth, H = innerHeight;
    while (this.tags.length < list.length) { const d = document.createElement('div'); d.className = 'rpTag'; document.body.appendChild(d); this.tags.push(d); }
    this.tags.forEach((d, i) => { const e = list[i]; if (!e) { d.style.display = 'none'; return; } vec.set(e.x, e.y + 2.15, e.z); if (inside) ic.group.localToWorld(vec); vec.project(cam); if (vec.z > 1 || Math.abs(vec.x) > 1.1) { d.style.display = 'none'; return; }
      const th = threat(e.level || 1, this.ch.level), g = e.guard, eye = g ? (g.state === STATE.ALERT ? '❗' : g.state === STATE.SUSPICIOUS ? '❓' : '') : '';
      d.style.display = 'block'; d.style.left = (vec.x * .5 + .5) * W + 'px'; d.style.top = (-vec.y * .5 + .5) * H + 'px'; d.style.color = th.color;
      d.innerHTML = `${eye} Nv ${e.level || 1} ${e.k.label}<u><i style="width:${Math.max(0, e.hp / e.maxHp) * 100}%;background:${th.color}"></i></u>${g && g.state !== STATE.ALERT && g.meter > .05 ? `<u><i style="width:${g.meter * 100}%;background:#fff"></i></u>` : ''}`; });
  }
  toggleSheet() { if (this.open === 'sheet') return this.close(); this.showSheet(); }
  freeze(on) { this.open = on; if (on) document.exitPointerLock && document.exitPointerLock(); else this.v.canvas && this.v.canvas.requestPointerLock && this.v.canvas.requestPointerLock(); }
  close() { this.el.sheet.style.display = this.el.term.style.display = this.el.shop.style.display = 'none'; this.freeze(null); }
  showSheet() {
    const c = this.ch, S = this.el.sheet; this.freeze('sheet'); S.style.display = 'block';
    const row = (kind, id, name, val, desc, extra = '') => `<div class="rpRow"><span>${name}${extra}</span><b>${val}</b><button class="rpBtn" data-k="${kind}" data-id="${id}" ${(c.points[kind] && (kind === 'attr' ? c.attrs[id] < 10 : c.ranks[id] < 10)) ? '' : 'disabled'}>+</button><small>${desc}</small></div>`;
    S.innerHTML = `<h3>${c.name} · nivel ${c.level}</h3>Vida ${Math.round(c.hp)}/${c.maxHp} · XP ${c.xp} · Puntos: ${c.points.attr} atributo, ${c.points.skill} habilidad<div class="rpCols"><div><h4>Atributos</h4>${Object.entries(ATTRS).map(([k, a]) => row('attr', k, a.name, c.attrs[k], a.desc)).join('')}</div><div><h4>Habilidades</h4>${Object.entries(SKILLS).map(([k, s]) => row('skill', k, s.name, `${c.skill(k)}`, s.uso, ` <i style="color:#8fa1b5">(rango ${c.ranks[k]})</i>`)).join('')}</div></div><p><button class="rpBtn" id="rpX">Cerrar (Tab)</button></p>`;
    S.querySelectorAll('button[data-k]').forEach((b) => (b.onclick = () => { c.spend(b.dataset.k, b.dataset.id); this.foot.maxHp = c.maxHp; this.foot.hp = Math.max(this.foot.hp, Math.min(c.hp, c.maxHp)); this.play.skill = Math.min(10, c.ranks.mecanica + 2); this.showSheet(); this.hud(); }));
    S.querySelector('#rpX').onclick = () => this.close();
  }
  showShop(msg = '') {
    const c = this.ch, S = this.el.shop; this.freeze('shop'); S.style.display = 'block'; const eq = new Set(Object.values(c.equip).filter(Boolean));
    const line = (id) => { const it = ITEMS[id], ok = canBuy(c, id); return `<div class="rpRow" style="grid-template-columns:1fr 70px 70px"><span>${it.name}${it.armor ? ` <i>(-${Math.round(it.armor * 100)} % daño)</i>` : ''}${it.bonus ? ` <i>(${Object.entries(it.bonus).map(([k, v]) => `+${v} ${k}`).join(', ')})</i>` : ''}</span><b>${price(id, c)}</b><button class="rpBtn" data-b="${id}" ${ok.ok ? '' : 'disabled'}>${ok.ok ? 'Comprar' : ok.why}</button></div>`; };
    const mine = Object.entries(c.inv).filter(([id]) => ITEMS[id].kind !== 'weapon').map(([id, n]) => `<div class="rpRow" style="grid-template-columns:1fr 60px 60px 60px"><span>${ITEMS[id].name} ×${n}${eq.has(id) ? ' <b>(puesto)</b>' : ''}</span><b>${sellPrice(id)}</b><button class="rpBtn" data-s="${id}">Vender</button>${SHOP_GEAR(id) ? `<button class="rpBtn" data-e="${id}" ${eq.has(id) ? 'disabled' : ''}>Poner</button>` : '<span></span>'}</div>`).join('') || '<small>Mochila vacía</small>';
    S.innerHTML = `<h3>Armero</h3>${c.cb} C-bills · descuento por Persuasión ${Math.round(discount(c) * 100)} % <span style="color:#ffd36a">${msg}</span><h4>Comprar</h4>${SHOP_STOCK.map(line).join('')}<h4>Tu mochila</h4>${mine}<p><button class="rpBtn" id="rpX">Salir (E)</button></p>`;
    S.querySelectorAll('button[data-b]').forEach((b) => (b.onclick = () => { const r = buy(c, b.dataset.b, this.fx()); this.vestSync(); this.hud(); this.showShop(r.ok ? `Comprado: ${ITEMS[b.dataset.b].name}` : r.why); }));
    S.querySelectorAll('button[data-s]').forEach((b) => (b.onclick = () => { const r = sell(c, b.dataset.s); this.vestSync(); this.hud(); this.showShop(r.ok ? `Vendido por ${r.got}` : r.why); }));
    S.querySelectorAll('button[data-e]').forEach((b) => (b.onclick = () => { equip(c, b.dataset.e); this.vestSync(); this.showShop('Equipado'); }));
    S.querySelector('#rpX').onclick = () => this.close();
  }
  showTerm(t) {
    const c = this.ch, T = this.el.term; this.freeze('term'); T.style.display = 'block'; const locked = t.lockUntil > this.now;
    const acts = { abrir_puerta: 'Abrir puerta', apagar_torretas: 'Apagar torretas', apagar_camaras: 'Apagar cámaras', transferir: `Transferir fondos (${t.loot})`, leer_correo: 'Leer correo', pista: 'Buscar pistas' };
    T.innerHTML = `<h3>${t.label}</h3>Seguridad ${t.sec} · Informática ${c.skill('informatica')} · éxito ${Math.round(c.chance('informatica', t.dc) * 100)}%<br>Estado: ${t.state === 'open' ? 'abierto' : locked ? 'BLOQUEADO' : `cerrado (${t.tries} intentos)`}<p id="rpLog" style="color:#9fb0c3;min-height:3em"></p>
      ${t.state === 'open' ? t.actions.map((a) => `<button class="rpBtn" data-a="${a}">${acts[a]}</button>`).join('') : `<button class="rpBtn" id="rpHack" ${locked ? 'disabled' : ''}>Hackear</button>`}<button class="rpBtn" id="rpX">Salir (E)</button>`;
    const log = (s) => (T.querySelector('#rpLog').textContent = s);
    const hb = T.querySelector('#rpHack'); if (hb) hb.onclick = () => { const r = hack(t, c, this.now, Math.random); if (r.alarm) { this.alarmNow = true; } if (r.ok) this.gainXp(15 + t.sec * 5); this.showTerm(t); T.querySelector('#rpLog').textContent = r.log.join(' · '); };
    T.querySelectorAll('button[data-a]').forEach((b) => (b.onclick = () => { const fx = { cameras: () => this.foot.enemies.forEach((e) => e.guard && (e.guard.cameraOff = true)), turrets: () => {}, openDoor: () => {} }; log(runAction(t, b.dataset.a, c, fx)); this.hud(); }));
    T.querySelector('#rpX').onclick = () => this.close();
  }
  dispose() { removeEventListener('keydown', this._k); this._un && this._un(); for (const t of this.terms) t.mesh && t.mesh.removeFromParent(); for (const q of this.vendors || []) q.mesh.removeFromParent(); this.ifight && this.ifight.dispose(); for (const d of this.tags) d.remove(); for (const e of Object.values(this.el)) e.remove && e.remove(); }
}
