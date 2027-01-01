/* RPG · geometria del combate en interiores (modulo PURO, marco LOCAL del edificio). Muros = cajas {x0,x1,z0,z1[,y0,y1]} del Walker. */
export const HOSTILE = new Set(['warehouse', 'factory', 'bunker', 'hangar', 'research_facility', 'military_barracks', 'military_hq', 'mountain_fortress', 'terminal']);
/* tapa la vista/el tiro: muros (sin y) y muebles altos (>= 1,2 m) */
const tall = (b) => b.y0 === undefined || b.y1 - b.y0 >= 1.2;
/* distancia t en [0,max] a la que el segmento/rayo (o + t d) entra en alguna caja (solo x,z); Infinity si no choca. d no hace falta unitario */
export function rayBoxes(ox, oz, dx, dz, boxes, max = 1e9) {
  let best = Infinity;
  for (const b of boxes) { if (!tall(b)) continue; let t0 = 0, t1 = max, ok = true;
    for (const [o, d, lo, hi] of [[ox, dx, b.x0, b.x1], [oz, dz, b.z0, b.z1]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } } else { let a = (lo - o) / d, c = (hi - o) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) { ok = false; break; } } }
    if (ok && t0 < best) best = t0; }
  return best;
}
export const blockedSeg = (a, b, boxes) => { const dx = b.x - a.x, dz = b.z - a.z; return rayBoxes(a.x, a.z, dx, dz, boxes, 1) < 1; };
/* empuja el circulo (p,r) fuera de las cajas */
export function pushOut(p, r, boxes) {
  for (let it = 0; it < 3; it++) { let any = false;
    for (const b of boxes) { const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1)), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; any = true;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; } else { const l = p.x - b.x0, rr = b.x1 - p.x, t = p.z - b.z0, bt = b.z1 - p.z, m = Math.min(l, rr, t, bt); if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === t) p.z = b.z0 - r; else p.z = b.z1 + r; } }
    if (!any) break; }
  return p;
}
export const inBoxes = (x, z, r, boxes) => boxes.some((b) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
/* cuantos guardias alberga un edificio: solo los hostiles; crece con la superficie (1 cada ~150 m2 de planta, 1-5) */
export function guardCount(archetype, footprintArea) { if (!HOSTILE.has(archetype)) return 0; return Math.max(1, Math.min(5, Math.round(footprintArea / 150))); }
/* puntos de aparicion: dentro de salas que no sean de paso, a >= minFrom del punto de entrada y libres de cajas. floors: [{k, rooms:[{kind,inner|rect}], boxes}] */
export function spawnSpots(floors, n, rnd, from, minFrom = 7) {
  const BAD = new Set(['stair', 'lift', 'corridor', 'core', 'wc', 'toilet', 'closet']); const out = []; const cand = [];
  for (const f of floors) for (const r of f.rooms) { if (BAD.has(r.kind) || r.core !== undefined) continue; const q = r.inner || r.rect; if (q.x1 - q.x0 < 2 || q.z1 - q.z0 < 2) continue; cand.push({ k: f.k, q, boxes: f.boxes }); }
  for (let tries = 0; tries < 60 && out.length < n && cand.length; tries++) { const c = cand[Math.floor(rnd() * cand.length)], x = c.q.x0 + 1 + rnd() * (c.q.x1 - c.q.x0 - 2), z = c.q.z0 + 1 + rnd() * (c.q.z1 - c.q.z0 - 2);
    if (inBoxes(x, z, .5, c.boxes) || (c.k === from.k && Math.hypot(x - from.x, z - from.z) < minFrom) || out.some((o) => o.k === c.k && Math.hypot(o.x - x, o.z - z) < 3)) continue; out.push({ k: c.k, x, z }); }
  return out;
}
/* direccion del rayo de la camara en el marco local: yaw/pitch del visor y rotacion del edificio */
export function localDir(yaw, pitch, rot) { const ly = yaw - rot, c = Math.cos(pitch); return { x: -Math.sin(ly) * c, y: Math.sin(pitch), z: -Math.cos(ly) * c }; }
