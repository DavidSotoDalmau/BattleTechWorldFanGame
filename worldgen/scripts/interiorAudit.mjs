/* Pulido 82: auditoria de interiores — (1) escaleras/nucleos delante de una puerta que no es la suya; (2) muebles "de pared" sin pared detras o tapando un hueco.
   uso: node scripts/interiorAudit.mjs [semillas=3] [facciones=all] [--verbose] */
import { generateWorld } from '../src/world.js';
import { planInterior } from '../src/interior/decorate.js';
const A = process.argv.slice(2), seeds = +(A.find((x) => /^\d+$/.test(x)) || 3), V = A.includes('--verbose'), facs = (A.find((x) => /^[a-z,]+$/.test(x) && x !== 'all') || 'davion,kurita,steiner,marik,liao').split(',');
const ov = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const side = (r, s) => ({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1 })[s];
const T = { doors: 0, stairHit: 0, items: 0, floating: 0, blocksOpening: 0, byType: {} }, ex = [];
for (const fac of facs) for (let sd = 1; sd <= seeds; sd++) {
  const w = generateWorld(sd * 7 + 1, fac, { citySize: 'medium', airfield: false, sea: false });
  for (const b of w.buildings) {
    let p; try { p = planInterior(w, b); } catch (e) { continue; } if (!p || !p.enterable) continue;
    for (let k = 0; k < p.nFloors; k++) {
      const f = p.floor(k), stairRects = [...f.stairs.map((s) => s.rect), ...f.cores.map((c) => c.rect)].filter(Boolean);
      for (const d of f.doors) {
        T.doors++; const z = d.ax === 'z' ? { x0: d.a0 - .1, x1: d.a1 + .1, z0: d.c - 1.0, z1: d.c + 1.0 } : { z0: d.a0 - .1, z1: d.a1 + .1, x0: d.c - 1.0, x1: d.c + 1.0 };
        const zz = d.ax === 'z' ? { x0: d.a0, x1: d.a1, z0: d.c - .95, z1: d.c + .95 } : { z0: d.a0, z1: d.a1, x0: d.c - .95, x1: d.c + .95 }; const blk = f.surfaces.find((q) => q.stair && q.y > f.y + .25 && q.y < f.y + 2.4 && ov(zz, q)); if (blk) { T.stepsAtDoor = (T.stepsAtDoor || 0) + 1; if (ex.length < 40 || V) ex.push(`PELDAÑOS EN PUERTA ${fac} ${b.archetype} id=${b.id} planta ${k} puerta ${d.id}${d.main ? ' PRINCIPAL' : ''} y=${(blk.y - f.y).toFixed(2)} sala ${(f.byId.get(d.a) || {}).kind}/${(f.byId.get(d.b) || {}).kind}`); }
        const rs = [f.byId.get(d.a), f.byId.get(d.b)].filter(Boolean); if (rs.some((r) => r.kind === 'stair' || r.kind === 'landing')) continue;
        const hit = f.surfaces.find((q) => q.stair && ov(z, q)) || (f.ramps || []).find((q) => (q.x0 !== undefined) && ov(z, q)); if (hit) { T.stairHit++; if (ex.length < 40 || V) ex.push(`ESCALERA/PUERTA ${fac} ${b.archetype} id=${b.id} planta ${k} puerta ${d.id} ${d.kind}`); }
      }
      for (const it of f.furniture) {
        if (!it.flat && !it.ceil) { const hs = f.surfaces.find((q) => q.stair && ov(it.box, q) && q.y - f.y > .1 && q.y - f.y < (it.wall ? (it.wallH || 1) + 1.2 : 2.0)); if (hs) { T.inStairs = (T.inStairs || 0) + 1; T.inStairsBy = T.inStairsBy || {}; T.inStairsBy[it.type] = (T.inStairsBy[it.type] || 0) + 1; if (ex.length < 40 || V) ex.push(`EN ESCALERA ${it.type} ${fac} ${b.archetype} id=${b.id} planta ${k} sala ${(f.byId.get(it.room) || {}).kind} ${hs.stair} y=${(hs.y - f.y).toFixed(2)}`); } }
        if (!it.wall && !it.ceil && !it.flat) { const cx = (it.box.x0 + it.box.x1) / 2, cz = (it.box.z0 + it.box.z1) / 2; const sup = f.surfaces.some((q) => !q.stair && cx >= q.x0 && cx <= q.x1 && cz >= q.z0 && cz <= q.z1 && Math.abs(q.y - it.y) < .3);
          T.sup = (T.sup || 0) + 1; if (!sup) { T.unsup = (T.unsup || 0) + 1; T.unsupBy = T.unsupBy || {}; T.unsupBy[it.type] = (T.unsupBy[it.type] || 0) + 1; if (ex.length < 40 || V) ex.push(`SIN SUELO ${it.type} ${fac} ${b.archetype} id=${b.id} planta ${k} sala ${f.byId.get(it.room) && f.byId.get(it.room).kind} y=${it.y}`); } }
        if (['tv', 'board', 'screen_big'].includes(it.type)) { const r = f.byId.get(it.room); let gap = null; if (r && it.side) { const s = it.side, c = side(r.rect, s), bx = it.box; gap = Math.abs((s[1] === '0' ? (s[0] === 'x' ? bx.x0 : bx.z0) - c : c - (s[0] === 'x' ? bx.x1 : bx.z1))); }
          T.tvs = (T.tvs || 0) + 1; if (!it.side || gap > .4) { T.tvFloat = (T.tvFloat || 0) + 1; if (ex.length < 40 || V) ex.push(`TV SUELTA ${it.type} ${fac} ${b.archetype} id=${b.id} planta ${k} sala ${r && r.kind} side=${it.side} gap=${gap && gap.toFixed(2)} mode=${it.mode}`); } }
        if (!it.side || it.ceil || it.flat) continue; T.items++; const r = f.byId.get(it.room); if (!r) continue; const s = it.side, ax = s[0], c = side(r.rect, s), span = ax === 'x' ? [it.box.z0, it.box.z1] : [it.box.x0, it.box.x1];
        const walls = f.walls.filter((q) => q.ax === ax && Math.abs(q.c - c) < .35);
        const solid = (a, bb) => { let lo = a; const segs = walls.filter((q) => q.a1 > a && q.a0 < bb).sort((x, y) => x.a0 - y.a0); for (const q of segs) { if (q.a0 > lo + .05) return false; lo = Math.max(lo, q.a1); } return lo >= bb - .05; };
        const op = walls.some((q) => q.openings.some((o) => o.a1 > span[0] + .02 && o.a0 < span[1] - .02 && o.y0 < it.y - f.y + (it.h || 1)));
        const bad = !solid(span[0], span[1]); const e = f.openEdges.some((o) => o.ax === ax && Math.abs(o.c - c) < .35 && o.a1 > span[0] + .02 && o.a0 < span[1] - .02);
        if (bad || e) { T.floating++; T.byType[it.type] = (T.byType[it.type] || 0) + 1; if (ex.length < 24 || V) ex.push(`FLOTANTE ${it.type} ${fac} ${b.archetype} id=${b.id} planta ${k} sala ${r.kind} lado ${s}${e ? ' (borde abierto)' : ''}`); }
        else if (op) { T.blocksOpening++; T.byType['op:' + it.type] = (T.byType['op:' + it.type] || 0) + 1; if (ex.length < 24 || V) ex.push(`TAPA HUECO ${it.type} ${fac} ${b.archetype} id=${b.id} planta ${k} sala ${r.kind} lado ${s}`); }
      }
    }
  }
}
console.log(ex.join('\n')); console.log(JSON.stringify(T));
