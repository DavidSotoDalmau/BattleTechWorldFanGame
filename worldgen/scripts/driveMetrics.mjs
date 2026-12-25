/* Arnes Node: metricas de trafico y lado de conduccion por faccion/semilla. Uso: node scripts/driveMetrics.mjs [segundos] [facciones] [semillas]
   Pulido 58: ademas mide semaforos y cruces (parado en semaforo, rendimiento, cola maxima, atascos = coches reciclados por llevar >35 s parados). */
import { generateWorld } from '../src/world.js';
import { createTraffic } from '../src/traffic.js';
export function measure(fac, seed, secs = 120, cfg = undefined) {
  const w = generateWorld(seed, fac, cfg), statics = w.props.filter((p) => p.type === 'car');
  const sim = createTraffic({ edges: w.roads.edges, nodes: w.roads.nodes, hT: w.terrain.heightAt, statics, nCars: 180, nPeds: 0, drive: w.drive });
  const m = { fac, seed, drive: w.drive, cars: sim.cars.length, mov: 0, tot: 0, drv: 0, okSide: 0, overlap: 0, jump: 0, parkOv: 0, ringN: 0, ringOk: 0, turns: 0, ringIn: 0, stopEp: 0, stopSum: 0, maxQueue: 0, jams: 0 }; let t = 0; const prev = new Map(), st = new Map();
  const sigN = (n) => sim.deg[n] >= 3 && sim.mw[n] >= 8 && !w.roads.nodes[n].ring;
  for (let i = 0; i < secs * 10; i++) { t += .1; sim.stepCars(.1, t);
    for (const c of sim.cars) { const p = prev.get(c); if (p && c.state !== 'u3') { let d = Math.abs(c.hd - p.hd); if (d > Math.PI) d = 2 * Math.PI - d; if (d > .3) m.jump++; }
      if (p) { if (c.state === 'turn' && p.state !== 'turn') m.turns++; if (c.state === 'ring' && p.state !== 'ring') m.ringIn++; if ((p.stk || 0) > 35 && (c.stk || 0) < 1) m.jams++; }
      /* episodios de parada cerca de un nudo con semaforo (<= 35 m del extremo de su tramo) */
      let near = false; if (c.state === 'drive' && c.e) { const end = c.dir > 0 ? c.e.b : c.e.a, g = c.e._g, dn = g ? g.L - (c.dir > 0 ? c.t : 1 - c.t) * g.L : 99; near = dn < 35 && sigN(end); }
      const s = st.get(c) || 0; if (near && c.v < .3) st.set(c, s + .1); else { if (s > 0) { m.stopEp++; m.stopSum += s; } st.set(c, 0); }
      prev.set(c, { hd: c.hd, state: c.state, stk: c.stk }); }
    if (i % 5) continue;
    const q = new Map();
    for (const c of sim.cars) { m.tot++; if (c.state !== 'parked' && c.state !== 'parking' && c.v > .3) m.mov++;
      if (c.state === 'drive' && c.v < .3 && c.e._g) { const g = c.e._g, dn = g.L - (c.dir > 0 ? c.t : 1 - c.t) * g.L; if (dn < 80) { const k = c.e.id + ':' + c.dir; q.set(k, (q.get(k) || 0) + 1); } }
      if (c.state === 'drive' && !c.e.oneway && !c.e.bridge && c.v > .3) { const g = c.e._g, lat = (c.x - (g.A.x + (g.B.x - g.A.x) * c.t)) * g.uz - (c.z - (g.A.z + (g.B.z - g.A.z) * c.t)) * g.ux, rel = lat * c.dir; /* + = izquierda del rumbo (convencion de traffic.js) */ if (Math.abs(rel) > .5) { m.drv++; if ((w.drive === 'left') === (rel > 0)) m.okSide++; } }
      if (c.state === 'ring') { const rb = c.rb, a0 = c._a; const a = Math.atan2(c.z - rb.z, c.x - rb.x), onRing = Math.abs(Math.hypot(c.z - rb.z, c.x - rb.x) - rb.laneRadius) < 1; if (!onRing) { c._a = undefined; continue; } if (a0 !== undefined) { let d = a - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) > 1e-3) { m.ringN++; if ((d > 0) === (w.drive === 'left')) m.ringOk++; } } c._a = a; } else c._a = undefined; }
    for (const v of q.values()) if (v > m.maxQueue) m.maxQueue = v;
    const cs = sim.cars; for (let a = 0; a < cs.length; a++) for (let b = a + 1; b < cs.length; b++) { const A = cs[a], B = cs[b]; if (Math.hypot(A.x - B.x, A.z - B.z) < 2) { if (A.state === 'parked' || B.state === 'parked') m.parkOv++; else m.overlap++; } } }
  m.movPct = +(100 * m.mov / m.tot).toFixed(1); m.sidePct = m.drv ? +(100 * m.okSide / m.drv).toFixed(1) : null; m.ringPct = m.ringN ? +(100 * m.ringOk / m.ringN).toFixed(1) : null;
  m.stopAvg = m.stopEp ? +(m.stopSum / m.stopEp).toFixed(1) : 0; m.perMin = +((m.turns + m.ringIn) / (secs / 60)).toFixed(1); delete m.mov; delete m.tot; delete m.drv; delete m.okSide; delete m.ringN; delete m.ringOk; delete m.stopSum; return m;
}
if (process.argv[1] && process.argv[1].endsWith('driveMetrics.mjs')) { const secs = +process.argv[2] || 120, F = (process.argv[3] || 'davion,kurita,marik,liao,steiner').split(','), S = (process.argv[4] || '11,12,14').split(',').map(Number); for (const f of F) for (const s of S) { const r = measure(f, s, secs); console.log(JSON.stringify(r)); } }
