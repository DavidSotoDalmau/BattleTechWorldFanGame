/* Pulido 58: auditoria de semaforos. Compara el esquema antiguo (fase por eje dominante de cada rama) con el plan por fases:
   cuenta nudos con semaforo, T de 3 ramas y nudos donde el esquema antiguo daba verde simultaneo a ramas NO colineales (conflicto). Uso: node scripts/signalAudit.mjs */
import { generateWorld } from '../src/world.js';
import { createTraffic, sigPhase, sigOfGroup } from '../src/traffic.js';
const tot = { nodes: 0, tees: 0, oldBad: 0, oldBadT: 0, newBad: 0, oldAmberBoth: 0, grp: {} };
for (const f of ['davion', 'kurita', 'marik', 'liao', 'steiner']) for (const s of [11, 12, 14]) {
  const w = generateWorld(s, f), sim = createTraffic({ edges: w.roads.edges, nodes: w.roads.nodes, hT: w.terrain.heightAt, statics: [], nCars: 0, nPeds: 0, drive: w.drive });
  for (const [n, P] of sim.sig.plan) { const ctl = P.arms.filter((a) => a.ctl); if (ctl.length < 2) continue; tot.nodes++; tot.grp[P.k] = (tot.grp[P.k] || 0) + 1; const tee = ctl.length === 3; if (tee) tot.tees++;
    let oldBad = false, newBad = false, amber = false;
    for (let t = 0; t < 120; t += .5) for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) { const a = ctl[i], b = ctl[j], opp = -(a.ux * b.ux + a.uz * b.uz) > Math.cos(30 * Math.PI / 180);
      const oa = sigPhase(t, n, a.e._g.ax).state, ob = sigPhase(t, n, b.e._g.ax).state; if (oa === 2 && ob === 2 && !opp) oldBad = true; if (oa === 1 && ob === 1) amber = true;
      const na = sigOfGroup(t, P, a.grp).state, nb = sigOfGroup(t, P, b.grp).state; if (na >= 1 && nb >= 1 && a.grp !== b.grp) newBad = true; }
    if (oldBad) { tot.oldBad++; if (tee) tot.oldBadT++; } if (newBad) tot.newBad++; if (amber) tot.oldAmberBoth++; } }
console.log(JSON.stringify(tot));
