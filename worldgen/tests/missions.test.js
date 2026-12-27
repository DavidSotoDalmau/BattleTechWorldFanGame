import { describe, it, expect } from 'vitest';
import { planMissions, MissionRun, bearing, pickDataRoom, planeFloor, clock } from '../src/play/missions.js';

const pads = [
  { id: 'b1', x: -80, z: -60, top: 60, archetype: 'glass_tower', hospital: true, name: 'Hospital Real' },
  { id: 'b2', x: 70, z: 50, top: 45, archetype: 'research_center', hospital: false },
  { id: 'b3', x: 10, z: 90, top: 30, archetype: 'university', hospital: false },
  { id: 'b9', x: 900, z: 900, top: 30, archetype: 'university', hospital: false },
];
const lz = [{ x: 0, y: 1, z: 0 }, { x: -60, y: 1, z: 40 }, { x: 60, y: 1, z: -50 }];
const ctx = { seed: 7, pads, lz, cx: 0, cz: 0, half: 150 };

describe('misiones: planificacion pura', () => {
  it('genera traslado de organo, de paciente e infiltracion, deterministas y dentro del trozo', () => {
    const a = planMissions(ctx), b = planMissions(ctx); expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.map((m) => m.id).slice(0, 3)).toEqual(['organ', 'patient', 'infil']); expect(a.filter((m) => m.kind === 'combat').map((m) => m.unlock)).toEqual(['sword', 'rifle', 'shotgun']);
    for (const m of a) for (const s of m.stages) if (s.x !== undefined) { expect(Math.abs(s.x)).toBeLessThan(150); expect(Math.abs(s.z)).toBeLessThan(150); }
    const o = a[0]; expect(o.stages[0].roof).toBe(true); expect(o.stages[0].label).toMatch(/Hospital Real/); expect(o.limit).toBeGreaterThan(40); expect(o.reward).toBeGreaterThan(4000);
    expect(Math.hypot(o.stages[0].x - o.stages[1].x, o.stages[0].z - o.stages[1].z)).toBeGreaterThanOrEqual(70);
    const p = a[1]; expect(p.stages[0].roof).toBe(false); expect(p.stages[1].roof).toBe(true);
    const i = a[2]; expect(i.buildingId).not.toBe('b1'); expect(i.stages.map((s) => s.type)).toEqual(['reach', 'enter', 'item', 'exit']);
  });
  it('sin helipuertos en el trozo usa puntos de calle; sin nada, no inventa misiones', () => {
    const m = planMissions({ ...ctx, pads: [pads[3]] }); expect(m.filter((x) => x.kind !== 'combat').map((x) => x.id)).toEqual(['organ']); expect(m[0].stages[0].roof).toBe(false); expect(m[0].stages[1].roof).toBe(false);
    expect(planMissions({ ...ctx, pads: [], lz: [] })).toEqual([]);
  });
  it('combate: los enemigos se cuentan, saltan la etapa de llegada y completan la mision', () => {
    const c = planMissions(ctx).find((m) => m.id === 'patrol'), r = new MissionRun(c); expect(c.spawns.length).toBe(4); expect(c.stages[1].count).toBe(4);
    for (const s of c.spawns) { expect(Math.abs(s.x)).toBeLessThan(150); }
    for (let i = 0; i < 3; i++) { r.event('kill'); expect(r.status).toBe('active'); } expect(r.stage.type).toBe('reach'); expect(r.event('kill')).toBe(true); expect(r.status).toBe('done');
    const q = new MissionRun(c); q.update(.1, { x: c.stages[0].x, y: c.stages[0].y, z: c.stages[0].z }); expect(q.stage.type).toBe('kill'); q.event('kill'); expect(q.stage.left).toBe(3);
  });
  it('la flecha: delante = 0, derecha > 0, izquierda < 0', () => {
    const f = (dx, dz, yaw = 0) => bearing({ x: 0, z: 0 }, { x: dx, z: dz }, yaw).rel;
    expect(f(0, -10)).toBeCloseTo(0, 5); expect(f(10, 0)).toBeGreaterThan(1.4); expect(f(-10, 0)).toBeLessThan(-1.4); expect(Math.abs(f(0, 10))).toBeCloseTo(Math.PI, 3);
    expect(f(-10, 0, Math.PI / 2)).toBeCloseTo(0, 5); expect(clock(125)).toBe('2:05');
  });
});

describe('misiones: maquina de estados', () => {
  const org = planMissions(ctx)[0], inf = planMissions(ctx)[2];
  it('traslado: el cronometro empieza al recoger, entrega a tiempo o falla', () => {
    const r = new MissionRun(org), a = org.stages[0], b = org.stages[1];
    r.update(30, { x: 0, y: 0, z: 0 }); expect(r.t).toBe(0); expect(r.status).toBe('active');
    r.update(.1, { x: a.x, y: a.y, z: a.z }); expect(r.cargo).toBe('contenedor de órgano'); expect(r.i).toBe(1);
    r.update(10, { x: 0, y: 0, z: 0 }); expect(r.t).toBeCloseTo(10, 5); expect(r.left).toBeCloseTo(org.limit - 10, 5);
    r.update(.1, { x: b.x, y: b.y - 20, z: b.z }); expect(r.status).toBe('active'); /* mismo sitio pero a pie de calle: no cuenta */
    r.update(.1, { x: b.x, y: b.y + .3, z: b.z }); expect(r.status).toBe('done'); expect(r.cargo).toBeNull(); expect(r.log.join()).toMatch(/\+\d+ C-bills/);
    const f = new MissionRun(org); f.update(.1, { x: a.x, y: a.y, z: a.z }); f.update(org.limit + 1, { x: 0, y: 0, z: 0 }); expect(f.status).toBe('failed'); expect(f.cargo).toBeNull();
  });
  it('infiltracion: eventos de interior en orden, se pueden saltar etapas y los ajenos no cuentan', () => {
    const r = new MissionRun(inf); expect(r.event('exit', { id: inf.buildingId })).toBe(false); expect(r.event('enter', { id: 'otro' })).toBe(false);
    expect(r.event('enter', { id: inf.buildingId })).toBe(true); expect(r.i).toBe(2); expect(r.target()).toBeNull(); /* aun sin sitio del objeto */
    expect(r.event('item', { id: 'otra_cosa' })).toBe(false); expect(r.event('item', { id: 'mission_data' })).toBe(true); expect(r.status).toBe('active');
    expect(r.event('exit', { id: inf.buildingId })).toBe(true); expect(r.status).toBe('done'); expect(r.update(5, { x: 0, y: 0, z: 0 })).toBe('done'); expect(r.t).toBe(0);
    const q = new MissionRun(inf); q.abandon(); expect(q.status).toBe('abandoned'); expect(q.event('enter', { id: inf.buildingId })).toBe(false);
  });
});

describe('misiones: sala de datos en un edificio real', () => {
  it('elige una sala que no sea de paso, dentro del plano', async () => {
    const { generateWorld } = await import('../src/world.js'), { getInterior } = await import('../src/interior/controller.js');
    const w = generateWorld(7, 'davion', { citySize: 'small', airfield: false, sea: false }); let n = 0;
    for (const b of w.buildings.filter((q) => q.dimensions.height > 14 && Math.min(q.dimensions.width, q.dimensions.depth) >= 19).slice(0, 12)) {
      const plan = getInterior(w, b); if (!plan.enterable) continue; const k = planeFloor(plan), d = pickDataRoom(plan, k); expect(d).toBeTruthy(); expect(k).toBeLessThan(plan.nFloors);
      expect(['stair', 'lift', 'corridor']).not.toContain(d.room.kind); expect(Math.abs(d.x)).toBeLessThan(b.dimensions.width); n++;
    }
    expect(n).toBeGreaterThan(0);
  });
});

import { miniPoint } from '../src/play/minimap.js';
describe('minimapa', () => {
  it('delante va arriba, la derecha a la derecha y gira con la camara', () => {
    const a = miniPoint(0, -10, 0, 1); expect(a.x).toBeCloseTo(0); expect(a.y).toBeCloseTo(-10);
    const b = miniPoint(10, 0, 0, 1); expect(b.x).toBeCloseTo(10); expect(b.y).toBeCloseTo(0);
    const c = miniPoint(-10, 0, Math.PI / 2, 1); expect(c.x).toBeCloseTo(0); expect(c.y).toBeCloseTo(-10); /* mirando a -x: ese punto queda delante */
    expect(miniPoint(0, 5, 0, 2).y).toBeCloseTo(10);
  });
});
