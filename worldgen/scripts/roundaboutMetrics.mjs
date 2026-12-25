/* Arnes Node (Pulido 43): rotondas por faccion/semilla, cruces multicarril sin rotonda y causas, y metricas de trafico.
   Uso: node scripts/roundaboutMetrics.mjs [segundos_trafico=900] [faccion|all] [semillas=11,12,14]  (Pulido 51: semillas y faccion configurables) */
import { generateWorld, FACTIONS } from '../src/world.js';
import { detectRoundabouts } from '../src/roundabout.js';
import { createTraffic } from '../src/traffic.js';
export function crossings(w) { const rep = [], why = {}; const out = detectRoundabouts(w.roads, w.terrain, { at: w.districtAt, districts: w.districts }, w.zones, { seed: w.seed, report: rep, why, merge: false, failWhy: w.roads.rbFailWhy }); return { rep, why, n: out.length }; }
export function traffic(w, secs) {
  const statics = w.props.filter((p) => p.type === 'car'), sim = createTraffic({ edges: w.roads.edges, nodes: w.roads.nodes, hT: w.terrain.heightAt, statics, nCars: 180, nPeds: 0, drive: w.drive });
  const m = { mov: 0, tot: 0, jump: 0, u3rb: 0, ovRb: 0, ovAll: 0, ring: 0, idle: 0 }; let t = 0; const prev = new Map(), nSteps = Math.round(secs * 10), rbs = w.roundabouts;
  for (let i = 0; i < nSteps; i++) { t += .1; sim.stepCars(.1, t);
    for (const c of sim.cars) { const p = prev.get(c); if (p !== undefined && c.state !== 'parked' && c.state !== 'u3') { let d = Math.abs(c.hd - p); if (d > Math.PI) d = 2 * Math.PI - d; if (d > .3) m.jump++; } prev.set(c, c.hd);
      if (c.state === 'ring') m.ring++; if (c.state === 'u3') for (const r of rbs) if (Math.hypot(c.x - r.x, c.z - r.z) < r.radius + 3) m.u3rb++; }
    if (i % 10) continue; const live = sim.cars.filter((c) => c.state !== 'parked' && c.state !== 'parking');
    if (i > nSteps * .66) for (const c of sim.cars) { m.tot++; if (c.state !== 'parked' && c.state !== 'parking' && c.v > .3) m.mov++; }
    for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) if (Math.hypot(live[a].x - live[b].x, live[a].z - live[b].z) < 2) { m.ovAll++; for (const r of rbs) if (Math.hypot(live[a].x - r.x, live[a].z - r.z) < r.radius + 14) m.ovRb++; } }
  m.movPct = +(100 * m.mov / Math.max(1, m.tot)).toFixed(1); return m; }
if (process.argv[1] && process.argv[1].endsWith('roundaboutMetrics.mjs')) {
  const secs = process.argv[2] === undefined ? 900 : +process.argv[2];
  const only = process.argv[3] && process.argv[3] !== 'all' ? [process.argv[3]] : Object.keys(FACTIONS), seeds = (process.argv[4] || '11,12,14').split(',').map(Number);
  for (const f of only) for (const s of seeds) { const w = generateWorld(s, f), c = crossings(w); const causes = {}; for (const r of c.rep) causes[r.result] = (causes[r.result] || 0) + 1;
    const o = { f, s, drive: w.drive, rb: w.roundabouts.length, rbMulti: w.roundabouts.filter((r) => r.multi).length, rR: [...new Set(w.roundabouts.map((r) => r.radius))].sort((a, b) => a - b).slice(-1)[0], replay: c.n, multiCrossings: c.rep.length, causes };
    if (secs > 0) Object.assign(o, { traf: traffic(w, secs) }); console.log(JSON.stringify(o)); } }
