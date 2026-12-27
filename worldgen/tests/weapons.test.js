import { describe, it, expect } from 'vitest';
import { WEAPONS, Gun, pelletDirs, rayCylinder, meleeTargets, backstab } from '../src/play/weapons.js';
import { Enemy } from '../src/play/enemies.js';

describe('armas', () => {
  it('cadencia, cargador, recarga automatica y reserva', () => {
    const g = new Gun(WEAPONS.pistol, 24); let shots = 0; for (let i = 0; i < 40; i++) { if (g.trigger()) shots++; g.update(.31); } expect(shots).toBeGreaterThan(20); expect(g.mag + g.reserve + shots).toBe(12 + 24);
    const h = new Gun(WEAPONS.pistol, 24); h.mag = 0; expect(h.trigger()).toBe(false); expect(h.reloading).toBe(true); h.update(1.4); expect(h.mag).toBe(12); expect(h.reserve).toBe(12);
    const r = new Gun(WEAPONS.rifle, 0); r.mag = 3; expect(r.reloadNow()).toBe(false); const k = new Gun(WEAPONS.knife); expect(k.trigger()).toBe(true); expect(k.trigger()).toBe(false); k.update(.4); expect(k.trigger()).toBe(true);
    const c = new Gun(WEAPONS.rifle, 90); expect(c.trigger()).toBe(true); expect(c.trigger()).toBe(false); c.update(.1); expect(c.trigger()).toBe(true);
  });
  it('dispersion: apuntar cierra el cono y la escopeta lanza 8 perdigones unitarios', () => {
    let s = 1; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, d = { x: 0, y: 0, z: -1 };
    const mx = (def, aim) => Math.max(...pelletDirs(def, d, aim, rnd).map((q) => Math.acos(-q.z)));
    const a = pelletDirs(WEAPONS.shotgun, d, false, rnd); expect(a.length).toBe(8); for (const q of a) expect(Math.hypot(q.x, q.y, q.z)).toBeCloseTo(1, 6);
    let hip = 0, aim = 0; for (let i = 0; i < 200; i++) { hip = Math.max(hip, mx(WEAPONS.rifle, false)); aim = Math.max(aim, mx(WEAPONS.rifle, true)); } expect(aim).toBeLessThan(hip); expect(aim).toBeLessThan(.009);
  });
  it('rayo contra cilindro: acierta, falla por el lado, por arriba y respeta el alcance', () => {
    const c = { x: 0, z: -10, y0: 0, y1: 1.85, r: .42 }, o = { x: 0, y: 1.4, z: 0 };
    expect(rayCylinder(o, { x: 0, y: 0, z: -1 }, c)).toBeCloseTo(9.58, 2); expect(rayCylinder(o, { x: .2, y: 0, z: -1 }, c)).toBeNull();
    expect(rayCylinder({ ...o, y: 3 }, { x: 0, y: 0, z: -1 }, c)).toBeNull(); expect(rayCylinder(o, { x: 0, y: 0, z: -1 }, c, 5)).toBeNull(); expect(rayCylinder(o, { x: 0, y: 0, z: 1 }, c)).toBeNull();
    const dy = Math.hypot(1, 5 / 10 - 0); void dy; expect(rayCylinder({ x: 0, y: 0, z: 0 }, { x: 0, y: .1, z: -1 }, c)).not.toBeNull();
  });
  it('cuerpo a cuerpo: alcance, arco frontal y espaldazo', () => {
    const p = { x: 0, y: 0, z: 0 }, f = new Enemy('thug', 0, 0, 1.8, 'a'), b = new Enemy('thug', 0, 0, -1.8, 'b'), far = new Enemy('thug', 0, 0, 6, 'c');
    const t = meleeTargets(p, 0, [far, b, f], 2.1, 1.15); expect(t).toEqual([f]); f.dead = true; expect(meleeTargets(p, 0, [f], 2.1, 1.15)).toEqual([]);
    const e = new Enemy('thug', 0, 0, 0, 'd'); e.hd = Math.PI; expect(backstab({ x: 0, z: 2 }, e)).toBe(true); e.hd = 0; expect(backstab({ x: 0, z: 2 }, e)).toBe(false);
  });
});

describe('enemigos', () => {
  const env = (o = {}) => ({ ground: () => 0, collide() {}, blocked: () => false, rnd: () => .1, onShoot(e, ok, dmg) { this.shots.push([ok, dmg]); }, onMelee(e, dmg) { this.hits.push(dmg); }, shots: [], hits: [], ...o });
  it('te ve, corre hacia ti y te golpea cuerpo a cuerpo; lejos o tapado no reacciona', () => {
    const e = new Enemy('thug', 0, 0, 0, 'a'), ev = env(), pl = { x: 0, y: 0, z: 20, hp: 100 };
    e.step(.1, { ...pl, z: 80 }, ev); expect(e.state).toBe('idle'); e.step(.1, pl, env({ blocked: () => true })); expect(e.state).toBe('idle');
    for (let i = 0; i < 180; i++) e.step(1 / 30, pl, ev); expect(e.state).toBe("chase"); expect(Math.hypot(e.z - pl.z)).toBeLessThan(2); expect(ev.hits.length).toBeGreaterThan(0); expect(ev.hits[0]).toBe(11);
  });
  it('el pistolero se detiene a distancia y dispara; sin linea de tiro no dispara; el jugador muerto lo calma', () => {
    const e = new Enemy('gunner', 0, 0, 0, 'a'), ev = env(), pl = { x: 0, y: 0, z: 25, hp: 100 };
    for (let i = 0; i < 90; i++) e.step(1 / 30, pl, ev); expect(ev.shots.length).toBeGreaterThan(1); expect(e.z).toBeLessThan(20); expect(ev.shots[0][1]).toBe(7);
    const e2 = new Enemy('gunner', 0, 0, 0, 'b'), ev2 = env({ blocked: (a) => a.y > 1 && false }); e2.state = 'chase'; const wall = env({ blocked: () => true }); for (let i = 0; i < 60; i++) e2.step(1 / 30, pl, wall); expect(wall.shots.length).toBe(0);
    pl.hp = 0; e.step(.1, pl, ev); expect(e.state).toBe('idle'); void ev2;
  });
  it('daño, muerte y aviso al ser herido', () => {
    const e = new Enemy('trooper', 0, 0, 0, 'a'); expect(e.hit(30)).toBe(false); expect(e.state).toBe('chase'); expect(e.hit(200)).toBe(true); expect(e.dead).toBe(true); expect(e.hit(5)).toBe(false);
    const before = { x: e.x, z: e.z }; e.step(1, { x: 3, y: 0, z: 3, hp: 100 }, env()); expect(e.x).toBe(before.x);
  });
});

describe('mallas de armas (sin cajas)', () => {
  it('las cinco se construyen con tamaño razonable y orientadas hacia +z', async () => {
    const THREE = await import('three'); globalThis.document = { createElement: () => ({ style: {}, appendChild() {}, remove() {} }), body: { appendChild() {} } }; globalThis.addEventListener = () => {};
    const { weaponMesh } = await import('../src/play/foot.js'); const L = { pistol: [.2, .62], rifle: [.7, 1.5], shotgun: [.7, 1.5], knife: [.2, .45], sword: [.8, 1.4] };
    for (const [id, [lo, hi]] of Object.entries(L)) { const g = weaponMesh(id); g.traverse((o) => { if (o.isMesh) expect(o.geometry.type).not.toBe('BoxGeometry'); }); const b = new THREE.Box3().setFromObject(g, true); const len = b.max.z - b.min.z; expect(Number.isFinite(len)).toBe(true); expect(len).toBeGreaterThan(lo); expect(len).toBeLessThan(hi); expect(b.max.z).toBeGreaterThan(Math.abs(b.min.z) * .8); expect(b.max.x - b.min.x).toBeLessThan(.3); }
  });
});

describe('IA: coberturas, fuego en rafagas y abanico', () => {
  const mkEnv = (o = {}) => ({ ground: () => 0, collide() {}, blocked: () => false, rnd: () => .1, onShoot(e, ok, dmg) { this.shots.push(1); }, onMelee() {}, shots: [], ...o });
  it('tras una rafaga o un impacto el tirador corre a cubierto, espera y vuelve a asomar', () => {
    const e = new Enemy('gunner', 0, 0, 0, 'g1'), cover = { x: 6, y: 0, z: 0 }; let asked = 0; const env = mkEnv({ findCover: () => { asked++; return cover; } }), pl = { x: 0, y: 0, z: 25, hp: 100 };
    e.state = 'chase'; let sawCover = false; for (let i = 0; i < 400; i++) { e.step(1 / 30, pl, env); if (e.state === 'cover') sawCover = true; } expect(sawCover).toBe(true); expect(asked).toBeGreaterThan(0); expect(env.shots.length).toBeGreaterThan(3);
    const f = new Enemy('gunner', 0, 0, 0, 'g2'); f.state = 'chase'; f.hit(5); const env2 = mkEnv({ findCover: () => cover }); for (let i = 0; i < 20; i++) f.step(1 / 30, pl, env2); expect(f.state).toBe('cover'); for (let i = 0; i < 150; i++) f.step(1 / 30, pl, env2); expect(Math.hypot(f.x - cover.x, f.z - cover.z)).toBeLessThan(1.2); for (let i = 0; i < 150; i++) f.step(1 / 30, pl, env2); expect(f.state).toBe('chase');
  });
  it('sin cobertura sigue disparando y los soldados se reparten en abanico segun su hueco', () => {
    const e = new Enemy('trooper', 0, 0, 0, 't1'), env = mkEnv({ findCover: () => null }), pl = { x: 0, y: 0, z: 40, hp: 100 }; e.state = 'chase'; for (let i = 0; i < 90; i++) e.step(1 / 30, pl, env); expect(e.state).toBe('chase'); expect(env.shots.length).toBeGreaterThan(3);
    const a = new Enemy('thug', 0, 0, 0, 'aa'), b = new Enemy('thug', 0, 0, 0, 'bb'); expect(a.slot).not.toBe(b.slot); a.state = b.state = 'chase'; const ev = mkEnv(); for (let i = 0; i < 150; i++) { a.step(1 / 30, { x: 0, y: 0, z: 50, hp: 100 }, ev); b.step(1 / 30, { x: 0, y: 0, z: 50, hp: 100 }, ev); } expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1);
  });
  it('en sigilo el radio de deteccion se reduce a la mitad', () => {
    const e = new Enemy('thug', 0, 0, 0, 's'), ev = mkEnv(); e.step(.1, { x: 0, y: 0, z: 25, hp: 100, sneak: true }, ev); expect(e.state).toBe('idle'); e.step(.1, { x: 0, y: 0, z: 25, hp: 100, sneak: false }, ev); expect(e.state).toBe('chase');
  });
});
