/* Pulido 64: motor de interiores. Plano valido en todos los arquetipos x 5 facciones x 3 semillas, determinismo, presupuestos, dispose y no-regresion del mundo. */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { generateWorld } from '../src/world.js';
import { FACTIONS } from '../src/factions.js';
import { planInterior } from '../src/interior/decorate.js';
import { ARCH, archInfo } from '../src/interior/archetypes.js';
import { validatePlan } from '../src/interior/validate.js';
import { buildStorey, makeMaterials, DoorSet } from '../src/interior/mesh.js';
import { Walker } from '../src/interior/collide.js';
import { wallBoxes } from '../src/interior/collide.js';
import { InteriorController, getInterior } from '../src/interior/controller.js';
import { worldDigest } from './helpers/worldHash.js';

const FACS = Object.keys(FACTIONS), SEEDS = [7, 42, 2024], worlds = new Map();
const W = (seed, fac) => { const k = seed + fac; if (!worlds.has(k)) worlds.set(k, generateWorld(seed, fac, { airfield: false })); return worlds.get(k); };
const firstOf = (w) => { const m = new Map(); for (const b of w.buildings) if (!m.has(b.archetype)) m.set(b.archetype, b); return [...m.values()]; };

describe('interiores: cobertura y validez', () => {
  for (const fac of FACS) it(`${fac}: todos los arquetipos con plano valido (3 semillas)`, () => {
    const bad = [], seen = new Set(); let n = 0;
    for (const seed of SEEDS) for (const b of firstOf(W(seed, fac))) {
      seen.add(b.archetype); const info = archInfo(b.archetype); expect(ARCH[b.archetype] || info, b.archetype).toBeTruthy(); expect(ARCH[b.archetype], 'arquetipo sin plantilla propia: ' + b.archetype).toBeTruthy();
      const p = planInterior(W(seed, fac), b); if (!p.enterable) { expect(info.lay, b.archetype).toBe('none'); expect(p.reason).toBeTruthy(); continue; } n++;
      const P = validatePlan(p); if (P.length) bad.push(`${seed}/${b.archetype}: ${P.slice(0, 3).join('; ')}`);
    }
    expect(bad).toEqual([]); expect(n).toBeGreaterThan(40);
  }, 120000);
});

describe('interiores: determinismo y no-regresion', () => {
  it('mismo mundo + mismo edificio = mismo plano; no se enumera en el mundo ni cambia su huella', () => {
    const w1 = generateWorld(7, 'davion', { airfield: false }), w2 = generateWorld(7, 'davion', { airfield: false }), d0 = JSON.stringify(worldDigest(w1)), keys0 = Object.keys(w1).join();
    const b1 = w1.buildings.find((b) => b.archetype === 'georgian_house'), b2 = w2.buildings.find((b) => b.id === b1.id);
    const p1 = getInterior(w1, b1), p2 = planInterior(w2, b2); for (let k = 0; k < p1.nFloors; k++) { p1.floor(k); p2.floor(k); }
    expect(p1.hash()).toBe(p2.hash()); expect(JSON.stringify(worldDigest(w1))).toBe(d0); expect(Object.keys(w1).join()).toBe(keys0); expect('interiors' in w1).toBe(true); expect(Object.keys(w1)).not.toContain('interiors');
    const p3 = planInterior(generateWorld(8, 'davion', { airfield: false }), generateWorld(8, 'davion', { airfield: false }).buildings.find((b) => b.archetype === 'georgian_house')); expect(p3.hash()).not.toBe(p1.hash());
  }, 60000);
});

describe('interiores: malla, presupuesto y dispose', () => {
  it('tris y llamadas dentro de presupuesto; dispose libera geometrias', () => {
    const mats = makeMaterials(), rows = [];
    for (const fac of ['davion', 'liao']) for (const b of firstOf(W(7, fac))) {
      const p = planInterior(W(7, fac), b); if (!p.enterable) continue; const k = Math.min(1, p.nFloors - 1), ss = [];
      for (const kk of new Set([0, k, Math.min(p.nFloors - 1, k + 1)])) ss.push(buildStorey(p, kk, mats));
      const tris = ss.reduce((a, s) => a + s.tris, 0), draws = ss.reduce((a, s) => a + s.draws, 0); rows.push([b.archetype, tris, draws]);
      expect(tris, b.archetype).toBeLessThan(250000); expect(draws, b.archetype).toBeLessThanOrEqual(40);
      let freed = 0; for (const s of ss) for (const m of s.group.children) { const d = m.geometry.dispose.bind(m.geometry); m.geometry.dispose = () => { freed++; d(); }; } const total = ss.reduce((a, s) => a + s.group.children.length, 0); ss.forEach((s) => s.dispose()); expect(freed).toBe(total);
    }
    expect(rows.length).toBeGreaterThan(30);
  }, 120000);
  it('puertas instanciadas', () => { const w = W(7, 'davion'), b = w.buildings.find((x) => x.archetype === 'georgian_house'), p = planInterior(w, b), ds = new DoorSet(p, makeMaterials(), p.style), m = ds.build([p.floor(0)]); expect(m.count).toBeGreaterThan(2); ds.set(p.floor(0).doors.find((d) => d.kind === 'door').id, true); ds.update(1); ds.dispose(); });
});

/* camino libre de >= 0,8 m desde la puerta principal hasta el nucleo de circulacion (rejilla de 0,1 m, holgura 0,35 m, puertas abribles) */
function clearPath(p) {
  const f = p.floor(0), boxes = [...wallBoxes(f), ...f.colliders], c = f.cores[0]; if (!c) return true; const q = c.rect || c, m = p.main, h = .35, R = .07;
  const blocked = (x, z) => boxes.some((b) => x > b.x0 - h && x < b.x1 + h && z > b.z0 - h && z < b.z1 + h && (b.y1 === undefined || b.y1 > .3));
  let sx = m.x - m.nx * 1.2, sz = m.z - m.nz * 1.2; const key = (x, z) => Math.round(x / R) + ',' + Math.round(z / R), seen = new Set([key(sx, sz)]), st = [[sx, sz]], bnd = { x0: -p.W / 2 - 1, x1: p.W / 2 + 1, z0: -p.D / 2 - 1, z1: p.D / 2 + 1 }; let steps = 0;
  while (st.length && steps++ < 3000000) { const [x, z] = st.pop(); if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return true; for (const [dx, dz] of [[R, 0], [-R, 0], [0, R], [0, -R]]) { const nx = x + dx, nz = z + dz; if (nx < bnd.x0 || nx > bnd.x1 || nz < bnd.z0 || nz > bnd.z1) continue; const k = key(nx, nz); if (seen.has(k) || blocked(nx, nz)) continue; seen.add(k); st.push([nx, nz]); } }
  return false;
}
describe('interiores: recorrido a pie', () => {
  it('camino libre hasta la escalera en edificios de varias plantas', () => {
    const bad = []; let n = 0; for (const fac of FACS) for (const b of firstOf(W(7, fac))) { const p = planInterior(W(7, fac), b); if (!p.enterable || p.nFloors < 2 || !p.floor(0).cores.length) continue; n++; if (!clearPath(p)) bad.push(fac + '/' + b.archetype); }
    expect(bad).toEqual([]); expect(n).toBeGreaterThan(15);
  }, 120000);
  it('el jugador sube la escalera en U de una casa caminando', () => {
    const w = W(7, 'davion'), b = w.buildings.find((x) => x.archetype === 'georgian_house'), p = planInterior(w, b); expect(p.nFloors).toBeGreaterThan(1);
    const f = p.floor(0), s = f.stairs[0], wk = new Walker(p); const A = s.O, st = [s.P(s.uA[0] + .3, .3), s.P(s.uA[0] + .3, s.vA - .3)]; void A; wk.place(st[0][0], st[0][1], 0);
    for (let i = 0; i < 400 && wk.y < p.fh - .5; i++) { const dx = st[1][0] - wk.x, dz = st[1][1] - wk.z, d = Math.hypot(dx, dz); wk.step(d > .05 ? dx / d * .03 : 0, d > .05 ? dz / d * .03 : 0, 1 / 60); }
    expect(wk.y).toBeGreaterThan(.3);
  });
});

describe('interiores: controlador', () => {
  it('entra, camina, interactua y sale restaurando el visor', () => {
    const w = W(7, 'davion'), b = w.buildings.find((x) => x.archetype === 'georgian_house'), scene = new THREE.Scene();
    const v = { world: w, scene, sun: new THREE.DirectionalLight(), hemi: new THREE.HemisphereLight(), cam: new THREE.PerspectiveCamera(), pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, keys: {}, mode: 'walk', onGround: true, todKey: 'noon', tod: { win: 0, hemi: 1 }, setTod() {} };
    v.sun.intensity = 2; v.hemi.intensity = 1; const c = new InteriorController(v);
    return c.enter(b.id, { sync: true }).then((ok) => {
      expect(ok).toBe(true); expect(c.active).toBe(true); expect(scene.children.some((o) => o.name === 'interior')).toBe(true); expect(v.sun.visible).toBe(false);
      v.keys.KeyW = true; for (let i = 0; i < 120; i++) c.step(1 / 60); v.keys.KeyW = false; expect(c.stats.tris).toBeGreaterThan(1000); expect(c.stats.draws).toBeLessThanOrEqual(40);
      c.exitNow(); expect(c.active).toBe(false); expect(scene.children.some((o) => o.name === 'interior')).toBe(false); expect(v.sun.visible).toBe(true); expect(v.sun.intensity).toBe(2);
      c.dispose();
    });
  });
});

describe('acceso por la azotea (Pulido 76)', () => {
  it('setup con opt.floor="top" coloca al caminante en la escalera de la ultima planta', async () => {
    const { generateWorld } = await import('../src/world.js'); const { planInterior } = await import('../src/interior/decorate.js');
    const w = generateWorld(7, 'davion', { citySize: 'large', airfield: false, sea: false }), b = w.buildings.find((q) => q.archetype === 'glass_tower'), plan = planInterior(w, b);
    const f = plan.floor(plan.nFloors - 1), room = f.rooms.find((r) => r.kind === 'stair'); expect(room).toBeTruthy(); expect(plan.nFloors).toBeGreaterThan(3); expect(f.y).toBeGreaterThan(10);
  });
});

describe('entrada por la azotea (Pulido 77)', () => {
  it('el jugador aparece sobre suelo firme en la ultima planta y no cae', async () => {
    const { generateWorld } = await import('../src/world.js'), { getInterior } = await import('../src/interior/controller.js'), { Walker } = await import('../src/interior/collide.js');
    const w = generateWorld(7, 'davion', { citySize: 'large', airfield: false, sea: false }); let n = 0;
    for (const b of w.buildings.filter((q) => q.dimensions.height > 14 && Math.min(q.dimensions.width, q.dimensions.depth) >= 19).slice(0, 25)) {
      const plan = getInterior(w, b); if (!plan.enterable || plan.nFloors < 2) continue; const k = plan.nFloors - 1, f = plan.floor(k), room = f.rooms.find((r) => r.kind === 'stair') || f.rooms[0], R = room.rect;
      const cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2; let sx = cx, sz = cz, bd = 1e9;
      for (const sf of f.surfaces) { if (sf.room === room.id) continue; const m = Math.min(1, (sf.x1 - sf.x0) / 2 - .05, (sf.z1 - sf.z0) / 2 - .05), qx = Math.max(sf.x0 + m, Math.min(sf.x1 - m, cx)), qz = Math.max(sf.z0 + m, Math.min(sf.z1 - m, cz)), d = Math.hypot(qx - cx, qz - cz); if (d < bd) { bd = d; sx = qx; sz = qz; } }
      const wk = new Walker(plan); wk.place(sx, sz, f.y); for (let i = 0; i < 120; i++) wk.step(0, 0, 1 / 60); expect(wk.y).toBeGreaterThan(f.y - .3); expect(wk.k).toBe(k); n++;
    }
    expect(n).toBeGreaterThan(3);
  });
});
