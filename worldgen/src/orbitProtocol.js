/* Pulido 94: protocolo entre el juego antiguo (ventana madre) y la órbita de WorldGen (iframe, indexorbit.html). Funciones PURAS.
   Madre -> órbita:
     { bt:'init', seed, faction, name, sys, jump, hour?, clima?, edad?, radio?, mar? }   genera el planeta del sistema (todas sus ciudades con `faction`)
        jump=true: animación de salto al hiperespacio y aparición en órbita; jump=false: solo aparición en órbita.
     { bt:'travel', ...init, from:<id del sitio actual>, vehicles:[{type:'car'|'boat'|'vtol'|'mech', src}], funds }   viajar a otro sitio del mismo planeta (Pulido 95)
   Órbita -> madre:
     { bt:'arrived', site, from, mode, pay:'own'|'rent'|'buy', cost, days, km }   llegada tras conducir el trayecto (el campo `src` queda reservado para el sobre del mensaje)
     { bt:'ready' }  { bt:'landed', site:{ id, name, cat, catLabel, size, seed, faction, coastal, river } }  { bt:'leave' }  { bt:'error', msg }
   El tamaño de ciudad de un sitio sale de su categoría: ciudad -> large, mediana -> medium, pueblo/aldea -> small. */
import { CLIMA_IDS, EDAD_IDS } from './planet/climate.js';
import { VEH, greatCircleKm } from './planet/travelPhys.js';
export const FACTION_IDS = ['davion', 'kurita', 'steiner', 'marik', 'liao'];
export const MSG_IN = ['init', 'travel'];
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
  if (d.bt === 'travel') { /* viaje entre sitios del planeta: { bt:'travel', ...init, from:<id del sitio actual>, vehicles:[{type,src}], funds } */
    const base = parseIn(Object.assign({}, d, { bt: 'init', jump: false })); if (!base) return null;
    const vehicles = (Array.isArray(d.vehicles) ? d.vehicles : []).slice(0, 40).filter((x) => x && ['mech', 'car', 'boat', 'vtol'].includes(x.type)).map((x) => ({ type: x.type, src: str(x.src, 12) }));
    return Object.assign(base, { bt: 'travel', from: Math.floor(num(d.from, -1)), vehicles, funds: Math.max(0, Math.floor(num(d.funds, 0))) });
  }
  return { bt: 'init', sys: str(d.sys, 40), name: str(d.name, 60), jump: !!d.jump, hour: ['manana', 'mediodia', 'atardecer', 'noche'].includes(d.hour) ? d.hour : 'atardecer', planet: planetOfSystem(d) };
}
export const CITY_SIZE_OF_CAT = ['large', 'medium', 'small', 'small'];
export const sizeOfSite = (s) => CITY_SIZE_OF_CAT[s.cat] || 'small';
/* lo que se manda a la madre al aterrizar */
export const siteMsg = (s, catLabel) => ({ id: s.id, name: s.name, cat: s.cat, catLabel, size: sizeOfSite(s), seed: s.citySeed, faction: s.faction, coastal: !!s.coastal, river: !!s.river });

/* ---------- viaje entre sitios del planeta (Pulido 95) ---------- */
export const RENT_PER_KM = { car: 3, boat: 4, vtol: 14 }, RENT_MIN = 200, BUY_PRICE = { car: 45000, boat: 70000, vtol: 450000 };
/* opciones de viaje de `from` a `to` (sitios de settle.list: dir, cont, coastal, cat): una por modo, con motivo si no es posible */
export function travelOptions(from, to, { vehicles = [], funds = 0, R = 120000 } = {}) {
  const km = greatCircleKm(from.dir, to.dir, R), same = from.cont >= 0 && from.cont === to.cont, has = (t) => vehicles.some((v) => v.type === t), out = [];
  const days = (m) => Math.max(1, Math.ceil(km / VEH[m].kmDay));
  for (const m of ['walk', 'mech', 'car', 'boat', 'vtol']) {
    const o = { mode: m, label: VEH[m].label, km, days: days(m), ok: true, reason: '', choices: [] };
    if ((m === 'walk' || m === 'mech' || m === 'car') && !same) { o.ok = false; o.reason = 'otro continente'; }
    else if (m === 'boat' && !(from.coastal && to.coastal)) { o.ok = false; o.reason = !from.coastal ? 'sin puerto aquí' : 'sin puerto en el destino'; }
    else if (m === 'mech' && !has('mech')) { o.ok = false; o.reason = 'no tienes mechs'; }
    else if (m === 'walk') o.choices.push({ src: 'own', cost: 0 });
    else if (m === 'mech') o.choices.push({ src: 'own', cost: 0 });
    else {
      if (has(m)) o.choices.push({ src: 'own', cost: 0 });
      if (m === 'vtol' && from.cat > 1) { if (!o.choices.length) { o.ok = false; o.reason = 'sin pista de despegue'; } }
      else { const rent = Math.max(RENT_MIN, Math.round(km * RENT_PER_KM[m] / 10) * 10); o.choices.push({ src: 'rent', cost: rent }); o.choices.push({ src: 'buy', cost: BUY_PRICE[m] }); }
    }
    for (const c of o.choices) c.afford = funds >= c.cost;
    out.push(o);
  }
  return out;
}
