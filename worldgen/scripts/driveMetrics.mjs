/* Arnes Node: metricas de trafico y lado de conduccion por faccion/semilla. Uso: node scripts/driveMetrics.mjs [segundos] */
import { generateWorld } from '../src/world.js';
import { createTraffic } from '../src/traffic.js';
export function measure(fac, seed, secs = 120, cfg = undefined) {
  const w = generateWorld(seed, fac, cfg), statics = w.props.filter((p) => p.type === 'car');
  const sim = createTraffic({ edges: w.roads.edges, nodes: w.roads.nodes, hT: w.terrain.heightAt, statics, nCars: 180, nPeds: 0, drive: w.drive });
  const m = { fac, seed, drive: w.drive, cars: sim.cars.length, mov: 0, tot: 0, drv: 0, okSide: 0, overlap: 0, jump: 0, parkOv: 0, ringN: 0, ringOk: 0 }; let t = 0; const prev = new Map();
  for (let i = 0; i < secs * 10; i++) { t += .1; sim.stepCars(.1, t);
    for (const c of sim.cars) { const p = prev.get(c); if (p && c.state !== 'u3') { let d = Math.abs(c.hd - p); if (d > Math.PI) d = 2 * Math.PI - d; if (d > .3) m.jump++; } prev.set(c, c.hd); }
    if (i % 5) continue;
    for (const c of sim.cars) { m.tot++; if (c.state !== 'parked' && c.state !== 'parking' && c.v > .3) m.mov++;
      if (c.state === 'drive' && !c.e.oneway && !c.e.bridge && c.v > .3) { const g = c.e._g, lat = (c.x - (g.A.x + (g.B.x - g.A.x) * c.t)) * g.uz - (c.z - (g.A.z + (g.B.z - g.A.z) * c.t)) * g.ux, rel = lat * c.dir; /* + = izquierda del rumbo (convencion de traffic.js) */ if (Math.abs(rel) > .5) { m.drv++; if ((w.drive === 'left') === (rel > 0)) m.okSide++; } }
      if (c.state === 'ring') { const rb = c.rb, a0 = c._a; const a = Math.atan2(c.z - rb.z, c.x - rb.x), onRing = Math.abs(Math.hypot(c.z - rb.z, c.x - rb.x) - rb.laneRadius) < 1; if (!onRing) { c._a = undefined; continue; } if (a0 !== undefined) { let d = a - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) > 1e-3) { m.ringN++; if ((d > 0) === (w.drive === 'left')) m.ringOk++; } } c._a = a; } else c._a = undefined; }
    const cs = sim.cars; for (let a = 0; a < cs.length; a++) for (let b = a + 1; b < cs.length; b++) { const A = cs[a], B = cs[b]; if (Math.hypot(A.x - B.x, A.z - B.z) < 2) { if (A.state === 'parked' || B.state === 'parked') m.parkOv++; else m.overlap++; } } }
  m.movPct = +(100 * m.mov / m.tot).toFixed(1); m.sidePct = m.drv ? +(100 * m.okSide / m.drv).toFixed(1) : null; m.ringPct = m.ringN ? +(100 * m.ringOk / m.ringN).toFixed(1) : null; return m;
}
if (process.argv[1] && process.argv[1].endsWith('driveMetrics.mjs')) { const secs = +process.argv[2] || 120; for (const f of ['davion', 'kurita', 'marik', 'liao', 'steiner']) for (const s of [11, 12]) { const r = measure(f, s, secs); const { _x, ...o } = r; console.log(JSON.stringify(o)); } }
