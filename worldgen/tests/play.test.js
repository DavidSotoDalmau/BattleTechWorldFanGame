import { describe, it, expect } from 'vitest';
import { carStep, walkStep, clampSlice, chaseCam, easeYaw, CAR } from '../src/play/physics.js';

const car = () => ({ x: 0, z: 0, hd: 0, v: 0, steer: 0 });
describe('trozo jugable: fisica', () => {
  it('el coche acelera hacia delante, no pasa de vmax y frena', () => {
    const s = car(); for (let i = 0; i < 600; i++) carStep(s, { thr: 1 }, 1 / 60); expect(s.v).toBeGreaterThan(CAR.vmax * .7); expect(s.v).toBeLessThanOrEqual(CAR.vmax); expect(s.z).toBeGreaterThan(100);
    for (let i = 0; i < 300; i++) carStep(s, { brake: 1 }, 1 / 60); expect(s.v).toBeLessThanOrEqual(0.01 + 0); 
  });
  it('marcha atras limitada y giro coherente con el volante', () => {
    const s = car(); for (let i = 0; i < 400; i++) carStep(s, { brake: 1 }, 1 / 60); expect(s.v).toBeLessThan(-5); expect(s.v).toBeGreaterThanOrEqual(-CAR.vrev);
    const t = car(); for (let i = 0; i < 120; i++) carStep(t, { thr: 1, steer: 1 }, 1 / 60); expect(t.hd).toBeGreaterThan(.3); expect(t.x).toBeGreaterThan(0);
  });
  it('sin gas el coche se detiene solo y no se mueve de espaldas', () => {
    const s = { ...car(), v: 10 }; for (let i = 0; i < 1200; i++) carStep(s, {}, 1 / 60); expect(s.v).toBe(0);
  });
  it('un muro detiene el coche y reporta el impacto', () => {
    const wall = (q, r) => { if (q.z + r > 20) q.z = 20 - r; };
    const s = car(); let hit = 0; for (let i = 0; i < 600; i++) hit = Math.max(hit, carStep(s, { thr: 1 }, 1 / 60, wall).hit); expect(s.z).toBeLessThan(20); expect(hit).toBeGreaterThan(1); expect(s.v).toBeLessThan(2);
  });
  it('el peaton camina, salta, cae al suelo y respeta un muro', () => {
    const s = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, hd: 0, onGround: true }, g = () => 0;
    for (let i = 0; i < 60; i++) walkStep(s, { f: 1, yaw: 0 }, 1 / 60, g); expect(s.z).toBeLessThan(-3); /* yaw 0 mira a -z */
    walkStep(s, { jump: 1, yaw: 0 }, 1 / 60, g); expect(s.y).toBeGreaterThan(0); for (let i = 0; i < 90; i++) walkStep(s, { yaw: 0 }, 1 / 60, g); expect(s.y).toBe(0); expect(s.onGround).toBe(true);
    const t = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, hd: 0, onGround: true }; for (let i = 0; i < 300; i++) walkStep(t, { f: 1, yaw: 0 }, 1 / 60, g, (q, r) => { if (q.z - r < -5) q.z = -5 + r; }); expect(t.z).toBeGreaterThan(-5.01);
  });
  it('el limite del trozo recoloca y la camara queda detras', () => {
    const s = { x: 400, z: -400 }; expect(clampSlice(s, 0, 0, 150)).toBe(true); expect(s.x).toBe(150); expect(s.z).toBe(-150); expect(clampSlice(s, 0, 0, 150)).toBe(false);
    const c = chaseCam({ x: 0, y: 1.5, z: 0 }, 0, 0, 5); expect(c.z).toBeCloseTo(5); /* yaw 0 mira a -z: la camara esta en +z */
    expect(easeYaw(3.0, -3.0, 1)).toBeCloseTo(-3.0 + 2 * Math.PI, 5);
  });
});

describe('trozo jugable: Play sobre un mundo real (sin WebGL)', () => {
  it('genera, arranca, camina, queda dentro del trozo y mantiene la camara detras', async () => {
    const THREE = await import('three'); const { generateWorld } = await import('../src/world.js');
    const mk = () => ({ style: {}, appendChild() {}, remove() {}, querySelector: () => ({ textContent: '' }), set innerHTML(v) {}, get innerHTML() { return ''; } });
    globalThis.document = { createElement: mk, body: { appendChild() {} }, pointerLockElement: null }; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
    const { Play, SLICE_HALF } = await import('../src/play/play.js'); const w = generateWorld(7, 'marik', { citySize: 'small', airfield: false, sea: false });
    const v = { scene: new THREE.Scene(), world: w, cam: new THREE.PerspectiveCamera(), keys: {}, collide: () => {}, yaw: Math.PI, pitch: -.25, pos: new THREE.Vector3() };
    const pl = new Play(v, { people: {}, cars: {}, carMeta: {} }); await pl.init(); pl.active = true; const s = w.spawns.player;
    v.keys.KeyW = true; for (let i = 0; i < 600; i++) pl.step(1 / 60);
    expect(Math.hypot(pl.p.x - s.x, pl.p.z - s.z)).toBeGreaterThan(20); expect(Math.abs(pl.p.x - pl.cx)).toBeLessThanOrEqual(SLICE_HALF); expect(Math.abs(pl.p.z - pl.cz)).toBeLessThanOrEqual(SLICE_HALF);
    expect(Math.hypot(v.cam.position.x - pl.p.x, v.cam.position.z - pl.p.z)).toBeGreaterThan(2); expect(Number.isFinite(v.cam.position.y)).toBe(true);
    /* coche: subir con E, conducir hasta el limite, bajar */
    pl.vehicles.push({ id: 'prueba', L: 4.5, mesh: new THREE.Mesh(), st: { x: pl.p.x + 2, z: pl.p.z, hd: 0, v: 0, steer: 0 }, y: pl.p.y, pitch: 0, roll: 0 }); expect(pl.nearVeh()).toBeTruthy(); pl.interact(); expect(pl.veh).toBeTruthy();
    v.keys.KeyW = true; for (let i = 0; i < 3000; i++) pl.step(1 / 60); expect(Math.abs(pl.veh.st.x - pl.cx)).toBeLessThanOrEqual(SLICE_HALF); expect(Math.abs(pl.veh.st.z - pl.cz)).toBeLessThanOrEqual(SLICE_HALF);
    v.keys.KeyW = false; for (let i = 0; i < 600; i++) { v.keys.KeyS = pl.veh.st.v > .5; pl.step(1 / 60); } pl.interact(); expect(pl.veh).toBeNull(); expect(Math.hypot(pl.p.x - pl.vehicles.at(-1).st.x, pl.p.z - pl.vehicles.at(-1).st.z)).toBeGreaterThan(1.5);
    v.keys.KeyW = true; for (let i = 0; i < 2400; i++) pl.step(1 / 60); expect(Math.abs(pl.p.x - pl.cx)).toBeLessThanOrEqual(SLICE_HALF); expect(Math.abs(pl.p.z - pl.cz)).toBeLessThanOrEqual(SLICE_HALF);
  }, 60000);
});
