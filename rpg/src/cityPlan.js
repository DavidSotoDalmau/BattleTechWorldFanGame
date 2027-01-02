/* RPG · plan de TODA la ciudad (modulo PURO): niveles por distrito, puestos de guardia, terminales y armeros. Determinista por semilla.
   El peligro depende del tipo de distrito (residencial < comercial < industrial < gobierno < militar) y crece con la distancia al punto de partida. */
export const ZONE = {
  residential_low: { name: 'Barrio residencial', base: 1, dens: .35, kinds: ['thug', 'thug', 'gunner'] },
  residential_high: { name: 'Residencial alto', base: 2, dens: .5, kinds: ['thug', 'gunner', 'gunner'] },
  commercial: { name: 'Distrito comercial', base: 2, dens: .8, kinds: ['thug', 'gunner', 'gunner'], shops: 2, terms: ['banco'] },
  cultural: { name: 'Distrito cultural', base: 2, dens: .4, kinds: ['thug', 'gunner'], terms: ['correo'] },
  historical: { name: 'Casco histórico', base: 3, dens: .35, kinds: ['thug', 'gunner', 'gunner'], terms: ['correo'] },
  industrial: { name: 'Zona industrial', base: 4, dens: 1.1, kinds: ['gunner', 'thug', 'trooper'], terms: ['puerta', 'seguridad'] },
  spaceport: { name: 'Espaciopuerto', base: 5, dens: 1.1, kinds: ['gunner', 'trooper', 'trooper'], shops: 1, terms: ['seguridad', 'banco'] },
  government: { name: 'Distrito gubernamental', base: 6, dens: 1.3, kinds: ['trooper', 'gunner', 'trooper'], terms: ['seguridad', 'correo', 'banco'] },
  military: { name: 'Zona militar', base: 8, dens: 2, kinds: ['trooper', 'trooper', 'gunner'], terms: ['seguridad', 'seguridad'] },
  park: { name: 'Parque', base: 1, dens: .1, kinds: ['thug'] },
};
const mul = (s) => () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const zoneOf = (type) => ZONE[type] || ZONE.residential_low;
/* nivel de un distrito: base del tipo + hasta +4 con la distancia al punto de partida (0 al borde opuesto = size) */
export function districtLevel(type, cx, cz, start, size) { return Math.max(1, Math.min(25, zoneOf(type).base + Math.round((Math.hypot(cx - start.x, cz - start.z) / size) * 4))); }
export function planCity(world, seed = 1) {
  const rnd = mul(seed * 7919 + 13), size = world.terrain.size, start = world.spawns.player, zones = [], posts = [], terminals = [], vendors = [];
  const bByD = new Map(); for (const b of world.buildings) { const k = world.districtAt(b.position.x, b.position.z); if (!bByD.has(k)) bByD.set(k, []); bByD.get(k).push(b); }
  const ring = (b, r0 = 7, r1 = 13) => { const a = rnd() * 6.283, r = Math.max(b.dimensions.width, b.dimensions.depth) / 2 + r0 + rnd() * (r1 - r0); return { x: b.position.x + Math.cos(a) * r, z: b.position.z + Math.sin(a) * r }; };
  for (const d of world.districts) {
    const Z = zoneOf(d.type), level = districtLevel(d.type, d.cx, d.cz, start, size), bs = (bByD.get(d.id) || []).slice(); zones.push({ id: d.id, type: d.type, name: Z.name, cx: d.cx, cz: d.cz, level, polygon: d.polygon });
    if (!bs.length) continue;
    const n = Math.max(d.type === 'park' ? 0 : 1, Math.round((d.area / 14000) * Z.dens));
    for (let i = 0; i < n; i++) { const anchor = bs[Math.floor(rnd() * bs.length)], group = (d.type === 'military' || d.type === 'government' || d.type === 'spaceport') && rnd() < .6 ? 2 : 1, c = ring(anchor);
      for (let g = 0; g < group; g++) { const kind = Z.kinds[Math.floor(rnd() * Z.kinds.length)]; posts.push({ id: `p${posts.length}`, x: c.x + g * 2.2, z: c.z + g * 1.4, kind, level: Math.max(1, level + Math.round((rnd() - .5) * 3)), zone: d.id, spawned: false, killed: false }); } }
    (Z.terms || []).forEach((kind) => { const anchor = bs[Math.floor(rnd() * bs.length)], c = ring(anchor, 3, 6); terminals.push({ id: `t${terminals.length}`, kind, sec: Math.max(1, Math.round(level / 1.6)), x: c.x, z: c.z, zone: d.id }); });
    for (let i = 0; i < (Z.shops || 0); i++) { const anchor = bs[Math.floor(rnd() * bs.length)], c = ring(anchor, 3, 5); vendors.push({ id: `v${vendors.length}`, x: c.x, z: c.z, zone: d.id }); }
  }
  return { zones, posts, terminals, vendors, start: { x: start.x, z: start.z } };
}
/* distrito en un punto (por la malla del mundo) y su nivel */
export const zoneAt = (plan, world, x, z) => plan.zones.find((q) => q.id === world.districtAt(x, z)) || null;
