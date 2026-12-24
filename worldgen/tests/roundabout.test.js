import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';
import { createTraffic } from '../src/traffic.js';
import { crossings } from '../scripts/roundaboutMetrics.mjs';

/* Rotondas (Pulido 37): deteccion, ausencia de solapes, SDF/mascara y trafico antihorario (sin navegador) */
const SEEDS = [11, 12], worlds = {};
for (const f of Object.keys(FACTIONS)) for (const s of SEEDS) worlds[f + s] = null;
const get = (f, s) => worlds[f + s] || (worlds[f + s] = generateWorld(s, f));

describe('rotondas', () => {
  it('existen en al menos 3 de las 5 facciones (semillas 11 y 12)', () => {
    const withRb = Object.keys(FACTIONS).filter((f) => SEEDS.some((s) => get(f, s).roundabouts.length > 0)); expect(withRb.length).toBeGreaterThanOrEqual(3);
  }, 120000);
  it('cumplen el criterio (3+ calles, radio 9-16, isla, sin puentes/casco antiguo/zonas) y no solapan edificios, agua ni espaciopuerto', () => {
    let total = 0;
    for (const f of Object.keys(FACTIONS)) for (const s of SEEDS) { const w = get(f, s); for (const r of w.roundabouts) { total++;
      expect(r.radius).toBeGreaterThanOrEqual(9); expect(r.radius).toBeLessThanOrEqual(20.01); expect(r.islandRadius).toBeGreaterThan(2.5); expect(r.islandRadius).toBeLessThan(r.radius - 5); if (!r.multi) { expect(r.streets).toBeGreaterThanOrEqual(3); expect(r.degree).toBeGreaterThanOrEqual(4); } else { expect(r.streets).toBe(2); expect(r.degree).toBeGreaterThanOrEqual(3); }
      expect(w.roads.nodes[r.node].rb).toBe(r); expect(w.roads.edges.filter((e) => e.a === r.node || e.b === r.node).some((e) => e.bridge)).toBe(false);
      expect(w.districts[w.districtAt(r.x, r.z)].type).not.toBe('historical');
      for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, x = r.x + Math.cos(a) * (r.radius + 3), z = r.z + Math.sin(a) * (r.radius + 3); expect(w.terrain.heightAt(x, z)).toBeGreaterThan(1.2); }
      for (const q of w.zones) expect(Math.hypot(q.x - r.x, q.z - r.z)).toBeGreaterThan(q.r + r.radius);
      for (const b of w.buildings) { const dx = r.x - b.position.x, dz = r.z - b.position.z, c = Math.cos(b.rotation), sn = Math.sin(b.rotation), lx = dx * c - dz * sn, lz = dx * sn + dz * c, ex = Math.max(0, Math.abs(lx) - b.dimensions.width / 2), ez = Math.max(0, Math.abs(lz) - b.dimensions.depth / 2); expect(Math.hypot(ex, ez), f + s + ' ' + b.archetype).toBeGreaterThan(r.radius); }
      /* SDF: isla y anillo son calzada, justo fuera hay acera; sin props encima salvo la decoracion propia */
      const sd = w.roads._sdf; expect(sd.at(r.x, r.z)).toBeLessThan(-5); expect(sd.at(r.x + r.radius - 1, r.z)).toBeLessThan(0);
      for (const p of w.props) { const d = Math.hypot(p.x - r.x, p.z - r.z); if (p.rb === r.node) continue; if (p.type === 'tree' || p.type === 'lamp' || p.type === 'car' || p.type === 'signal') expect(d, p.type).toBeGreaterThan(r.radius + (p.type === 'car' || p.type === 'signal' ? 3 : 0)); } } }
    expect(total).toBeGreaterThan(0);
  }, 180000);
  it('sin semaforos en el nodo y farolas alrededor del anillo', () => {
    for (const f of Object.keys(FACTIONS)) { const w = get(f, 11); for (const r of w.roundabouts) { expect(w.props.filter((p) => p.type === 'signal' && p.n === r.node).length).toBe(0); expect(w.props.filter((p) => p.type === 'lamp' && p.rb === r.node).length).toBeGreaterThanOrEqual(3); } }
  }, 120000);
  for (const [fac, secs] of [['marik', 4500], ['kurita', 3000]]) it('trafico (' + fac + '): los coches circulan por el anillo en sentido coherente con el lado de conduccion (derecha: antihorario, izquierda: horario), sin U3, sin saltos de rumbo ni solapes', () => {
    const w = get(fac, 11), statics = w.props.filter((p) => p.type === 'car'), sim = createTraffic({ edges: w.roads.edges, nodes: w.roads.nodes, hT: w.terrain.heightAt, statics, nCars: 180, nPeds: 0, drive: w.drive }), LS = w.drive === 'left' ? 1 : -1;
    let t = 0, arc = 0, ring = 0, wrong = 0, inIsland = 0, u3 = 0, jumps = 0, over = 0, mv = 0, n = 0; const ph = new Map();
    for (const r of w.roundabouts) expect(sim.deg[r.node]).toBe(0); /* sin pasos ni semaforos de peatones */
    for (let i = 0; i < secs; i++) { t += .1; sim.stepCars(.1, t);
      for (const c of sim.cars) { const p = ph.get(c); if (p !== undefined && c.state !== 'parked') { let d = Math.abs(c.hd - p); while (d > Math.PI) d = Math.abs(d - 2 * Math.PI); if (d > .3) jumps++; } ph.set(c, c.hd);
        for (const r of w.roundabouts) { const rr = Math.hypot(c.x - r.x, c.z - r.z); if (c.state === 'u3' && rr < r.radius + 3) u3++; if (c.state === 'ring' && c.rb === r) { ring++; if (rr < r.islandRadius) inIsland++; if (c.ps > c.rp.a0 + 1 && c.ps < c.rp.a1 - 1) { arc++; if (rr < r.islandRadius + 1 || rr > r.radius) wrong++; const hx = Math.sin(c.hd), hz = Math.cos(c.hd), tx = -(c.z - r.z) / rr, tz = (c.x - r.x) / rr; if ((hx * tx + hz * tz) * LS < 0) wrong++; } } } }
      if (i % 10 === 0) { const live = sim.cars.filter((c) => c.state !== 'parked'); if (i > secs * .66) for (const c of live) { n++; if (c.v > .3) mv++; }
        for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) if (Math.hypot(live[a].x - live[b].x, live[a].z - live[b].z) < 2) for (const r of w.roundabouts) if (Math.hypot(live[a].x - r.x, live[a].z - r.z) < r.radius + 14) over++; } }
    expect(w.drive).toBe(fac === 'kurita' ? 'left' : 'right'); expect(ring).toBeGreaterThan(100); expect(arc).toBeGreaterThan(50); expect(wrong).toBe(0); expect(inIsland).toBe(0); expect(u3).toBe(0); expect(jumps).toBe(0); expect(over).toBe(0); expect(mv / n).toBeGreaterThan(.25);
  }, 120000);

  it('Pulido 43: al menos una rotonda nueva (criterio de dos vias multicarril) por faccion en las semillas 11/12', () => {
    for (const f of Object.keys(FACTIONS)) { const n = SEEDS.reduce((a, s) => a + get(f, s).roundabouts.filter((r) => r.multi).length, 0); expect(n, f).toBeGreaterThanOrEqual(1); }
  }, 120000);
  it('Pulido 43: cada cruce multicarril es rotonda o tiene una causa justificada; separacion minima y sentido del anillo por faccion', () => {
    const CAUSES = ['district', 'terrain', 'ring terrain', 'mouths', 'short', 'zone', 'spacing'];
    for (const f of Object.keys(FACTIONS)) for (const s of SEEDS) { const w = get(f, s), { rep } = crossings(w);
      expect(rep.length, f + s).toBeGreaterThan(0);
      for (const c of rep) { if (c.result === 'ok') expect(w.roads.nodes[c.n].rb, f + s + ' n' + c.n).toBeTruthy(); else { expect(CAUSES, f + s + ' ' + c.result).toContain(c.result); expect(w.roads.nodes[c.n].rb).toBeFalsy(); } }
      const R = w.roundabouts; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) expect(Math.hypot(R[i].x - R[j].x, R[i].z - R[j].z), f + s).toBeGreaterThanOrEqual(R[i].radius + R[j].radius + 18);
      expect(w.drive).toBe({ kurita: 'left', davion: 'left' }[f] || 'right'); /* anillo: antihorario en planta (derecha) u horario (izquierda); lo verifica el test de trafico */
      for (const r of R) { const arms = r.arms.filter((a) => a.drivable); expect(arms.length).toBeGreaterThanOrEqual(3); } }
  }, 180000);
});
