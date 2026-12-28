/* Pulido 94: protocolo entre el juego antiguo (ventana madre) y la órbita de WorldGen (iframe, indexorbit.html). Funciones PURAS.
   Madre -> órbita:
     { bt:'init', seed, faction, name, sys, jump, hour?, clima?, edad?, radio?, mar? }   genera el planeta del sistema (todas sus ciudades con `faction`)
        jump=true: animación de salto al hiperespacio y aparición en órbita; jump=false: solo aparición en órbita.
   Órbita -> madre:
     { bt:'ready' }  { bt:'landed', site:{ id, name, cat, catLabel, size, seed, faction, coastal, river } }  { bt:'leave' }  { bt:'error', msg }
   El tamaño de ciudad de un sitio sale de su categoría: ciudad -> large, mediana -> medium, pueblo/aldea -> small. */
import { CLIMA_IDS, EDAD_IDS } from './planet/climate.js';
export const FACTION_IDS = ['davion', 'kurita', 'steiner', 'marik', 'liao'];
export const MSG_IN = ['init'];
const num = (v, d) => (Number.isFinite(+v) ? +v : d);
const str = (v, n = 60) => String(v ?? '').slice(0, n);
const hash = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
/* planeta de un sistema: determinista por clave de sistema; el juego puede forzar clima/edad/radio/mar */
export function planetOfSystem(o = {}) {
  const h = hash('sys:' + str(o.sys || o.seed, 40)), mixk = (k) => { let x = Math.imul(h ^ (k * 0x9e3779b1), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0; }, pick = (a, k) => a[mixk(k) % a.length];
  const seed = Math.max(1, Math.floor(num(o.seed, 0)) || (1 + h % 2000000000));
  return { seed, faction: FACTION_IDS.includes(o.faction) ? o.faction : null, clima: CLIMA_IDS.includes(o.clima) ? o.clima : pick(CLIMA_IDS, 3), edad: EDAD_IDS.includes(o.edad) ? o.edad : pick(EDAD_IDS, 7),
    radio: [60, 120, 240].includes(+o.radio) ? +o.radio : pick([60, 120, 120, 240], 11) /* 240 km tarda 6-9 s en generarse (tras la pantalla de carga) */, mar: ['bajo', 'medio', 'alto'].includes(o.mar) ? o.mar : pick(['bajo', 'medio', 'medio', 'alto'], 15) };
}
export function parseIn(d) {
  if (!d || typeof d !== 'object' || !MSG_IN.includes(d.bt)) return null;
  return { bt: 'init', sys: str(d.sys, 40), name: str(d.name, 60), jump: !!d.jump, hour: ['manana', 'mediodia', 'atardecer', 'noche'].includes(d.hour) ? d.hour : 'atardecer', planet: planetOfSystem(d) };
}
export const CITY_SIZE_OF_CAT = ['large', 'medium', 'small', 'small'];
export const sizeOfSite = (s) => CITY_SIZE_OF_CAT[s.cat] || 'small';
/* lo que se manda a la madre al aterrizar */
export const siteMsg = (s, catLabel) => ({ id: s.id, name: s.name, cat: s.cat, catLabel, size: sizeOfSite(s), seed: s.citySeed, faction: s.faction, coastal: !!s.coastal, river: !!s.river });
