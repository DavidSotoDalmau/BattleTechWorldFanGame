/* Locales de hilera (Pulido 68): cada tienda de un `shop_row` (y cada venue que sustituye a una tienda) es un "edificio-unidad" con su
   propio interior, al que se entra por su puerta. Son objetos sinteticos (no estan en world.buildings): id = <hilera>#<lado>.<indice>. */
import { shopRowLayout } from '../mallGeo.js';
import { shopSidesOf } from '../frontSides.js';
import { buildingIndex } from './plan.js';
import { SHOP_TYPES, VENUE_M } from './program.js';
import { hashStr } from '../rng.js';

export const SHOP_LABEL = { grocery: 'Fruteria', clothes: 'Tienda de ropa', tech: 'Electronica', pharmacy: 'Farmacia', bakery: 'Panaderia', flower: 'Floristeria', books: 'Libreria', hardware: 'Ferreteria' };

export function shopUnits(world) {
  if (world._units) return world._units;
  const out = [], idx = buildingIndex(world), venues = world.venues || [];
  for (const b of world.buildings) {
    if (b.archetype !== 'shop_row') continue;
    for (const side of shopSidesOf(b)) {
      const L = shopRowLayout(b, side), a = b.rotation + side * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      L.shops.forEach((sh, i) => {
        const v = venues.find((q) => q.building === b.id && q.slot && q.slot.side === side && q.slot.idx === i);
        const seed = hashStr(b.id + ':' + side + ':' + i) >>> 0, shopType = SHOP_TYPES[seed % SHOP_TYPES.length];
        const ub = { id: b.id + '#' + side + '.' + i, archetype: v ? 'venue_unit' : 'shop_unit', faction: b.faction, district: b.district, position: { x: b.position.x + sh.cx * c, y: b.position.y, z: b.position.z - sh.cx * s }, rotation: a,
          dimensions: { width: +(sh.w - .06).toFixed(2), depth: +L.d.toFixed(2), height: L.fh }, door: { side: 0, drop: 0 }, seed,
          name: v ? v.name : SHOP_LABEL[shopType], venueType: v ? v.type : undefined, unit: { parent: b.id, side, idx: i, shopType, M: v ? (VENUE_M[v.type] || 'bar') : 'shop_' + shopType } };
        out.push(ub); idx.set(ub.id, ub);
      });
    }
  }
  Object.defineProperty(world, '_units', { value: out, enumerable: false, writable: true });
  return out;
}
