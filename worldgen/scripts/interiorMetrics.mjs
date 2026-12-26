/* Pulido 64: arnes Node del motor de interiores. Uso: node scripts/interiorMetrics.mjs [semilla=7] [faccion|all] [--json]
   Tabla por arquetipo: familia, plantas, habitaciones, muebles, ocupantes, candados, tiempo de plan (ms), tris y llamadas de la planta 0 (+ contigua), problemas del validador. */
import { generateWorld } from '../src/world.js';
import { FACTIONS } from '../src/factions.js';
import { planInterior } from '../src/interior/decorate.js';
import { validatePlan } from '../src/interior/validate.js';
import { buildStorey, makeMaterials } from '../src/interior/mesh.js';

const seed = +process.argv[2] || 7, which = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : 'all', json = process.argv.includes('--json');
const facs = which === 'all' ? Object.keys(FACTIONS) : [which], mats = makeMaterials(), rows = [], fam = {};
for (const fac of facs) {
  const w = generateWorld(seed, fac, { airfield: false }), seen = new Set();
  for (const b of w.buildings) {
    if (seen.has(b.archetype)) continue; seen.add(b.archetype);
    const t0 = performance.now(), p = planInterior(w, b); if (!p.enterable) { rows.push({ fac, arch: b.archetype, fam: p.fam, none: p.reason }); continue; }
    const nf = Math.min(p.nFloors, 6), fl = p.floors().slice(0, nf), ms = performance.now() - t0, t1 = performance.now();
    const ss = [0, Math.min(1, p.nFloors - 1)].filter((v, i, a) => a.indexOf(v) === i).map((k) => buildStorey(p, k, mats)); const tm = performance.now() - t1;
    const r = { fac, arch: b.archetype, fam: p.fam, floors: p.nFloors, rooms: fl.reduce((a, f) => a + f.rooms.length, 0), furn: fl.reduce((a, f) => a + f.furniture.length, 0), occ: fl.reduce((a, f) => a + f.occupants.length, 0), locks: (p.locks || []).length, planMs: +ms.toFixed(0), meshMs: +tm.toFixed(0), tris: ss.reduce((a, s) => a + s.tris, 0) | 0, draws: ss.reduce((a, s) => a + s.draws, 0), problems: validatePlan(p, nf).length };
    ss.forEach((s) => s.dispose()); rows.push(r); (fam[r.fam] ||= []).push(r);
  }
}
if (json) console.log(JSON.stringify({ seed, rows }, null, 1));
else {
  const pad = (v, n) => String(v).padEnd(n), num = (v, n) => String(v).padStart(n);
  console.log(`seed ${seed}`); console.log(pad('faccion', 8), pad('arquetipo', 22), pad('familia', 15), num('pl', 3), num('hab', 4), num('mueb', 5), num('ocup', 4), num('llav', 4), num('planMs', 7), num('meshMs', 7), num('tris', 7), num('draw', 5), num('prob', 5));
  for (const r of rows) console.log(r.none ? `${pad(r.fac, 8)} ${pad(r.arch, 22)} ${pad(r.fam, 15)}  (sin interior: ${r.none})` : `${pad(r.fac, 8)} ${pad(r.arch, 22)} ${pad(r.fam, 15)} ${num(r.floors, 3)} ${num(r.rooms, 4)} ${num(r.furn, 5)} ${num(r.occ, 4)} ${num(r.locks, 4)} ${num(r.planMs, 7)} ${num(r.meshMs, 7)} ${num(r.tris, 7)} ${num(r.draws, 5)} ${num(r.problems, 5)}`);
  console.log('\nPor familia (media): planMs / tris / mueb');
  for (const [f, L] of Object.entries(fam)) { const a = (k) => (L.reduce((s, r) => s + r[k], 0) / L.length).toFixed(0); console.log(pad(f, 16), num(L.length, 3), 'arq', num(a('planMs'), 6), num(a('tris'), 7), num(a('furn'), 5)); }
  const all = rows.filter((r) => !r.none); console.log(`\nmax planMs ${Math.max(...all.map((r) => r.planMs))}  max tris ${Math.max(...all.map((r) => r.tris))}  max draws ${Math.max(...all.map((r) => r.draws))}  problemas ${all.reduce((a, r) => a + r.problems, 0)}`);
}
