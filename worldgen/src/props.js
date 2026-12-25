import { roadSdf } from './roadSdf.js';
import { IDENTITY_NODOOR } from './identityGeo.js';
/* Vegetacion y mobiliario urbano deterministas (parte del modelo de mundo, no del render). */
export function generateProps(T, F, Dm, graph, mask, buildings, zones, rng) {
  /* Pulido 40: LS = +1 conduccion por la izquierda, -1 por la derecha (ver traffic.js); el carril de circulacion queda en (uz,-ux)*LS*off del rumbo */
  const LS = F.drive === 'left' ? 1 : -1;
  const props = [], K = 40, grid = new Map();
  for (const b of buildings) { const R = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 2; for (let i = Math.floor((b.position.x - R) / K); i <= Math.floor((b.position.x + R) / K); i++) for (let j = Math.floor((b.position.z - R) / K); j <= Math.floor((b.position.z + R) / K); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(b); } }
  const inBuilding = (x, z, m = 1.5) => { const l = grid.get(Math.floor(x / K) + ',' + Math.floor(z / K)); if (!l) return false; for (const b of l) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = x - b.position.x, dz = z - b.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < b.dimensions.width / 2 + m && Math.abs(lz) < b.dimensions.depth / 2 + m) return true; } return false; };
  const sdf = graph._sdf || (graph._sdf = roadSdf(graph, T.size, 1.5)); const okGround = (x, z, wantSidewalk) => { const sd = sdf.at(x, z), m = mask.at(x, z); if (wantSidewalk ? !(sd > .5 && sd < 2.6) : (m !== 0 || sd < 3.3)) return false; if (T.heightAt(x, z) < 1.4 || T.slopeAt(x, z) > .5) return false; if (zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r)) return false; return !inBuilding(x, z); };
  const dens = F.vegetation.density, kind = F.vegetation.kind, mixL = F.vegetation.mix; const pk = () => { if (!mixL) return kind; let r = rng.next() , a = 0; for (const [k, w] of mixL) { a += w; if (r < a) return k; } return kind; };
  /* arboles de acera y farolas */
  for (const e of graph.edges) { if (e.bridge || e.length < 14) continue; const A = graph.nodes[e.a], B = graph.nodes[e.b], ux = (B.x - A.x) / e.length, uz = (B.z - A.z) / e.length; let k = 0;
    for (let t = 8; t < e.length - 8; t += 14, k++) for (const side of [1, -1]) { const nx = -uz * side, nz = ux * side, off = e.width / 2 + 1.6;
      const x = A.x + ux * t + nx * off, z = A.z + uz * t + nz * off;
      if (e.type !== 'industrial' && e.type !== 'military' && rng.chance(dens * .55) && okGround(x, z, true)) props.push({ type: 'tree', kind: pk(), x, y: T.heightAt(x, z) + .15, z, s: rng.range(.8, 1.25), rot: rng.range(0, 6.28) });
    } }
  /* farolas entre arboles: distancia minima a cualquier arbol */
  const treeAt = new Map(), TK = 8; for (const p of props) if (p.type === 'tree') { const key = Math.floor(p.x / TK) + ',' + Math.floor(p.z / TK); (treeAt.get(key) || treeAt.set(key, []).get(key)).push(p); }
  const nearTree = (x, z, r) => { for (let i = Math.floor((x - r) / TK); i <= Math.floor((x + r) / TK); i++) for (let j = Math.floor((z - r) / TK); j <= Math.floor((z + r) / TK); j++) for (const p of treeAt.get(i + ',' + j) || []) if (Math.hypot(p.x - x, p.z - z) < r) return true; return false; };
  for (const e of graph.edges) { if (e.bridge || e.length < 20 || e.width < 6) continue; const A = graph.nodes[e.a], B = graph.nodes[e.b], ux = (B.x - A.x) / e.length, uz = (B.z - A.z) / e.length; let k = 0;
    for (let t = 15; t < e.length - 10; t += 28, k++) for (const side of [1, -1]) { if (k % 2 !== (side > 0 ? 0 : 1) && e.type !== 'main') continue; const nx = -uz * side, nz = ux * side, off = e.width / 2 + .9, x = A.x + ux * t + nx * off, z = A.z + uz * t + nz * off;
      if (!okGround(x, z, true) || nearTree(x, z, 3.2) || inBuilding(x, z, .5)) continue; props.push({ type: 'lamp', x, y: T.heightAt(x, z) + .15, z, rot: Math.atan2(-nx, -nz), banner: e.type === 'main' && k % 3 === 0 }); } }
  /* coches aparcados junto al bordillo (no a menos de R+12 m de una rotonda); orientados en el sentido de circulacion de su lado (rng.chance(.5) se sigue consumiendo para no alterar el resto del mundo) */
  const rbs = graph.roundabouts || [], nearRb = (x, z, m) => rbs.some((r) => Math.hypot(x - r.x, z - r.z) < r.radius + m);
  const mwN = new Float32Array(graph.nodes.length); for (const e of graph.edges) { if (e.bridge) continue; mwN[e.a] = Math.max(mwN[e.a], e.width); mwN[e.b] = Math.max(mwN[e.b], e.width); }
  for (const e of graph.edges) { if (e.bridge || e.length < 30 || e.width < 9 || e.type === 'pedestrian' || e.type === 'military') continue; const mA = Math.max(14, mwN[e.a] / 2 + 7), mB = Math.max(14, mwN[e.b] / 2 + 7); const A = graph.nodes[e.a], B = graph.nodes[e.b], ux = (B.x - A.x) / e.length, uz = (B.z - A.z) / e.length;
    for (let t = 14; t < e.length - 14; t += rng.range(9, 22)) for (const side of [1, -1]) { if (!rng.chance(e.type === 'residential' ? .22 : .14)) continue; const nx = -uz * side, nz = ux * side, off = e.width / 2 - 1.05, x = A.x + ux * t + nx * off, z = A.z + uz * t + nz * off;
      if (t < mA || t > e.length - mB) continue; if (mask.at(x, z) !== 2 || T.slopeAt(x, z) > .3 || inBuilding(x, z, 0) || nearRb(x, z, 12)) continue; props.push({ type: 'car', x, y: T.heightAt(x, z), z, rot: Math.atan2(ux, uz) + (rng.chance(.5), e.oneway ? (e.oneway > 0 ? 0 : Math.PI) : (-side * LS > 0 ? 0 : Math.PI)), c: Math.floor(rng.range(0, 8)), s: rng.range(.92, 1.12) }); } }
  /* parques */
  for (const D of Dm.districts) { if (D.type !== 'park') continue; const n = Math.min(260, Math.floor(D.area / 160)); let tries = 0, got = 0; while (got < n && tries++ < n * 6) { const a = rng.range(0, 6.283), r = Math.sqrt(rng.next()) * Math.sqrt(D.area / 3.14), x = D.cx + Math.cos(a) * r, z = D.cz + Math.sin(a) * r;
      if (Dm.at(x, z) !== D.id || !okGround(x, z, false)) continue; props.push({ type: 'tree', kind: pk(), x, y: T.heightAt(x, z), z, s: rng.range(.9, 1.5), rot: rng.range(0, 6.28) }); got++; } }
  /* jardines entre edificios (residencial) y cinturon de bosque exterior */
  const PH = T.size / 2 - 20; for (let i = 0, NT = Math.round(2600 * (T.size / 1800) ** 2); i < NT; i++) { const x = rng.range(-PH, PH), z = rng.range(-PH, PH), d = Dm.at(x, z); /* Pulido 57: con 1800 m, 2600 intentos en +-880 (lo de siempre) */ const urban = d >= 0;
    if (urban && (Dm.districts[d].type === 'industrial' || Dm.districts[d].type === 'military' || Dm.districts[d].type === 'spaceport' || !rng.chance(dens * .25))) continue; if (!urban && !rng.chance(.55)) continue; if (!okGround(x, z, false)) continue;
    const h = T.heightAt(x, z); props.push({ type: 'tree', kind: !urban && h > 40 && F.id !== 'davion' ? 'conifer' : pk(), x, y: h, z, s: rng.range(.8, 1.7), rot: rng.range(0, 6.28) }); }
  /* semaforos en cruces (sin rng, no altera el resto) */
  { const deg = new Uint8Array(graph.nodes.length), mw = new Float32Array(graph.nodes.length); for (const e of graph.edges) { if (e.bridge) continue; deg[e.a]++; deg[e.b]++; for (const n of [e.a, e.b]) mw[n] = Math.max(mw[n], e.width); }
    for (const e of graph.edges) { if (e.bridge || e.type === 'pedestrian' || e.type === 'military' || e.width < 6.5) continue; for (const end of [0, 1]) { const n = end ? e.b : e.a; if (deg[n] < 3 || mw[n] < 8 || graph.nodes[n].rb || graph.nodes[n].ring) continue; const A = graph.nodes[n], B = graph.nodes[end ? e.a : e.b], L = e.length, t0 = mw[n] / 2 + 7.6; if (L < t0 * 2 + 6) continue;
        const ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, nx = -uz * LS, nz = ux * LS, off = e.width / 2 + .8, x = A.x + ux * t0 + nx * off, z = A.z + uz * t0 + nz * off;
        if (inBuilding(x, z, .5) || T.heightAt(x, z) < 1.4) continue;
        props.push({ type: 'signal', x, y: T.heightAt(x, z) + .15, z, rot: Math.atan2(-nx, -nz), arm: Math.min(e.width * .5, 6), n, ax: Math.abs(ux) > Math.abs(uz) ? 0 : 1 }); } } }
  /* vallas/setos: frente continuo entre casas alineadas y cierre lateral de la parcela (sin rng) */
  { const LOW = new Set(['jp_house', 'georgian_house', 'med_house', 'alpine_chalet', 'euro_historic', 'renaissance']), hedge = ['steiner', 'davion', 'marik'].includes(F.id);
    const lows = buildings.filter((b) => LOW.has(b.archetype) && b.dimensions.height <= 14);
    lows.forEach((b, bi) => { const { width: w, depth: d } = b.dimensions, c = Math.cos(b.rotation), s = Math.sin(b.rotation), dd = d / 2 + 3.2;
      let nl = null, nr = null, ol = -1e9, or_ = 1e9; for (const n of lows) { if (n === b || n.frontEdge !== b.frontEdge || Math.abs(n.rotation - b.rotation) > .05) continue; const dx = n.position.x - b.position.x, dz = n.position.z - b.position.z, o = dx * c - dz * s, f = dx * s + dz * c; if (Math.abs(f) > 8) continue; const g = Math.abs(o) - (w + n.dimensions.width) / 2; if (g < -.1 || g > 7) continue; if (o > 0 && o < or_) { or_ = o; nr = n; } if (o < 0 && o > ol) { ol = o; nl = n; } }
      const hr = nr ? Math.max(0, (or_ - (w + nr.dimensions.width) / 2) / 2) : .8, hl = nl ? Math.max(0, (-ol - (w + nl.dimensions.width) / 2) / 2) : .8, xR = w / 2 + hr, xL = -w / 2 - hl;
      const L = (lx, lz) => [b.position.x + c * lx + s * lz, b.position.z - s * lx + c * lz];
      for (const lx of [xL, 0, xR]) { const [px, pz] = L(lx, dd); if (sdf.at(px, pz) < 3.4 || T.heightAt(px, pz) < 1.4 || T.slopeAt(px, pz) > .5) return; }
      const wood = b.archetype === 'jp_house' || b.archetype.startsWith('cn_'), gap = 4.4, push = (lx, lz, len, rot) => { const [fx, fz] = L(lx, lz); props.push({ type: 'fence', x: fx, y: T.heightAt(fx, fz), z: fz, rot, len, hedge: hedge && !wood, wood, v: bi % 3 }); };
      push((xL - gap / 2) / 2, dd, xL * -1 - gap / 2, b.rotation); push((xR + gap / 2) / 2, dd, xR - gap / 2, b.rotation);
      const sl = d + 6.2, [sx0, sz0] = L(xR, .1); if (hr > .4 && sdf.at(sx0, sz0) > 2) push(xR, .1, sl, b.rotation + Math.PI / 2);
      if (!nl && hl > .4) { const [qx, qz] = L(xL, .1); if (sdf.at(qx, qz) > 2) push(xL, .1, sl, b.rotation + Math.PI / 2); } }); }
  /* los coches aparcados nunca se solapan con las vallas (la valla manda): se retiran los que tocan algun tramo */
  { const fences = props.filter((p) => p.type === 'fence'); if (fences.length) { const fh = new Map(), FK = 24;
      for (const f of fences) { const R = f.len / 2 + 3; for (let i = Math.floor((f.x - R) / FK); i <= Math.floor((f.x + R) / FK); i++) for (let j = Math.floor((f.z - R) / FK); j <= Math.floor((f.z + R) / FK); j++) { const k = i + ',' + j; (fh.get(k) || fh.set(k, []).get(k)).push(f); } }
      const hits = (car) => { for (const f of fh.get(Math.floor(car.x / FK) + ',' + Math.floor(car.z / FK)) || []) { const cs = Math.cos(f.rot), sn = Math.sin(f.rot), dx = car.x - f.x, dz = car.z - f.z, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, hl = f.len / 2;
          /* coche: ~2.1 x 4.8 m con su eje largo en 'rot'; muestras sobre su eje en el sistema local de la valla */
          const ch = Math.cos(car.rot - f.rot), sh = Math.sin(car.rot - f.rot); for (const q of [-2.5, -1.2, 0, 1.2, 2.5]) for (const w of [-1.1, 0, 1.1]) { const px = lx + q * sh + w * ch, pz = lz + q * ch - w * sh; if (Math.abs(px) < hl + .3 && Math.abs(pz) < .6) return true; } } return false; };
      for (let i = props.length - 1; i >= 0; i--) if (props[i].type === 'car' && hits(props[i])) props.splice(i, 1); } }
  /* puertas de garaje donde una calle entra o sale de un edificio (sin rng) */
  { for (const b of buildings) { if (['torii', 'garden', 'civic_plaza', 'historic_monument', 'cn_gate', 'landing_pad', ...IDENTITY_NODOOR].includes(b.archetype)) continue; const W = b.dimensions.width / 2, D = b.dimensions.depth / 2, c = Math.cos(b.rotation), s = Math.sin(b.rotation); let n = 0;
      for (const e of graph.edges) { if (e.bridge || e.width > 12 || n >= 4) continue; const A = graph.nodes[e.a], B = graph.nodes[e.b]; if (Math.hypot(A.x - b.position.x, A.z - b.position.z) > e.length + Math.hypot(W, D) + 2 && Math.hypot(B.x - b.position.x, B.z - b.position.z) > e.length + Math.hypot(W, D) + 2) continue;
        const ax = A.x - b.position.x, az = A.z - b.position.z, dx = B.x - A.x, dz = B.z - A.z, l0x = ax * c - az * s, l0z = ax * s + az * c, ldx = dx * c - dz * s, ldz = dx * s + dz * c; let t0 = 0, t1 = 1, ok = true;
        for (const [p0, dd, h] of [[l0x, ldx, W], [l0z, ldz, D]]) { if (Math.abs(dd) < 1e-9) { if (Math.abs(p0) > h) ok = false; } else { let u = (-h - p0) / dd, v = (h - p0) / dd; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } }
        if (!ok || t1 - t0 < 3 / e.length) continue; const ux = dx / e.length, uz = dz / e.length, w = Math.min(e.width * .8, 7);
        for (const [t, sg] of [[t0, -1], [t1, 1]]) { if ((sg < 0 && t0 <= 0) || (sg > 0 && t1 >= 1)) continue; const x = A.x + dx * t + ux * sg * .05, z = A.z + dz * t + uz * sg * .05; props.push({ type: 'garage', x, y: T.heightAt(x, z), z, rot: Math.atan2(ux * sg, uz * sg), w }); n++; } } } }
  return props;
}
