import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { generateWorld } from '../../worldgen/src/world.js';
import { Enemy } from '../../worldgen/src/play/enemies.js';
import { RpgSession } from '../src/rpgPlay.js';
import { buy } from '../src/items.js';
import { fromBuild } from '../src/character.js';
import { Gun, WEAPONS } from '../../worldgen/src/play/weapons.js';
import { InteriorFight } from '../src/interiorPlay.js';
import { ENEMY_BASE } from '../src/combat.js';

const el = () => ({ style: {}, innerHTML: '', textContent: '', className: '', appendChild() {}, remove() {}, querySelector: () => el(), querySelectorAll: () => [], children: [] });
globalThis.document = { createElement: el, head: el(), body: el(), exitPointerLock() {} }; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {}; globalThis.innerWidth = 800; globalThis.innerHeight = 600;

const WORLD = generateWorld(7, 'davion', { citySize: 'small', airfield: false, sea: false });
function fake() {
  const foot = { enemies: [], owned: new Set(['pistol']), guns: {}, release() {}, hp: 100, maxHp: 100, nextId: 1, sfx: { shot() { foot.shots++; } }, shots: 0, gun: { def: { melee: false } }, env: { los: () => false },
    spawn(kind, x, z, tag) { const e = new Enemy(kind, x, 0, z, 'e' + foot.nextId++); e.tag = tag; foot.enemies.push(e); return e; },
    hurt(d) { foot.hp = Math.max(0, foot.hp - d); } };
  const play = { foot, p: { x: 0, y: 0, z: 0, vx: 0, vz: 0 }, active: true, skill: 3, gateE: null, v: { world: WORLD, collide() {}, scene: { add() {} }, cam: new THREE.PerspectiveCamera(), keys: {}, todKey: 'noon' }, findSite: (c, from) => ({ x: from, z: 5 }), ground: () => 0, say() {} };
  play.onEnemyKilled = null; return play;
}
let play, rpg;
beforeEach(() => { play = fake(); rpg = new RpgSession(play, fromBuild('hacker', 'T'), { seed: 3 }); });

describe('RpgSession (con worldgen simulado)', () => {
  it('toda la ciudad: puestos por todos los distritos, aparecen por cercanía y se retiran al alejarte', () => {
    expect(rpg.posts.length).toBeGreaterThan(20); expect(rpg.terms.length).toBeGreaterThan(5); expect(rpg.vendors.length).toBeGreaterThan(1);
    const live = () => play.foot.enemies.filter((e) => e.post && !e.dead); const n0 = live().length; expect(n0).toBeGreaterThan(0); expect(n0).toBeLessThan(rpg.posts.length);
    for (const e of live()) { expect(e.level).toBeGreaterThanOrEqual(1); expect(e.level).toBeLessThanOrEqual(25); expect(e.maxHp).toBeGreaterThanOrEqual(ENEMY_BASE[e.kind]); }
    const far = rpg.posts.find((q) => !q.e && Math.hypot(q.x, q.z) > 150); play.p.x = far.x; play.p.z = far.z; rpg.stream(1); expect(far.e).toBeTruthy();
    play.p.x = far.x + 400; rpg.stream(1); expect(far.e).toBe(null); expect(far.killed).toBe(false);
    play.p.x = far.x; rpg.stream(1); const e = far.e; expect(e).toBeTruthy(); e.hit(1e9); rpg.kill(e); expect(far.killed).toBe(true); play.p.x = far.x + 400; rpg.stream(1); play.p.x = far.x; rpg.stream(1); expect(far.e).toBe(e);
  });
  it('la zona actual y el mapa funcionan', () => { rpg.zone = rpg.zoneHere(0, 0); expect(rpg.zone && rpg.zone.level).toBeGreaterThan(0); expect(rpg.levelAt(0, 0)).toBe(rpg.zone.level); expect(() => rpg.drawMap()).not.toThrow(); });
  it('un enemigo de nivel alto aguanta mas disparos que uno de nivel 1', () => {
    const lo = play.foot.spawn('trooper', 50, 0, 'x'), hi = play.foot.spawn('trooper', 50, 0, 'x'); rpg.level(lo, 1); rpg.level(hi, 12);
    const shots = (e) => { let n = 0; while (!e.dead && n < 500) { e.hit(18); n++; } return n; };
    expect(shots(hi)).toBeGreaterThan(shots(lo) * 4);
  });
  it('los enemigos empiezan sin verte y el sigilo decide: quieto/agachado pasa, corriendo te ven', () => {
    const e = play.foot.spawn('gunner', 12, 0, 'x'); rpg.level(e, 1); e.hd = Math.atan2(0 - e.x, 0); // mira hacia z=0? ajusta hacia el jugador
    e.hd = Math.atan2(-e.x, -e.z); for (const o of play.foot.enemies) if (o !== e) o.dead = true;
    play.v.keys.KeyC = true; for (let i = 0; i < 20; i++) rpg.update(.1); expect(e.guard.state).not.toBe('alert');
    play.v.keys.KeyC = false; play.p.vx = 6; for (let i = 0; i < 60; i++) rpg.update(.1); expect(e.guard.state).toBe('alert');
  });
  it('matar da XP y sube de nivel; el dano recibido escala con el nivel del atacante', () => {
    const e = play.foot.spawn('thug', 20, 0, 'x'); rpg.level(e, 5); const xp0 = rpg.ch.xp; rpg.kill(e); expect(rpg.ch.xp).toBeGreaterThan(xp0);
    const a = play.foot.hp; play.foot.hurt(10, { level: 1 }); const d1 = a - play.foot.hp; const b = play.foot.hp; play.foot.hurt(10, { level: 15 }); expect(b - play.foot.hp).toBeGreaterThan(d1 * 2);
    rpg.gainXp(5000); expect(play.foot.maxHp).toBe(rpg.ch.maxHp);
  });
  it('E junto a un terminal lo abre; lejos no captura la tecla; los disparos hacen ruido', () => {
    expect(play.gateE()).toBe(false); const t = rpg.terms[0]; play.p.x = t.x; play.p.z = t.z; expect(play.gateE()).toBe(true); expect(rpg.open).toBe('term'); rpg.close();
    for (const e of play.foot.enemies) { e.guard.meter = 0; e.guard.state = 'unaware'; } play.p.x = 0; play.p.z = 0; const e0 = play.foot.enemies[0]; e0.x = 5; e0.z = 0; play.foot.sfx.shot('pistol', 1); expect(e0.guard.state).toBe('suspicious');
  });
  it('dispose restaura los ganchos', () => { const h = play.foot.hurt; rpg.dispose(); expect(play.foot.hurt).not.toBe(h); play.foot.hurt(5); });
});

describe('botin, armero y combate interior', () => {
  it('el cadaver se queda hasta registrarlo y da el botin (E)', () => {
    const e = play.foot.spawn('gunner', 3, 0, 'x'); rpg.level(e, 6); e.loot = { cb: 77, items: { botiquin: 1 }, taken: false, searched: false }; e.x = 1; e.z = 0; e.hit(1e6); expect(e.dead).toBe(true);
    for (let i = 0; i < 40; i++) e.step(1, play.p, {}); expect(e.deadT).toBeLessThanOrEqual(8); expect(rpg.nearCorpse()).toBe(e);
    const cb = rpg.ch.cb, kits = rpg.ch.inv.botiquin; expect(play.gateE()).toBe(true); expect(rpg.ch.cb).toBeGreaterThanOrEqual(cb + 77); expect(rpg.ch.inv.botiquin).toBeGreaterThan(kits); expect(e.loot.taken).toBe(true);
    e.deadT = 8; e.step(5, play.p, {}); expect(e.deadT).toBeGreaterThan(9);
  });
  it('el armero abre la tienda con E y el chaleco comprado reduce el dano', () => {
    play.p.x = rpg.vendors[0].x - 2; play.p.z = rpg.vendors[0].z; for (const e of play.foot.enemies) e.loot = { taken: true }; expect(rpg.vendorNear()).toBeTruthy(); expect(play.gateE()).toBe(true); expect(rpg.open).toBe('shop'); rpg.close();
    const a = play.foot.hp; play.foot.hurt(10, { level: 3 }); const d0 = a - play.foot.hp; rpg.ch.cb = 9999; buy(rpg.ch, 'chaleco1'); rpg.vestSync(); const b = play.foot.hp; play.foot.hurt(10, { level: 3 }); expect(b - play.foot.hp).toBeLessThan(d0);
  });
  it('Q usa un botiquin y cura', () => { play.foot.hp = 20; rpg.ch.hp = 20; rpg.ch.inv.botiquin = 1; rpg.medkit(); expect(play.foot.hp).toBeGreaterThan(50); });
  it('dentro de un edificio: el tiro mata al guardia, un muro lo protege y matar da botin', () => {
    const ic = { active: true, walker: { x: 0, y: 0, z: 0, k: 0 }, b: { rotation: 0 }, group: { add() {} }, storeys: new Map([[0, 1]]), exitNow() {} }; play.v.interior = ic; play.v.yaw = 0; play.v.pitch = 0;
    const fight = new InteriorFight(rpg); const wall = { x0: -2, x1: 2, z0: -4.3, z1: -4 }; fight.gw = { boxes: () => [], groundAt: () => 0 };
    play.foot.guns = { pistol: new Gun({ ...WEAPONS.pistol, spread: 0, aimSpread: 0 }, 99) }; Object.defineProperty(play.foot, 'gun', { get: () => play.foot.guns.pistol, configurable: true }); play.foot.owned = new Set(['pistol']); play.foot.onKill = (e) => rpg.kill(e);
    play.foot.sfx.shot = () => {}; const e = rpg.makeEnemy('thug', 0, 0, -6, 1); e.floorK = 0; fight.list.push(e); e.hp = e.maxHp = 10;
    fight.gw.boxes = () => [wall]; fight.fire(); expect(e.hp).toBe(10); /* muro */ play.foot.guns.pistol.cd = 0;
    fight.gw.boxes = () => []; const xp0 = rpg.ch.xp; fight.fire(); expect(e.dead).toBe(true); expect(rpg.ch.xp).toBeGreaterThan(xp0); expect(fight.nearCorpse()).toBe(null); e.x = 0; e.z = -1; expect(fight.nearCorpse()).toBe(e); expect(fight.lootNear()).toBe(true);
    fight.dispose(); play.v.interior = undefined;
  });
});
