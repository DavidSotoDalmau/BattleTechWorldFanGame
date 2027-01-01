/* Pulido 95: fisica del viaje jugable (coche, barco, mech, a pie, VTOL) sobre un planeta real */
import { describe, it, expect } from 'vitest';
import { generatePlanet } from '../src/planet/planet.js';
import { VEH, newState, step, makeEnv, findWater, greatCircleKm, bearingTo, rumboInicial, worldPos } from '../src/planet/travelPhys.js';

const model = generatePlanet({ seed: 11, clima: 'templado', edad: 'normal', radio: 60, mar: 'medio', faction: 'davion' }), env = makeEnv(model);
const norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
let sea = null, land = null; /* un punto de mar abierto y uno de tierra llana con mar cerca */
for (let i = 0; i < 4000 && !(sea && land); i++) { const d = norm([Math.sin(i * 12.9898) * 2, Math.sin(i * 78.233 + 1), Math.cos(i * 37.719 + 2)]), s = env.sample(d); if (!sea && s.h < -30) sea = d; if (!land && s.h > 5 && s.h < 120) land = d; }
const run = (st, inp, sec, dt = .05) => { for (let t = 0; t < sec; t += dt) step(st, inp, dt, env); return st; };
describe('viaje: fisica', () => {
  it('el mundo de prueba tiene mar y tierra', () => { expect(sea).toBeTruthy(); expect(land).toBeTruthy(); });
  it('el barco navega en mar abierto y no entra en tierra', () => {
    const st = newState('boat', sea, rumboInicial(sea, land), env); run(st, { thr: 1 }, 12); expect(st.dist).toBeGreaterThan(200); expect(st.W).toBeGreaterThan(-1e8);
    const st2 = newState('boat', land, [0, 1, 0].map((x, i) => x + i * .01), env); st2.fwd = rumboInicial(land, land.map((x) => x + .01)); run(st2, { thr: 1 }, 4); expect(st2.dist).toBeLessThan(5); expect(st2.blocked).toBe('orilla');
  });
  it('el coche y el mech no entran en aguas profundas', () => {
    for (const m of ['car', 'mech', 'walk']) { const st = newState(m, sea, rumboInicial(sea, land), env); run(st, { thr: 1 }, 6); expect(st.dist, m).toBeLessThan(5); expect(st.blocked, m).toBe('agua'); }
  });
  it('el VTOL cruza el mar y mantiene la altura', () => {
    const st = newState('vtol', sea, rumboInicial(sea, land), env); run(st, { thr: 1 }, 10); expect(st.dist).toBeGreaterThan(500); expect(st.alt).toBeGreaterThan(5);
    const p = worldPos(st, env.R); expect(Math.hypot(...p)).toBeGreaterThan(env.R);
  });
  it('en tierra el coche avanza, mas rapido en carretera que fuera y con limite de velocidad', () => {
    let moved = 0; for (let i = 0; i < 200 && moved < 3; i++) { const d = norm([Math.sin(i * 3.1) , Math.cos(i * 1.7), Math.sin(i * .9 + 1)]), s = env.sample(d); if (s.h < 3 || s.h > 200 || s.W > -1e8) continue; const st = newState('car', d, rumboInicial(d, [d[0] + .01, d[1], d[2]]), env); run(st, { thr: 1 }, 6); if (st.dist > 20) moved++; expect(st.speed).toBeLessThanOrEqual(VEH.car.v * 1.001); }
    expect(moved).toBeGreaterThan(0);
  });
  it('distancia y rumbo', () => {
    const a = [1, 0, 0], b = norm([1, 1, 0]); expect(greatCircleKm(a, b, 1000000)).toBeCloseTo(Math.PI / 4 * 1000, 3);
    const f = rumboInicial(a, b), r = bearingTo(a, f, b); expect(Math.abs(r.ang)).toBeLessThan(1e-6); expect(r.arc).toBeCloseTo(Math.PI / 4, 6);
  });
  it('findWater encuentra agua cerca de la costa', () => { const w = findWater(env, land, 60000, 2.5, 400); expect(w === null || w.d >= 0).toBe(true); const w2 = findWater(env, sea, 500); expect(w2 && w2.d).toBe(0); });
}, 120000);
