/* Pulido 92: ninguna puerta principal da a un muro (otro edificio delante) */
import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { pickDoor, doorBlocked } from '../src/doorSide.js';
import { doorOf } from '../src/interior/plan.js';
import { archInfo } from '../src/interior/archetypes.js';

describe('lado de la puerta principal', () => {
  for (const [f, s] of [['davion', 7], ['marik', 3], ['kurita', 11]]) it(`${f}:${s} ninguna puerta queda contra un muro y doorOf == pickDoor`, () => {
    const w = generateWorld(s, f, { citySize: 'medium', airfield: false, sea: false }); let n = 0, moved = 0;
    for (const b of w.buildings) { if (archInfo(b.archetype).lay === 'none' || b.dimensions.height < 3.5) continue; const d = pickDoor(w, b); n++; if (doorBlocked(w, b, 0)) moved++;
      expect(doorBlocked(w, b, d.side), `${b.archetype} ${b.id} lado ${d.side}`).toBe(false); expect(doorOf(w, b).side).toBe(d.side); }
    expect(n).toBeGreaterThan(100); expect(moved).toBeGreaterThan(0);
  }, 120000);
});
