import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { carStep, walkStep, clampSlice, chaseCam, easeYaw, CAR, vtolStep, VTOL, mechStep, MECH } from '../src/play/physics.js';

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

describe('VTOL', () => {
  const mk = () => ({ x: 0, y: 1.3, z: 0, hd: 0, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, fan: 0, onGround: true }), g = () => 0;
  it('despega en vertical, se mantiene en estacionario y vuela hacia delante', () => {
    const s = mk(); for (let i = 0; i < 180; i++) vtolStep(s, { up: 1 }, 1 / 60, g); expect(s.y).toBeGreaterThan(20); expect(s.onGround).toBe(false);
    const y0 = s.y; for (let i = 0; i < 120; i++) vtolStep(s, {}, 1 / 60, g); expect(Math.abs(s.y - y0)).toBeLessThan(4); /* sin gas queda flotando */
    for (let i = 0; i < 240; i++) vtolStep(s, { f: 1 }, 1 / 60, g); expect(s.z).toBeGreaterThan(100); expect(s.speed).toBeGreaterThan(VTOL.vf * .9); expect(s.pitch).toBeGreaterThan(.05); expect(s.fan).toBeGreaterThan(.8);
  });
  it('aterriza, gira con A/D, respeta el techo y choca contra un edificio', () => {
    const s = mk(); s.y = 40; for (let i = 0; i < 400; i++) vtolStep(s, { up: -1 }, 1 / 60, g); expect(s.y).toBeCloseTo(VTOL.clear, 1); expect(s.onGround).toBe(true);
    const h0 = s.hd; for (let i = 0; i < 60; i++) vtolStep(s, { yaw: 1 }, 1 / 60, g); expect(s.hd).toBeGreaterThan(h0 + .5);
    for (let i = 0; i < 2000; i++) vtolStep(s, { up: 1, boost: 1 }, 1 / 60, g); expect(s.y).toBeLessThanOrEqual(VTOL.ceil);
    const t = mk(); t.y = 30; let hit = 0; for (let i = 0; i < 400; i++) hit = Math.max(hit, vtolStep(t, { f: 1 }, 1 / 60, g, (q, r) => { if (q.z + r > 40) q.z = 40 - r; }).hit); expect(t.z).toBeLessThan(40); expect(hit).toBeGreaterThan(5);
  });
});

describe('helipuertos en azoteas', () => {
  it('elige edificios de techo plano separados y el techo sostiene al VTOL y al jugador solo desde arriba', async () => {
    const THREE = await import('three'); const { generateWorld } = await import('../src/world.js');
    globalThis.document = { createElement: () => ({ style: {}, appendChild() {}, remove() {} }), body: { appendChild() {} }, pointerLockElement: null }; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
    const { Play } = await import('../src/play/play.js'); const w = generateWorld(7, 'davion', { citySize: 'large', airfield: false, sea: false });
    const fake = { v: { world: w }, roofAt: (...a) => Play.prototype.roofAt.apply(fake, a), cx: 0, cz: 0, half: w.terrain.size / 2 - 6, whole: true, grp: new THREE.Group(), ground: (x, z) => w.terrain.heightAt(x, z) };
    Play.prototype.buildRoofPads.call(fake); const L = fake.roofPads; expect(L.length).toBeGreaterThanOrEqual(2); expect(L.length).toBeLessThanOrEqual(6);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) expect(Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z)).toBeGreaterThan(100);
    const r = L[0], roofAt = Play.prototype.roofAt.bind(fake), gnd = Play.prototype.gnd.bind(fake);
    expect(roofAt(r.x, r.z, r.top + 5)).toBeCloseTo(r.top + .3, 3); expect(gnd(r.x, r.z, r.top + 1)).toBeCloseTo(r.top + .3, 3);
    expect(roofAt(r.x, r.z, r.top - 5)).toBeNull(); expect(gnd(r.x, r.z, 0)).toBeCloseTo(w.terrain.heightAt(r.x, r.z), 3);
    expect(roofAt(r.x + r.hw + 6, r.z, r.top + 5)).not.toBeCloseTo(r.top + .3, 1);
    const pp = { x: 0, y: r.top, z: 0 }; { const wx = r.x + r.door.x * r.c + r.door.z * r.s, wz = r.z - r.door.x * r.s + r.door.z * r.c; Object.assign(pp, { x: wx, z: wz }); }
    expect(Play.prototype.roofDoorNear.call(fake, pp)).toBe(r); expect(Play.prototype.roofDoorNear.call(fake, { ...pp, y: 0 })).toBeNull(); expect(Play.prototype.roofDoorNear.call(fake, { ...pp, x: pp.x + 30 })).toBeNull();
    { const q = { x: r.x + (r.hut.x) * r.c + r.hut.z * r.s, y: r.top, z: r.z - r.hut.x * r.s + r.hut.z * r.c }; Play.prototype.roofPush.call(fake, q); const lx = (q.x - r.x) * r.c - (q.z - r.z) * r.s, lz = (q.x - r.x) * r.s + (q.z - r.z) * r.c; expect(Math.abs(lx - r.hut.x) >= r.hut.hx || Math.abs(lz - r.hut.z) >= r.hut.hz).toBe(true); }
    const st = { x: r.x, y: r.top + 12, z: r.z, hd: 0, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, fan: 0, onGround: false, speed: 0 };
    for (let i = 0; i < 500; i++) vtolStep(st, { up: -.6 }, .02, (x, z) => gnd(x, z, st.y - VTOL.clear), (q, rr) => { q.y = q.y; });
    expect(st.onGround).toBe(true); expect(st.y - VTOL.clear).toBeCloseTo(r.top + .3, 2);
  });
});

describe('Mech', () => {
  const mk = () => ({ x: 0, y: 0, z: 0, hd: 0, torso: 0, v: 0, vy: 0, fuel: 100, phase: 0, onGround: true }), g = () => 0;
  it('anda, gira y el torso apunta con limite respecto a las patas', () => {
    const s = mk(); for (let i = 0; i < 240; i++) mechStep(s, { f: 1, run: 1, aim: 0 }, 1 / 60, g); expect(s.v).toBeGreaterThan(MECH.run * .9); expect(s.z).toBeGreaterThan(30); expect(s.phase).toBeGreaterThan(3);
    const t = mk(); for (let i = 0; i < 120; i++) mechStep(t, { turn: 1 }, 1 / 60, g); expect(t.hd).toBeGreaterThan(.8);
    const u = mk(); for (let i = 0; i < 200; i++) mechStep(u, { aim: 3.0 }, 1 / 60, g); expect(Math.abs(u.torso - u.hd)).toBeLessThanOrEqual(MECH.torsoMax + 1e-6); expect(u.torso).toBeGreaterThan(1.5);
  });
  it('con asistencia las patas se alinean con el torso al avanzar', () => {
    const s = mk(); s.torso = 1.2; for (let i = 0; i < 300; i++) mechStep(s, { f: 1, aim: 1.2 }, 1 / 60, g); expect(Math.abs(s.hd - 1.2)).toBeLessThan(.25);
  });
  it('los jets consumen combustible, elevan y se aterriza; un muro frena', () => {
    const s = mk(); for (let i = 0; i < 90; i++) mechStep(s, { jet: 1 }, 1 / 60, g); expect(s.y).toBeGreaterThan(5); expect(s.fuel).toBeLessThan(80); let top = s.y; for (let i = 0; i < 400; i++) { mechStep(s, {}, 1 / 60, g); top = Math.max(top, s.y); } expect(s.onGround).toBe(true); expect(s.y).toBe(0); expect(s.fuel).toBeGreaterThan(80);
    const t = mk(); let hit = 0; for (let i = 0; i < 400; i++) hit = Math.max(hit, mechStep(t, { f: 1 }, 1 / 60, g, (q, r) => { if (q.z + r > 30) q.z = 30 - r; }).hit); expect(t.z).toBeLessThan(30); expect(hit).toBeGreaterThan(3);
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
    /* Pulido 96: primera persona por defecto: la camara esta en los ojos */
    expect(pl.fp).toBe(true); expect(Math.hypot(v.cam.position.x - pl.p.x, v.cam.position.z - pl.p.z)).toBeLessThan(.3); expect(v.cam.position.y - pl.p.y).toBeGreaterThan(1.4); expect(v.cam.position.y - pl.p.y).toBeLessThan(1.8); expect(v.cam.near).toBeLessThan(.2);
    pl.toggleView(); expect(pl.fp).toBe(false); pl.step(1 / 60); expect(Math.hypot(v.cam.position.x - pl.p.x, v.cam.position.z - pl.p.z)).toBeGreaterThan(2); expect(Number.isFinite(v.cam.position.y)).toBe(true);
    pl.toggleView(); /* vuelve a primera persona */
    /* coche: subir con E, conducir hasta el limite, bajar */
    pl.vehicles.push({ id: 'prueba', L: 4.5, mesh: new THREE.Mesh(), st: { x: pl.p.x + 2, z: pl.p.z, hd: 0, v: 0, steer: 0 }, y: pl.p.y, pitch: 0, roll: 0 }); expect(pl.nearVeh()).toBeTruthy(); pl.interact(); expect(pl.veh).toBeTruthy(); pl.step(1 / 60); { const c = pl.veh, d = Math.hypot(v.cam.position.x - c.st.x, v.cam.position.z - c.st.z); expect(d).toBeLessThan(1.2); expect(v.cam.position.y - c.y).toBeGreaterThan(.9); expect(v.cam.position.y - c.y).toBeLessThan(1.8); } /* cabina */
    v.keys.KeyW = true; for (let i = 0; i < 3000; i++) pl.step(1 / 60); expect(Math.abs(pl.veh.st.x - pl.cx)).toBeLessThanOrEqual(SLICE_HALF); expect(Math.abs(pl.veh.st.z - pl.cz)).toBeLessThanOrEqual(SLICE_HALF);
    v.keys.KeyW = false; for (let i = 0; i < 600; i++) { v.keys.KeyS = pl.veh.st.v > .5; pl.step(1 / 60); } pl.interact(); expect(pl.veh).toBeNull(); expect(Math.hypot(pl.p.x - pl.vehicles.at(-1).st.x, pl.p.z - pl.vehicles.at(-1).st.z)).toBeGreaterThan(1.5);
    /* VTOL: subir, volar por el trozo (limitado), no poder bajar en el aire, aterrizar y bajar */
    expect(pl.vtol).toBeTruthy(); Object.assign(pl.p, { x: pl.vtol.st.x + 3, z: pl.vtol.st.z }); v.keys.KeyW = false; v.keys.KeyS = false; pl.step(1 / 60); expect(pl.nearVeh()).toBe(pl.vtol); pl.interact(); expect(pl.veh).toBe(pl.vtol);
    v.keys.Space = true; for (let i = 0; i < 200; i++) pl.step(1 / 60); v.keys.Space = false; expect(pl.vtol.st.y).toBeGreaterThan(25); pl.interact(); expect(pl.veh).toBe(pl.vtol);
    v.keys.KeyW = true; for (let i = 0; i < 1500; i++) pl.step(1 / 60); expect(Math.abs(pl.vtol.st.x - pl.cx)).toBeLessThanOrEqual(SLICE_HALF); expect(Math.abs(pl.vtol.st.z - pl.cz)).toBeLessThanOrEqual(SLICE_HALF);
    v.keys.KeyW = false; v.keys.KeyC = true; for (let i = 0; i < 1500; i++) pl.step(1 / 60); v.keys.KeyC = false; for (let i = 0; i < 240; i++) pl.step(1 / 60); expect(pl.vtol.st.onGround).toBe(true); pl.interact(); expect(pl.veh).toBeNull();
    v.keys.KeyW = true; for (let i = 0; i < 2400; i++) pl.step(1 / 60); expect(Math.abs(pl.p.x - pl.cx)).toBeLessThanOrEqual(SLICE_HALF); expect(Math.abs(pl.p.z - pl.cz)).toBeLessThanOrEqual(SLICE_HALF);
    /* coches: el del jugador choca contra otro jugable y contra un coche de trafico (cede el paso) */
    { const mk = (id) => ({ id, L: 4.4, half: 2.2, mesh: new THREE.Object3D(), st: { x: 0, z: 0, hd: 0, v: 0, steer: 0 }, y: 0, pitch: 0, roll: 0 }); if (pl.vehicles.length < 2) { pl.vehicles.push(mk('t1'), mk('t2')); } const A = pl.vehicles[0], Bv = pl.vehicles[1]; Object.assign(pl.p, { x: A.st.x + 1, z: A.st.z, y: A.y }); pl.veh = null; pl.enterVeh(A); Object.assign(A.st, { x: pl.cx + 20, z: pl.cz + 20, hd: 0, v: 22, steer: 0 }); Object.assign(Bv.st, { x: pl.cx + 20, z: pl.cz + 27, hd: 0, v: 0, steer: 0 });
      v.keys.KeyW = true; let hit = false; for (let i = 0; i < 60; i++) { pl.step(1 / 60); if (Bv.st.v > 3) hit = true; } v.keys.KeyW = false; expect(hit).toBe(true); expect(Math.hypot(A.st.x - Bv.st.x, A.st.z - Bv.st.z)).toBeGreaterThan(2.2);
      const it = { x: A.st.x + Math.sin(A.st.hd) * 4, z: A.st.z + Math.cos(A.st.hd) * 4, hd: A.st.hd, v: 9, state: 'drive' }; v.traffic = { items: [it] }; A.st.v = 15; pl.carContacts(A, 1 / 60); expect(it.v).toBe(0); expect(A.st.v).toBeLessThan(15); v.traffic = null; pl.exitVeh(true); }
    /* BattleMech: subir, andar, disparar laseres y misiles contra un edificio, el edificio cae */
    v.keys.KeyW = false; expect(pl.mech).toBeTruthy(); Object.assign(pl.p, { x: pl.mech.st.x + 3, z: pl.mech.st.z, y: pl.mech.st.y }); pl.step(1 / 60); expect(pl.nearVeh()).toBe(pl.mech); pl.interact(); expect(pl.veh).toBe(pl.mech);
    v.keys.KeyW = true; for (let i = 0; i < 300; i++) pl.step(1 / 60); expect(Math.abs(pl.mech.st.x - pl.cx)).toBeLessThanOrEqual(SLICE_HALF); expect(Math.abs(pl.mech.st.z - pl.cz)).toBeLessThanOrEqual(SLICE_HALF); v.keys.KeyW = false;
    const e = pl.destruct.entries.find((q) => Math.hypot(q.b.position.x - pl.mech.st.x, q.b.position.z - pl.mech.st.z) < 80) || pl.destruct.entries[0]; const hp0 = e.hp; pl.fire.l = true; for (let i = 0; i < 30; i++) pl.step(1 / 60); pl.fire.l = false; pl.startVolley(); expect(pl.volley).toBe(6); for (let i = 0; i < 600; i++) pl.step(1 / 60); expect(pl.volley).toBe(0); expect(pl.missiles.length).toBe(0);
    pl.destruct.damage(e, 1e6, null); expect(e.state).toBe('falling'); for (let i = 0; i < 600; i++) pl.step(1 / 60); expect(e.state).toBe('rubble'); expect(pl.destruct.destroyed).toBeGreaterThanOrEqual(1);
    v.keys.Space = true; for (let i = 0; i < 40; i++) pl.step(1 / 60); expect(pl.mech.st.y).toBeGreaterThan(pl.ground(pl.mech.st.x, pl.mech.st.z) + 2); v.keys.Space = false; for (let i = 0; i < 600; i++) pl.step(1 / 60); expect(pl.mech.st.onGround).toBe(true); pl.interact(); expect(pl.veh).toBeNull(); pl.respawn(); expect(Number.isFinite(pl.mech.st.x)).toBe(true);
  }, 60000);
});

describe('misiones en Play (Pulido 77)', () => {
  it('se planifican sobre los helipuertos reales, M las inicia y la infiltracion coloca el objeto en el edificio', async () => {
    const THREE = await import('three'); const { generateWorld } = await import('../src/world.js'), { getInterior } = await import('../src/interior/controller.js');
    globalThis.document = { createElement: () => ({ style: {}, appendChild() {}, remove() {} }), body: { appendChild() {} }, pointerLockElement: null }; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
    const { Play } = await import('../src/play/play.js'); const w = generateWorld(7, 'davion', { citySize: 'large', airfield: false, sea: false });
    const fake = { v: { world: w, collide() {} }, cx: 0, cz: 0, half: w.terrain.size / 2 - 6, whole: true, grp: new THREE.Group(), ground: (x, z) => w.terrain.heightAt(x, z), say(t) { this.msg = t; } };
    Play.prototype.buildRoofPads.call(fake); Play.prototype.buildMissions.call(fake); expect(fake.missions.length).toBeGreaterThanOrEqual(2);
    Play.prototype.missionKey.call(fake); expect(fake.mrun.status).toBe('active'); Play.prototype.missionKey.call(fake); expect(fake.mrun).toBeNull();
    const inf = fake.missions.find((m) => m.id === 'infil'); expect(inf).toBeTruthy(); fake.mrun = new (await import('../src/play/missions.js')).MissionRun(inf);
    const b = w.buildings.find((q) => q.id === inf.buildingId), plan = getInterior(w, b); Play.prototype.missionEnter.call(fake, b, plan);
    const it = plan.floor(Math.max(0, Math.min(plan.nFloors - 1, Math.floor(plan.nFloors * .4)))).items.find((q) => q.id === 'mission_data'); expect(it).toBeTruthy(); expect(it.taken).toBe(false);
    const st = fake.mrun.stage; expect(st.type).toBe('item'); expect(Number.isFinite(st.x) && Number.isFinite(st.y)).toBe(true); expect(fake.mrun.event('item', { id: it.id })).toBe(true); expect(fake.mrun.stage.type).toBe('exit');
  });
});

describe('combate a pie en Play (Pulido 78)', () => {
  it('disparar mata enemigos, desbloquear armas, cuenta para la mision y los golpes hacen daño', async () => {
    const THREE = await import('three'); const { generateWorld } = await import('../src/world.js');
    const mk = () => ({ style: {}, appendChild() {}, remove() {}, querySelector: () => ({ textContent: '' }), set innerHTML(v) {}, get innerHTML() { return ''; } });
    globalThis.document = { createElement: mk, body: { appendChild() {} }, pointerLockElement: null }; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
    const { Play } = await import('../src/play/play.js'); const w = generateWorld(7, 'marik', { citySize: 'small', airfield: false, sea: false });
    const v = { scene: new THREE.Scene(), world: w, cam: new THREE.PerspectiveCamera(), keys: {}, collide: () => {}, yaw: Math.PI, pitch: 0, pos: new THREE.Vector3() };
    const pl = new Play(v, { people: {}, cars: {}, carMeta: {} }); await pl.init(); pl.active = true; const f = pl.foot; expect(f).toBeTruthy(); expect(f.cur).toBe('pistol'); expect([...f.owned].sort()).toEqual(['knife', 'pistol']);
    pl.camYaw = 0; pl.camPitch = 0; pl.p.y = pl.ground(pl.p.x, pl.p.z); pl.p.hd = Math.PI; v.cam.position.set(pl.p.x, pl.p.y + 1.6, pl.p.z); /* mirando a -z (yaw 0) */
    const e = f.spawn('thug', pl.p.x, pl.p.z - 15, 'x'); e.y = pl.p.y; e.state = 'idle'; e.hp = 40;
    f.btn.l = true; let n = 0; for (let i = 0; i < 60 && !e.dead; i++) { f.update(.1); pl.p.hd = Math.PI; n++; f.btn.l = true; f._held = false; } expect(e.dead).toBe(true); expect(f.kills).toBe(1); expect(f.guns.pistol.mag).toBeLessThan(12);
    pl.mrun = null; f.select('rifle'); expect(f.cur).toBe('pistol'); f.unlock('rifle', 30); expect(f.select('rifle')).toBe(true); expect(f.gun.reserve).toBeGreaterThan(90);
    const m = pl.missions.find((q) => q.kind === 'combat'); expect(m).toBeTruthy(); const MR = (await import('../src/play/missions.js')).MissionRun; pl.mrun = new MR(m); f.spawnMission(m); expect(f.alive(m.id).length).toBe(m.spawns.length);
    for (const q of f.alive(m.id)) { q.hit(1e4); f.onKill(q); } expect(pl.mrun.status).toBe('done');
    f.select('knife'); const t = f.spawn('thug', pl.p.x, pl.p.z - 1.2, 'y'); t.state = 'idle'; t.hp = 30; f.btn.l = true; f.update(.05); expect(t.dead).toBe(true);
    f.hurt(40); expect(f.hp).toBe(60); f.hurt(80); expect(f.dying).toBe(true); f.update(2.5); expect(f.dying).toBe(false); expect(f.hp).toBe(100);
  });
});

describe('enemigos con modelo GLB (reserva de instancias)', () => {
  it('reparte instancias, las coloca, las tumba al morir y las devuelve a la reserva', async () => {
    const THREE = await import('three'); const { generateWorld } = await import('../src/world.js');
    const mk = () => ({ style: {}, appendChild() {}, remove() {}, querySelector: () => ({ textContent: '' }), set innerHTML(v) {}, get innerHTML() { return ''; } });
    globalThis.document = { createElement: mk, body: { appendChild() {} }, pointerLockElement: null }; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
    const { Play } = await import('../src/play/play.js'); const w = generateWorld(7, 'marik', { citySize: 'small', airfield: false, sea: false });
    const v = { scene: new THREE.Scene(), world: w, cam: new THREE.PerspectiveCamera(), keys: {}, collide: () => {}, yaw: 0, pitch: 0, pos: new THREE.Vector3() };
    const pl = new Play(v, { people: {}, cars: {}, carMeta: {} }); await pl.init(); const f = pl.foot; const items = Array.from({ length: 2 }, () => ({ x: 0, z: 0, hd: 0, mode: 'wait', sp: 0, yo: 0, dy: 0, tilt: 0, hide: true })); let ups = 0;
    f.pools.thug = { crowd: { ims: {}, update() { ups++; } }, free: items.slice() };
    const a = f.spawn('thug', pl.p.x + 6, pl.p.z, 'm'), b = f.spawn('thug', pl.p.x + 9, pl.p.z, 'm'), c = f.spawn('thug', pl.p.x + 12, pl.p.z, 'm');
    expect(a.it && b.it).toBeTruthy(); expect(c.it).toBeFalsy(); expect(c.mesh).toBeTruthy(); expect(a.it.hide).toBe(false); expect(a.wm).toBeTruthy();
    a.state = 'chase'; for (let i = 0; i < 3; i++) f.update(.1); expect(a.it.mode).toBe('walk'); for (let i = 0; i < 17; i++) f.update(.1); expect(a.it.x).toBeCloseTo(a.x, 5); expect(ups).toBeGreaterThan(0);
    a.hit(1e4); f.onKill(a); for (let i = 0; i < 12; i++) f.update(.1); expect(a.it.clip).toBe('die'); expect(a.it.ct).toBe(1); expect(a.it.mode).toBe('wait');
    f.clear('m'); expect(f.pools.thug.free.length).toBe(2); expect(items.every((q) => q.hide)).toBe(true); expect(f.enemies.length).toBe(0);
  });
});
