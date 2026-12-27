/* Pulido 76: servicios publicos: hospitales (con helipuerto en la azotea) y comisarias de policia. Planificacion pura (sin THREE).
   No modifica los edificios (ni su RNG ni worldDigest): elige edificios que ya existen y los ETIQUETA en world.services; el aspecto (cruces, rotulos, ambulancias,
   coches patrulla, helipuerto) lo anade serviceMesh.js encima. RNG propio S('services'). config.services=false = ciudad de antes. Movil: nunca. */
const HOSP_OK = new Set(['research_facility', 'research_center', 'modern_residential', 'university', 'glass_tower', 'fut_apartment', 'cn_tower_block', 'corp_tower']); /* techo plano y volumen suficiente */
const POL_OK = new Set(['neoclassical', 'bunker', 'research_center', 'jp_ministry', 'university', 'modern_residential']); /* plano 'rows' (ver interior/archetypes.js) para que el programa propio de comisaria encaje */
const NAMES = {
  hospital: { default: ['Hospital General', 'Clínica Central'], kurita: ['Hospital Imperial', 'Clínica del Dragón'], davion: ['Hospital Real', 'Clínica del León'], steiner: ['Hospital Federado', 'Clínica Steiner'], marik: ['Hospital Libre', 'Clínica del Águila'], liao: ['Hospital del Pueblo', 'Clínica de la Federación'] },
  police: { default: ['Comisaría Central', 'Jefatura de Policía'], kurita: ['Cuartel de Policía Imperial', 'Puesto de la Guardia'], davion: ['Guardia Real de la Ciudad', 'Comisaría del León'], steiner: ['Policía Federal', 'Comisaría Central'], marik: ['Policía de la Liga', 'Comisaría Libre'], liao: ['Seguridad del Pueblo', 'Comisaría Central'] },
};
const area = (b) => b.dimensions.width * b.dimensions.depth;
export function planServices(world, rng, opts = {}) {
  const core = world.coreXZ || world.core || { x: 0, z: 0 }, n = (world.citySize === 'small' || world.citySize === 'medium') ? 1 : 2, taken = new Set(), out = [];
  const wanted = (kind, ok, minArea, minH) => {
    const c = world.buildings.filter((b) => ok.has(b.archetype) && !b.landmark && !b.unit && b.frontEdge && !taken.has(b.id) && area(b) >= minArea && b.dimensions.height >= minH && b.dimensions.height <= (kind === 'hospital' ? 90 : 26) && Math.min(b.dimensions.width, b.dimensions.depth) >= (kind === 'hospital' ? 19 : 9));
    const score = (b) => Math.abs(Math.hypot(b.position.x - core.x, b.position.z - core.z) - 320) + rng.next() * 40; /* ni en el mismo centro ni en el borde */
    c.sort((a, b) => score(a) - score(b)); const chosen = [];
    for (const b of c) { if (chosen.length >= n) break; if (chosen.every((q) => Math.hypot(q.position.x - b.position.x, q.position.z - b.position.z) > 260) && out.every((q) => { const o = world.buildings.find((x) => x.id === q.buildingId); return !o || Math.hypot(o.position.x - b.position.x, o.position.z - b.position.z) > 70; })) chosen.push(b); }
    chosen.forEach((b, i) => { taken.add(b.id); const names = NAMES[kind][world.faction] || NAMES[kind].default; out.push({ kind, buildingId: b.id, name: names[i % names.length], archetype: b.archetype, helipad: kind === 'hospital' }); });
  };
  wanted('hospital', HOSP_OK, 600, 12); wanted('police', POL_OK, 130, 7);
  return { services: out, stats: { hospitals: out.filter((s) => s.kind === 'hospital').length, police: out.filter((s) => s.kind === 'police').length } };
}
