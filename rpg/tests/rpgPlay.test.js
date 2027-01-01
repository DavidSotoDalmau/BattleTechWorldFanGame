import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { Enemy } from '../../worldgen/src/play/enemies.js';
import { RpgSession } from '../src/rpgPlay.js';
import { fromBuild } from '../src/character.js';
import { ENEMY_BASE } from '../src/combat.js';

const el = () => ({ style: {}, innerHTML: '', textContent: '', className: '', appendChild() {}, remove() {}, querySelector: () => el(), querySelectorAll: () => [], children: [] });
globalThis.document = { createElement: el, head: el(), body: el(), exitPointerLock() {} }; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {}; globalThis.innerWidth = 800; globalThis.innerHeight = 600;

function fake() {
  const foot = { enemies: [], hp: 100, maxHp: 100, nextId: 1, sfx: { shot() { foot.shots++; } }, shots: 0, gun: { def: { melee: false } }, env: { los: () => false },
    spawn(kind, x, z, tag) { const e = new Enemy(kind, x, 0, z, 'e' + foot.nextId++); e.tag = tag; foot.enemies.push(e); return e; },
    hurt(d) { foot.hp = Math.max(0, foot.hp - d); } };
  const play = { foot, p: { x: 0, y: 0, z: 0, vx: 0, vz: 0 }, active: true, skill: 3, gateE: null, v: { world: { spawns: { player: { x: 0, z: 0 } } }, collide() {}, scene: { add() {} }, cam: new THREE.PerspectiveCamera(), keys: {}, todKey: 'noon' }, findSite: (c, from) => ({ x: from, z: 5 }), ground: () => 0, say() {} };
  play.onEnemyKilled = null; return play;
}
let play, rpg;
beforeEach(() => { play = fake(); rpg = new RpgSession(play, fromBuild('hacker', 'T'), { seed: 3 }); });

describe('RpgSession (con worldgen simulado)', () => {
  it('puebla guardias con nivel creciente con la distancia y 3 terminales', () => {
    const es = play.foot.enemies; expect(es.length).toBe(8); expect(rpg.terms.length).toBe(3);
    const far = es.filter((e) => Math.hypot(e.x, e.z) > 90), near = es.filter((e) => Math.hypot(e.x, e.z) < 55);
    expect(Math.min(...far.map((e) => e.level))).toBeGreaterThanOrEqual(Math.max(...near.map((e) => e.level)) - 1);
    for (const e of es) { expect(e.level).toBeGreaterThanOrEqual(1); expect(e.maxHp).toBeGreaterThanOrEqual(ENEMY_BASE[e.kind]); }
  });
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
