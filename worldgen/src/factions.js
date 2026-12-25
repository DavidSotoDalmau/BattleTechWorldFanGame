/* Perfiles de facción: terreno, planificación, arquitectura, paleta, hitos. */
const T = ['historical', 'residential_low', 'residential_high', 'commercial', 'government', 'industrial', 'military', 'cultural', 'park', 'spaceport'];
export const DISTRICT_TYPES = T;
/* Pulido 40: lado de conduccion por faccion ('right' | 'left'). world.drive lo copia; world.driveSide = +1 derecha / -1 izquierda. */
export const driveSideOf = (F) => (F && F.drive === 'left' ? -1 : 1);

export const FACTIONS = {
  kurita: {
    id: 'kurita', drive: 'left', name: 'Draconis Combine', style: 'mixed-neon',
    terrain: { amp: 85, scale: 1 / 520, ridged: .55, terrace: .55, terraceStep: 7, river: true, sea: false, snow: false, coreFlat: 90, bowl: 0, coreBlend: true },
    roads: { pattern: 'contour', gridAngleJitter: .25, spacing: { historical: 34, residential_low: 46, residential_high: 52, commercial: 62, government: 58, industrial: 100, military: 120, cultural: 56, park: 0, spaceport: 130 } },
    weights: { historical: 14, residential_low: 20, residential_high: 14, commercial: 12, government: 4, industrial: 12, military: 8, cultural: 10, park: 8, spaceport: 3 },
    families: {
      historical: [['jp_house', 8], ['pagoda', 1], ['temple', 1]], residential_low: [['jp_house', 8], ['jp_apartment', 2]], residential_high: [['fut_apartment', 6], ['jp_apartment', 3]],
      commercial: [['corp_tower', 5], ['fut_apartment', 3], ['shopping_mall', 3], ['shop_row', 9]], government: [['jp_ministry', 3], ['corp_tower', 6], ['jp_apartment', 2]], industrial: [['factory', 5], ['warehouse', 5]],
      military: [['bunker', 5], ['hangar', 3]], cultural: [['temple', 4], ['pagoda', 2], ['jp_house', 3]], park: [], spaceport: [['terminal', 3], ['hangar', 4], ['warehouse', 2]],
    },
    palette: { wall: ['#2d221b', '#4a3a2c', '#6e6a62', '#d9cfba'], roof: ['#1c1c22', '#2a2630', '#3a2b2b'], accent: '#b3262a', banner: ['#a3141c', '#111114'] },
    landmarks: [
      { id: 'dropport', archetype: 'landing_pad', site: 'military_edge', radius: 180, w: 280, d: 180, flatten: 1 },
      { id: 'imperial_compound', archetype: 'jp_palace_compound', site: 'axis', along: 0, radius: 52, w: 72, d: 72, flatten: 1, solid: true, facing: 'axis' }, /* Pulido 46: palacio imperial en el nucleo */
      { id: 'torii_plaza', archetype: 'jp_plaza', site: 'axis', along: 236, radius: 24, w: 34, d: 34, flatten: 1, blend: 70, solid: true, facing: 'origin' },
      { id: 'castle', archetype: 'jp_castle', site: 'dominant_hill', radius: 34, flatten: 1 },
      { id: 'temple_complex', archetype: 'temple', site: 'hill_near_core', radius: 30, flatten: 1 },
      { id: 'torii', archetype: 'torii', site: 'main_road', radius: 6, flatten: 0, repeat: 3 },
      { id: 'shrine_cultural', archetype: 'shrine_compound', site: 'cultural', radius: 30, flatten: 1 }, /* Pulido 39: recintos ceremoniales amurallados */
      { id: 'shrine_historic', archetype: 'shrine_compound', site: 'historical', radius: 30, flatten: 1 },
      { id: 'academy', archetype: 'military_academy', site: 'military_edge', radius: 40, flatten: 1 },
    ],
    identity: { torii: 6, terraces: true, megaCity: true, imperial: { width: 22, from: 56, to: 236 } },
    vegetation: { kind: 'cherry', density: .5, mix: [['cherry', .5], ['conifer', .25], ['maple', .25]] }, banners: 'red-black',
  },
  steiner: {
    id: 'steiner', drive: 'right', name: 'Lyran Commonwealth', style: 'realistic-cold',
    terrain: { amp: 110, scale: 1 / 700, ridged: .6, terrace: .05, terraceStep: 10, river: true, sea: false, snow: true, coreFlat: 100, bowl: 1 },
    roads: { pattern: 'grid', gridAngleJitter: .1, spacing: { historical: 38, residential_low: 52, residential_high: 56, commercial: 62, government: 80, industrial: 110, military: 130, cultural: 60, park: 0, spaceport: 140 } },
    weights: { historical: 14, residential_low: 14, residential_high: 10, commercial: 10, government: 5, industrial: 22, military: 10, cultural: 5, park: 7, spaceport: 3 },
    families: {
      historical: [['baroque_block', 6], ['euro_historic', 4], ['gothic', 2]], residential_low: [['euro_historic', 4], ['alpine_chalet', 3], ['baroque_block', 3]], residential_high: [['euro_block', 6], ['fut_apartment', 2]],
      commercial: [['glass_tower', 6], ['euro_block', 2], ['corp_complex', 3], ['baroque_block', 2], ['shopping_mall', 3], ['shop_row', 8]], government: [['baroque_palace', 4], ['gothic', 2], ['neoclassical', 2], ['corp_complex', 2]], industrial: [['factory', 6], ['warehouse', 4], ['mech_factory', 1], ['corp_complex', 1]],
      military: [['bunker', 4], ['hangar', 3], ['mech_factory', 1]], cultural: [['gothic', 4], ['baroque_block', 3], ['euro_historic', 2]], park: [], spaceport: [['terminal', 3], ['hangar', 3], ['warehouse', 2]],
    },
    palette: { wall: ['#7c7f86', '#a8a79f', '#5d6168', '#c9c6bd'], roof: ['#3b4047', '#4d3b34', '#2d3036'], accent: '#2f5fa8', banner: ['#2f5fa8', '#e8ecf2'] },
    landmarks: [
      { id: 'dropport', archetype: 'landing_pad', site: 'military_edge', radius: 180, w: 280, d: 180, flatten: 1 },
      { id: 'fortress', archetype: 'mountain_fortress', site: 'dominant_hill', radius: 42, flatten: 1 },
      { id: 'palace', archetype: 'baroque_palace', site: 'core', radius: 40, flatten: 1 },
      { id: 'heavy_industry', archetype: 'heavy_industrial_complex', site: 'low_flat', radius: 60, flatten: 1 },
      { id: 'mech_factory', archetype: 'mech_factory', site: 'industrial_edge', radius: 50, flatten: 1 },
    ],
    identity: { industrialAxes: true, smokestacks: 5 },
    vegetation: { kind: 'conifer', density: .5, mix: [['conifer', .6], ['broadleaf', .4]] }, banners: 'blue-white',
  },
  davion: {
    id: 'davion', drive: 'left', name: 'Federated Suns', style: 'realistic-warm',
    terrain: { amp: 38, scale: 1 / 700, ridged: .1, terrace: 0, terraceStep: 6, river: true, sea: false, snow: false, coreFlat: 130, bowl: 0, lake: true },
    roads: { pattern: 'radial', gridAngleJitter: .05, spacing: { historical: 40, residential_low: 54, residential_high: 58, commercial: 62, government: 80, industrial: 110, military: 120, cultural: 70, park: 0, spaceport: 140 } },
    weights: { historical: 8, residential_low: 22, residential_high: 12, commercial: 12, government: 6, industrial: 8, military: 8, cultural: 14, park: 14, spaceport: 3 },
    families: {
      historical: [['tudor_house', 6], ['euro_historic', 3], ['neoclassical', 2]], residential_low: [['georgian_house', 6], ['neoclassical', 2], ['tudor_house', 2]], residential_high: [['modern_residential', 6], ['georgian_house', 2]],
      commercial: [['glass_tower', 4], ['neoclassical', 3], ['shopping_mall', 3], ['shop_row', 8]], government: [['neoclassical', 5], ['palace', 1]], industrial: [['factory', 4], ['warehouse', 4]],
      military: [['bunker', 4], ['research_facility', 3], ['hangar', 2]], cultural: [['university', 5], ['neoclassical', 3]], park: [], spaceport: [['terminal', 3], ['hangar', 3]],
    },
    palette: { wall: ['#d8d0bd', '#cbbf9f', '#e6e1d4', '#b9ae92'], roof: ['#4a4e55', '#6b4a3a', '#3d4a52'], accent: '#c8a548', banner: ['#d4a017', '#1c3d8c'] },
    landmarks: [
      { id: 'dropport', archetype: 'landing_pad', site: 'military_edge', radius: 180, w: 280, d: 180, flatten: 1 },
      { id: 'castle', archetype: 'norman_castle', site: 'axis', along: 0, radius: 50, flatten: 1, facing: 'axis', explanade: 108 }, /* Pulido 39: nucleo emblematico castillo + plaza + catedral */
      { id: 'grand_plaza', archetype: 'civic_plaza', site: 'axis', relTo: 'castle', along: 180, radius: 34, flatten: 1, facing: 'axis' },
      { id: 'cathedral', archetype: 'gothic_cathedral', site: 'axis', relTo: 'castle', along: 270, radius: 38, w: 38, d: 68, flatten: 1, facing: 'origin' },
      { id: 'palace', archetype: 'government_palace', site: 'axis', relTo: 'castle', along: 100, across: -205, radius: 40, flatten: 1, facing: 'axisline' },
      { id: 'academy', archetype: 'military_academy', site: 'military_edge', radius: 44, flatten: 1 },
      { id: 'university', archetype: 'university', site: 'cultural', radius: 48, flatten: 1 },
      { id: 'research', archetype: 'research_center', site: 'military_edge', radius: 36, flatten: 1 },
    ],
    identity: { rings: [], spokes: 0, castle: true } /* Pulido 45: sin anillos concentricos; explanada + carretera perimetral (castleRing.js) */,
    vegetation: { kind: 'broadleaf', density: .8, mix: [['broadleaf', .75], ['maple', .1], ['willow', .15]] }, banners: 'gold-blue',
  },
  liao: {
    id: 'liao', drive: 'right', name: 'Capellan Confederation', style: 'mixed-neon',
    terrain: { amp: 55, scale: 1 / 560, ridged: .3, terrace: .35, terraceStep: 5, river: true, sea: false, snow: false, coreFlat: 120, bowl: 1, canals: true },
    roads: { pattern: 'axial', gridAngleJitter: 0, spacing: { historical: 32, residential_low: 44, residential_high: 46, commercial: 56, government: 70, industrial: 100, military: 120, cultural: 56, park: 0, spaceport: 130 } },
    weights: { historical: 14, residential_low: 10, residential_high: 26, commercial: 10, government: 6, industrial: 10, military: 7, cultural: 9, park: 6, spaceport: 2 },
    families: {
      historical: [['cn_courtyard', 7], ['cn_pagoda', 1], ['cn_gate', 1]], residential_low: [['cn_courtyard', 6], ['fut_apartment', 2]], residential_high: [['cn_tower_block', 7], ['fut_apartment', 3]],
      commercial: [['corp_tower', 4], ['cn_tower_block', 3], ['shopping_mall', 3], ['shop_row', 9]], government: [['cn_admin_mega', 3], ['imperial_hall', 2]], industrial: [['factory', 5], ['warehouse', 5]],
      military: [['bunker', 4], ['hangar', 3]], cultural: [['imperial_hall', 3], ['cn_pagoda', 3], ['cn_courtyard', 3]], park: [], spaceport: [['terminal', 3], ['hangar', 3]],
    },
    palette: { wall: ['#7a2d24', '#3b2a22', '#cfc6a8', '#57655c'], roof: ['#2f6b52', '#c9a64a', '#23402f'], accent: '#c9a64a', banner: ['#2f9a6b', '#d9b24a'] },
    landmarks: [
      { id: 'dropport', archetype: 'landing_pad', site: 'military_edge', radius: 180, w: 280, d: 180, flatten: 1 },
      { id: 'imperial_palace', archetype: 'imperial_palace', site: 'axis', along: 0, radius: 100, w: 120, d: 144, rectSite: true, slide: true, flatten: 1, solid: true, facing: 'axis' }, /* Pulido 39: eje ceremonial; Pulido 56: complejo palacial de 120x144 m (palaceCompound.js) */
      { id: 'ceremonial_square', archetype: 'ceremonial_square', site: 'axis', relTo: 'imperial_palace', along: 108, radius: 44, w: 64, d: 60, flatten: 1, facing: 'axis' },
      { id: 'admin_west', archetype: 'cn_admin_mega', site: 'axis', relTo: 'imperial_palace', along: 116, across: -62, radius: 36, flatten: 1, facing: 'axisline' },
      { id: 'admin_east', archetype: 'cn_admin_mega', site: 'axis', relTo: 'imperial_palace', along: 116, across: 62, radius: 36, flatten: 1, facing: 'axisline' },
      { id: 'gardens', archetype: 'garden', site: 'park', radius: 40, flatten: 1 },
      { id: 'hq', archetype: 'military_hq', site: 'military_edge', radius: 40, flatten: 1 },
    ],
    identity: { avenue: { width: 28, from: 142, pailou: [214, 329], cross: 176 } },
    vegetation: { kind: 'willow', density: .5, mix: [['willow', .45], ['broadleaf', .4], ['cypress', .15]] }, banners: 'jade-gold',
  },
  marik: {
    id: 'marik', drive: 'right', name: 'Free Worlds League', style: 'realistic-warm',
    terrain: { amp: 48, scale: 1 / 640, ridged: .15, terrace: .3, terraceStep: 5, river: true, sea: true, snow: false, coreFlat: 120, bowl: 0 },
    roads: { pattern: 'plaza', gridAngleJitter: .5, spacing: { historical: 34, residential_low: 46, residential_high: 52, commercial: 58, government: 72, industrial: 100, military: 120, cultural: 56, park: 0, spaceport: 140 } },
    weights: { historical: 14, residential_low: 20, residential_high: 10, commercial: 16, government: 5, industrial: 12, military: 6, cultural: 7, park: 7, spaceport: 3 },
    families: {
      historical: [['renaissance', 5], ['arcade_row', 4], ['med_house', 3]], residential_low: [['med_house', 8], ['renaissance', 2]], residential_high: [['med_block', 6], ['fut_apartment', 2]],
      commercial: [['arcade_row', 3], ['glass_tower', 4], ['shopping_mall', 3], ['shop_row', 9]], government: [['renaissance_palace', 3], ['domed_hall', 2]], industrial: [['factory', 4], ['warehouse', 4], ['port_crane_shed', 3]],
      military: [['bunker', 4], ['hangar', 3]], cultural: [['domed_hall', 3], ['renaissance', 3]], park: [], spaceport: [['terminal', 4], ['hangar', 3]],
    },
    palette: { wall: ['#d9c39a', '#c98c5c', '#e8dcc0', '#b98a6a'], roof: ['#a24b2d', '#8c3f27', '#b5623e'], accent: '#7d3c98', banner: ['#7d3c98', '#f4f0f7'] },
    landmarks: [
      { id: 'dropport', archetype: 'landing_pad', site: 'military_edge', radius: 180, w: 280, d: 180, flatten: 1 },
      { id: 'civic_plaza', archetype: 'civic_plaza', site: 'axis', along: 0, radius: 46, flatten: 1, facing: 'axis' },
      { id: 'parliament', archetype: 'parliament_hall', site: 'axis', along: 66, radius: 34, flatten: 1, facing: 'origin' }, /* Pulido 39 */
      { id: 'palace', archetype: 'renaissance_palace', site: 'near_core', radius: 40, flatten: 1 },
      { id: 'exchange', archetype: 'commercial_exchange', site: 'near_core', radius: 36, flatten: 1 },
      { id: 'monument', archetype: 'historic_monument', site: 'historic', radius: 16, flatten: 1 },
    ],
    identity: { subzones: 8, plazaArcades: true },
    vegetation: { kind: 'broadleaf', density: .6, mix: [['broadleaf', .86], ['cypress', .14]] }, banners: 'purple-white',
  },
};
export const FACTION_IDS = Object.keys(FACTIONS);
