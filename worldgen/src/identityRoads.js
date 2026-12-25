/* Pulido 39 · Identidad urbana: calles de "nucleo emblematico" por facción (se llama desde roads.js con bloques de una linea).
   - Liao: avenida ceremonial axial (28 m) desde la plaza del palacio hasta la puerta de la ciudad + gran boulevar transversal.
   - Davion: anillos concentricos y radios alrededor del castillo/plaza; el casco historico se traza con arcos concentricos en lugar de callejas aleatorias.
   - Steiner: ejes industriales anchos (26-30 m, 6 carriles) hacia fabricas y complejos (arterialStyle/accessStyle).
   Todo recorta las polilineas donde `classify` dice que no se puede (agua, pendiente, zonas de hitos), asi no pisa agua, hitos ni el espaciopuerto. */

const mod = (a, n) => ((a % n) + n) % n;
export const arterialStyle = (F, type, w) => (F.identity && F.identity.industrialAxes && type === 'industrial') ? { w: Math.round((26 + (w - 15) * .4) * 2) / 2, kind: 'axis' } : { w, kind: 'arterial' };
export const accessStyle = (F, L, w) => (F.identity && F.identity.industrialAxes && (L.archetype === 'heavy_industrial_complex' || L.archetype === 'mech_factory')) ? { type: 'industrial', w: 24, kind: 'axis' } : { type: 'main', w, kind: 'access' };

/* muestrea una curva s -> [x,z] y devuelve los tramos continuos validos (>= minLen m) */
function runs(fn, s0, s1, step, ok, minLen = 40) {
  const out = []; let cur = [];
  const flush = () => { if (cur.length >= 2) { let L = 0; for (let i = 1; i < cur.length; i++) L += Math.hypot(cur[i][0] - cur[i - 1][0], cur[i][1] - cur[i - 1][1]); if (L >= minLen) out.push(cur); } cur = []; };
  for (let s = s0; s <= s1 + 1e-6; s += step) { const p = fn(s); if (ok(p[0], p[1])) cur.push(p); else flush(); } flush(); return out;
}

export function identityRoads(ctx) {
  const { F, core, addPoly, classify, axis, landmarks = [] } = ctx, I = F.identity || {}, ok = (x, z) => classify(x, z)[1] < 2, info = { axis, avenue: null, imperial: null, pailou: [], gate: null, rings: [] };
  if (I.avenue && axis) { /* Liao */
    const A0 = I.avenue, pal = landmarks.find((l) => l.archetype === 'imperial_palace'), sh = pal && pal.along ? pal.along : 0, A = { ...A0, from: A0.from + sh, cross: A0.cross + sh, pailou: A0.pailou.map((t) => t + sh) }, { ox, oz, dx, dz } = axis, end = Math.min(axis.run - 16, 480), P = (t) => [ox + dx * t, oz + dz * t]; /* Pulido 56: el palacio puede deslizarse sobre el eje; la avenida lo sigue */
    for (const run of runs(P, A.from, end, 8, ok, 60)) { const a = run[0], b = run[run.length - 1]; addPoly([a, b], 'main', A.width, 'avenue'); info.avenue = info.avenue ? { ...info.avenue, x1: b[0], z1: b[1] } : { x0: a[0], z0: a[1], x1: b[0], z1: b[1], width: A.width }; }
    const gateAlong = end; info.gate = { x: ox + dx * (gateAlong + 8), z: oz + dz * (gateAlong + 8), along: gateAlong + 8 };
    info.pailou = A.pailou.filter((t) => t < end - 30).map((t) => ({ x: ox + dx * t, z: oz + dz * t, along: t }));
    /* boulevar transversal pegado a la rejilla (la linea de rejilla mas cercana al punto del eje) */
    const gridU = Math.round(F.roads.spacing.residential_low * 1.25 / 2), alongX = Math.abs(dz) > .5, base = P(A.cross);
    const line = alongX ? Math.round(base[1] / gridU) * gridU : Math.round(base[0] / gridU) * gridU, Q = (s) => alongX ? [base[0] + s, line] : [line, base[1] + s];
    for (const run of runs(Q, -270, 270, 8, ok, 80)) addPoly([run[0], run[run.length - 1]], 'main', 22, 'axis');
  }
  if (I.imperial && axis) { /* Pulido 46 · Kurita: avenida ceremonial recta desde el recinto imperial hasta la plaza del torii (sobre una linea de la rejilla) */
    const A = I.imperial, { ox, oz, dx, dz } = axis, P = (t) => [ox + dx * t, oz + dz * t], plaza = landmarks.find((l) => l.archetype === 'jp_plaza'), comp = landmarks.find((l) => l.archetype === 'jp_palace_compound');
    const t0 = comp ? A.from : A.from, t1 = plaza && plaza.along !== undefined ? plaza.along - plaza.radius - 4 : A.to;
    for (const run of runs(P, t0, t1, 8, ok, 60)) { const a = run[0], b = run[run.length - 1]; addPoly([a, b], 'main', A.width, 'imperial'); info.imperial = info.imperial ? { ...info.imperial, x1: b[0], z1: b[1], t1: Math.hypot(b[0] - ox, b[1] - oz) } : { x0: a[0], z0: a[1], x1: b[0], z1: b[1], width: A.width, t0: Math.hypot(a[0] - ox, a[1] - oz), t1: Math.hypot(b[0] - ox, b[1] - oz) }; }
  }
  if (I.rings) { /* Davion: anillos poligonales suaves y radios alrededor del castillo */
    for (const rr of I.rings) { const N = Math.ceil(rr * 6.283 / 20); for (const run of runs((k) => [core.x + Math.cos(k / N * 6.283) * rr, core.z + Math.sin(k / N * 6.283) * rr], 0, N, 1, ok, 60)) { addPoly(run, 'main', 12, 'local'); info.rings.push(rr); } }
    const a0 = axis ? axis.ang : 0;
    for (let k = 0; k < I.spokes; k++) { const a = a0 + (k + .5) * 6.283 / I.spokes, ux = Math.sin(a), uz = Math.cos(a); for (const run of runs((t) => [core.x + ux * t, core.z + uz * t], I.rings[0], 262, 8, ok, 60)) addPoly([run[0], run[run.length - 1]], 'main', 14, 'local'); }
  }
  return info;
}

/* casco historico: devuelve true si la facción lo traza ella (Davion: arcos concentricos + conectores radiales) */
export function historicalStreets(D, ctx) {
  const { F, core, T, Dm, addPoly, lm } = ctx; if (!(F.identity && F.identity.rings)) return false;
  const okh = (x, z) => Dm.at(x, z) === D.id && T.heightAt(x, z) > 1.3 && T.slopeAt(x, z) < .22 && !lm(x, z);
  let lo = 1e9, hi = 0; for (const [x, z] of D.polygon) { const r = Math.hypot(x - core.x, z - core.z); lo = Math.min(lo, r); hi = Math.max(hi, r); } if (hi - lo < 30) return false;
  const used = F.identity.rings, step = F.roads.spacing.historical * 1.15, rm = (lo + hi) / 2;
  for (let r = rm - Math.ceil((rm - lo) / step) * step; r <= hi + step; r += step) { if (r < 90 || used.some((u) => Math.abs(u - r) < 16) || Math.abs(r - 260) < 16) continue; const N = Math.ceil(r * 6.283 / 14);
    for (const run of runs((k) => [core.x + Math.cos(k / N * 6.283) * r, core.z + Math.sin(k / N * 6.283) * r], 0, N, 1, okh, 30)) addPoly(run, 'residential', 8, 'local'); }
  const a0 = Math.atan2(D.cz - core.z, D.cx - core.x), spread = Math.min(1.2, (Math.sqrt(D.area) * .7) / Math.max(120, rm)), n = Math.max(2, Math.round(spread * 2 * rm / 62));
  for (let k = 0; k < n; k++) { const a = a0 + (k / (n - 1) - .5) * spread * 2 + (mod(D.id, 3) - 1) * .01; for (const run of runs((t) => [core.x + Math.cos(a) * t, core.z + Math.sin(a) * t], Math.max(90, lo - step), hi + step, 7, okh, 36)) addPoly([run[0], run[run.length - 1]], 'residential', 8, 'local'); }
  return true;
}
