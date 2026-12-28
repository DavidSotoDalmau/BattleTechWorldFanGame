/* Planeta · parametros (clima, edad, mar, radio), pesos regionales y bioma/color. Puro, sin THREE.
   El clima y la edad definen PESOS (predominante, no exclusivo): la region mezcla el 20-30 % de los otros tipos con ruido de baja frecuencia. */
import { clamp, sstep, mix } from './noise3.js';

/* sea: fraccion objetivo de mar; T/H: desplazamiento de temperatura/humedad (0..1); volc: peso de vulcanismo; endo: caudal bajo el cual un lago cerrado es endorreico;
   runoff: factor de escorrentia; riverThr: acumulacion minima de rio (celdas equivalentes); islands: peso de ruido de islas en el campo continental */
export const CLIMAS = {
  humedo:    { id: 'humedo',    label: 'Húmedo',            sea: .40, T: .04,  H: .34,  volc: .04, endo: 0,   runoff: 1.25, riverThr: 30, islands: .16, lakes: 1.0 },
  templado:  { id: 'templado',  label: 'Templado',          sea: .50, T: 0,    H: .04,  volc: .04, endo: 25,  runoff: 1.0,  riverThr: 40, islands: .18, lakes: .6 },
  arido:     { id: 'arido',     label: 'Árido',             sea: .20, T: .14,  H: -.44, volc: .05, endo: 700, runoff: .4,  riverThr: 36, islands: .12, lakes: .2 },
  volcanico: { id: 'volcanico', label: 'Volcánico',         sea: .26, T: .12,  H: -.12, volc: 1.0, endo: 120, runoff: .85,  riverThr: 40, islands: .24, lakes: .3 },
  oceanico:  { id: 'oceanico',  label: 'Oceánico',          sea: .76, T: .02,  H: .16,  volc: .08, endo: 0,   runoff: 1.1,  riverThr: 30, islands: .62, lakes: .5 },
  glacial:   { id: 'glacial',   label: 'Glacial',           sea: .40, T: -.44, H: -.08, volc: .03, endo: 60,  runoff: .8,   riverThr: 40, islands: .2,  lakes: .5 },
  tropical:  { id: 'tropical',  label: 'Tropical (selva)',  sea: .42, T: .28,  H: .38,  volc: .06, endo: 0,   runoff: 1.4,  riverThr: 26, islands: .2,  lakes: .8 },
};
export const CLIMA_IDS = Object.keys(CLIMAS);
/* Rm: relieve maximo (fraccion del radio); g: ganancia por octava (menor = mas suave); sharp: mezcla ridged/suave; floor: relieve minimo en llanuras (fraccion de Rm); valley: ancho de valle (x ancho de rio); meander: meandro */
export const EDADES = {
  viejo:  { id: 'viejo',  label: 'Viejo (montañas suaves)',  Rm: .012, g: .33, sharp: .12, floor: .22, valley: 10, meander: 1.0, uplift: .85 },
  normal: { id: 'normal', label: 'Normal (mezcla)',          Rm: .026, g: .37, sharp: .55, floor: .12, valley: 6,  meander: .55, uplift: 1.0 },
  nuevo:  { id: 'nuevo',  label: 'Nuevo (macizos altos)',    Rm: .050, g: .42, sharp: .92, floor: .06, valley: 3.5, meander: .25, uplift: 1.15 },
};
export const EDAD_IDS = Object.keys(EDADES);
export const MARES = { bajo: -.10, medio: 0, alto: .10 };
export const RADIOS = [60, 120, 240];

/* Normaliza opciones de usuario/URL a parametros del planeta */
export function planetParams(o = {}) {
  const seed = (Number.isFinite(+o.seed) ? +o.seed : 1) | 0;
  const clima = CLIMAS[o.clima] ? o.clima : 'templado', edad = EDADES[o.edad] ? o.edad : 'normal', mar = MARES[o.mar] !== undefined ? o.mar : 'medio';
  const radio = clamp(+o.radio || 120, 20, 400), R = radio * 1000, S = R / 120000;
  const N = o.gridN || Math.max(48, 8 * Math.round(R / 8000));
  const faction = ['davion', 'kurita', 'steiner', 'marik', 'liao'].includes(o.faction) ? o.faction : null; /* Pulido 94: planeta de una sola facción (el juego la hereda del mapa estelar) */
  return { seed, clima, edad, mar, radio, R, S, N, C: CLIMAS[clima], A: EDADES[edad], faction, key: `${seed}|${clima}|${edad}|${mar}|${radio}|${N}` + (faction ? '|' + faction : '') };
}

/* Pesos regionales: el seleccionado pesa ~72-78 %, los demas comparten el resto modulados por ruido de baja frecuencia (nx(i) en [-1,1]).
   Devuelve w[] normalizado en `out`. */
export function regionalWeights(ids, sel, nx, out, own = .74, kmod = 1.25) {
  const k = ids.length, rest = (1 - own) / (k - 1); let sum = 0;
  for (let i = 0; i < k; i++) { const w = (ids[i] === sel ? own : rest) * Math.exp(kmod * nx(i)); out[i] = w; sum += w; }
  for (let i = 0; i < k; i++) out[i] /= sum; return out;
}

/* ---------- Biomas ---------- */
export const B = { OCEAN: 0, BEACH: 1, DESERT: 2, SALT: 3, STEPPE: 4, GRASS: 5, FOREST: 6, JUNGLE: 7, TAIGA: 8, TUNDRA: 9, SNOW: 10, ICE: 11, ROCK: 12, ASH: 13, LAVA: 14, MARSH: 15 };
export const BIOME_NAMES = Object.keys(B).map((k) => k.toLowerCase());
const hex = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
const lin = (c) => [Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2)];
export const COL = {
  sand: hex(0xd9c98f), desert: hex(0xcfae6e), dune: hex(0xe0bf7c), salt: hex(0xeceae0), steppe: hex(0xb4a766), savanna: hex(0xa59a4a), grass: hex(0x62923c), forest: hex(0x33612c), jungle: hex(0x1f5c2a),
  taiga: hex(0x3a5b42), tundra: hex(0x8d957b), arctic: hex(0xb9bdb4), snow: hex(0xf2f6fa), ice: hex(0xcfe6f2), rock: hex(0x6e6a66), rockl: hex(0x8a8379), ash: hex(0x3d3a38), basalt: hex(0x1c1a1b), marsh: hex(0x5e6c47), seabed: hex(0x7a7660), riparian: hex(0x3f7a33),
};
/* rejilla temperatura (4 nodos) x humedad (3 nodos) de colores, interpolada bilinealmente (transiciones suaves entre biomas) */
const TN = [0, .3, .6, 1], GRID = [ // [t][m]: m = seco, medio, humedo
  [COL.arctic, COL.tundra, COL.taiga],
  [COL.steppe, COL.grass, COL.taiga],
  [COL.desert, COL.savanna, COL.forest],
  [COL.dune, COL.savanna, COL.jungle],
];
export function groundColor(t, m, out) {
  let i = 0; while (i < 2 && t > TN[i + 1]) i++; const ft = clamp((t - TN[i]) / (TN[i + 1] - TN[i]), 0, 1), j = m < .5 ? 0 : 1, fm = m < .5 ? m / .5 : clamp((m - .5) / .5, 0, 1);
  const a = GRID[i][j], b = GRID[i][j + 1], c = GRID[i + 1][j], d = GRID[i + 1][j + 1];
  for (let k = 0; k < 3; k++) out[k] = mix(mix(a[k], b[k], fm), mix(c[k], d[k], fm), ft); return out;
}
/* Etiqueta de bioma discreta (estadisticas, depuracion, densidad de arboles) a partir de temperatura/humedad efectivas */
export function biomeOf(o) { // o: { h, t, m, slope, lava, ash, salt, ice }
  if (o.h < 0) return o.ice ? B.ICE : B.OCEAN;
  if (o.lava > .35) return B.LAVA;
  if (o.t < .1) return B.SNOW;
  if (o.salt > .5) return B.SALT;
  if (o.slope > .55) return B.ROCK;
  if (o.h < 5 && o.t > .2) return B.BEACH;
  if (o.ash > .5) return B.ASH;
  if (o.t < .24) return o.m > .45 ? B.TAIGA : B.TUNDRA;
  if (o.m < .22) return B.DESERT;
  if (o.m < .38) return B.STEPPE;
  if (o.m > .78 && o.t > .62) return o.m > .85 ? B.JUNGLE : B.FOREST;
  if (o.m > .84 && o.t < .45) return B.MARSH;
  if (o.m > .58) return o.t < .4 ? B.TAIGA : B.FOREST;
  return B.GRASS;
}
/* Densidad de arboles (0..1) y tipo (0 conifera,1 frondosa,2 selva) segun clima efectivo */
export function treeDensity(t, m, slope, h, ash, lava, salt) {
  if (h < 3 || lava > .02 || salt > .3 || slope > .2 || t < .16) return [0, 0];
  const dry = sstep(.34, .6, m), cold = sstep(.16, .3, t);
  let d = dry * cold; const kind = t < .36 ? 0 : (t > .64 && m > .7 ? 2 : 1);
  if (m < .45) d *= .35; d *= 1 - ash * .8;
  return [clamp(d, 0, 1), kind];
}
export { lin };
