/* Iluminacion del distrito comercial.
   - commercialLampProps: farolas adicionales (props 'lamp' con commercial:true) en las calles comerciales; se anaden desde world.js al modelo de mundo,
     asi usan el sistema de farolas existente de viewer.js (geometria, cabeza luminosa, charco, cono y candidatas a foco real).
   - createCommercialLights: escaparates/carteles/toldos/neones emisivos de malls y tiendas, guirnaldas con bombillas, halos aditivos y charcos de luz.
     Sin PointLights nuevas: lo lejano es emisivo + sprites aditivos; los focos reales siguen siendo los 6 mas cercanos (aqui solo se refuerzan). */
import * as THREE from 'three';
import { roadSdf } from './roadSdf.js';
import { shopfrontPrims } from './mallGeo.js';
import { venuePrims } from './venueGeo.js';
import { FACTIONS } from './factions.js';
import { SM } from './mat.js';

const COMM = (Dm, x, z) => { const d = Dm.at(x, z); return d >= 0 && Dm.districts[d].type === 'commercial'; };
export const SPACING = 11;

export function commercialLampProps(T, Dm, graph, props, buildings, zones) {
  const out = [], sdf = graph._sdf || (graph._sdf = roadSdf(graph, T.size, 1.5)), K = 40, grid = new Map(), HK = 8, hh = new Map();
  for (const b of buildings) { const R = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 2; for (let i = Math.floor((b.position.x - R) / K); i <= Math.floor((b.position.x + R) / K); i++) for (let j = Math.floor((b.position.z - R) / K); j <= Math.floor((b.position.z + R) / K); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(b); } }
  const inB = (x, z, m) => { const l = grid.get(Math.floor(x / K) + ',' + Math.floor(z / K)); if (!l) return false; for (const b of l) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = x - b.position.x, dz = z - b.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < b.dimensions.width / 2 + m && Math.abs(lz) < b.dimensions.depth / 2 + m) return true; } return false; };
  const add = (p, r) => { const k = Math.floor(p.x / HK) + ',' + Math.floor(p.z / HK); (hh.get(k) || hh.set(k, []).get(k)).push({ x: p.x, z: p.z, r }); };
  const near = (x, z) => { for (let i = Math.floor((x - 7) / HK); i <= Math.floor((x + 7) / HK); i++) for (let j = Math.floor((z - 7) / HK); j <= Math.floor((z + 7) / HK); j++) for (const q of hh.get(i + ',' + j) || []) if (Math.hypot(q.x - x, q.z - z) < q.r) return true; return false; };
  for (const p of props) if (p.type === 'lamp') add(p, 5); else if (p.type === 'tree') add(p, 2.4); else if (p.type === 'signal') add(p, 3);
  for (const e of graph.edges) { if (e.bridge || e.length < 24 || e.width < 6 || e.type === 'pedestrian' || e.type === 'military') continue; const A = graph.nodes[e.a], B = graph.nodes[e.b], ux = (B.x - A.x) / e.length, uz = (B.z - A.z) / e.length;
    const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; if (!COMM(Dm, mx + -uz * 14, mz + ux * 14) && !COMM(Dm, mx + uz * 14, mz - ux * 14) && !COMM(Dm, mx, mz)) continue;
    let k = 0; for (let t = 12; t < e.length - 12; t += SPACING, k++) for (const side of [1, -1]) { const nx = -uz * side, nz = ux * side, off = e.width / 2 + .9, x = A.x + ux * t + nx * off, z = A.z + uz * t + nz * off;
      const sd = sdf.at(x, z); if (!(sd > .5 && sd < 2.6) || T.heightAt(x, z) < 1.4 || T.slopeAt(x, z) > .5 || near(x, z) || inB(x, z, .5)) continue; if (zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r)) continue;
      const p = { type: 'lamp', x, y: T.heightAt(x, z) + .15, z, rot: Math.atan2(-nx, -nz), banner: false, commercial: true, pk: e.id + ':' + k, side }; out.push(p); add(p, 5); } }
  return out;
}

/* --- coleccion de primitivas emisivas en coordenadas de mundo --- */
const col = new THREE.Color(), col2 = new THREE.Color();
function newSink() { return { pos: [], nor: [], col: [], emi: [], fk: [] }; }
const BOXF = [[[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1], [1, 0, 0]], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1], [-1, 0, 0]], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1], [0, 1, 0]], [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1], [0, -1, 0]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [0, 0, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [0, 0, -1]]];
function makeP(S, bx, by, bz, rot) {
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const colors = (o) => { col.set(o.c || '#888888'); const e = o.e || 0, d = o.d ?? (e ? .15 : 0); if (o.em) col2.set(o.em); else col2.copy(col); return [col.r, col.g, col.b, col2.r * e, col2.g * e, col2.b * e, d]; };
  const rotv = (v, o) => { let [x, y, z] = v; if (o.rz) { const c = Math.cos(o.rz), s = Math.sin(o.rz); [x, y] = [x * c - y * s, x * s + y * c]; } if (o.rx) { const c = Math.cos(o.rx), s = Math.sin(o.rx); [y, z] = [y * c - z * s, y * s + z * c]; } if (o.ry) { const c = Math.cos(o.ry), s = Math.sin(o.ry); [x, z] = [x * c + z * s, -x * s + z * c]; } return [x, y, z]; };
  const vert = (p, n, k, fk) => { S.pos.push(bx + p[0] * cr + p[2] * sr, by + p[1], bz - p[0] * sr + p[2] * cr); S.nor.push(n[0] * cr + n[2] * sr, n[1], -n[0] * sr + n[2] * cr); S.col.push(k[0], k[1], k[2]); S.emi.push(k[3], k[4], k[5], k[6]); S.fk.push(fk); };
  return {
    box(cx, cy, cz, sx, sy, sz, o = {}) { const k = colors(o), fk = o.fk || 0;
      for (const f of BOXF) { const n = rotv(f[4], o), c = [0, 1, 2, 3].map((i) => { const q = f[i], v = rotv([q[0] * sx / 2, q[1] * sy / 2, q[2] * sz / 2], o); return [cx + v[0], cy + v[1], cz + v[2]]; }); for (const i of [0, 1, 2, 0, 2, 3]) vert(c[i], n, k, fk); } },
    disc(cx, cy, cz, r, o = {}) { const k = colors(o), fk = o.fk || 0, seg = o.seg || 14, n = o.ry ? rotv([0, 0, 1], o) : [0, 0, 1], ctr = [cx, cy, cz], pt = (a) => { if (!o.ry) return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz]; const q = rotv([Math.cos(a) * r, Math.sin(a) * r, 0], o); return [cx + q[0], cy + q[1], cz + q[2]]; }; /* ry: disco girado (fachadas de lados distintos del frente) */
      for (let i = 0; i < seg; i++) { const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832; vert(ctr, n, k, fk); vert(pt(a0), n, k, fk); vert(pt(a1), n, k, fk); } },
  };
}
const geoOf = (S) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(S.col, 3)); g.setAttribute('emi', new THREE.Float32BufferAttribute(S.emi, 4)); g.setAttribute('fk', new THREE.Float32BufferAttribute(S.fk, 1)); return g; };
const radial = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, a] of stops) gr.addColorStop(o, `rgba(255,255,255,${a})`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const WARM = '#ffd9a0', BULBS = ['#ffd9a0', '#ff8fb0', '#8fd4ff', '#ffe27a', '#b0ff9a'];

/* opt = null en escritorio (comportamiento de siempre). En movil nivel 0 (Pulido 48) opt = { maxHalos, maxPools, chunk }: material Lambert, chunks grandes (menos draw calls),
   y los halos/charcos se recortan de forma determinista (los mas cercanos al nucleo; las bombillas de guirnalda al final). Siguen siendo 1 draw call por tipo, sin luces reales. */
/* Pulido 83: version por pasos (cede el control cada ~12 tiendas); createCommercialLights es la sync de siempre */
export function createCommercialLights(...a) { const it = createCommercialLightsGen(...a); let r; while (!(r = it.next()).done); return r.value; }
export function* createCommercialLightsGen(V, w, group, opt = null) {
  let _n = 0; const YC = ['Árboles, coches y farolas', .76];
  const F = FACTIONS[w.faction], hT = w.terrain.heightAt, CH = opt ? opt.chunk : 150, chunks = new Map(), halos = [], pools = [], U = { glow: { value: 0 }, t: { value: 0 } };
  let shops = w.buildings.filter((b) => b.archetype === 'shop_row' || b.archetype === 'shopping_mall');
  if (opt && opt.maxShops && shops.length > opt.maxShops) { const c0 = w.core, d2 = (b) => (b.position.x - c0.x) ** 2 + (b.position.z - c0.z) ** 2; shops = shops.map((b, i) => [b, i]).sort((A, B) => d2(A[0]) - d2(B[0]) || A[1] - B[1]).slice(0, opt.maxShops).map((q) => q[0]); } /* movil: solo las tiendas mas cercanas al nucleo */
  const wp = (b, x, z) => { const c = Math.cos(b.rotation), s = Math.sin(b.rotation); return [b.position.x + x * c + z * s, b.position.z - x * s + z * c]; };
  for (const b of shops) { if (++_n % 12 === 0) yield YC; const key = Math.floor(b.position.x / CH) + ',' + Math.floor(b.position.z / CH); let S = chunks.get(key); if (!S) chunks.set(key, S = newSink());
    const out = { glow: [], halo: [], pool: [] }; shopfrontPrims(makeP(S, b.position.x, b.position.y, b.position.z, b.rotation), b, F.palette, out);
    for (const g of out.glow) { const [x, z] = wp(b, g.x, g.z); pools.push({ x, z, sx: g.w * 1.15, sz: g.d, rot: b.rotation, col: g.col, k: .38 }); }
    for (const q of out.pool) { const [x, z] = wp(b, q.x, q.z); pools.push({ x, z, sx: q.r * 1.6, sz: q.r * 1.6, rot: b.rotation, col: q.col, k: q.k }); }
    for (const q of out.halo) { const [x, z] = wp(b, q[0], q[2]); halos.push({ x, y: b.position.y + q[1], z, s: q[3] * 2.2, col: q[4] || WARM, k: .8 }); } }
  /* Pulido 54: locales de ocio (fachadas, neones, linternas): mismos chunks, mismo material y mismos halos/charcos; en movil solo los mas cercanos al nucleo */
  let venues = w.venues || []; if (opt && opt.maxVenues !== undefined && venues.length > opt.maxVenues) { const c0 = w.core, d2 = (q) => (q.x - c0.x) ** 2 + (q.z - c0.z) ** 2; venues = venues.map((q, i) => [q, i]).sort((A, B) => d2(A[0]) - d2(B[0]) || A[1] - B[1]).slice(0, opt.maxVenues).map((q) => q[0]); }
  for (const v of venues) { if (++_n % 12 === 0) yield YC; const key = Math.floor(v.x / CH) + ',' + Math.floor(v.z / CH); let S = chunks.get(key); if (!S) chunks.set(key, S = newSink());
    const out = { glow: [], halo: [], pool: [] }, cv = Math.cos(v.rot), sv = Math.sin(v.rot), wq = (x, z) => [v.x + x * cv + z * sv, v.z - x * sv + z * cv]; venuePrims(makeP(S, v.x, v.y, v.z, v.rot), v, out);
    for (const q of out.pool) { const [x, z] = wq(q.x, q.z); pools.push({ x, z, sx: q.r * 1.6, sz: q.r * 1.6, rot: v.rot, col: q.col, k: q.k }); }
    for (const q of out.halo) { const [x, z] = wq(q[0], q[2]); halos.push({ x, y: v.y + q[1], z, s: q[3] * 2.2, col: q[4] || WARM, k: .8 }); } }
  /* material emisivo: la emision (rgb*e) crece con la hora; a = fraccion que se mantiene de dia */
  const mat = opt ? SM({ vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .15, side: THREE.DoubleSide }); mat.customProgramCacheKey = () => 'comshop';
  mat.onBeforeCompile = (sh) => { sh.uniforms.uGlow = U.glow; sh.uniforms.uT = U.t;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 emi; attribute float fk; varying vec4 vEmi; varying float vFk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEmi = emi; vFk = fk;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vEmi; varying float vFk; uniform float uGlow, uT;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float f = 1.; if (vFk > .5) { float s = floor(uT * 7. + vFk * 13.); f = mix(1., .16, step(.9, fract(sin(s * 12.9898 + vFk * 78.233 + vEmi.r * 31.) * 43758.5453))); }
        totalEmissiveRadiance += vEmi.rgb * (vEmi.a + (1. - vEmi.a) * uGlow) * f; }`); };
  (V.extraMats || (V.extraMats = [])).push(mat);
  const meshes = []; let tris = 0;
  for (const [key, S] of chunks) { if (!S.pos.length) continue; const m = new THREE.Mesh(geoOf(S), mat); m.castShadow = false; m.receiveShadow = true; if (opt) { const [kx, kz] = key.split(',').map(Number); m.userData.c = [(kx + .5) * CH, (kz + .5) * CH]; } group.add(m); meshes.push(m); tris += S.pos.length / 9; }

  /* farolas comerciales: halos, charcos grandes y guirnaldas entre farolas enfrentadas */
  const lamps = w.props.filter((p) => p.type === 'lamp'), com = lamps.filter((p) => p.commercial), byPk = new Map(), headKey = new Set(), head = (p) => [p.x + Math.sin(p.rot) * 1.55, p.y + 6.14, p.z + Math.cos(p.rot) * 1.55];
  for (const p of com) { const [hx, hy, hz] = head(p); halos.push({ x: hx, y: hy, z: hz, s: 6.5, col: '#ffcf8a', k: 1 }); pools.push({ x: hx, z: hz, sx: 17, sz: 17, rot: 0, col: '#ffc684', k: .34 }); headKey.add(Math.round(hx * 10) + ',' + Math.round(hz * 10)); (byPk.get(p.pk) || byPk.set(p.pk, []).get(p.pk)).push([hx, hy, hz]); }
  /* mejora tambien las farolas normales cercanas a tiendas: halo suave */
  const isCom = (x, z) => w.districtAt(x, z) >= 0 && w.districts[w.districtAt(x, z)].type === 'commercial';
  for (const p of lamps) if (!p.commercial && isCom(p.x, p.z)) { const [hx, hy, hz] = head(p); halos.push({ x: hx, y: hy, z: hz, s: 5, col: '#ffcf8a', k: .9 }); pools.push({ x: hx, z: hz, sx: 15, sz: 15, rot: 0, col: '#ffc684', k: .26 }); headKey.add(Math.round(hx * 10) + ',' + Math.round(hz * 10)); }
  const wire = [], wcol = [], pen = [], pcol = [], mkc = (h) => col.set(h);
  for (const pair of byPk.values()) { if (pair.length !== 2) continue; const [a, b] = pair, L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (L < 5 || L > 24) continue; const sag = 1.0 + L * .03, N = 10, pt = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];
    for (let i = 0; i < N; i++) { wire.push(...pt(i / N), ...pt((i + 1) / N)); wcol.push(.1, .1, .11, .1, .1, .11); }
    const nb = Math.max(3, Math.floor(L / 1.5)); for (let i = 1; i < nb; i++) { const u = i / nb, q = pt(u); halos.push({ x: q[0], y: q[1] - .12, z: q[2], s: 1.1, col: BULBS[(i + Math.floor(Math.abs(a[0]))) % 5], k: 1, bulb: true });
      if (i % 2 === 0) { const hw = .22, p0 = pt(u - .012), p1 = pt(u + .012); mkc(['#e63946', '#f4a261', '#2a9d8f', '#ffbe0b', '#3a86ff', '#ff006e'][(i + Math.floor(Math.abs(a[2]))) % 6]); pen.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], q[0], q[1] - .5, q[2]); for (let k = 0; k < 3; k++) pcol.push(col.r, col.g, col.b); } } }
  let garlands = null, pennants = null;
  if (wire.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(wcol, 3)); garlands = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true })); garlands.frustumCulled = false; group.add(garlands); }
  if (pen.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pen, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(pcol, 3)); g.computeVertexNormals(); pennants = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); pennants.frustumCulled = false; group.add(pennants); }

  if (opt) { /* recorte determinista del nivel movil */
    const c0 = w.core, d2 = (q) => (q.x - c0.x) ** 2 + (q.z - c0.z) ** 2, ord = (a) => a.map((q, i) => [q, i]).sort((A, B) => (A[0].bulb ? 1 : 0) - (B[0].bulb ? 1 : 0) || d2(A[0]) - d2(B[0]) || A[1] - B[1]).map((q) => q[0]);
    const h2 = ord(halos).slice(0, opt.maxHalos), p2 = ord(pools).slice(0, opt.maxPools); halos.length = 0; halos.push(...h2); pools.length = 0; pools.push(...p2); }
  /* halos: Points con tamano en metros (atenuacion por perspectiva), aditivos */
  const NH = halos.length, hp = new Float32Array(NH * 3), hc = new Float32Array(NH * 3), hs = new Float32Array(NH);
  halos.forEach((h, i) => { hp.set([h.x, h.y, h.z], i * 3); col.set(h.col).multiplyScalar(h.k); hc.set([col.r, col.g, col.b], i * 3); hs[i] = h.s; });
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.BufferAttribute(hc, 3)); hg.setAttribute('size', new THREE.BufferAttribute(hs, 1));
  const hu = { uScale: { value: 800 }, uK: { value: 0 } }, hm = new THREE.ShaderMaterial({ uniforms: hu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; varying float vF; uniform float uScale; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.); float z = max(-mv.z, 1.); gl_PointSize = clamp(size * uScale / z, 1., ' + (opt ? '96.' : '160.') + '); vF = 1. - smoothstep(' + (opt ? '520., 1000.' : '180., 420.') + ', z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vC; varying float vF; uniform float uK; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - d, 0.), 2.4); gl_FragColor = vec4(vC * uK, a * vF); }' });
  const halo = new THREE.Points(hg, hm); halo.frustumCulled = false; halo.renderOrder = 7; halo.visible = false; group.add(halo);
  /* charcos de luz sobre la acera y la calzada */
  const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); const pm = new THREE.MeshBasicMaterial({ map: radial([[0, 1], [.3, .6], [.65, .18], [1, 0]]), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, fog: true });
  const pool = new THREE.InstancedMesh(pg, pm, Math.max(1, pools.length)), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
  pools.forEach((p, i) => { Q.setFromAxisAngle(UP, p.rot); M4.compose(P3.set(p.x, hT(p.x, p.z) + .21, p.z), Q, S3.set(p.sx, 1, p.sz)); pool.setMatrixAt(i, M4); pool.setColorAt(i, col.set(p.col).multiplyScalar(p.k * 1.25)); });
  pool.count = pools.length; pool.frustumCulled = false; pool.renderOrder = 6; pool.visible = false; group.add(pool);

  const st = { mat, meshes, halo, pool, garlands, pennants, headKey, glow: 0, stats: { shops: shops.length, venues: venues.length, lamps: com.length, halos: NH, pools: pools.length, tris: Math.round(tris), garlands: wire.length / 6 } };
  st.update = (dt) => { if (opt && opt.near) { const cp = V.cam.position; for (const m of meshes) m.visible = Math.hypot(m.userData.c[0] - cp.x, m.userData.c[1] - cp.z) < opt.near + CH * .7; } /* movil: las fachadas emisivas solo cerca de la camara */ const t = V.tod, g = t ? Math.min(1, Math.max(0, t.win / .55)) : 0; U.t.value = V.simT || 0; if (g !== st.glow) { st.glow = g; U.glow.value = g; hu.uK.value = g * 1.1; pm.opacity = g * .8; halo.visible = pool.visible = g > .02; if (garlands) garlands.material.color.setScalar(1 + g * 2); } if (pennants) pennants.material.color.setScalar(1 - g * .55);
    const sz = V.r.getDrawingBufferSize(V._dbs || (V._dbs = new THREE.Vector2())); hu.uScale.value = sz.y / (2 * Math.tan(V.cam.fov * Math.PI / 360));
    /* refuerza los focos reales de las farolas comerciales (no anade luces nuevas) */
    const L = V.lampNight; if (L && g > .5) for (const sp of L.spots) { if (!(sp.intensity > 0)) continue; const c = headKey.has(Math.round(sp.position.x * 10) + ',' + Math.round(sp.position.z * 10)); sp.intensity = c ? 80 : 55; sp.distance = c ? 34 : 24; if (c) sp.color.setHex(0xffc884); else sp.color.setHex(0xffd7a0); } };
  return st;
}
