import { DISTRICT_TYPES } from './factions.js';
export const DRES = 8, URBAN_R = 800; /* URBAN_R: ciudad grande (1800 m); otros tamanos: half - 100 (Pulido 57) */
const buildable = (T, x, z, maxS = .2) => { const h = T.heightAt(x, z); return h > 1.6 && T.slopeAt(x, z) < maxS; };

/* Punto central de la ciudad: el terreno edificable mas cercano al origen */
export function findCore(T) {
  let best = null, bd = 1e9;
  for (let r = 0; r < Math.min(500, T.size / 2 - 150); r += 20) for (let a = 0; a < 6.28; a += .3) { const x = Math.cos(a) * r, z = Math.sin(a) * r; if (!buildable(T, x, z, .1)) continue;
    let ok = true; for (let k = 0; k < 8; k++) { const xx = x + Math.cos(k * .785) * 60, zz = z + Math.sin(k * .785) * 60; if (T.heightAt(xx, zz) < 1.2) ok = false; } if (ok && r < bd) { bd = r; best = { x, z }; } if (best) return best; }
  return { x: 0, z: 0 };
}

export function generateDistricts(T, F, core, rng, opts = {}) {
  /* semillas: dispersion de Poisson sencilla (Pulido 57: K, minD y radio urbano segun el tamano; con 1800 m son los de siempre) */
  const hf = T.size / 2, urbanR = hf === 900 ? URBAN_R : hf - 100, seeds = [], minD = opts.minD ?? 150, K = opts.K ?? 22;
  seeds.push({ x: core.x, z: core.z, w: 1.25 });
  for (let t = 0; t < 4000 && seeds.length < K; t++) { const a = rng.range(0, 6.283), r = Math.sqrt(rng.next()) * urbanR, x = core.x + Math.cos(a) * r, z = core.z + Math.sin(a) * r;
    if (Math.abs(x) > hf - 20 || Math.abs(z) > hf - 20 || T.heightAt(x, z) < 1.2) continue; if (seeds.some((s) => Math.hypot(s.x - x, s.z - z) < minD)) continue; seeds.push({ x, z, w: rng.range(.8, 1.25) }); }
  const sumW = Object.values(F.weights).reduce((a, b) => a + b, 0), quota = {};
  DISTRICT_TYPES.forEach((t) => { quota[t] = Math.max(1, Math.round(seeds.length * F.weights[t] / sumW)); });
  quota.government = Math.min(quota.government, 2); quota.spaceport = 1; quota.military = Math.min(quota.military, 3);
  const dc = (s) => Math.hypot(s.x - core.x, s.z - core.z), hh = (s) => T.heightAt(s.x, s.z), sl = (s) => T.slopeAt(s.x, s.z);
  const nearRiver = (s) => { if (!T.river.length) return 600; let m = 1e9; for (const [rx, rz] of T.river) m = Math.min(m, Math.hypot(rx - s.x, rz - s.z)); return m; };
  const score = {
    government: (s) => -dc(s), spaceport: (s) => dc(s) * .8 - sl(s) * 3000 - hh(s) * 2, military: (s) => dc(s) - sl(s) * 400,
    industrial: (s) => dc(s) * .5 - hh(s) * 3 - nearRiver(s) * .15 - sl(s) * 600, park: (s) => (F.id === 'davion' ? 0 : sl(s) * 900) + nearRiver(s) * -.1 + (dc(s) > 120 ? 40 : -100),
    cultural: (s) => (F.id === 'kurita' ? hh(s) * 2 : 0) - Math.abs(dc(s) - 260) * .6, historical: (s) => -Math.abs(dc(s) - 200) * .8 + (F.id === 'kurita' ? hh(s) : 0),
    commercial: (s) => -dc(s) * .8 - sl(s) * 800 - hh(s) * (F.id === 'kurita' ? 2.5 : 0), residential_high: (s) => -Math.abs(dc(s) - 330) * .6 - sl(s) * 300, residential_low: (s) => dc(s) * .1 - sl(s) * 100,
  };
  const order = ['government', 'spaceport', 'military', 'industrial', 'park', 'cultural', 'historical', 'commercial', 'residential_high', 'residential_low'];
  const free = seeds.map((s, i) => i), type = new Array(seeds.length).fill(null);
  /* el nucleo siempre es gobierno */
  type[0] = 'government'; free.splice(free.indexOf(0), 1); quota.government--;
  for (const t of order) { let q = quota[t]; if (t === 'residential_low') q = free.length; while (q-- > 0 && free.length) { let bi = -1, bs = -1e18; for (const i of free) { const sc = score[t](seeds[i]); if (sc > bs) { bs = sc; bi = i; } } type[bi] = t; free.splice(free.indexOf(bi), 1); } }
  seeds.forEach((s, i) => { s.id = i; s.type = type[i] || 'residential_low'; });
  /* zona agricola: los distritos residenciales bajos mas lejanos y llanos pasan a 'agricultural' (campos y granjas, ver farmland.js) */
  { const want = Math.max(2, Math.min(4, Math.round(seeds.length * .16))), flat = (s) => { let sl2 = 0, mh = 1e9; for (let k = 0; k < 9; k++) { const x = s.x + (k ? Math.cos(k * .785) * 90 : 0), z = s.z + (k ? Math.sin(k * .785) * 90 : 0); sl2 += T.slopeAt(x, z); mh = Math.min(mh, T.heightAt(x, z)); } return { sl: sl2 / 9, mh }; };
    const pool = seeds.filter((s) => s.type === 'residential_low').map((s) => ({ s, d: dc(s), ...flat(s) })), pick = [];
    for (const [maxSl, minH, minD] of [[.12, 1.8, 300], [.2, 1.2, 240]]) { for (const c of pool.filter((c) => c.sl < maxSl && c.mh > minH && c.d > minD && !pick.includes(c)).sort((a, b) => (b.d * .5 - b.sl * 1500) - (a.d * .5 - a.sl * 1500))) if (pick.length < want) pick.push(c); }
    pick.forEach((c) => { c.s.type = 'agricultural'; }); }
  /* raster Voronoi ponderado */
  const n = Math.ceil(T.size / DRES), grid = new Int16Array(n * n).fill(-1), half = hf;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -half + (i + .5) * DRES, z = -half + (j + .5) * DRES;
    if (Math.hypot(x - core.x, z - core.z) > urbanR + 80 || T.heightAt(x, z) < .15) continue; let b = -1, bd = 1e18; for (const s of seeds) { const d = Math.hypot(x - s.x, z - s.z) / s.w; if (d < bd) { bd = d; b = s.id; } } grid[j * n + i] = b; }
  const at = (x, z) => { const i = Math.floor((x + half) / DRES), j = Math.floor((z + half) / DRES); if (i < 0 || j < 0 || i >= n || j >= n) return -1; return grid[j * n + i]; };
  const districts = seeds.map((s) => ({ id: s.id, type: s.type, seed: { x: s.x, z: s.z }, weight: s.w, cells: 0, cx: 0, cz: 0, pts: [] }));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = grid[j * n + i]; if (d < 0) continue; const D = districts[d], x = -half + (i + .5) * DRES, z = -half + (j + .5) * DRES; D.cells++; D.cx += x; D.cz += z; if ((i + j) % 3 === 0) D.pts.push([x, z]); }
  for (const D of districts) { if (!D.cells) { D.cx = D.seed.x; D.cz = D.seed.z; } else { D.cx /= D.cells; D.cz /= D.cells; } D.area = D.cells * DRES * DRES; D.polygon = hull(D.pts); delete D.pts; }
  return { districts, at, typeAt: (x, z) => { const d = at(x, z); return d < 0 ? null : districts[d].type; }, grid, n, res: DRES, core };
}
function hull(pts) { if (pts.length < 3) return pts; pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of pts.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } lo.pop(); up.pop(); return lo.concat(up); }
