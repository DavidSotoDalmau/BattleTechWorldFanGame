/* Lados con calle y lados con tiendas de un edificio.
   CONVENCION de `b.frontSides` (lo calcula buildings.js): lados de la huella que dan a una calle, en el marco LOCAL del edificio
   (+z local = fachada principal, +x local a la derecha mirando desde fuera hacia +z):
     0 = +z (frente) · 1 = +x · 2 = -z (trasera) · 3 = -x
   Es la misma numeracion que `b.door.side` (el lado s se obtiene girando la fachada +z con rotateY(s·π/2)).
   Sin dato (`frontSides` indefinido: hitos, edificios antiguos) solo se considera el lado 0, como antes. */
export const SHOP_FAMILY = new Set(['corp_tower', 'glass_tower', 'jp_apartment', 'euro_block', 'med_block', 'modern_residential', 'cn_tower_block', 'fut_apartment']);
const ARCADE = new Set(['neoclassical', 'arcade_row']); /* con soportales: tiendas solo si estan en el distrito comercial */

/* lados (0..3, ordenados, sin repetidos) donde el edificio dibuja locales comerciales; [] si su arquetipo no los lleva */
export function shopSidesOf(b) {
  const a = b.archetype, own = a === 'shop_row' || a === 'shopping_mall';
  if (!own && !SHOP_FAMILY.has(a) && !(ARCADE.has(a) && b.district === 'commercial')) return [];
  let s = Array.isArray(b.frontSides) ? b.frontSides.filter((q) => q === 0 || q === 1 || q === 2 || q === 3) : [0];
  s = [...new Set(s)].sort(); if (own && !s.includes(0)) { s.push(0); s.sort(); }
  return s;
}
