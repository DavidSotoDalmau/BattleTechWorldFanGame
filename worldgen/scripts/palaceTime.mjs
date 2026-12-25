import { generateWorld } from '../src/world.js';
const seeds = (process.argv[2] || '11,12,14').split(',').map(Number); const faction = process.argv[3] || 'liao'; let tot = 0;
for (const s of seeds) { const t = performance.now(); const w = generateWorld(s, faction, { airfield: false }); const ms = performance.now() - t; tot += ms; const L = w.landmarks.find((l) => l.archetype === 'imperial_palace');
  console.log(s, Math.round(ms) + 'ms', L ? [L.x | 0, L.z | 0, L.along, +L.radius, (L.rot ?? NaN).toFixed(2)].join(' ') : 'NO PALACE', 'bld', w.buildings.length); }
console.log('total', Math.round(tot));
