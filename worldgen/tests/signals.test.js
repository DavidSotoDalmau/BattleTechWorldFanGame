import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { createTraffic, groupArms, sigOfGroup, SIG } from '../src/traffic.js';

/* Pulido 58: semaforos por fases sin conflicto y reserva de cruce por movimiento */
const FACS = ['davion', 'kurita', 'marik', 'liao', 'steiner'], SEEDS = [11, 12, 14];
const D = Math.PI / 180;

/* red sintetica: nudo central 0 con ramas de 160 m a los angulos dados (grados, 0 = +x, 90 = +z), cada una acaba en un nudo muerto */
function star(angles, width = 12) {
  const nodes = [{ x: 0, y: 2, z: 0 }], edges = [];
  angles.forEach((a, i) => { nodes.push({ x: Math.cos(a * D) * 160, y: 2, z: Math.sin(a * D) * 160 }); edges.push({ id: 'r' + i, a: 0, b: i + 1, length: 160, width, lanes: 2, type: 'residential', bridge: false }); });
  return { nodes, edges };
}
const mkSim = (net, drive = 'right') => createTraffic({ edges: net.edges, nodes: net.nodes, hT: () => 2, statics: [], nCars: 0, nPeds: 0, drive });
/* coche que llega por la rama k hacia el centro, a dn metros del centro, y sale por la rama out */
function addCar(sim, net, k, dn, out, v = 0) {
  const e = net.edges[k], L = e.length, A = net.nodes[e.a], B = net.nodes[e.b], ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, dir = -1, t = dn / L; /* dir -1: de B hacia A (el centro) */
  const LS = sim.laneSign, lat = LS * dir * Math.min(e.width * .19, e.width / 2 - 3.4), ox = uz * lat, oz = -ux * lat;
  const it = { e, dir, t, sp: 10, c: 0, ln: 0, pside: 1, v, state: 'drive', route: [{ e: net.edges[out], dir: 1 }], fin: null, parkS: null, res: null, wait: 0, u: 0, ox, oz, x: A.x + (B.x - A.x) * t + ox, z: A.z + (B.z - A.z) * t + oz, hd: Math.atan2(ux * dir, uz * dir) };
  sim.cars.push(it); return it;
}
/* instante en que el grupo de la rama k empieza su verde (con >= 6 s de verde por delante) */
const greenStart = (sim, e) => { const P = sim.sig.plan.get(0), a = P.armOf.get(e); for (let t = 0; t < P.C * 2; t += .25) if (sigOfGroup(t, P, a.grp).state === 2 && sigOfGroup(t - .25, P, a.grp).state !== 2) return t; return 0; };

describe('fases de semaforos', () => {
  it('agrupa ramas: T = colineales juntas + perpendicular sola; cruz = 2 fases; Y a 120 = 3 fases', () => {
    const g = (...a) => groupArms(a.map((x) => x * D));
    let r = g(0, 180, 90); expect(r.k).toBe(2); expect(r.grp[0]).toBe(r.grp[1]); expect(r.grp[2]).not.toBe(r.grp[0]);
    r = g(0, 90, 180, 270); expect(r.k).toBe(2); expect(r.grp[0]).toBe(r.grp[2]); expect(r.grp[1]).toBe(r.grp[3]); expect(r.grp[0]).not.toBe(r.grp[1]);
    r = g(0, 120, 240); expect(r.k).toBe(3);
    r = g(0, 72, 144, 216, 288); expect(r.k).toBe(5); /* pentagono: ninguna pareja casi opuesta, una fase por rama */
    r = g(10, 190, 100); expect(r.k).toBe(2); /* T torcido */
  });
  it('T y cruz sinteticos: nunca dos fases con verde o ambar a la vez y todas reciben verde', () => {
    for (const ang of [[180, 0, 90], [180, 0, 270], [0, 120, 240], [0, 90, 180, 270], [0, 60, 150, 200, 280]]) {
      const net = star(ang), sim = mkSim(net), P = sim.sig.plan.get(0); expect(P).toBeTruthy();
      const greens = new Set();
      for (let t = 0; t < 600; t += .25) { const on = new Set(); for (const a of P.arms) { const s = sigOfGroup(t, P, a.grp).state; if (s >= 1) on.add(a.grp); if (s === 2) greens.add(a.grp); } expect(on.size).toBeLessThanOrEqual(1); }
      expect(greens.size).toBe(new Set(P.arms.map((a) => a.grp)).size);
      /* despeje: existen instantes con todo en rojo */
      let allRed = 0; for (let t = 0; t < P.C; t += .25) if (P.arms.every((a) => sigOfGroup(t, P, a.grp).state === 0)) allRed++; expect(allRed * .25).toBeGreaterThanOrEqual(SIG.R * P.k - .5);
    }
  });
  it('mundos: sin verdes conflictivos en ningun nudo (600 s) y el poste pintado coincide con la simulacion', () => {
    let nodes = 0, tees = 0, props = 0, bad = 0;
    for (const f of FACS) for (const s of SEEDS) {
      const w = generateWorld(s, f), sim = createTraffic({ edges: w.roads.edges, nodes: w.roads.nodes, hT: w.terrain.heightAt, statics: [], nCars: 0, nPeds: 0, drive: w.drive }), plan = sim.sig.plan;
      for (const [n, P] of plan) { nodes++; const ctl = P.arms.filter((a) => a.ctl); if (ctl.length === 3 && new Set(ctl.map((a) => a.grp)).size === 2) tees++;
        for (const a of P.arms) for (const b of P.arms) if (a.grp === b.grp) { /* misma fase: casi colineales y opuestas (o la rama sin semaforo propio que copia a la mas parecida) */ if (a.ctl && b.ctl && a !== b) expect(-(a.ux * b.ux + a.uz * b.uz), f + s + ' nudo ' + n).toBeGreaterThan(Math.cos(30 * D)); }
        for (let t = 0; t < 600; t += .75) { let on = -1; for (const a of ctl) { if (sigOfGroup(t, P, a.grp).state >= 1) { if (on >= 0 && on !== a.grp) bad++; on = a.grp; } } } }
      /* poste pintado == rama simulada: la rama se localiza por posicion (independiente del angulo del poste) */
      for (const p of w.props) { if (p.type !== 'signal' || !plan.has(p.n)) continue; props++; const P = plan.get(p.n), N = w.roads.nodes[p.n], LS = w.drive === 'left' ? 1 : -1; let best = null, bd = 1e9;
        for (const a of P.arms) { if (!a.ctl) continue; const t0 = sim.mw[p.n] / 2 + 7.6, off = a.e.width / 2 + .8, ex = N.x + a.ux * t0 - a.uz * LS * off, ez = N.z + a.uz * t0 + a.ux * LS * off, d = Math.hypot(p.x - ex, p.z - ez); if (d < bd) { bd = d; best = a; } }
        expect(bd, f + s + ' poste n' + p.n).toBeLessThan(.05); for (let t = 0; t < 120; t += 1.5) expect(sim.sig.ofProp(t, p), `${f}:${s} poste n${p.n}`).toEqual(sigOfGroup(t, P, best.grp)); }
    }
    expect(nodes).toBeGreaterThan(30); expect(tees).toBeGreaterThan(5); expect(props).toBeGreaterThan(80); expect(bad).toBe(0);
  }, 240000);
});

describe('reserva de cruce por movimiento', () => {
  it('misma fila: el 2.o coche entra en el cruce pocos segundos despues del 1.o (sin esperar a que termine de salir)', () => {
    for (const drive of ['right', 'left']) {
      const net = star([180, 0, 90, 270]), sim = mkSim(net, drive), t0 = greenStart(sim, net.edges[0]);
      const c1 = addCar(sim, net, 0, 30, 1, 8), c2 = addCar(sim, net, 0, 41, 1, 8);
      let t1 = null, t2 = null, still = false, T = t0;
      for (let i = 0; i < 400 && t2 == null; i++) { T += .1; sim.stepCars(.1, T); if (t1 == null && c1.state === 'turn') t1 = T; if (t2 == null && c2.state === 'turn') { t2 = T; still = c1.state === 'turn'; } }
      expect(t1, drive).not.toBeNull(); expect(t2, drive).not.toBeNull();
      expect(t2 - t1, drive).toBeLessThan(3.2); expect(still, 'el 1.o sigue dentro del cruce cuando entra el 2.o (' + drive + ')').toBe(true);
    }
  });
  it('sentidos opuestos compatibles (recto/recto) entran a la vez; un giro que cruza espera al opuesto', () => {
    const net = star([180, 0, 90, 270]), sim = mkSim(net), t0 = greenStart(sim, net.edges[0]);
    const a = addCar(sim, net, 0, 24, 1, 8), b = addCar(sim, net, 1, 24, 0, 8); let T = t0, ta = null, tb = null;
    for (let i = 0; i < 300 && (ta == null || tb == null); i++) { T += .1; sim.stepCars(.1, T); if (ta == null && a.state === 'turn') ta = T; if (tb == null && b.state === 'turn') tb = T; }
    expect(Math.abs(ta - tb)).toBeLessThan(1.6);
    /* giro a la izquierda (conduccion por la derecha: oeste->sur... el que cruza la trayectoria del opuesto) cede mientras el opuesto este dentro */
    const sim2 = mkSim(net), c0 = greenStart(sim2, net.edges[0]), s = addCar(sim2, net, 1, 26, 0, 8), l = addCar(sim2, net, 0, 26, 3, 8); let T2 = c0, bothInside = 0;
    for (let i = 0; i < 300; i++) { T2 += .1; sim2.stepCars(.1, T2); if (s.state === 'turn' && l.state === 'turn') { const q = sim2.resv.get(0) || []; if (q.length === 2 && sim2.sig.conflict(q[0].mv, q[1].mv)) bothInside++; } }
    expect(bothInside).toBe(0);
  });
  it('T con coches de las tres ramas: sin atascos, sin solapes y nadie entra con rojo', () => {
    for (const ang of [[180, 0, 90], [0, 120, 240]]) {
      const net = star(ang), sim = mkSim(net); for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) addCar(sim, net, k, 24 + j * 12, (k + 1 + (j % 2)) % 3, 6);
      let T = 0, turns = 0, ov = 0, maxStk = 0; const prev = new Map(), P = sim.sig.plan.get(0), redIn = [];
      for (let i = 0; i < 3000; i++) { T += .1; sim.stepCars(.1, T);
        for (const c of sim.cars) { const p = prev.get(c); if (p && p.s === 'drive' && c.state === 'turn') turns++; if (c.res === 0 && (!p || p.r !== 0)) { const arm = P.armOf.get(c.e); if (arm && sigOfGroup(T, P, arm.grp).state === 0) redIn.push(T); } prev.set(c, { s: c.state, r: c.res }); maxStk = Math.max(maxStk, c.stk || 0); }
        if (i % 5 === 0) for (let a = 0; a < sim.cars.length; a++) for (let b = a + 1; b < sim.cars.length; b++) if (Math.hypot(sim.cars[a].x - sim.cars[b].x, sim.cars[a].z - sim.cars[b].z) < 2) ov++; }
      expect(ov).toBe(0); expect(turns).toBeGreaterThan(40); expect(maxStk).toBeLessThan(35); expect(redIn.length).toBeLessThanOrEqual(0);
    }
  }, 60000);
  it('mundos reales: reservas simultaneas siempre compatibles, reservas solo con verde/ambar, sin solapes (150 s)', () => {
    for (const [f, s] of [['liao', 12], ['davion', 14], ['marik', 11]]) {
      const w = generateWorld(s, f), statics = w.props.filter((p) => p.type === 'car'), sim = createTraffic({ edges: w.roads.edges, nodes: w.roads.nodes, hT: w.terrain.heightAt, statics, nCars: 180, nPeds: 0, drive: w.drive });
      let T = 0, bad = 0, redRes = 0, ov = 0, checks = 0; const hadRes = new Map();
      for (let i = 0; i < 1500; i++) { T += .1; sim.stepCars(.1, T);
        for (const q of sim.resv.values()) for (let a = 0; a < q.length; a++) for (let b = a + 1; b < q.length; b++) { checks++; if (sim.sig.conflict(q[a].mv, q[b].mv)) bad++; }
        for (const c of sim.cars) { const was = hadRes.get(c); if (c.res != null && was !== c.res && c.state === 'drive') { const P = sim.sig.plan.get(c.res), arm = P && P.armOf.get(c.e); if (arm && arm.ctl && !c.e.bridge && sigOfGroup(T, P, arm.grp).state === 0) redRes++; } hadRes.set(c, c.res); }
        if (i % 10 === 0) for (let a = 0; a < sim.cars.length; a++) for (let b = a + 1; b < sim.cars.length; b++) { const A = sim.cars[a], B = sim.cars[b]; if (A.state !== 'parked' && B.state !== 'parked' && Math.hypot(A.x - B.x, A.z - B.z) < 2) ov++; } }
      expect(checks, f + s).toBeGreaterThan(0); expect(bad, f + s).toBe(0); expect(redRes, f + s).toBe(0); expect(ov, f + s).toBe(0);
    }
  }, 240000);
});
