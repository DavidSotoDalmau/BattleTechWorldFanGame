/* Pulido 52 · Parques, plazas y fuentes: planificacion pura (sin Three).
   world.parks = [{ id, kind:'pocket'|'neigh'|'large', style, x, z, w, d, rotation, district, districtType, seed, fountains:[diseño], layout }].
   Sitio: lotes junto a calles (como las parcelas de edificio) de distritos residenciales/comerciales/gobierno/historicos/culturales, sustituyendo
   los edificios que los ocupaban. RNG propio (S('parks')): nada de lo anterior consume azar; con config.parks=false el mundo es el de antes.
   Marco local de un parque: +z = lado de la calle (entrada), x a lo largo de la calle; mundo = (x + lx*cos + lz*sin, z - lx*sin + lz*cos), igual que los edificios. */
import { stream } from './rng.js';
import { roadSdf } from './roadSdf.js';
import { inEsplanade } from './castleRing.js';
import { FACTIONS } from './factions.js';

export const PARK_STYLES = ['barrio', 'plaza_fuente', 'parterre', 'zen', 'chino', 'estanque', 'soportales', 'arboreto', 'deportivo'];
export const FOUNTAIN_DESIGNS = ['tiered', 'bowl', 'statue', 'jets', 'cross', 'rock', 'tsukubai'];
const SIZE = { pocket: { w: [20, 34], d: [20, 32] }, neigh: { w: [40, 64], d: [36, 56] }, large: { w: [80, 108], d: [70, 96] } };
const STYLE = { /* tamaños admitidos; pocketOk: variante de bolsillo para el perfil movil */
  barrio: { mobileOk: true, sizes: ['neigh', 'large'], pocketOk: true, aff: { residential_low: 1.5, residential_high: 1.3, cultural: .8 } },
  plaza_fuente: { mobileOk: true, sizes: ['pocket', 'neigh'], pocketOk: true, aff: { commercial: 1.5, government: 1.3, historical: 1.1 } },
  parterre: { mobileOk: false, sizes: ['neigh', 'large'], pocketOk: true, aff: { government: 1.6, historical: 1.3, cultural: 1.2 } },
  zen: { mobileOk: true, sizes: ['pocket', 'neigh'], pocketOk: true, aff: { cultural: 1.6, historical: 1.4, residential_low: 1 } },
  chino: { mobileOk: false, sizes: ['neigh', 'large'], pocketOk: true, aff: { cultural: 1.4, historical: 1.4, residential_high: 1.1, government: 1.1 } },
  estanque: { mobileOk: false, sizes: ['neigh', 'large'], pocketOk: true, aff: { residential_low: 1.3, cultural: 1.2, historical: 1 } },
  soportales: { mobileOk: false, sizes: ['neigh'], min: [32, 30], dims: { w: [32, 52], d: [30, 44] }, pocketOk: false, aff: { commercial: 1.6, historical: 1.4, government: 1.2 } },
  arboreto: { mobileOk: true, sizes: ['pocket', 'neigh', 'large'], pocketOk: true, aff: { residential_low: 1.3, residential_high: 1.1 } },
  deportivo: { mobileOk: true, sizes: ['pocket', 'neigh'], pocketOk: true, aff: { residential_high: 1.5, residential_low: 1.2, commercial: .8 } },
};
/* tabla de estilos por faccion (peso base); la semilla la perturba un +-30 % */
export const STYLE_TABLE = {
  kurita: { zen: 3.2, barrio: 2, estanque: 1.8, arboreto: 2, plaza_fuente: 1.6, deportivo: 1, parterre: .35 },
  liao: { chino: 3.2, barrio: 1.8, estanque: 1.6, plaza_fuente: 1.6, arboreto: 1.6, deportivo: 1, zen: .45, parterre: .3 },
  davion: { parterre: 3, barrio: 2.4, estanque: 2, plaza_fuente: 1.6, arboreto: 1.6, deportivo: 1, soportales: .4 },
  steiner: { parterre: 2.2, barrio: 2, plaza_fuente: 2, arboreto: 2, estanque: 1.4, deportivo: 1.5, soportales: .5 },
  marik: { soportales: 3, plaza_fuente: 2.6, parterre: 1.6, barrio: 2, estanque: 1, arboreto: 1, deportivo: 1 },
};
const FOUNT_POOL = { /* fuentes por faccion (la zen siempre lleva tsukubai; el estanque chino, rock) */
  kurita: ['bowl', 'jets', 'rock', 'statue'], liao: ['rock', 'bowl', 'jets', 'cross'], davion: ['tiered', 'bowl', 'statue', 'cross'], steiner: ['bowl', 'statue', 'jets', 'cross', 'tiered'], marik: ['tiered', 'cross', 'bowl', 'jets', 'statue'],
};
const OKD = new Set(['historical', 'residential_low', 'residential_high', 'commercial', 'government', 'cultural']);
const SKIP_KIND = new Set(['imperial', 'avenue', 'castle_ring', 'castle_link', 'axis']);
const PROTECT = new Set(['norman_castle', 'gothic_cathedral', 'shrine_compound', 'baroque_palace', 'parliament_hall', 'pailou', 'city_gate', 'ceremonial_square', 'terrace_wall', 'smokestack', 'rail_siding', 'jp_palace_compound', 'jp_plaza', 'torii', 'landing_pad', 'cn_gate']);
const LAWN = { davion: '#5f8c46', steiner: '#587a4e', marik: '#86975a', kurita: '#557f45', liao: '#5a8148' };
const PAVE = { davion: '#cdbf9c', steiner: '#aeb0b2', marik: '#cba784', kurita: '#b0aa9c', liao: '#b5ada0' };
const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const toW = (p, lx, lz) => { const c = Math.cos(p.rotation), s = Math.sin(p.rotation); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; };
export const parkToWorld = toW;
export const parkObb = (p, g = 0) => ({ x: p.x, z: p.z, tx: Math.cos(p.rotation), tz: -Math.sin(p.rotation), hw: p.w / 2 + g, hd: p.d / 2 + g });
function sat(a, b) { const ax = [[a.tx, a.tz], [-a.tz, a.tx]], bx = [[b.tx, b.tz], [-b.tz, b.tx]], dx = b.x - a.x, dz = b.z - a.z;
  for (const q of ax.concat(bx)) { const ra = a.hw * Math.abs(q[0] * a.tx + q[1] * a.tz) + a.hd * Math.abs(q[0] * -a.tz + q[1] * a.tx), rb = b.hw * Math.abs(q[0] * b.tx + q[1] * b.tz) + b.hd * Math.abs(q[0] * -b.tz + q[1] * b.tx); if (Math.abs(dx * q[0] + dz * q[1]) > ra + rb) return false; } return true; }
/* (x,z) dentro del parque (con margen m) */
export function inPark(parks, x, z, m = 0) { for (const p of parks || []) { const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > (Math.hypot(p.w, p.d) / 2 + m + 1) ** 2) continue; const c = Math.cos(p.rotation), s = Math.sin(p.rotation), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < p.w / 2 + m && Math.abs(lz) < p.d / 2 + m) return p; } return null; }

/* ===================================================== PLANIFICACION ===================================================== */
export function planParks(world, rng, opts = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0, T = world.terrain, G = world.roads, Dm = world.districtAt, F = FACTIONS[world.faction], core = world.core;
  const sdf = G._sdf || (G._sdf = roadSdf(G, T.size, 1.5)), mask = world.roadMask, zones = world.zones, CS = (world.landmarks.find((l) => l.castle) || {}).castle || null, fm = world.farmland;
  const maxN = opts.max ?? 12, nB = world.buildings.length, want = Math.min(maxN, opts.count ?? clamp(Math.round(3 + nB / 110), 5, 12)), R2 = opts.radius ? opts.radius ** 2 : 1e12;
  const pocketAll = !!opts.pocketAll, large = { n: 0, max: pocketAll ? 0 : 2 }, stats = { count: 0, removed: 0, byStyle: {}, fountains: {}, tried: 0, ms: 0 };
  /* indice espacial de edificios */
  const K = 48, key = (i, j) => i * 7919 + j, bh = new Map(), brect = new Map();
  for (const b of world.buildings) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), r = { x: b.position.x, z: b.position.z, tx: c, tz: -s, hw: b.dimensions.width / 2, hd: b.dimensions.depth / 2 }; brect.set(b, r); const R = Math.hypot(r.hw, r.hd);
    for (let i = Math.floor((r.x - R) / K); i <= Math.floor((r.x + R) / K); i++) for (let j = Math.floor((r.z - R) / K); j <= Math.floor((r.z + R) / K); j++) { const k = key(i, j); (bh.get(k) || bh.set(k, []).get(k)).push(b); } }
  const gone = new Set(), parks = [];
  const removable = (b) => !b.landmark && !b.padRing && !PROTECT.has(b.archetype) && !b.plazaArcade && b.dimensions.height < 70 && b.dimensions.width * b.dimensions.depth < 2600;
  /* anclas: puntos junto a calles; cada una da un lote con su orientacion (+z hacia la calle) */
  const distOf2 = (x, z) => { const i = Dm(x, z); return i < 0 ? null : world.districts[i]; };
  const anchors = [], edges = G.edges.filter((e) => !e.bridge && e.width >= 6 && e.length > 30 && !SKIP_KIND.has(e.kind) && e.type !== 'pedestrian' && e.type !== 'military' && e.type !== 'industrial').slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const e of edges) { const A = G.nodes[e.a], B = G.nodes[e.b], L = e.length, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L; if (A.rb || B.rb) continue;
    for (let t = 14; t < L - 14; t += 14) { const mx = A.x + ux * t, mz = A.z + uz * t; if ((mx - core.x) ** 2 + (mz - core.z) ** 2 > R2) continue; for (const side of [1, -1]) { const nn = -uz * side, nz2 = ux * side, o = e.width / 2 + 3.3 + 8, dd = distOf2(mx + nn * o, mz + nz2 * o); if (dd && OKD.has(dd.type)) anchors.push({ e, A, ux, uz, t, side }); } } }
  for (let i = anchors.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [anchors[i], anchors[j]] = [anchors[j], anchors[i]]; }
  const distOf = (x, z) => { const i = Dm(x, z); return i < 0 ? null : world.districts[i]; };
  /* validacion de un lote candidato; devuelve null o { cx, cz, rot, rm:[edificios a retirar], range, D } */
  const R_ = (k) => { if (globalThis.__w) globalThis.__w[k] = (globalThis.__w[k] || 0) + 1; return null; };
  const lot = (an, w, d, lim, maxRm) => {
    const { e, A, ux, uz, t, side } = an, nx = -uz * side, nz = ux * side, off = e.width / 2 + 3.3 + d / 2, cx = A.x + ux * (t + w / 2) + nx * off, cz = A.z + uz * (t + w / 2) + nz * off, rot = Math.atan2(-nx, -nz), tx = Math.cos(rot), tz = -Math.sin(rot), hw = w / 2, hd = d / 2;
    const D = distOf(cx, cz); if (!D || !OKD.has(D.type)) return R_('dist0'); const P = (a, c) => [cx + tx * a - tz * c, cz + tz * a + tx * c]; let h0 = 1e9, h1 = -1e9;
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) { const [x, z] = P(a * hw, c * hd), dd = distOf(x, z); if (!dd || !OKD.has(dd.type)) return R_('distN'); if (mask.at(x, z) === 2) return R_('mask'); if (sdf.at(x, z) < 3) return R_('sdf'); const hh = T.heightAt(x, z); if (hh < 1.5) return R_('h'); h0 = Math.min(h0, hh); h1 = Math.max(h1, hh); if (h1 - h0 > lim) return R_('range'); for (const q of zones) if (Math.hypot(q.x - x, q.z - z) < q.r + 2) return R_('zone'); if (CS && inEsplanade(CS, x, z, 2)) return R_('castle'); }
    const rc = { x: cx, z: cz, tx, tz, hw: hw + 1.2, hd: hd + 1.2 };
    for (const q of parks) { if (sat({ ...rc, hw: hw + 22, hd: hd + 22 }, parkObb(q, 0))) return R_('space'); }
    let hmin = 1e9, hmax = -1e9; const nx2 = Math.max(2, Math.ceil(w / 3.4)), nz2 = Math.max(2, Math.ceil(d / 3.4));
    for (let i = 0; i <= nx2; i++) for (let j = 0; j <= nz2; j++) { const [x, z] = P((i / nx2 * 2 - 1) * hw, (j / nz2 * 2 - 1) * hd), h = T.heightAt(x, z); if (h < 1.5 || mask.at(x, z) === 2 || sdf.at(x, z) < 3 || (fm && fm.farms.length && fm.occupied(x, z, 3))) return null; hmin = Math.min(hmin, h); hmax = Math.max(hmax, h); }
    if (hmax - hmin > lim) return R_('range');
    for (const a of world.padAccess || []) for (let k = 0; k < a.pts.length; k += 2) if (Math.hypot(a.pts[k][0] - cx, a.pts[k][1] - cz) < Math.hypot(hw, hd) + 2 + a.width) return null;

    const rm = [], R = Math.hypot(hw, hd) + 2;
    for (let i = Math.floor((cx - R) / K); i <= Math.floor((cx + R) / K); i++) for (let j = Math.floor((cz - R) / K); j <= Math.floor((cz + R) / K); j++) for (const b of bh.get(key(i, j)) || []) { if (gone.has(b) || rm.includes(b) || !sat(rc, brect.get(b))) continue; if (!removable(b)) return R_('prot'); rm.push(b); if (rm.length > maxRm) return R_('manyrm'); }
    return { cx, cz, rot, rm, range: hmax - hmin, D };
  };
  /* estilos: sin reposicion aproximada (penaliza los ya usados) para que cada ciudad tenga >= 4 distintos */
  const tab = { ...STYLE_TABLE[world.faction] }; for (const k of Object.keys(tab)) tab[k] *= rng.range(.75, 1.3);
  const used = {}, pickStyle = () => { const L = Object.keys(tab).filter((s) => pocketAll ? STYLE[s].mobileOk : true).map((s) => [s, tab[s] * Math.pow(.38, used[s] || 0)]); return rng.weighted(L); };
  const dcount = new Map(), fd = {}; /* parques por distrito, fuentes por diseño */
  const MINC = { pocket: [20, 20], neigh: [40, 34], large: [78, 68] };
  /* holgura libre del ancla: ancho a lo largo de la calle (fw) y fondo hacia dentro (fd), solo con el SDF de calzada (barato) */
  const fitOf = (an) => { if (an.fw !== undefined) return an; const { e, A, ux, uz, t, side } = an, nx = -uz * side, nz = ux * side, o0 = e.width / 2 + 3.3; let fw = 0, fd = 0;
    for (let s = 0; s <= 80; s += 3) { const x = A.x + ux * (t + s) + nx * (o0 + 2.5), z = A.z + uz * (t + s) + nz * (o0 + 2.5); if (sdf.at(x, z) < 3 || mask.at(x, z) === 2 || T.heightAt(x, z) < 1.5) break; fw = s; }
    if (fw >= 18) for (let o = 0; o <= 100; o += 3) { const x = A.x + ux * (t + Math.min(fw, 24) / 2) + nx * (o0 + o), z = A.z + uz * (t + Math.min(fw, 24) / 2) + nz * (o0 + o); if (sdf.at(x, z) < 3 || mask.at(x, z) === 2 || T.heightAt(x, z) < 1.5) break; fd = o; }
    an.fw = fw; an.fd = fd; return an; };
  for (let n = 0, fails = 0; n < want && fails < want + 6; n++) {
    const style = pickStyle(), S = STYLE[style], allowed = pocketAll ? ['pocket'] : S.pocketOk && !S.sizes.includes('pocket') ? [...S.sizes, 'pocket'] : S.sizes;
    let best = null, bs = -1e9, tries = 0, ok = 0;
    for (let a = 0; a < anchors.length && tries < (opts.tries ?? 900) && ok < 5 && stats.tried < (opts.maxTried ?? 6000); a++) { const an = fitOf(anchors[(a + n * 131) % anchors.length]); tries++; stats.tried++;
      const minOf = (c) => (c === 'neigh' && S.min) || MINC[c], feas = allowed.filter((c) => an.fw >= minOf(c)[0] + 1 && an.fd >= minOf(c)[1] + 1 && (c !== 'large' || large.n < large.max)); if (!feas.length) continue;
      const cls = rng.weighted(feas.map((c) => [c, c === 'large' ? 1 : c === 'neigh' ? 2.2 : .7])), SZ = cls === 'neigh' && S.dims ? S.dims : SIZE[cls], mn = minOf(cls);
      let w = Math.min(rng.range(SZ.w[0], SZ.w[1]), an.fw - .8), d = Math.min(rng.range(SZ.d[0], SZ.d[1]), an.fd - .8); w = Math.max(w, mn[0]); d = Math.max(d, mn[1]); if (style === 'deportivo' && cls === 'pocket') { w = Math.min(w + 4, an.fw - .8); d = Math.min(d, 26); }
      const lim = cls === 'large' ? 3.4 : cls === 'neigh' ? 2.2 : 1.4, maxRm = cls === 'large' ? 16 : cls === 'neigh' ? 9 : 5, r = lot(an, w, d, lim, maxRm); if (!r) continue; if (r.D.type === 'commercial' && (r.rm.length > 0 || (dcount.get(r.D.id) || 0) >= 1)) continue; /* frentes comerciales continuos: como mucho una plaza por distrito y solo en solares libres */ ok++;
      const dt = r.D.type, aff = S.aff[dt] ?? .5, dc = dcount.get(r.D.id) || 0, near = parks.reduce((m, q) => Math.min(m, Math.hypot(q.x - r.cx, q.z - r.cz)), 400);
      const sc2 = rng.next() * .7 + aff * 1.1 + (dc ? -1.6 * dc : 1.8) - r.rm.length * .3 - r.range * .5 - Math.hypot(r.cx - core.x, r.cz - core.z) / 900 + Math.min(near, 320) / 320 * 1.2 + (cls === 'large' ? 1 : cls === 'neigh' ? .5 : 0);
      if (sc2 > bs) { bs = sc2; best = { ...r, w, d, cls, an }; } }
    if (!best) { used[style] = (used[style] || 0) + .5; fails++; n--; continue; }
    used[style] = (used[style] || 0) + 1; if (best.cls === 'large') large.n++;
    const id = 'park_' + String(parks.length + 1).padStart(2, '0'), p = { id, kind: best.cls, style, x: +best.cx.toFixed(2), z: +best.cz.toFixed(2), w: +best.w.toFixed(1), d: +best.d.toFixed(1), rotation: +best.rot.toFixed(4), district: best.D.id, districtType: best.D.type, seed: Math.floor(rng.next() * 1e9), fountains: [], removed: best.rm.length };
    p.y = +T.heightAt(p.x, p.z).toFixed(2); parks.push(p); dcount.set(best.D.id, (dcount.get(best.D.id) || 0) + 1); for (const b of best.rm) gone.add(b);
    p.layout = layoutPark(p, F, fd, opts); p.fountains = p.layout.feats.filter((f) => f.t === 'fountain').map((f) => f.design); for (const dsg of p.fountains) fd[dsg] = (fd[dsg] || 0) + 1;
  }
  /* cada ciudad ofrece >= 3 diseños de fuente: si faltan, los barrios y estanques sin fuente la reciben (mismo solar, mismo parque) */
  if (Object.keys(fd).length < 3) for (const p of parks) { if (Object.keys(fd).length >= 3) break; if (p.fountains.length || (p.style !== 'barrio' && p.style !== 'estanque')) continue;
    p.layout = layoutPark(p, F, fd, { ...opts, forceF: true }); p.fountains = p.layout.feats.filter((f) => f.t === 'fountain').map((f) => f.design); for (const dsg of p.fountains) fd[dsg] = (fd[dsg] || 0) + 1; }
  /* retirada de edificios y props que estorban (los demas props y edificios no cambian) */
  if (gone.size) { const keep = world.buildings.filter((b) => !gone.has(b)); world.buildings.splice(0, world.buildings.length, ...keep); }
  const props = world.props; let removedP = 0;
  for (let i = props.length - 1; i >= 0; i--) { const q = props[i]; if (q.type === 'signal') continue; const m = q.type === 'car' ? 2.2 : q.type === 'fence' ? 1.5 : q.type === 'garage' ? 3 : .6; if (inPark(parks, q.x, q.z, m)) { props.splice(i, 1); removedP++; } }
  /* arboles y farolas del parque (movil: los arboles se dibujan dentro de la malla del parque, no como props) */
  for (const p of parks) { const lite = !!opts.lite; p.lite = lite;
    if (!lite) { for (const tr of p.layout.trees) { const [x, z] = toW(p, tr.x, tr.z); props.push({ type: 'tree', kind: tr.kind, x, y: T.heightAt(x, z) + .1, z, s: tr.s, rot: tr.rot ?? (tr.x * 7.3 + tr.z * 3.1) % 6.28, park: p.id }); }
      for (const l of p.layout.feats.filter((f) => f.t === 'lamp')) { const [x, z] = toW(p, l.x, l.z); props.push({ type: 'lamp', x, y: T.heightAt(x, z) + .15, z, rot: p.rotation + (l.rot || 0), banner: false, park: p.id }); } } }
  for (const p of parks) { stats.byStyle[p.style] = (stats.byStyle[p.style] || 0) + 1; stats.removed += p.removed; }
  stats.count = parks.length; stats.fountains = fd; stats.removedProps = removedP; stats.ms = (typeof performance !== 'undefined' ? performance.now() : 0) - t0;
  return { parks, stats };
}

/* ===================================================== DISEÑO DE CADA ESTILO ===================================================== */
/* Devuelve el layout (datos puros) en coordenadas locales: lawn/paved (capas de suelo), paths (cintas), water (estanques), beds (parterres para flores.js),
   plants (matas de especies de flowers.js), trees y feats (mobiliario: bench, lamp, fountain, swing, slide, sandbox, rock, lantern, pavilion, bridge, kiosk, hedge,
   topiary, goal, court, colonnade, statue, obelisk, lotus, planter, stepping...). */
function layoutPark(p, F, fd, opts) {
  const r = stream(p.seed, 'layout'), w = p.w, d = p.d, hw = w / 2, hd = d / 2, fid = F.id, mini = p.kind === 'pocket';
  const L = { lawn: [], paved: [], paths: [], water: [], beds: [], plants: [], trees: [], feats: [], rake: [] }, items = [];
  const lawnC = LAWN[fid], paveC = PAVE[fid], vm = F.vegetation.mix || [[F.vegetation.kind, 1]];
  const tk = (list) => r.weighted(list), faction = () => tk(vm.map(([k, v]) => [k, v]));
  const occ = (x, z, rr) => items.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + rr) ** 2), mark = (x, z, rr) => { items.push({ x, z, r: rr }); };
  const inside = (x, z, m = 1.6) => Math.abs(x) < hw - m && Math.abs(z) < hd - m;
  const tree = (x, z, kind, s = 1) => { if (!inside(x, z, 1.2)) return false; L.trees.push({ x: +x.toFixed(2), z: +z.toFixed(2), kind, s: +s.toFixed(2), rot: r.range(0, 6.28) }); mark(x, z, 1.6 * s); return true; };
  const scatter = (n, kinds, rMin, sRange, avoid = () => false) => { let k = 0, tries = 0; while (k < n && tries++ < n * 14) { const x = r.range(-hw + 1.6, hw - 1.6), z = r.range(-hd + 1.6, hd - 1.6); if (occ(x, z, rMin) || avoid(x, z)) continue; if (tree(x, z, tk(kinds), r.range(sRange[0], sRange[1]))) k++; } };
  const lawnPatches = (n, dc = .08) => { for (let i = 0; i < n; i++) L.lawn.push({ shape: 'ell', cx: r.range(-hw * .6, hw * .6), cz: r.range(-hd * .6, hd * .6), hw: r.range(hw * .18, hw * .38), hd: r.range(hd * .16, hd * .34), rot: r.range(0, 3), c: shade(lawnC, r.range(-dc, dc)) }); };
  const bench = (x, z, rot) => { L.feats.push({ t: 'bench', x: +x.toFixed(2), z: +z.toFixed(2), rot }); mark(x, z, 1.1); };
  const lamp = (x, z) => { L.feats.push({ t: 'lamp', x: +x.toFixed(2), z: +z.toFixed(2) }); mark(x, z, .5); };
  const ring = (cx, cz, rx, rz, n, ph = 0) => { const o = []; for (let i = 0; i <= n; i++) { const a = ph + i / n * TAU; o.push([cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]); } return o; };
  const curve = (x0, z0, x1, z1, amp, n = 7) => { const o = [], dx = x1 - x0, dz = z1 - z0, ln = Math.hypot(dx, dz) || 1, px = -dz / ln, pz = dx / ln, ph = r.range(0, TAU); for (let i = 0; i <= n; i++) { const t = i / n, a = amp * Math.sin(t * Math.PI) * Math.sin(t * 5 + ph); o.push([x0 + dx * t + px * a, z0 + dz * t + pz * a]); } return o; };
  const fountain = (x, z, design, rr) => { L.feats.push({ t: 'fountain', design, x: +x.toFixed(2), z: +z.toFixed(2), r: +rr.toFixed(2) }); mark(x, z, rr + .6); };
  const fpick = (list) => { const pool = list.slice().sort((a, b) => (fd[a] || 0) - (fd[b] || 0) || r.next() - .5); const m = fd[pool[0]] || 0; return r.pick(pool.filter((q) => (fd[q] || 0) === m)); };
  const kindsW = { zen: [['maple', 3], ['cherry', 3], ['conifer', 1]], chino: [['willow', 3], ['cypress', 2], ['maple', 1.5]], parterre: [['cypress', 3], ['broadleaf', 1]], plaza: [['broadleaf', 2], ['cherry', fid === 'kurita' || fid === 'liao' ? 2 : 0], ['maple', 1]], estanque: [['willow', 3], ['broadleaf', 2], ['maple', 1]], sop: [['cypress', 2], ['broadleaf', 2]] };
  const entrance = (to) => { L.paths.push({ pts: [[0, hd + .8], ...to.map((q) => q)], w: 2.4, c: '#cdbf9c' }); };
  const PATHC = fid === 'steiner' ? '#b9b7b0' : fid === 'marik' ? '#d3b48c' : fid === 'liao' ? '#bdb4a4' : '#cbbd9c';
  L.lawn.push({ shape: 'rect', cx: 0, cz: 0, hw: hw - .25, hd: hd - .25, c: lawnC });
  switch (p.style) {
    case 'barrio': {
      lawnPatches(3 + (mini ? 0 : 2));
      const cz0 = hd * .04, rx = Math.max(5, hw * (p.kind === 'large' ? .34 : .37)), rz = Math.max(4.2, hd * (p.kind === 'large' ? .26 : .29)), pc = PATHC;
      L.paths.push({ pts: ring(0, cz0, rx, rz, 18), w: 2.2, c: pc }); L.paths.push({ pts: curve(0, hd + .8, 0, cz0 + rz, 1.4, 6), w: 2.6, c: pc });
      const sx = r.chance(.5) ? 1 : -1, ppx = sx * (hw * .52), ppz = -hd * .6, pw = Math.min(8.2, hw * .3), pd = Math.min(6.4, hd * .24);
      L.paved.push({ shape: 'rect', cx: ppx, cz: ppz, hw: pw, hd: pd, c: '#c4a76a' }); L.paved.push({ shape: 'rect', cx: ppx, cz: ppz + pd * .02, hw: pw - .5, hd: pd - .5, c: '#d6bf84' });
      L.paths.push({ pts: curve(sx * rx * .95, cz0 - rz * .25, ppx - sx * pw * .6, ppz + pd, 1.2, 5), w: 1.8, c: pc }); mark(ppx, ppz, Math.max(pw, pd) + 1);
      L.feats.push({ t: 'swing', x: ppx - pw * .45, z: ppz - pd * .35, rot: 0 }, { t: 'slide', x: ppx + pw * .42, z: ppz - pd * .25, rot: Math.PI }, { t: 'sandbox', x: ppx - pw * .1, z: ppz + pd * .45, w: 3.2, d: 2.6 });
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, x = Math.cos(a) * (rx + 1.9), z = cz0 + Math.sin(a) * (rz + 1.9); bench(x, z, -a + Math.PI / 2 + Math.PI); lamp(Math.cos(a + .5) * (rx + 1.6), cz0 + Math.sin(a + .5) * (rz + 1.6)); }
      const wantF = (r.chance(.4) && !mini) || opts.forceF; if (wantF) { fountain(0, cz0, fpick(FOUNT_POOL[fid].filter((q) => q !== 'rock' || !mini)), 2.1); } else { tree(0, cz0, tk(vm), 1.1); }
      for (const q of [-1, 1]) L.beds.push({ cx: q * hw * .38, cz: hd * .62, hw: 3.2, hd: 2.4, shape: 'ell', th: pickTheme(F, r), k: r.range(0, 9) });
      scatter(clamp(Math.round(w * d / (p.kind === 'large' ? 85 : 70)), 6, 70), vm, 3.3, [.9, 1.4], (x, z) => Math.abs(x) < 2 && z > cz0 - rz - 1.6 || (Math.abs(x - ppx) < pw + 1.4 && Math.abs(z - ppz) < pd + 1.4) || (Math.hypot(x / (rx + 2.6), (z - cz0) / (rz + 2.6)) < 1));
      break; }
    case 'plaza_fuente': {
      L.lawn.length = 0; const pv = paveC; L.paved.push({ shape: 'rect', cx: 0, cz: 0, hw: hw - .25, hd: hd - .25, c: shade(pv, -.05) }, { shape: 'rect', cx: 0, cz: 0, hw: hw - 2, hd: hd - 2, c: pv });
      const fr = clamp(Math.min(hw, hd) * .38, 2.6, 7.2); L.paved.push({ shape: 'ell', cx: 0, cz: 0, hw: fr + 2.6, hd: fr + 2.6, c: shade(pv, .08) }, { shape: 'ell', cx: 0, cz: 0, hw: fr + 1.4, hd: fr + 1.4, c: shade(pv, -.07) });
      const design = fpick(FOUNT_POOL[fid]); fountain(0, 0, design, fr);
      const px = hw - 4.2, pz = hd - 4.2; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { if (!mini || true) { const x = sx * px, z = sz * pz; if (Math.hypot(x, z) < fr + 4.5) continue; L.feats.push({ t: 'planter', x, z, w: 3.2, d: 3.2 }); L.beds.push({ cx: x, cz: z, hw: 1.3, hd: 1.3, shape: 'rect', y: .5, th: pickTheme(F, r), k: r.range(0, 9) }); if (!mini) tree(x, z, tk(kindsW.plaza.filter((q) => q[1] > 0)), .9); mark(x, z, 2.4); lamp(sx * (hw - 1.8), sz * (hd - 1.8)); } }
      const nb = mini ? 2 : 5; for (let k = 0; k < nb; k++) { const a = (k + .5) / nb * TAU + .2, rr = fr + 3.9, x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (z > hd - 6 && Math.abs(x) < 3.5 || !inside(x, z, 1.4) || occ(x, z, .8)) continue; bench(x, z, Math.atan2(-x, -z)); }
      if (mini) { L.paths.push({ pts: [[0, hd + .8], [0, fr + 2.6]], w: 2.2, c: shade(pv, -.12) }); }
      break; }
    case 'parterre': {
      lawnPatches(0); const gc = '#d9ccae', big = p.kind === 'large', qx = hw * .5, qz = hd * .5;
      L.paved.push({ shape: 'rect', cx: 0, cz: 0, hw: 1.5, hd: hd - .25, c: gc }, { shape: 'rect', cx: 0, cz: 0, hw: hw - .25, hd: 1.5, c: gc });
      const fr = clamp(Math.min(hw, hd) * .15, 1.8, 4.2), design = fpick(['tiered', 'cross', 'bowl', 'statue'].filter((q) => !mini || q !== 'cross')); L.paved.push({ shape: 'ell', cx: 0, cz: 0, hw: fr + 2.4, hd: fr + 2.4, c: gc }); fountain(0, 0, design, fr);
      const pat = r.pick(mini ? ['cross', 'star'] : ['cross', 'star', 'ring', 'scroll']), th = [pickTheme(F, r), pickTheme(F, r)], qw = qx - 2.4, qd = qz - 2.4;
      let qi = 0; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = sx * qx, cz = sz * qz, tq = th[qi++ % 2]; const hh = .62, hs = (x, z, ln, rot) => L.feats.push({ t: 'hedge', x: cx + x, z: cz + z, len: ln, rot, h: hh, w: .62 });
        L.beds.push({ cx, cz, hw: qw - .7, hd: qd - .7, shape: 'rect', y: .1, th: tq, k: qi * 3.1 });
        hs(0, qd, qw * 2, 0); hs(0, -qd, qw * 2, 0); hs(qw, 0, qd * 2, Math.PI / 2); hs(-qw, 0, qd * 2, Math.PI / 2);
        if (pat === 'cross') { hs(0, 0, qw * 1.9, 0); hs(0, 0, qd * 1.9, Math.PI / 2); L.feats.push({ t: 'topiary', x: cx, z: cz, s: 1, shape: 'cone' }); }
        else if (pat === 'star') { const ln = Math.min(qw, qd) * 2.5; hs(0, 0, ln, Math.PI / 4); hs(0, 0, ln, -Math.PI / 4); L.feats.push({ t: 'topiary', x: cx, z: cz, s: .9, shape: 'ball' }); }
        else if (pat === 'ring') { const n = mini ? 5 : 12, rr = Math.min(qw, qd) * .66; for (let i = 0; i < n; i++) { const a = i / n * TAU; L.feats.push({ t: 'topiary', x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr, s: .55, shape: 'ball' }); } L.feats.push({ t: 'topiary', x: cx, z: cz, s: 1, shape: 'cone' }); }
        else { const n = mini ? 8 : 12, rr = Math.min(qw, qd) * .62; for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; L.feats.push({ t: 'hedge', x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr, len: rr * TAU / n * .95, rot: -a + Math.PI / 2, h: .55, w: .5 }); } L.feats.push({ t: 'topiary', x: cx, z: cz, s: .9, shape: 'ball' }); } }
      mark(0, 0, fr + 2.6);
      for (const sx of [-1, 1]) for (let z = -hd + 4; z < hd - 3; z += big ? 7 : 8.5) { if (Math.abs(z) < 3) continue; tree(sx * (hw - 2), z, 'cypress', .95); }
      L.feats.push({ t: r.chance(.5) ? 'statue' : 'obelisk', x: 0, z: -hd + 3.2 + (mini ? 0 : 1), s: 1 });
      for (const sx of [-1, 1]) { bench(sx * (hw - 4.6), -hd * .55, -sx * Math.PI / 2); lamp(sx * 2.6, hd * .55); lamp(sx * 2.6, -hd * .55); }
      break; }
    case 'zen': {
      L.lawn[0].c = shade('#4f7a40', 0); lawnPatches(2, .06); const gw = hw - 3, gd = hd - 3;
      L.paved.push({ shape: 'rect', cx: 0, cz: 0, hw: gw + .5, hd: gd + .5, c: '#8d8778' }, { shape: 'rect', cx: 0, cz: 0, hw: gw, hd: gd, c: '#e6e0d1' });
      const nr = mini ? 2 : 3, groups = []; for (let i = 0; i < nr; i++) { let x, z, g = 0; do { x = r.range(-gw * .6, gw * .6); z = r.range(-gd * .35, gd * .45); g++; } while (g < 20 && groups.some((q) => Math.hypot(q[0] - x, q[1] - z) < 7)); groups.push([x, z]); const s0 = r.range(1.1, 1.7);
        L.feats.push({ t: 'rock', x, z, s: s0, kind: 'zen' }, { t: 'rock', x: x + 1.5, z: z + .9, s: s0 * .55, kind: 'zen' }, { t: 'rock', x: x - 1.2, z: z + 1, s: s0 * .35, kind: 'zen' }); mark(x, z, 2.4);
        for (let k = 1; k <= (mini ? 1 : 3); k++) L.rake.push({ ring: true, cx: x, cz: z, rx: 2.3 + k * .62, rz: 1.9 + k * .52 }); }
      for (let z = -gd + 1.2; z < gd - .8; z += mini ? 1.5 : .62) { L.rake.push({ cx: 0, cz: z, hw: gw - .8, hd: .1, skip: groups.map((q) => [q[0], q[1], 4.6, 4.1]) }); }
      const sx = r.chance(.5) ? 1 : -1, pts = curve(0, hd + .8, sx * gw * .5, -gd + 2, 2, 6); L.paths.push({ pts: [[0, hd + .8], [0, gd + .2]], w: 2.0, c: '#a29b8a' }); L.feats.push({ t: 'stepping', pts: pts.slice(2).filter((_, i) => !mini || i % 2 === 0), r: .34 });
      const tx0 = sx * (hw - 4.2), tz0 = -hd + 4.2; fountain(tx0, tz0, 'tsukubai', 1.5); L.paved.push({ shape: 'ell', cx: tx0, cz: tz0, hw: 3.4, hd: 3.2, c: '#7e7a6e' });
      for (let k = 0; k < (mini ? 1 : 3); k++) { const a = r.range(0, TAU); L.feats.push({ t: 'lantern', x: clamp(Math.cos(a) * gw * .8, -hw + 2, hw - 2), z: clamp(Math.sin(a) * gd * .8, -hd + 2, hd - 2), s: 1 }); }
      const tk2 = [['maple', 3], ['cherry', 3], ['conifer', .7]]; tree(-sx * (hw - 3), -hd + 3.6, 'maple', 1.15); tree(-sx * (hw - 2.6), hd * .3, 'cherry', 1.05); if (!mini) { tree(sx * (hw - 2.6), hd * .55, 'cherry', 1); scatter(3, tk2, 4, [.9, 1.2], (x, z) => Math.abs(x) < gw && Math.abs(z) < gd); }
      for (const q of [-1, 1]) L.plants.push({ sp: 'bamboo', cx: q * (hw - 2.4), cz: -hd + 2.2, r: 1.6, n: mini ? 5 : 9 });
      L.plants.push({ sp: 'moss', cx: -sx * (hw - 3), cz: -hd + 3.6, r: 2.4, n: 10 }, { sp: 'fern', cx: sx * (hw - 3), cz: hd * .5, r: 1.8, n: 6 }); L.beds.push({ cx: -sx * (hw - 3), cz: hd * .65, hw: 2.4, hd: 1.8, shape: 'ell', th: { low: 'iris', mid: 'azalea', tall: 'azalea' }, k: 3.3 });
      break; }
    case 'chino': {
      lawnPatches(3, .06); const big = p.kind === 'large', px = r.range(-.06, .06) * w, pz = -hd * .1, prx = hw * (big ? .5 : .52), prz = hd * .38;
      L.water.push({ cx: px, cz: pz, rx: prx, rz: prz, rot: 0 }, { cx: px + prx * .55, cz: pz - prz * .45, rx: prx * .5, rz: prz * .62, rot: .5 }, { cx: px - prx * .5, cz: pz + prz * .35, rx: prx * .45, rz: prz * .55, rot: -.4 });
      const zz = [], n = mini ? 3 : 5, x0 = px - prx * .85, x1 = px + prx * .85, zc = pz + prz * .1; for (let i = 0; i <= n; i++) zz.push([lerp(x0, x1, i / n), zc + (i % 2 ? 1 : -1) * 1.5]); L.feats.push({ t: 'bridge', kind: 'zigzag', pts: zz, w: 1.7 });
      const pvx = px + prx * .5, pvz = Math.max(-hd + 4.6, pz - prz - 4.2); L.feats.push({ t: 'pavilion', x: pvx, z: pvz, rot: 0, w: mini ? 4 : 5.2, d: mini ? 4 : 5.2, style: 'cn' }); mark(pvx, pvz, 4.4);
      L.paths.push({ pts: curve(0, hd + .8, x0 - 2.2, zc + 2, 3, 7), w: 2.2, c: '#bdb4a4' }, { pts: curve(x1 + 2.2, zc - 2, pvx, pvz + 3.6, 2, 6), w: 2, c: '#bdb4a4' }); mark(px, pz, prx * .6);
      L.paved.push({ shape: 'rect', cx: pvx, cz: pvz, hw: 3.8, hd: 3.8, c: '#a59d8e' });
      L.feats.push({ t: 'rock', x: px - prx * .92, z: pz - prz * .5, s: 2.1, kind: 'taihu' }, { t: 'rock', x: px + prx * .1, z: pz - prz * 1.02, s: 1.7, kind: 'taihu' }, { t: 'rock', x: px - prx * .2, z: pz + prz * 1.04, s: 1.5, kind: 'taihu' }); if (big) L.feats.push({ t: 'rock', x: px + prx * 1.02, z: pz + prz * .3, s: 1.9, kind: 'taihu' });
      for (let k = 0; k < (mini ? 3 : 11); k++) { const a = r.range(0, TAU), rr = Math.sqrt(r.next()) * .8; L.feats.push({ t: 'lotus', x: px + Math.cos(a) * prx * rr * .9, z: pz + Math.sin(a) * prz * rr * .9, s: r.range(.5, .9) }); }
      tree(px - prx * 1.08, pz + prz * .2, 'willow', 1.2); tree(px + prx * 1.1, pz + prz * .2, 'willow', 1.1); tree(-hw + 3, -hd + 3, 'cypress', 1); tree(hw - 3, -hd + 3.2, 'cypress', 1); if (!mini) scatter(big ? 14 : 6, kindsW.chino, 4, [.9, 1.3], (x, z) => Math.hypot((x - px) / (prx * 1.25), (z - pz) / (prz * 1.3)) < 1);
      for (const [x, z] of [[-hw + 2.6, hd * .1], [hw - 2.6, -hd * .4]]) L.plants.push({ sp: 'bamboo', cx: x, cz: z, r: 1.7, n: 9 }); L.feats.push({ t: 'lantern', x: x0 - 1.4, z: zc + 3, s: 1, red: true }, { t: 'lantern', x: x1 + 1.4, z: zc - 3, s: 1, red: true });
      bench(px - prx * .3, pz + prz + 2.4, Math.PI); bench(px + prx * .7, pz + prz + 2.2, Math.PI); L.beds.push({ cx: px - prx * 1.0, cz: pz - prz * .1, hw: 2.4, hd: 2, shape: 'ell', th: { low: 'lily', mid: 'cosmos', tall: 'hydrangea' }, k: 5.1 });
      if (big) { lamp(x0 - 2.2, zc + 2); lamp(x1 + 2.2, zc - 2); } break; }
    case 'estanque': {
      lawnPatches(3, .07); const big = p.kind === 'large', cz0 = -hd * .08, rx = hw * (big ? .46 : .5), rz = hd * .36;
      L.water.push({ cx: 0, cz: cz0, rx, rz, rot: 0 }); if (!mini) L.water.push({ cx: rx * .45, cz: cz0 + rz * .25, rx: rx * .52, rz: rz * .72, rot: .35 });
      L.paths.push({ pts: ring(0, cz0, rx + 3.6, rz + 3.6, 22), w: 2.2, c: PATHC }, { pts: curve(0, hd + .8, 0, cz0 + rz + 3.6, 1.4, 5), w: 2.6, c: PATHC });
      const bx = -rx * .35; L.feats.push({ t: 'bridge', kind: 'wood', pts: [[bx, cz0 + rz + 1.2], [bx, cz0 - rz - 1.2]], w: 2.3 }); mark(0, cz0, rx * .7);
      if ((r.chance(.5) && !mini) || opts.forceF) { fountain(rx * .35, cz0 + rz * .05, fpick(['jets', 'bowl', 'rock']), 1.6); } else L.feats.push({ t: 'rock', x: rx * .3, z: cz0, s: 1.2, kind: 'boulder' }, { t: 'rock', x: rx * .3 + 1.1, z: cz0 + .5, s: .7, kind: 'boulder' });
      for (let k = 0; k < 5; k++) { const a = Math.PI / 5 + k * TAU / 5.2, x = Math.cos(a) * (rx + 5.4), z = cz0 + Math.sin(a) * (rz + 5.4); if (z > hd - 3.5 && Math.abs(x) < 4.5) continue; bench(x, z, Math.atan2(-x, -(z - cz0))); lamp(Math.cos(a + .6) * (rx + 5), cz0 + Math.sin(a + .6) * (rz + 5)); }
      tree(-rx * .95, cz0 - rz * .75, 'willow', 1.3); tree(rx * 1.05, cz0 - rz * .5, 'willow', 1.2); tree(-hw + 3.4, cz0 + rz + 2, 'willow', 1.15);
      for (const q of [-1, 1]) L.beds.push({ cx: q * rx * .72, cz: cz0 + rz * .95, hw: 3, hd: 1.8, shape: 'ell', th: { low: 'iris', mid: 'lily', tall: 'hydrangea' }, k: q * 2.7 + 5 });
      scatter(big ? 22 : 9, kindsW.estanque, 3.6, [.9, 1.4], (x, z) => Math.hypot(x / (rx + 7), (z - cz0) / (rz + 7)) < 1 || (Math.abs(x) < 2.4 && z > 0));
      break; }
    case 'soportales': {
      L.lawn.length = 0; const pv = paveC; L.paved.push({ shape: 'rect', cx: 0, cz: 0, hw: hw - .25, hd: hd - .25, c: shade(pv, -.04) }, { shape: 'rect', cx: 0, cz: 0, hw: hw - 3.8, hd: hd - 3.8, c: shade(pv, .06) });
      const kz = -hd * .04, kr = clamp(Math.min(hw, hd) * .15, 2.8, 4); L.paved.push({ shape: 'ell', cx: 0, cz: kz, hw: kr + 2.6, hd: kr + 2.6, c: shade(pv, -.1) }, { shape: 'ell', cx: 0, cz: kz, hw: kr + 1.4, hd: kr + 1.4, c: shade(pv, .1) });
      L.feats.push({ t: 'kiosk', x: 0, z: kz, r: kr }); mark(0, kz, kr + 1.8);
      const fz = hd * .5, fr = clamp(Math.min(hw, hd) * .09, 1.7, 2.6); fountain(0, fz, fpick(['bowl', 'cross', 'jets', 'tiered']), fr);
      L.feats.push({ t: 'colonnade', x: 0, z: -hd + 3.2, len: w - 3, rot: 0, wall: true }, { t: 'colonnade', x: -hw + 3.2, z: -hd * .1, len: hd * 1.15, rot: Math.PI / 2, wall: true }, { t: 'colonnade', x: hw - 3.2, z: -hd * .1, len: hd * 1.15, rot: -Math.PI / 2, wall: true });
      for (const [x, z, rot] of [[-hw * .4, -hd + 4.4, 0], [hw * .4, -hd + 4.4, 0], [-hw + 4.4, -hd * .3, Math.PI / 2], [hw - 4.4, -hd * .3, Math.PI / 2]]) bench(x, z, rot + Math.PI * (x < 0 && rot ? 1 : 0));
      for (const sx of [-1, 1]) { const x = sx * (hw * .55), z = hd * .45; L.feats.push({ t: 'planter', x, z, w: 2.4, d: 2.4, tub: true }); tree(x, z, r.pick(['cypress', 'broadleaf']), .85); lamp(sx * (hw - 1.8), hd - 2); lamp(sx * hw * .3, -hd * .3 + 1); }
      L.beds.push({ cx: 0, cz: fz + fr + 2.6, hw: 4.4, hd: 1.2, shape: 'rect', y: .1, th: pickTheme(F, r), k: 1.9 }); L.feats.push({ t: 'planter', x: 0, z: fz + fr + 2.6, w: 9.6, d: 2.8 }); break; }
    case 'arboreto': {
      lawnPatches(4, .09); const kinds = fid === 'steiner' ? [['conifer', 4], ['broadleaf', 2], ['maple', 1]] : fid === 'davion' ? [['broadleaf', 4], ['maple', 1], ['willow', 1]] : fid === 'kurita' ? [['maple', 3], ['cherry', 3], ['conifer', 2]] : fid === 'liao' ? [['willow', 2], ['cypress', 2], ['maple', 2], ['broadleaf', 1]] : [['broadleaf', 3], ['cypress', 3], ['maple', 1]];
      const sx = r.chance(.5) ? 1 : -1, pts = curve(0, hd + .8, sx * hw * .45, -hd * .9, hw * .35, 9); L.paths.push({ pts, w: 1.9, c: '#a99c80' });
      const cl = []; for (let k = 0; k < (mini ? 1 : 2); k++) { const t = mini ? .55 : .35 + k * .35, q = pts[Math.round(t * (pts.length - 1))]; cl.push(q); bench(q[0] + 1.7, q[1], -Math.PI / 2); L.feats.push({ t: 'rock', x: q[0] - 2.1, z: q[1] + .5, s: .8, kind: 'boulder' }); mark(q[0], q[1], 3.2); }
      const nearPath = (x, z) => pts.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2.6) || (z > hd - 3 && Math.abs(x) < 3);
      scatter(clamp(Math.round(w * d / (mini ? 26 : p.kind === 'large' ? 32 : 30) * (opts && opts.lite ? .55 : 1)), 8, 110), kinds, 2.5, [.85, 1.45], nearPath);
      L.plants.push({ sp: fid === 'kurita' || fid === 'liao' ? 'fern' : 'daisy', cx: sx * -hw * .3, cz: -hd * .3, r: 3.2, n: 12 }, { sp: fid === 'kurita' || fid === 'liao' ? 'moss' : 'lavender', cx: sx * hw * .2, cz: hd * .2, r: 2.4, n: 9 });
      lamp(1.9, hd - 2.4); lamp(-1.9, hd - 2.4); break; }
    default: { /* deportivo */
      lawnPatches(2, .05); const sport = r.pick(['futbol', 'baloncesto']), cw = hw - 3.6, ch = hd - 4.4, big = !mini;
      L.paths.push({ pts: [[0, hd + .8], [0, ch + 1.6]], w: 2.2, c: '#a8a08e' });
      L.paved.push({ shape: 'rect', cx: 0, cz: -.5, hw: cw + 1.2, hd: ch + 1.2, c: sport === 'futbol' ? '#6a7d5c' : '#7c7e7c' }, { shape: 'rect', cx: 0, cz: -.5, hw: cw, hd: ch, c: sport === 'futbol' ? '#4f8f3d' : (r.chance(.5) ? '#a8503c' : '#3f6c9a') });
      L.feats.push({ t: 'court', cx: 0, cz: -.5, hw: cw - .6, hd: ch - .6, sport });
      if (sport === 'futbol') { L.feats.push({ t: 'goal', x: 0, z: -.5 - ch + .6, rot: 0 }, { t: 'goal', x: 0, z: -.5 + ch - .6, rot: Math.PI }); } else { L.feats.push({ t: 'hoop', x: 0, z: -.5 - ch + 1, rot: 0 }, { t: 'hoop', x: 0, z: -.5 + ch - 1, rot: Math.PI }); }
      if (big) L.feats.push({ t: 'bleacher', x: hw - 2.2, z: -.5, rot: -Math.PI / 2, len: Math.min(10, ch * 1.2) });
      bench(-(hw - 1.6), -.5 + 3, Math.PI / 2); bench(-(hw - 1.6), -.5 - 3, Math.PI / 2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamp(sx * (hw - 1.2), sz * (hd - 1.6));
      for (const sx of [-1, 1]) { tree(sx * (hw - 1.4), -hd + 1.8, tk(vm), .9); } if (big) scatter(4, vm, 3, [.9, 1.2], (x, z) => Math.abs(x) < cw + 1.4 && Math.abs(z) < ch + 1.4);
      break; }
  }
  /* parterres de flores, tiestos y vallas bajas no bloquean: nada de vallas */
  return L;
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let rr = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; const f = (v) => clamp(Math.round(v * (1 + k)), 0, 255); rr = f(rr); g = f(g); b = f(b); return '#' + ((1 << 24) + (rr << 16) + (g << 8) + b).toString(16).slice(1); }
const THEMES = {
  davion: [{ low: 'tulip', mid: 'lavender', tall: 'rose' }, { low: 'daisy', mid: 'cosmos', tall: 'hydrangea' }, { low: 'poppy', mid: 'lavender', tall: 'rose' }],
  steiner: [{ low: 'daisy', mid: 'lavender', tall: 'hydrangea' }, { low: 'tulip', mid: 'cosmos', tall: 'rose' }],
  marik: [{ low: 'poppy', mid: 'lavender', tall: 'rose' }, { low: 'tulip', mid: 'cosmos', tall: 'hydrangea' }, { low: 'daisy', mid: 'lavender', tall: 'rose' }],
  kurita: [{ low: 'iris', mid: 'cosmos', tall: 'azalea' }, { low: 'daisy', mid: 'lily', tall: 'hydrangea' }],
  liao: [{ low: 'daisy', mid: 'lily', tall: 'azalea' }, { low: 'tulip', mid: 'cosmos', tall: 'hydrangea' }, { low: 'iris', mid: 'cosmos', tall: 'rose' }],
};
function pickTheme(F, r) { return r.pick(THEMES[F.id] || THEMES.davion); }
