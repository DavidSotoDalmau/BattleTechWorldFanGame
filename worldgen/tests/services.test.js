import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { generateWorld } from '../src/world.js';
import { FACTIONS } from '../src/factions.js';
import { buildServices, emergencyVehicle } from '../src/serviceMesh.js';
import { worldDigest } from './helpers/worldHash.js';

const opt = { airfield: false, sea: false };
describe('hospitales y comisarias (Pulido 76)', () => {
  for (const f of Object.keys(FACTIONS)) for (const sz of ['small', 'large']) it(`${f}/${sz}: al menos un hospital y una comisaria; 1-2 de cada; edificios distintos y existentes`, () => {
    const w = generateWorld(11, f, { ...opt, citySize: sz }), H = w.services.filter((s) => s.kind === 'hospital'), P = w.services.filter((s) => s.kind === 'police');
    expect(H.length).toBeGreaterThanOrEqual(1); expect(P.length).toBeGreaterThanOrEqual(1); expect(H.length).toBeLessThanOrEqual(2); expect(P.length).toBeLessThanOrEqual(2);
    if (sz === 'large') { expect(H.length).toBe(2); expect(P.length).toBe(2); }
    const ids = w.services.map((s) => s.buildingId); expect(new Set(ids).size).toBe(ids.length);
    for (const s of w.services) { const b = w.buildings.find((q) => q.id === s.buildingId); expect(b).toBeTruthy(); expect(b.frontEdge).toBeTruthy(); expect(s.name.length).toBeGreaterThan(3); }
  }, 120000);
  it('es determinista, no cambia los edificios ni el digest, y se apaga con services:false', () => {
    const a = generateWorld(5, 'davion', { ...opt, citySize: 'medium' }), b = generateWorld(5, 'davion', { ...opt, citySize: 'medium' }), c = generateWorld(5, 'davion', { ...opt, citySize: 'medium', services: false });
    expect(a.services).toEqual(b.services); expect(c.services).toEqual([]); expect(worldDigest(a)).toEqual(worldDigest(c));
  }, 120000);
  it('el aspecto se construye sin WebGL: ambulancias, patrullas y helipuerto con datos de caseta', () => {
    const w = generateWorld(7, 'marik', { ...opt, citySize: 'large' }), V = {}, g = new THREE.Group(), root = buildServices(V, w, g);
    const hos = w.services.filter((s) => s.kind === 'hospital').length; expect(root.children.length).toBe(w.services.length + V.servicePads.length); expect(V.servicePads.length).toBeLessThanOrEqual(hos); /* Pulido 86: sin azotea utilizable (torres gemelas) no hay helipuerto volando */
    for (const r of V.servicePads) { expect(r.top).toBeGreaterThan(10); expect(r.door).toBeTruthy(); expect(r.hut.hx).toBeGreaterThan(1); }
    expect(emergencyVehicle('ambulance').children.length).toBeGreaterThan(6); expect(emergencyVehicle('patrol').children.length).toBeGreaterThan(6);
  }, 120000);
});

import { planInterior } from '../src/interior/decorate.js';
import { validatePlan } from '../src/interior/validate.js';
describe('interiores de hospital y comisaria (Pulido 76)', () => {
  for (const f of Object.keys(FACTIONS)) it(`${f}: el plano es valido, con las estancias propias y mobiliario clinico/policial`, () => {
    const w = generateWorld(13, f, { ...opt, citySize: 'large' });
    for (const s of w.services.filter((q) => q.kind === 'hospital' || q.kind === 'police')) {
      const b = w.buildings.find((q) => q.id === s.buildingId), plan = planInterior(w, b); expect(plan.enterable).toBe(true); expect(plan.prog).toBe(s.kind);
      expect(validatePlan(plan)).toEqual([]);
      const kinds = new Set(); let beds = 0, bunks = 0; for (let k = 0; k < plan.nFloors; k++) { const fl = plan.floor(k); for (const r of fl.rooms) kinds.add(r.kind); for (const it of fl.furniture || []) { if (it.type === 'hosp_bed') beds++; if (it.type === 'bunk') bunks++; } }
      expect(plan.info.svcName).toBe(s.name); const roles = new Set(); for (let k = 0; k < plan.nFloors; k++) for (const o of plan.floor(k).occupants) roles.add(o.role);
      if (s.kind === 'hospital') { expect(roles.has('paciente')).toBe(true); expect(roles.has('enfermero') || roles.has('cirujano') || roles.has('médico')).toBe(true); } else { expect(roles.has('agente')).toBe(true); }
      if (s.kind === 'hospital') { expect(kinds.has('ward')).toBe(true); expect(kinds.has('lobby')).toBe(true); expect(kinds.has('operating') || kinds.has('lab')).toBe(true); expect(beds).toBeGreaterThan(2); }
      else { expect(kinds.has('cell')).toBe(true); expect(kinds.has('hq_office') || kinds.has('meeting')).toBe(true); expect(bunks).toBeGreaterThan(0); }
    }
  }, 120000);
});
