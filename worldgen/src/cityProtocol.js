/* Pulido 74: protocolo entre el juego antiguo (ventana madre) y la ciudad de WorldGen (iframe). Funciones PURAS, probadas en Node.
   Madre -> ciudad:
     { bt:'init',  seed, faction, tod, size?, skill?, marks }   (skill 0-10: habilidad de puenteo, Pulido 89) genera la ciudad y coloca las marcas
     { bt:'marks', marks }                                       sustituye las marcas (trabajos nuevos, lugares abiertos/cerrados...)
     { bt:'tod', key }  { bt:'pause', on }  { bt:'tp', x, z }
   marks = { poi:[{id,name,ic,open}], lm:[{id,name,ic,open}], jobs:[{id,k,name}], encs:[{id,op,name}], esites:[{id,op,name}] }
   Ciudad -> madre:
     { bt:'ready' }  { bt:'loaded', n, missing }  { bt:'activate', kind, id }  { bt:'entered', kind, id }  { bt:'exited' }  { bt:'leave' }  { bt:'error', msg }
     { bt:'hijack', ok, skill }   (Pulido 89) intento de robar un coche aparcado
     { bt:'slept', kind:'hotel'|'inn'|'barracks', name, price, to }   (Pulido 81) el jugador ha dormido en un alojamiento; price = coste en C */
export const MSG_IN = ['init', 'marks', 'tod', 'pause', 'tp'];
export const MSG_OUT = ['ready', 'loaded', 'activate', 'entered', 'exited', 'leave', 'error', 'slept'];
export const FACTION_OF_THEME = { FS: 'davion', CC: 'liao', DC: 'kurita', LA: 'steiner', FWL: 'marik' };
const num = (v, d) => (Number.isFinite(+v) ? +v : d);
const arr = (a) => (Array.isArray(a) ? a : []);
const str = (v, n = 80) => String(v ?? '').slice(0, n);
export function cleanMarks(m) {
  m = m || {};
  const ent = (q) => ({ id: str(q.id, 40), name: str(q.name), ic: str(q.ic, 4), open: q.open !== false });
  return { poi: arr(m.poi).filter((q) => q && q.id).map(ent), lm: arr(m.lm).filter((q) => q && q.id).map(ent),
    jobs: arr(m.jobs).filter((q) => q && q.id).map((q) => ({ id: str(q.id, 40), k: str(q.k, 8), name: str(q.name) })),
    encs: arr(m.encs).filter((q) => q && q.id).map((q) => ({ id: str(q.id, 40), op: str(q.op, 12), name: str(q.name) })),
    esites: arr(m.esites).filter((q) => q && q.id).map((q) => ({ id: str(q.id, 40), op: str(q.op, 12), name: str(q.name) })) };
}
/* valida y normaliza un mensaje entrante; devuelve null si no es nuestro o es invalido */
export function parseIn(d) {
  if (!d || typeof d !== 'object' || !MSG_IN.includes(d.bt)) return null;
  switch (d.bt) {
    case 'init': return { bt: 'init', seed: Math.max(1, Math.floor(num(d.seed, 1))) % 2147483647 || 1, faction: str(d.faction, 12), tod: str(d.tod || 'noon', 10), size: ['small', 'medium', 'large'].includes(d.size) ? d.size : 'small', skill: Math.max(0, Math.min(10, num(d.skill, 3))), marks: cleanMarks(d.marks) };
    case 'marks': return { bt: 'marks', marks: cleanMarks(d.marks) };
    case 'tod': return { bt: 'tod', key: str(d.key, 10) };
    case 'pause': return { bt: 'pause', on: !!d.on };
    case 'tp': return { bt: 'tp', x: num(d.x, 0), z: num(d.z, 0) };
    default: return null;
  }
}
/* peticion para planSites a partir de las marcas (las abiertas/cerradas no cambian el sitio, solo el cartel) */
export const requestOf = (marks) => ({ poi: marks.poi, lm: marks.lm, jobs: marks.jobs, encs: marks.encs, esites: marks.esites });
/* punto de interaccion dentro de un interior: centro de la sala mas grande de la planta baja (coordenadas locales del plan) */
export function interiorAnchor(plan) {
  const m = plan.main; let best = null, ba = -1;
  try { for (const r of plan.floor(0).rooms) { const q = r.rect; if (!q || !Number.isFinite(q.x0)) continue; const a = (q.x1 - q.x0) * (q.z1 - q.z0); if (a > ba && r.kind !== 'corridor' && r.kind !== 'stairs') { ba = a; best = { x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2 }; } } } catch (e) { best = null; }
  return best || { x: m.x - m.nx * 4, z: m.z - m.nz * 4 };
}
