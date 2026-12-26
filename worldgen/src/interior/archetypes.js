/* Registro arquetipo -> plantilla de interior (Pulido 64). Módulo PURO.
   fam  : familia (vivienda, comercio, ocio, oficina, industria, religioso, palacio, militar, infraestructura, granja, ninguna)
   lay  : algoritmo de distribución (layout.js): house | tatami | rows | shop | mall | hall | nave | court | tower | single | none
   prog : programa de estancias/mobiliario (program.js)
   fh   : altura de planta (m); body: fracción de la altura exterior que es cuerpo habitable (el resto es cubierta); inset: escala de huella
   floors: nº de plantas fijo (si no, sale de la altura); no hay interior si lay === 'none' (estructuras abiertas: se documenta el motivo). */
const A = (fam, lay, prog, o = {}) => ({ fam, lay, prog, ...o });

export const FAMILIES = ['vivienda', 'apartamentos', 'comercio', 'ocio', 'oficina', 'industria', 'religioso', 'palacio', 'militar', 'infraestructura', 'granja', 'ninguna', 'generico'];

export const ARCH = {
  /* --- vivienda --- */
  jp_house: A('vivienda', 'tatami', 'jp_house', { fh: 2.6, body: .55, inset: .82, floors: 1 }),
  tudor_house: A('vivienda', 'house', 'house', { fh: 2.6, body: .8 }), georgian_house: A('vivienda', 'house', 'house', { fh: 2.7, body: .8 }),
  euro_historic: A('vivienda', 'house', 'townhouse', { fh: 2.9, body: .85 }), alpine_chalet: A('vivienda', 'house', 'house', { fh: 2.6, body: .75 }),
  med_house: A('vivienda', 'house', 'house', { fh: 2.6, body: .8 }), terrace_house: A('vivienda', 'house', 'house', { fh: 2.6, body: .8 }),
  renaissance: A('vivienda', 'house', 'townhouse', { fh: 3.2, body: .85 }), farmhouse: A('vivienda', 'house', 'farmhouse', { fh: 2.6, body: .8, floors: 1 }),
  cn_courtyard: A('vivienda', 'court', 'siheyuan', { fh: 3.4, body: .8, floors: 1 }),
  /* --- apartamentos / bloques --- */
  fut_apartment: A('apartamentos', 'rows', 'flats', { fh: 3.2 }), jp_apartment: A('apartamentos', 'rows', 'flats', { fh: 3.0 }),
  modern_residential: A('apartamentos', 'rows', 'flats', { fh: 3.0 }), med_block: A('apartamentos', 'rows', 'flats', { fh: 3.0 }),
  euro_block: A('apartamentos', 'rows', 'flats', { fh: 3.2 }), cn_tower_block: A('apartamentos', 'rows', 'flats', { fh: 3.0 }),
  baroque_block: A('apartamentos', 'rows', 'flats_shops', { fh: 3.4 }), arcade_row: A('comercio', 'shop', 'shop_flats', { fh: 3.4 }),
  /* --- comercio --- */
  shop_row: A('comercio', 'shop', 'shop_flats', { fh: 3.3 }), shopping_mall: A('comercio', 'mall', 'mall', { fh: 4.2 }),
  commercial_exchange: A('comercio', 'rows', 'exchange', { fh: 4.0 }),
  /* --- ocio --- */
  venue: A('ocio', 'shop', 'venue', { fh: 3.4 }), shop_unit: A('comercio', 'shop', 'shop_unit', { fh: 4.4, floors: 1 }), venue_unit: A('ocio', 'shop', 'venue_unit', { fh: 4.4, floors: 1 }),
  /* --- oficinas / administración --- */
  corp_tower: A('oficina', 'rows', 'office', { fh: 3.6, lobby: true }), glass_tower: A('oficina', 'rows', 'office', { fh: 3.6, lobby: true }),
  corp_complex: A('oficina', 'rows', 'office', { fh: 3.6, lobby: true }), cn_admin_mega: A('oficina', 'rows', 'ministry', { fh: 3.8, lobby: true }),
  jp_ministry: A('oficina', 'rows', 'ministry', { fh: 3.6, lobby: true }), university: A('oficina', 'rows', 'university', { fh: 3.8, lobby: true }),
  research_facility: A('oficina', 'rows', 'lab', { fh: 3.6 }), research_center: A('oficina', 'rows', 'lab', { fh: 3.6, lobby: true }),
  neoclassical: A('oficina', 'rows', 'civic', { fh: 4.0, lobby: true }),
  /* --- industria / almacén / hangar --- */
  factory: A('industria', 'hall', 'factory', { fh: 8 }), warehouse: A('industria', 'hall', 'warehouse', { fh: 8 }), hangar: A('industria', 'hall', 'hangar', { fh: 12 }),
  mech_factory: A('industria', 'hall', 'mechbay', { fh: 14 }), heavy_industrial_complex: A('industria', 'hall', 'factory', { fh: 10 }), port_crane_shed: A('industria', 'hall', 'warehouse', { fh: 8 }),
  /* --- religioso / cultural --- */
  temple: A('religioso', 'nave', 'temple', { fh: 6, floors: 1 }), pagoda: A('religioso', 'tower', 'pagoda', { fh: 3.6, inset: .84 }), cn_pagoda: A('religioso', 'tower', 'pagoda', { fh: 3.6, inset: .84 }),
  gothic: A('religioso', 'nave', 'church', { fh: 10, floors: 1 }), gothic_cathedral: A('religioso', 'nave', 'cathedral', { fh: 18, floors: 1 }),
  shrine_compound: A('religioso', 'court', 'shrine', { fh: 5, floors: 1 }), imperial_hall: A('religioso', 'nave', 'imperial_hall', { fh: 9, floors: 1 }),
  domed_hall: A('religioso', 'nave', 'domed_hall', { fh: 12, floors: 1 }), parliament_hall: A('palacio', 'nave', 'parliament', { fh: 11, floors: 1 }),
  /* --- palacios y fortalezas --- */
  imperial_palace: A('palacio', 'court', 'imperial_palace', { fh: 8, floors: 1 }), jp_palace_compound: A('palacio', 'court', 'jp_palace', { fh: 6, floors: 1 }),
  norman_castle: A('palacio', 'court', 'castle', { fh: 7, floors: 1 }), jp_castle: A('palacio', 'tower', 'jp_keep', { fh: 4.2, inset: .8 }),
  mountain_fortress: A('palacio', 'court', 'fortress', { fh: 7, floors: 1 }), baroque_palace: A('palacio', 'rows', 'palace', { fh: 5, lobby: true }),
  palace: A('palacio', 'rows', 'palace', { fh: 5, lobby: true }), renaissance_palace: A('palacio', 'rows', 'palace', { fh: 5, lobby: true }),
  government_palace: A('palacio', 'rows', 'palace', { fh: 5, lobby: true }), cn_gate: A('palacio', 'tower', 'gatehouse', { fh: 4, inset: .9 }), city_gate: A('palacio', 'tower', 'gatehouse', { fh: 4.5, inset: .9 }),
  /* --- militar --- */
  bunker: A('militar', 'rows', 'bunker', { fh: 3.2 }), military_academy: A('militar', 'rows', 'barracks', { fh: 3.6, lobby: true }), military_hq: A('militar', 'rows', 'hq', { fh: 3.6, lobby: true }),
  /* --- infraestructura --- */
  terminal: A('infraestructura', 'mall', 'terminal', { fh: 5 }), terminal_main: A('infraestructura', 'mall', 'terminal', { fh: 5 }), terminal_wing: A('infraestructura', 'mall', 'terminal', { fh: 5 }),
  tower: A('infraestructura', 'tower', 'control_tower', { fh: 3.4, inset: .9 }),
  /* --- granja --- */
  barn: A('granja', 'hall', 'barn', { fh: 6 }), stable: A('granja', 'hall', 'stable', { fh: 3.6 }), shed: A('granja', 'single', 'shed', { fh: 2.6 }), coop: A('granja', 'single', 'coop', { fh: 1.8 }),
  silo: A('granja', 'single', 'silo', { fh: 9 }), windmill: A('granja', 'single', 'mill', { fh: 4 }),
  /* --- sin interior (estructuras abiertas o planas) --- */
  torii: A('ninguna', 'none', null, { reason: 'portal abierto' }), pailou: A('ninguna', 'none', null, { reason: 'arco ceremonial abierto' }), terrace_wall: A('ninguna', 'none', null, { reason: 'muro de contención' }),
  smokestack: A('ninguna', 'none', null, { reason: 'chimenea maciza' }), rail_siding: A('ninguna', 'none', null, { reason: 'vía férrea' }), landing_pad: A('ninguna', 'none', null, { reason: 'plataforma de aterrizaje al aire libre' }),
  jp_plaza: A('ninguna', 'none', null, { reason: 'plaza' }), civic_plaza: A('ninguna', 'none', null, { reason: 'plaza' }), ceremonial_square: A('ninguna', 'none', null, { reason: 'plaza' }),
  garden: A('ninguna', 'none', null, { reason: 'jardín' }), historic_monument: A('ninguna', 'none', null, { reason: 'monumento macizo' }),
};
/* arquetipo desconocido (nuevos): plantilla genérica de oficina baja */
export const FALLBACK = A('generico', 'rows', 'civic', { fh: 3.4 });
export const archInfo = (a) => ARCH[a] || FALLBACK;
export const isEnterable = (a) => archInfo(a).lay !== 'none';
