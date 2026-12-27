/* Pulido 76: servicios publicos: hospitales (con helipuerto en la azotea) y comisarias de policia. Planificacion pura (sin THREE).
   No modifica los edificios (ni su RNG ni worldDigest): elige edificios que ya existen y los ETIQUETA en world.services; el aspecto (cruces, rotulos, ambulancias,
   coches patrulla, helipuerto) lo anade serviceMesh.js encima. RNG propio S('services'). config.services=false = ciudad de antes. Movil: nunca. */
const HOSP_OK = new Set(['research_facility', 'research_center', 'modern_residential', 'university', 'glass_tower', 'fut_apartment', 'cn_tower_block', 'corp_tower']); /* techo plano y volumen suficiente */
const POL_OK = new Set(['neoclassical', 'bunker', 'research_center', 'jp_ministry', 'university', 'modern_residential']); /* plano 'rows' (ver interior/archetypes.js) para que el programa propio de comisaria encaje */
const NAMES = {
  hospital: { default: ['Hospital General', 'Clínica Central'], kurita: ['Hospital Imperial', 'Clínica del Dragón'], davion: ['Hospital Real', 'Clínica del León'], steiner: ['Hospital Federado', 'Clínica Steiner'], marik: ['Hospital Libre', 'Clínica del Águila'], liao: ['Hospital del Pueblo', 'Clínica de la Federación'] },
  police: { default: ['Comisaría Central', 'Jefatura de Policía'], kurita: ['Cuartel de Policía Imperial', 'Puesto de la Guardia'], davion: ['Guardia Real de la Ciudad', 'Comisaría del León'], steiner: ['Policía Federal', 'Comisaría Central'], marik: ['Policía de la Liga', 'Comisaría Libre'], liao: ['Seguridad del Pueblo', 'Comisaría Central'] },
};
/* Pulido 81: alojamiento (hotel, pension) y cuartel de guarnicion. Mismo mecanismo: etiquetan edificios que ya existen (lay 'rows'), nunca cambian
   la ciudad; se planifican DESPUES de hospital/comisaria, asi lo anterior no se mueve. price = coste de la noche en C (el cuartel es gratis). */
const HOTEL_OK = new Set(['glass_tower', 'corp_tower', 'corp_complex', 'baroque_block', 'euro_block', 'neoclassical', 'med_block', 'commercial_exchange', 'cn_tower_block', 'fut_apartment', 'modern_residential', 'jp_apartment']);
const INN_OK = new Set(['euro_block', 'med_block', 'baroque_block', 'jp_apartment', 'modern_residential', 'neoclassical', 'cn_tower_block', 'fut_apartment']);
const MIL_OK = new Set(['bunker', 'military_academy', 'military_hq']), BAR_FALLBACK = new Set(['neoclassical', 'research_center', 'euro_block', 'med_block', 'modern_residential']);
const LODGE = {
  hotel: { price: 120, names: { default: ['Gran Hotel', 'Hotel Central', 'Hotel Plaza'], kurita: ['Ryokan Imperial', 'Hotel Sakura', 'Gran Hotel del Dragón'], davion: ['Hotel Real del León', 'Gran Hotel Avalon', 'Hotel del Grifo'], steiner: ['Hotel Federal', 'Gran Hotel Tharkad', 'Hotel Steiner Plaza'], marik: ['Hotel Libre', 'Gran Hotel del Águila', 'Hotel Atenas'], liao: ['Hotel Celestial', 'Gran Hotel del Loto', 'Hotel Sian'] } },
  inn: { price: 35, names: { default: ['Pensión Los Olivos', 'Posada del Viajero', 'Hostal Central', 'Pensión La Esquina'], kurita: ['Minshuku Fuji', 'Posada del Crisantemo', 'Pensión Sumire', 'Minshuku Kaze'], davion: ['Posada del Grifo', 'Hostal del León', 'Pensión Avalon', 'Posada del Roble'], steiner: ['Gasthaus zum Löwen', 'Pensión Alpina', 'Posada del Valle', 'Gasthof Tharkad'], marik: ['Hostal Libre', 'Posada del Águila', 'Pensión del Puerto', 'Hostal Atenas'], liao: ['Posada del Jade', 'Pensión del Loto', 'Hostal Dorado', 'Posada del Dragón Rojo'] } },
  barracks: { price: 0, names: { default: ['Cuartel de la Guarnición', 'Acuartelamiento Central'], kurita: ['Cuartel del Regimiento Imperial', 'Cuartel de la Guardia del Dragón'], davion: ['Cuartel de la Guardia Real', 'Cuartel de los Lanceros'], steiner: ['Cuartel de la Guardia Federal', 'Cuartel de Tharkad'], marik: ['Cuartel de la Milicia Libre', 'Cuartel de la Liga'], liao: ['Cuartel del Ejército del Pueblo', 'Cuartel de la Guardia Celestial'] } },
};
export const LODGING = ['hotel', 'inn', 'barracks'];
const COUNTS = { small: { hotel: 1, inn: 1, barracks: 1 }, medium: { hotel: 1, inn: 2, barracks: 1 }, large: { hotel: 2, inn: 3, barracks: 1 }, metropolis: { hotel: 3, inn: 4, barracks: 2 } };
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
  const lodging = (kind, ok, o) => {
    const n = (COUNTS[world.citySize] || COUNTS.large)[kind], mil = (b) => MIL_OK.has(b.archetype);
    const c = world.buildings.filter((b) => ok.has(b.archetype) && !b.landmark && !b.unit && b.frontEdge && !taken.has(b.id) && area(b) >= o.area && b.dimensions.height >= o.h0 && b.dimensions.height <= o.h1 && Math.min(b.dimensions.width, b.dimensions.depth) >= o.side);
    const score = (b) => Math.abs(Math.hypot(b.position.x - core.x, b.position.z - core.z) - o.at) + (kind === 'barracks' && !mil(b) ? 400 : 0) + (kind === 'inn' ? Math.max(0, b.dimensions.height - 18) * 8 : 0) + rng.next() * 40;
    const sc = new Map(c.map((b) => [b, score(b)])); c.sort((a, b) => sc.get(a) - sc.get(b)); const chosen = [];
    for (const b of c) { if (chosen.length >= n) break; if (chosen.every((q) => Math.hypot(q.position.x - b.position.x, q.position.z - b.position.z) > o.gap) && out.every((q) => { const e = world.buildings.find((x) => x.id === q.buildingId); return !e || Math.hypot(e.position.x - b.position.x, e.position.z - b.position.z) > 50; })) chosen.push(b); }
    chosen.forEach((b, i) => { taken.add(b.id); const names = LODGE[kind].names[world.faction] || LODGE[kind].names.default; out.push({ kind, buildingId: b.id, name: names[i % names.length], archetype: b.archetype, price: LODGE[kind].price, helipad: false }); });
  };
  lodging('hotel', HOTEL_OK, { area: 350, h0: 10, h1: 70, side: 12, at: 170, gap: 160 });
  lodging('inn', INN_OK, { area: 110, h0: 6, h1: 40, side: 8, at: 250, gap: 120 });
  lodging('barracks', new Set([...MIL_OK, ...BAR_FALLBACK]), { area: 120, h0: 5, h1: 30, side: 8, at: 380, gap: 200 });
  return { services: out, stats: { hospitals: out.filter((s) => s.kind === 'hospital').length, police: out.filter((s) => s.kind === 'police').length, hotels: out.filter((s) => s.kind === 'hotel').length, inns: out.filter((s) => s.kind === 'inn').length, barracks: out.filter((s) => s.kind === 'barracks').length } };
}
