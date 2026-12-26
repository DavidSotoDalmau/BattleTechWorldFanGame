import { PAD_CLASS } from "./padLayout.js";
/* Pulido 57 · tamano de la ciudad: 'small' (pueblo, 900 m) | 'medium' (1300 m) | 'large' (1800 m, la ciudad de siempre) | 'metropolis' (2400 m).
   Regla dura: con 'large' (por defecto) NADA cambia: `sizeFaction` devuelve la propia faccion y `sizeParams.large` esta vacio.
   Los demas tamanos solo ajustan parametros (nº de distritos, anchos de calle, altura maxima, centros comerciales, parques, locales,
   aerodromos, puerto) y la lista de hitos de la faccion: solo large y metropolis tienen palacio principal; small y medium reciben un
   hito emblematico MENOR con otro arquetipo (ver EMBLEMA_MENOR). Modelo puro, sin THREE. */

export const CITY_SIZES = {
  small: { id: 'small', label: 'Pequeña', size: 900 },
  medium: { id: 'medium', label: 'Mediana', size: 1300 },
  large: { id: 'large', label: 'Grande', size: 1800 },
  metropolis: { id: 'metropolis', label: 'Metrópolis', size: 2400 },
};
export const SIZE_IDS = Object.keys(CITY_SIZES);
export const DEFAULT_SIZE = 'large';

/* Arquetipos de "palacio principal" por faccion (solo existen en large y metropolis) */
export const PALACE_ARCHETYPES = {
  liao: ['imperial_palace'],
  kurita: ['jp_palace_compound'],
  davion: ['norman_castle', 'gothic_cathedral'],
  steiner: ['baroque_palace'],
  marik: ['parliament_hall', 'renaissance_palace'],
};
export const hasMainPalace = (sizeId) => sizeId === 'large' || sizeId === 'metropolis';

/* Normaliza el valor pedido (config.citySize / ?tam=). En movil metropolis se queda en large (radio de 480 m). */
export function resolveCitySize(v, mobile = false) {
  let id = typeof v === 'string' && CITY_SIZES[v] ? v : DEFAULT_SIZE;
  if (mobile && id === 'metropolis') id = 'large';
  return CITY_SIZES[id];
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* Parametros por tamano (large: vacio = comportamiento de siempre) */
export function sizeParams(id) {
  switch (id) {
    case 'small': return {
      id, districts: { K: 10, minD: 95 }, widthCap: 13.5, build: { hcap: 30, mallCap: 0 }, roads: { widthCap: 13.5 }, airfield: false, port: false,
      parks: (nB) => ({ max: 4, count: clamp(Math.round(nB / 200), 2, 4) }), venues: { max: 14 }, subzoneK: .5,
    };
    case 'medium': return {
      id, districts: { K: 15, minD: 125 }, widthCap: 20, build: { hcap: 85, mallCap: 1 }, roads: { widthCap: 20 }, airfield: false, port: true,
      parks: (nB) => ({ max: 8, count: clamp(Math.round(2 + nB / 150), 4, 8) }), venues: { max: 45 }, subzoneK: .72,
    };
    case 'metropolis': return {
      id, districts: { K: 38, minD: 150 }, build: {}, roads: {}, airfield: true, port: true,
      parks: (nB) => ({ max: 15, count: clamp(Math.round((3 + nB / 110) * 1.25), 6, 15) }), venues: { rate: 1.25 }, subzoneK: 1.4,
    };
    default: return { id: 'large', districts: {}, build: {}, roads: {}, airfield: true, port: true, parks: null, venues: null, subzoneK: 1 };
  }
}

/* ---- variantes de faccion: lista de hitos, identidad y pesos por tamano ---- */
const pick = (F, ids) => F.landmarks.filter((L) => ids.includes(L.id));
const padFor = (sizeId, L = {}) => { const c = PAD_CLASS[sizeId]; return { ...L, id: 'dropport', archetype: 'landing_pad', site: 'military_edge', radius: c.radius, w: c.w, d: c.d, ring: c.ring, shipClass: c.ship, flatten: 1 }; };
const smallPad = padFor('small'); /* pueblo: un circulo grande + uno pequeno (padLayout) */

/* Hito emblematico MENOR por faccion y tamano (documentado en README 'Pulido 57') */
export const EMBLEMA_MENOR = {
  kurita: { small: 'shrine_compound (gran santuario en el nucleo)', medium: 'shrine_compound en el nucleo + jp_castle en la colina' },
  steiner: { small: 'neoclassical (ayuntamiento)', medium: 'neoclassical (ayuntamiento) + mountain_fortress' },
  davion: { small: 'neoclassical (ayuntamiento) + civic_plaza + mountain_fortress (fortin)', medium: 'gothic (iglesia mayor) + neoclassical (ayuntamiento) + civic_plaza + mountain_fortress' },
  liao: { small: 'imperial_hall (sala menor) + ceremonial_square', medium: 'imperial_hall + ceremonial_square + avenida corta con 1 pailou' },
  marik: { small: 'domed_hall (ayuntamiento con cupula) + civic_plaza', medium: 'domed_hall + civic_plaza + commercial_exchange' },
};

const VARIANTS = {
  kurita: {
    small: (F) => ({ landmarks: [smallPad, { id: 'shrine_main', archetype: 'shrine_compound', site: 'core', radius: 30, flatten: 1 }, ...pick(F, ['temple_complex', 'torii'])], identity: { torii: 2, terraces: true } }),
    medium: (F) => ({ landmarks: [...pick(F, ['dropport']), { id: 'shrine_main', archetype: 'shrine_compound', site: 'core', radius: 30, flatten: 1 }, ...pick(F, ['castle', 'temple_complex', 'torii', 'shrine_cultural', 'shrine_historic', 'academy'])], identity: { torii: 4, terraces: true } }),
    metropolis: (F) => ({ landmarks: [...F.landmarks, { id: 'civic_core2', archetype: 'temple', site: 'cultural', radius: 34, flatten: 1 }] }),
  },
  steiner: {
    small: (F) => ({ landmarks: [smallPad, { id: 'town_hall', archetype: 'neoclassical', site: 'core', radius: 22, w: 34, d: 24, h: 18, flatten: 1 }, { id: 'heavy_industry', archetype: 'heavy_industrial_complex', site: 'low_flat', radius: 36, flatten: 1 }], identity: { industrialAxes: true, smokestacks: 2 } }),
    medium: (F) => ({ landmarks: [...pick(F, ['dropport']), { id: 'town_hall', archetype: 'neoclassical', site: 'core', radius: 28, w: 44, d: 30, h: 22, flatten: 1 }, ...pick(F, ['fortress']), { id: 'heavy_industry', archetype: 'heavy_industrial_complex', site: 'low_flat', radius: 50, flatten: 1 }, { id: 'mech_factory', archetype: 'mech_factory', site: 'industrial_edge', radius: 42, flatten: 1 }], identity: { industrialAxes: true, smokestacks: 4 } }),
    metropolis: (F) => ({ landmarks: [...F.landmarks, { id: 'civic_core2', archetype: 'gothic_cathedral', site: 'historical', radius: 38, w: 38, d: 68, flatten: 1 }] }),
  },
  davion: {
    small: () => ({ landmarks: [smallPad, { id: 'grand_plaza', archetype: 'civic_plaza', site: 'axis', along: 0, radius: 30, flatten: 1, facing: 'axis' }, { id: 'town_hall', archetype: 'neoclassical', site: 'axis', along: 52, radius: 24, w: 36, d: 26, h: 20, flatten: 1, facing: 'origin' }, { id: 'fortin', archetype: 'mountain_fortress', site: 'dominant_hill', radius: 22, h: 18, flatten: 1 }], identity: { rings: [], spokes: 0 } }),
    medium: (F) => ({ landmarks: [...pick(F, ['dropport']), { id: 'grand_plaza', archetype: 'civic_plaza', site: 'axis', along: 0, radius: 34, flatten: 1, facing: 'axis' }, { id: 'church', archetype: 'gothic', site: 'axis', along: 70, radius: 26, w: 26, d: 40, h: 30, flatten: 1, facing: 'origin' }, { id: 'town_hall', archetype: 'neoclassical', site: 'near_core', radius: 26, w: 40, d: 28, h: 20, flatten: 1 }, { id: 'fortin', archetype: 'mountain_fortress', site: 'dominant_hill', radius: 26, h: 22, flatten: 1 }, ...pick(F, ['academy', 'university'])], identity: { rings: [], spokes: 0 } }),
    metropolis: (F) => ({ landmarks: [...F.landmarks, { id: 'civic_core2', archetype: 'gothic_cathedral', site: 'cultural', radius: 38, w: 38, d: 68, flatten: 1 }] }),
  },
  liao: {
    small: () => ({ landmarks: [smallPad, { id: 'ceremonial_square', archetype: 'ceremonial_square', site: 'axis', along: 0, radius: 30, w: 44, d: 40, flatten: 1, facing: 'axis' }, { id: 'hall', archetype: 'imperial_hall', site: 'axis', along: 58, radius: 24, w: 34, d: 28, h: 18, flatten: 1, facing: 'origin' }], identity: {} }),
    medium: (F) => ({ landmarks: [...pick(F, ['dropport']), { id: 'ceremonial_square', archetype: 'ceremonial_square', site: 'axis', along: 0, radius: 40, w: 56, d: 52, flatten: 1, facing: 'axis' }, { id: 'hall', archetype: 'imperial_hall', site: 'axis', along: 76, radius: 30, w: 44, d: 34, h: 22, flatten: 1, facing: 'origin' }, ...pick(F, ['gardens', 'hq'])], identity: { avenue: { width: 22, from: 70, pailou: [150], cross: 110 } } }),
    metropolis: (F) => ({ landmarks: [...F.landmarks, { id: 'civic_core2', archetype: 'imperial_hall', site: 'cultural', radius: 36, w: 46, d: 38, h: 24, flatten: 1 }] }),
  },
  marik: {
    small: () => ({ landmarks: [smallPad, { id: 'civic_plaza', archetype: 'civic_plaza', site: 'axis', along: 0, radius: 34, flatten: 1, facing: 'axis' }, { id: 'town_hall', archetype: 'domed_hall', site: 'axis', along: 54, radius: 24, w: 30, d: 28, h: 20, flatten: 1, facing: 'origin' }, { id: 'monument', archetype: 'historic_monument', site: 'historic', radius: 16, flatten: 1 }], identity: { subzones: 3, plazaArcades: true } }),
    medium: (F) => ({ landmarks: [...pick(F, ['dropport']), { id: 'civic_plaza', archetype: 'civic_plaza', site: 'axis', along: 0, radius: 40, flatten: 1, facing: 'axis' }, { id: 'town_hall', archetype: 'domed_hall', site: 'axis', along: 62, radius: 28, w: 38, d: 34, h: 26, flatten: 1, facing: 'origin' }, ...pick(F, ['exchange', 'monument'])], identity: { subzones: 5, plazaArcades: true } }),
    metropolis: (F) => ({ landmarks: [...F.landmarks, { id: 'civic_core2', archetype: 'domed_hall', site: 'cultural', radius: 34, w: 44, d: 40, h: 28, flatten: 1 }] }),
  },
};

/* Faccion adaptada al tamano. 'large' devuelve el MISMO objeto. Copia superficial: nunca se muta la faccion original. */
export function sizeFaction(F, sizeId) {
  if (sizeId === 'large' || !VARIANTS[F.id] || !VARIANTS[F.id][sizeId]) return F;
  const v = VARIANTS[F.id][sizeId](F), G = { ...F, landmarks: v.landmarks.map((L) => (L.id === 'dropport' && L.archetype === 'landing_pad' && !L.ring ? padFor(sizeId, L) : L)) };
  if (v.identity) G.identity = v.identity;
  const k = sizeParams(sizeId).subzoneK; if (F.id === 'marik' && G.identity && k !== 1) G.identity = { ...G.identity, subzoneK: k };
  /* pueblos y ciudades medianas: los edificios de gobierno corrientes tampoco usan arquetipos de palacio principal (solo large/metropolis los tienen) */
  if (sizeId === 'small' || sizeId === 'medium') { const bad = new Set(PALACE_ARCHETYPES[F.id] || []); if (F.families.government.some(([a]) => bad.has(a))) G.families = { ...F.families, government: F.families.government.map(([a, w]) => [bad.has(a) ? (F.id === 'marik' ? 'domed_hall' : 'neoclassical') : a, w]) }; }
  return G;
}
