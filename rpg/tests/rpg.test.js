import { describe, it, expect } from 'vitest';
import { Character, fromBuild, levelFromXp, xpTotalFor, SKILLS } from '../src/character.js';
import { enemyHp, enemyArmor, playerDamage, damageToPlayer, ttk, xpReward, threat, ENEMY_BASE } from '../src/combat.js';
import { makeTerminal, hack, runAction, dcFor } from '../src/terminal.js';
import { visibility, newGuard, detectStep, noise, coneFactor } from '../src/stealth.js';
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

describe('personaje', () => {
  it('sube de nivel con XP, cura y da puntos', () => {
    const c = fromBuild('hacker', 'T'); c.hp = 5; expect(c.level).toBe(1);
    const ups = c.addXp(xpTotalFor(3)); expect(ups).toEqual([2, 3]); expect(c.level).toBe(3); expect(c.hp).toBe(c.maxHp); expect(c.points.skill).toBe(4); expect(c.points.attr).toBe(1);
    expect(levelFromXp(0)).toBe(1);
  });
  it('gasta puntos y respeta topes', () => {
    const c = new Character(); expect(c.spend('skill', 'sigilo')).toBe(false); c.points.skill = 20; for (let i = 0; i < 12; i++) c.spend('skill', 'sigilo'); expect(c.ranks.sigilo).toBe(10);
  });
  it('la tirada usa atributo + rango y el 20/1 mandan', () => {
    const c = fromBuild('hacker', 'T'); expect(c.skill('informatica')).toBe(11);
    expect(c.check('informatica', 99, seq(.999)).ok).toBe(true); expect(c.check('informatica', 1, seq(0)).ok).toBe(false);
    expect(c.check('informatica', 15, seq(.2)).ok).toBe(true); /* d=5 +11 = 16 */
    expect(c.chance('informatica', 15)).toBeCloseTo(.85, 5);
  });
  it('serializa', () => { const c = fromBuild('soldado', 'S'); c.flags.add('x'); c.addXp(400); const d = Character.from(JSON.parse(JSON.stringify(c))); expect(d.level).toBe(c.level); expect(d.flags.has('x')).toBe(true); });
  it('toda habilidad apunta a un atributo y declara para que sirve', () => { const c = new Character(); for (const [k, s] of Object.entries(SKILLS)) { expect(c.attrs[s.attr]).toBeGreaterThan(0); expect(s.uso.length).toBeGreaterThan(10); expect(typeof c.skill(k)).toBe('number'); } });
});

describe('combate: mas nivel = mas dificil matar', () => {
  it('vida, armadura y dano crecen con el nivel', () => {
    for (const k of Object.keys(ENEMY_BASE)) { let prev = 0; for (let L = 1; L <= 20; L++) { const h = enemyHp(ENEMY_BASE[k], L); expect(h).toBeGreaterThan(prev); prev = h; } }
    expect(enemyArmor(1)).toBe(0); expect(enemyArmor(30)).toBeLessThanOrEqual(.6);
    expect(damageToPlayer(10, 10)).toBeGreaterThan(damageToPlayer(10, 1));
  });
  it('tiros para matar sube claramente con el nivel', () => {
    const t1 = ttk('trooper', 1, 18), t10 = ttk('trooper', 10, 18), t20 = ttk('trooper', 20, 18);
    expect(t10).toBeGreaterThan(t1 * 3); expect(t20).toBeGreaterThan(t10 * 1.5);
  });
  it('la habilidad de armas ayuda pero no iguala 10 niveles', () => {
    const base = playerDamage(18, { enLevel: 10, plLevel: 10 }), exp = playerDamage(18, { enLevel: 10, plLevel: 10, rank: 10 });
    expect(exp).toBeGreaterThan(base); expect(ttk('trooper', 10, 18, { rank: 10, plLevel: 10 })).toBeGreaterThan(ttk('trooper', 1, 18));
  });
  it('enemigo mucho mas fuerte: penalizacion de dano; chaleco y constitucion reducen lo que recibes', () => {
    expect(playerDamage(10, { enLevel: 12, plLevel: 1, armor: 0 })).toBeLessThan(playerDamage(10, { enLevel: 1, plLevel: 1, armor: 0 }));
    expect(damageToPlayer(10, 5, { vest: .3, con: 8 })).toBeLessThan(damageToPlayer(10, 5));
  });
  it('XP: mas por enemigos fuertes, casi nada por basura', () => {
    expect(xpReward('thug', 8, 3)).toBeGreaterThan(xpReward('thug', 3, 3)); expect(xpReward('thug', 1, 15)).toBeLessThan(xpReward('thug', 15, 15) / 5);
    expect(threat(10, 1).t).toBe('mortal'); expect(threat(1, 10).t).toBe('trivial');
  });
});

describe('terminales e informatica', () => {
  it('mas seguridad = mas dificil; el hacker los abre, el soldado apenas', () => {
    const h = fromBuild('hacker', 'H'), s = fromBuild('soldado', 'S'); expect(dcFor(8)).toBeGreaterThan(dcFor(2));
    expect(h.chance('informatica', dcFor(3))).toBeGreaterThan(s.chance('informatica', dcFor(3)));
    const t = makeTerminal('t', 'seguridad', 1, () => .5); expect(t.sec).toBe(3);
    const r = hack(t, h, 0, seq(.95)); expect(r.ok).toBe(true); expect(t.state).toBe('open');
    expect(runAction(t, 'apagar_torretas', h, { turrets: () => (t.done = 1) })).toMatch(/Torretas/); expect(t.done).toBe(1);
  });
  it('tres fallos = alarma y bloqueo de 30 s; el banco paga una vez', () => {
    const s = fromBuild('soldado', 'S'), t = makeTerminal('b', 'banco', 5, () => .5); let r;
    r = hack(t, s, 0, seq(.1)); expect(r.result).toBe('denied'); r = hack(t, s, 1, seq(.1)); r = hack(t, s, 2, seq(.1)); expect(r.alarm).toBe(true);
    expect(hack(t, s, 10, seq(.99)).result).toBe('locked'); expect(hack(t, s, 40, seq(.99)).ok).toBe(true);
    const cb = s.cb; runAction(t, 'transferir', s); expect(s.cb).toBeGreaterThan(cb); const c2 = s.cb; runAction(t, 'transferir', s); expect(s.cb).toBe(c2);
  });
  it('sin abrir no hay acciones', () => { const t = makeTerminal('x', 'correo', 1, () => .5); expect(runAction(t, 'leer_correo', fromBuild('hacker', 'h'))).toMatch(/cerrado/); });
});

describe('sigilo', () => {
  const guard = () => newGuard({ x: 0, z: 0, hd: 0 }); // mira a +z
  const seen = (vis, z, hd = 0, secs = 3) => { const g = newGuard({ x: 0, z: 0, hd }); for (let i = 0; i < secs * 10; i++) detectStep(g, { x: 0, z }, vis, .1); return g; };
  it('agachado y con sigilo tarda mucho mas que corriendo', () => {
    const a = visibility({ mov: 2 }), b = visibility({ mov: 1, crouch: true, rank: 6, attr: 7 }); expect(b).toBeLessThan(a / 3);
    expect(seen(a, 14).state).toBe('alert'); expect(seen(b, 14).state).not.toBe('alert');
  });
  it('por la espalda casi no te ve; de noche y cubierto menos aun', () => {
    expect(coneFactor(0)).toBe(1); expect(coneFactor(Math.PI)).toBeLessThan(.05);
    expect(seen(visibility({}), 10, Math.PI).state).not.toBe('alert'); expect(visibility({ light: 0, cover: true })).toBeLessThan(visibility({ light: 1 }) / 5);
  });
  it('una pared lo tapa, el medidor baja solo y el ruido alerta', () => {
    const g = guard(); detectStep(g, { x: 0, z: 15 }, .3, .5); const m = g.meter; expect(m).toBeGreaterThan(0); detectStep(g, { x: 0, z: 15 }, .3, 1, true); expect(g.meter).toBeLessThan(m);
    const gs = [newGuard({ x: 3, z: 0 }), newGuard({ x: 90, z: 0 })]; noise(gs, { x: 0, z: 0 }, 30); expect(gs[0].state).toBe('suspicious'); expect(gs[1].state).toBe('unaware');
  });
  it('un guardia sin camaras ve menos', () => { const a = newGuard({ x: 0, z: 0, hd: 0 }), b = newGuard({ x: 0, z: 0, hd: 0, cameraOff: true }); detectStep(a, { x: 0, z: 20 }, 1, 1); detectStep(b, { x: 0, z: 20 }, 1, 1); expect(b.meter).toBeLessThan(a.meter); });
});
