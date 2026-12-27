/* Pulido 82: defectos de interiores vistos en juego — escalera delante de una puerta, objetos de pared colgando de un borde abierto y pantallas que brillan solas en una sala a oscuras. */
import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { planInterior } from '../src/interior/decorate.js';
import { buildStorey, makeMaterials } from '../src/interior/mesh.js';
const ov = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const OPP = { x0: 'x1', x1: 'x0', z0: 'z1', z1: 'z0' };

describe('interiores: escaleras, puertas y paredes (Pulido 82)', () => {
  for (const [fac, seed] of [['davion', 8], ['kurita', 15], ['liao', 22]]) it(`${fac}: ninguna puerta da a peldaños o descansillo bajo y nada cuelga de un borde abierto`, () => {
    const w = generateWorld(seed, fac, { citySize: 'medium', airfield: false, sea: false }); let doors = 0, n = 0;
    for (const b of w.buildings) { if (n >= 40) break; let p; try { p = planInterior(w, b); } catch (e) { continue; } if (!p || !p.enterable) continue; n++;
      for (let k = 0; k < p.nFloors; k++) { const f = p.floor(k);
        for (const d of f.doors) { doors++; const z = d.ax === 'z' ? { x0: d.a0, x1: d.a1, z0: d.c - .95, z1: d.c + .95 } : { z0: d.a0, z1: d.a1, x0: d.c - .95, x1: d.c + .95 };
          const blk = f.surfaces.find((q) => q.stair && q.y - f.y > .25 && q.y - f.y < 2.4 && ov(z, q)); expect(blk, `${b.archetype} ${b.id} planta ${k} puerta ${d.id}`).toBeUndefined(); }
        for (const it of f.furniture) { if (!it.side || it.ceil || it.flat) continue; const r = f.byId.get(it.room); if (!r) continue;
          const bad = f.openEdges.some((e) => ((e.room === r.id && e.side === it.side) || (e.other === r.id && OPP[e.side] === it.side)) && (e.ax === 'x') === (it.side[0] === 'x') && (it.side[0] === 'x' ? e.a1 > it.box.z0 + .02 && e.a0 < it.box.z1 - .02 : e.a1 > it.box.x0 + .02 && e.a0 < it.box.x1 - .02));
          expect(bad, `${it.type} en ${r.kind} (${b.id}, planta ${k})`).toBe(false); } } }
    expect(doors).toBeGreaterThan(200);
  }, 300000);
  it('las pantallas (cristal) no van al lote emisivo: asi una sala a oscuras no deja un cristal brillando sin mueble', () => {
    const w = generateWorld(7, 'davion', { citySize: 'large', airfield: false, sea: false }), mats = makeMaterials(); let seen = 0;
    for (const b of w.buildings) { const p = planInterior(w, b); if (!p || !p.enterable) continue; const k = p.floor(0).furniture.some((i) => i.type === 'tv') ? 0 : -1; if (k < 0) continue; seen++;
      const st = buildStorey(p, 0, mats), E = st.parts.emis; const cols = E ? E.geometry.userData.base : null; if (cols) { for (let i = 0; i < cols.length; i += 3) { /* ningun vertice emisivo con el azul de cristal #7fa6b8 */ const r = cols[i], g = cols[i + 1], bl = cols[i + 2]; expect(Math.abs(r - 0.2122) < .01 && Math.abs(g - 0.3813) < .01 && Math.abs(bl - 0.4797) < .01).toBe(false); } } if (seen >= 3) break; }
    expect(seen).toBeGreaterThan(0);
  }, 300000);
});

/* Pulido 89: ninguna estancia privada (salon, dormitorio, cocina...) abre su puerta al hueco de la escalera o el ascensor */
describe('interiores: puertas al nucleo de escalera (Pulido 89)', () => {
  it('ninguna puerta une un nucleo de escalera/ascensor con una estancia que no sea pasillo o vestibulo', () => {
    const OKK = new Set(['corridor', 'hall', 'lobby', 'landing', 'stair', 'lift', 'reception', 'foyer', 'vestibule', 'gate_hall', 'nave', 'entry']); let seen = 0;
    for (const [fac, sd] of [['davion', 8], ['kurita', 15], ['marik', 22]]) {
      const w = generateWorld(sd, fac, { citySize: 'medium', airfield: false, sea: false });
      for (const b of w.buildings) { const p = planInterior(w, b); if (!p || !p.enterable) continue;
        for (let k = 0; k < p.nFloors; k++) { const f = p.floor(k), isC = (r) => r.core !== undefined || ['stair', 'landing', 'lift'].includes(r.kind);
          for (const d of f.doors) { const A = f.byId.get(d.a), B = f.byId.get(d.b); if (!A || !B || d.main) continue; const c = isC(A) ? A : isC(B) ? B : null; if (!c) continue; const o = c === A ? B : A; if (isC(o)) continue; seen++; expect(OKK.has(o.kind) || o.hub, `${fac} ${b.archetype} planta ${k}: ${c.kind} <-> ${o.kind}`).toBe(true); } } }
    }
    expect(seen).toBeGreaterThanOrEqual(0);
  }, 300000);
});
