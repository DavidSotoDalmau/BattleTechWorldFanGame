/* Pulido 89: robar coches aparcados con tirada de habilidad, VTOL en el espaciopuerto y los aerodromos, y salida del interior a la azotea. */
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';

const mk = () => ({ style: {}, appendChild() {}, remove() {}, querySelector: () => ({ textContent: '' }), set innerHTML(v) {}, get innerHTML() { return ''; } });
async function setup(size, airfield, extra = {}) {
  const { generateWorld } = await import('../src/world.js');
  globalThis.document = { createElement: mk, body: { appendChild() {} }, pointerLockElement: null }; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
  const { Play } = await import('../src/play/play.js'); const w = generateWorld(7, 'davion', { citySize: size, airfield, sea: false });
  const hidden = []; const v = { scene: new THREE.Scene(), world: w, cam: new THREE.PerspectiveCamera(), keys: {}, collide: () => {}, yaw: Math.PI, pitch: -.25, pos: new THREE.Vector3(), traffic: null, _parked: [], hideParkedProp: (p) => hidden.push(p) };
  const pl = new Play(v, { people: {}, cars: {}, carMeta: {}, whole: true, missions: false, skill: 10, ...extra }); await pl.init(); pl.active = true;
  return { THREE, w, v, pl, hidden };
}

describe('modo jugable integrado (Pulido 89)', () => {
  it('hay VTOL en el espaciopuerto y, en ciudades grandes, en los aerodromos; la zona jugable incluye el aerodromo', async () => {
    const { w, pl } = await setup('large', true);
    expect(w.airfields.length).toBeGreaterThan(0);
    const names = pl.vtols.map((q) => q.id); expect(names.some((n) => n.includes('espaciopuerto'))).toBe(true); expect(names.some((n) => n.includes('aeródromo'))).toBe(true);
    for (const q of pl.vtols) expect(Number.isFinite(q.st.y)).toBe(true);
    const a = w.airfields[0], b = a.patch || a.bounds; expect(pl.half).toBeGreaterThanOrEqual(Math.max(Math.abs(b.z0), Math.abs(b.z1)));
    const near = pl.vtols.find((q) => q.id.includes('espaciopuerto')); pl.p.x = near.st.x + 2; pl.p.z = near.st.z; pl.p.y = near.st.y - 2; expect(pl.nearVeh()).toBeTruthy();
  });
  it('un coche aparcado se roba manteniendo E: con habilidad 10 acaba y desaparece de su plaza', async () => {
    const { THREE, v, pl, hidden } = await setup('small', false);
    pl.carList = [{ geo: new THREE.BufferGeometry(), map: null, L: 4.5, id: 'x5' }]; pl.vehicles.length = 0;
    const car = { x: pl.p.x + 2, z: pl.p.z, rot: 1.2, s: 1 }; v._parked = [{ list: [[car, 0]], m: 0 }];
    expect(pl.parkedNear()).toBeTruthy(); pl.interact(); expect(pl.hj).toBeTruthy();
    v.keys.KeyE = true; for (let i = 0; i < 200 && pl.hj; i++) pl.hijackTick(1 / 30);
    /* con habilidad 10 la probabilidad es .95: se reintenta hasta 8 veces si falla */
    for (let n = 0; n < 8 && !pl.veh; n++) { car.coolUntil = 0; pl.interact(); for (let i = 0; i < 200 && pl.hj; i++) pl.hijackTick(1 / 30); }
    expect(pl.veh).toBeTruthy(); expect(pl.veh.stolen).toBe(true); expect(car.stolen).toBe(true); expect(hidden).toContain(car); expect(pl.parkedNear()).toBeNull();
    expect(Math.abs(pl.veh.st.hd - 1.2)).toBeLessThan(1e-6);
  });
  it('soltar E cancela el intento y sin coche cerca no hay intento', async () => {
    const { THREE, v, pl } = await setup('small', false); pl.vehicles.length = 0; v._parked = [{ list: [[{ x: pl.p.x + 2, z: pl.p.z, rot: 0, s: 1 }, 0]], m: 0 }];
    pl.interact(); expect(pl.hj).toBeTruthy(); v.keys.KeyE = false; pl.hijackTick(.1); expect(pl.hj).toBeNull();
    v._parked = []; pl.interact(); expect(pl.hj).toBeNull();
  });
  it('sin spawnVehicles no aparecen coches, VTOL ni mech alrededor del personaje; los VTOL quedan en el espaciopuerto', async () => {
    const { w, pl } = await setup('medium', false, { spawnVehicles: false }); const s = w.spawns.player;
    expect(pl.vehicles.length).toBe(0); expect(pl.mech).toBeFalsy(); expect(pl.nearVeh()).toBeNull();
    expect(pl.vtols.length).toBeGreaterThan(0); for (const q of pl.vtols) expect(q.id).toContain('espaciopuerto');
    expect(pl.vtols.every((q) => Math.hypot(q.home.x - s.x, q.home.z - s.z) > 12)).toBe(true);
    pl.step(1 / 60);
  });
  it('la probabilidad de puenteo crece con la habilidad', async () => {
    const { pl } = await setup('small', false); pl.skill = 0; const a = pl.hijackChance(); pl.skill = 10; expect(pl.hijackChance()).toBeGreaterThan(a); expect(a).toBeGreaterThanOrEqual(.2);
  });
});

describe('azotea <-> interior (Pulido 89)', () => {
  it('todo edificio con puerta de azotea permite salir a ella desde la planta alta y vuelve a la caseta', async () => {
    const { generateWorld } = await import('../src/world.js'), { getInterior, InteriorController } = await import('../src/interior/controller.js'); void getInterior;
    delete globalThis.document; const w = generateWorld(7, 'davion', { citySize: 'medium', airfield: false, sea: false });
    const b = w.buildings.find((q) => q.archetype === 'hangar' || q.archetype === 'warehouse'); expect(b).toBeTruthy();
    const v = { world: w, scene: new THREE.Scene(), pos: new THREE.Vector3(), vel: new THREE.Vector3(), cam: new THREE.PerspectiveCamera(), sun: { intensity: 1, castShadow: false, visible: true }, hemi: { intensity: 1 }, keys: {}, yaw: 0, pitch: 0, mode: 'walk', roofDoors: new Map([[b.id, { x: b.position.x + 5, y: b.position.y + 30, z: b.position.z, yaw: 1 }]]), setTod() {}, setCut() {}, tod: { win: 0, hemi: 1 }, todKey: 'noon' };
    const I = new InteriorController(v); I.noWait = true; await I.enter(b.id, { sync: true, floor: 'top' }); expect(I.active).toBe(true);
    I.step(.05); expect(I.cur && I.cur.kind).toBe('roof'); I.interact(false);
    expect(I.active).toBe(false); expect(v.pos.x).toBeCloseTo(b.position.x + 5, 3); expect(v.pos.y).toBeCloseTo(b.position.y + 31.7, 3); expect(v.yaw).toBe(1);
  });
});

describe('entrar en edificios en tercera persona (Pulido 91)', () => {
  it('con v.focus (el personaje) se detecta la puerta aunque la camara este lejos; conduciendo (focus=false) no', async () => {
    delete globalThis.document; const { generateWorld } = await import('../src/world.js'), { InteriorController } = await import('../src/interior/controller.js'), { doorOf } = await import('../src/interior/plan.js');
    const w = generateWorld(7, 'davion', { citySize: 'medium', airfield: false, sea: false }), b = w.buildings.find((q) => q.archetype === 'euro_block' || q.archetype === 'modern_residential'); expect(b).toBeTruthy();
    const dd = doorOf(w, b), cr = Math.cos(b.rotation), sr = Math.sin(b.rotation), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2, lx = [0, hw, 0, -hw][dd.side], lz = [hd, 0, -hd, 0][dd.side], nx = [0, 1, 0, -1][dd.side], nz = [1, 0, -1, 0][dd.side];
    const wx = b.position.x + lx * cr + lz * sr + 1.2 * (nx * cr + nz * sr), wz = b.position.z - lx * sr + lz * cr + 1.2 * (-nx * sr + nz * cr), y = b.position.y - (dd.drop || 0);
    const v = { world: w, scene: new THREE.Scene(), pos: new THREE.Vector3(wx + 9, y + 3, wz + 9), vel: new THREE.Vector3(), cam: new THREE.PerspectiveCamera(), keys: {}, yaw: 0, pitch: 0, mode: 'play', focus: { x: wx, y: y + 1.7, z: wz } };
    const I = new InteriorController(v); expect(I.doorTarget()).toBeTruthy(); expect(I.doorTarget().b.id).toBe(b.id);
    v.focus = null; expect(I.doorTarget()).toBeNull(); I.scan = 0; v.focus = false; I.nearest = { x: 1 }; I.update(.3); expect(I.nearest).toBeNull();
  });
});
