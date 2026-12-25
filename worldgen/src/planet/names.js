/* Planeta · nombres inventados por semilla (generador de silabas con sabor por faccion). Puro. */
const ST = {
  kurita: { on: ['k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'sh', 'ch', 'ts', 'f'], v: ['a', 'i', 'u', 'e', 'o', 'a', 'o'], end: ['', 'n', '', 'ki', 'ra', 'mi', 'to'], sy: [2, 4] },
  liao: { on: ['l', 'x', 'zh', 'q', 'h', 'sh', 'j', 'w', 'ch', 'f', 'y', 'm'], v: ['ao', 'ia', 'an', 'ang', 'i', 'u', 'ing', 'ong', 'en'], end: ['', 'g', 'n', ''], sy: [2, 3] },
  steiner: { on: ['b', 'br', 'f', 'g', 'k', 'kr', 'st', 'sch', 'w', 'z', 'h', 'r', 'v', 'd'], v: ['a', 'e', 'i', 'o', 'u', 'ei', 'au'], end: ['berg', 'burg', 'stein', 'furt', 'dorf', 'heim', 'wald', 'au', 'en'], sy: [1, 2] },
  marik: { on: ['c', 'v', 'm', 'p', 'r', 's', 'l', 'b', 'g', 'z', 'qu', 'n', 'ch'], v: ['a', 'e', 'i', 'o', 'u', 'ia', 'io'], end: ['ca', 'to', 'na', 'ra', 'da', 'ro', 'lla', 'nos', 'ez', 'ia'], sy: [2, 3] },
  davion: { on: ['b', 'c', 'd', 'f', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'w', 'th', 'br', 'st'], v: ['a', 'e', 'i', 'o', 'u', 'ae', 'ou'], end: ['ford', 'ton', 'ham', 'bury', 'wick', 'mouth', 'field', 'chester', 'by', 'sea'], sy: [1, 2] },
  geo: { on: ['k', 'm', 'n', 'v', 'r', 'l', 's', 'th', 'z', 'b', 'd', 'g', 'h', 'qu'], v: ['a', 'e', 'i', 'o', 'u', 'ai', 'ou'], end: ['ia', 'or', 'on', 'ara', 'us', 'ys', 'ea', 'and'], sy: [1, 2] },
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/* rnd: funcion () => [0,1). style: id de faccion o 'geo'. Garantiza unicidad con `used` (Set). */
export function makeName(rnd, style, used) {
  const S = ST[style] || ST.geo; const pick = (a) => a[Math.floor(rnd() * a.length)];
  for (let tries = 0; tries < 40; tries++) {
    const n = S.sy[0] + Math.floor(rnd() * (S.sy[1] - S.sy[0] + 1)); let s = '';
    for (let i = 0; i < n; i++) s += pick(S.on) + pick(S.v); s += pick(S.end); s = cap(s.replace(/(.)\1\1+/g, '$1$1'));
    if (!used || !used.has(s)) { used && used.add(s); return s; }
  }
  const s = cap(pick(S.on) + pick(S.v) + pick(S.on) + pick(S.v)) + (used ? used.size : 0); used && used.add(s); return s;
}
