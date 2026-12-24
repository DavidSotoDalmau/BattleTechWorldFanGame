/* Pulido 44: puentes por faccion. Genera SOLO la estructura visual (por debajo, a los lados y por encima de la cubierta);
   la cota de la cubierta, el ancho de calzada y la pendiente de acceso no cambian (tráfico y mechs dependen de ellos).
   Marco local: u = a lo largo del puente (0..L, horizontal), v = lateral (+v = (-uz,ux)), h = altura sobre la cara superior de la
   cubierta EN ESE PUNTO (la cubierta es una recta de yA a yB; el mundo = cizalla de ese marco, así los postes siguen verticales).
   Devuelve { parts:[{geo,kind}], meta } con un solo BufferGeometry por tipo de material (plain|wood|plank|metal|floor|roof|glass). */
import * as THREE from 'three';
import { stream, hashStr } from './rng.js';

export const BRIDGE_STYLE = { kurita: 'kurita-wood', liao: 'liao-stone', davion: 'davion-medieval', steiner: 'steiner-truss', marik: 'marik-modern' };
export const bridgeClass = (L) => (L < 25 ? 'short' : L <= 45 ? 'mid' : 'long');
export const SIDEWALK = 2.6; /* acera a cada lado: la calzada jugable es W - 5.2 (como antes) */
const GLASS_KIND = 'plain'; /* los paneles de vidrio usan 'plain' azulado: el material 'glass' lleva la textura de ventanas de fachada */
const T_SLAB = 0.9; /* grosor de la losa (igual que el puente antiguo) */
const CROWN = -1.05; /* clave de los arcos: por debajo de la losa para no solapar caras */

const pick = (R, arr) => arr[Math.floor(R() * arr.length)];

function makeBuilder(o) {
  const { A, B, L, W, yA, yB, heightAt, water } = o, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, slope = (yB - yA) / L, cw = (W - 2 * SIDEWALK) / 2, hw = W / 2;
  const acc = {}, tmp = new THREE.Color(), lamps = [], piers = [], abut = [];
  const st = { tris: 0, umin: Infinity, umax: -Infinity, clear: Infinity, hmax: -Infinity, nan: 0 };
  const Y = (u) => yA + slope * u;
  const wx = (u, v) => A.x + ux * u - uz * v, wz = (u, v) => A.z + uz * u + ux * v;
  const ter = (u, v) => heightAt(wx(u, v), wz(u, v));
  /* altura local (sobre la cubierta en u) de una cota de mundo */
  const hOf = (u, yw) => yw - Y(u);
  const add = (g, color, kind) => {
    g = g.index ? g.toNonIndexed() : g; tmp.set(color); const p = g.attributes.position, n = p.count; let a = acc[kind]; if (!a) a = acc[kind] = { pos: [], uv: [], col: [] };
    const uv = g.attributes.uv;
    for (let i = 0; i < n; i++) {
      const u = p.getX(i), h = p.getY(i), v = p.getZ(i);
      if (!(isFinite(u) && isFinite(h) && isFinite(v))) st.nan++;
      if (u < st.umin) st.umin = u; if (u > st.umax) st.umax = u; if (h > st.hmax) st.hmax = h;
      a.pos.push(wx(u, v), Y(u) + h, wz(u, v)); a.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); a.col.push(tmp.r, tmp.g, tmp.b);
    }
    for (let i = 0; i < n; i += 3) { /* holgura: triangulos que cruzan la banda de calzada por encima del asfalto */
      let vmn = Infinity, vmx = -Infinity, hmn = Infinity, hmx = -Infinity; for (let k = 0; k < 3; k++) { const v = p.getZ(i + k), h = p.getY(i + k); vmn = Math.min(vmn, v); vmx = Math.max(vmx, v); hmn = Math.min(hmn, h); hmx = Math.max(hmx, h); }
      if (vmx > -cw + .01 && vmn < cw - .01 && hmx > .25 && hmn < st.clear) st.clear = hmn; }
    st.tris += n / 3;
  };
  const scaleUV = (g, k) => { const pr = g.parameters, dims = [[pr.depth, pr.height], [pr.depth, pr.height], [pr.width, pr.depth], [pr.width, pr.depth], [pr.width, pr.height], [pr.width, pr.height]], uv = g.attributes.uv;
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / k, uv.getY(i) * dims[f][1] / k); } };
  const api = {
    hw, cw, W, L, Y, ter, hOf, lamps, piers, abut, st, ux, uz, slope, yA, yB, water, wx, wz,
    box(u0, u1, v0, v1, h0, h1, color, kind = 'plain') {
      if (u1 - u0 < 1e-4 || v1 - v0 < 1e-4 || h1 - h0 < 1e-4) return;
      const g = new THREE.BoxGeometry(u1 - u0, h1 - h0, v1 - v0); if (kind === 'plank' || kind === 'wood' || kind === 'metal') scaleUV(g, 1.4);
      g.translate((u0 + u1) / 2, (h0 + h1) / 2, (v0 + v1) / 2); add(g, color, kind);
    },
    /* elemento plano en el plano (u,h) entre dos puntos, con grosor 'thick' en ese plano y 'width' a lo ancho (v) */
    slat(u0, h0, u1, h1, vc, thick, width, color, kind = 'metal') {
      const len = Math.hypot(u1 - u0, h1 - h0); if (len < 1e-4) return; const g = new THREE.BoxGeometry(len, thick, width); if (kind !== 'plain') scaleUV(g, 1.4);
      g.rotateZ(Math.atan2(h1 - h0, u1 - u0)); g.translate((u0 + u1) / 2, (h0 + h1) / 2, vc); add(g, color, kind);
    },
    rod(p, q, r, color, kind = 'metal', seg = 4) { /* p,q = [u,v,h] */
      const a = new THREE.Vector3(p[0], p[2], p[1]), b = new THREE.Vector3(q[0], q[2], q[1]), d = b.clone().sub(a), len = d.length(); if (len < 1e-4) return;
      const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); add(g, color, kind);
    },
    cyl(u, v, h0, h1, r, color, kind = 'wood', seg = 6, r2 = r) { if (h1 - h0 < 1e-3) return; const g = new THREE.CylinderGeometry(r2, r, h1 - h0, seg, 1); g.translate(u, (h0 + h1) / 2, v); add(g, color, kind); },
    cone(u, v, h0, h1, r, color, kind = 'roof', seg = 4, ry = 0) { const g = new THREE.ConeGeometry(r, h1 - h0, seg); g.rotateY(ry); g.translate(u, (h0 + h1) / 2, v); add(g, color, kind); },
    /* prisma de planta convexa (pts = [[u,v],...]) entre h0 y h1 */
    prism(pts, h0, h1, color, kind = 'plain') {
      const n = pts.length, pos = []; const P = (i, h) => [pts[i][0], h, pts[i][1]];
      for (let i = 1; i < n - 1; i++) { pos.push(...P(0, h1), ...P(i + 1, h1), ...P(i, h1)); pos.push(...P(0, h0), ...P(i, h0), ...P(i + 1, h0)); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; pos.push(...P(i, h0), ...P(j, h0), ...P(j, h1), ...P(i, h0), ...P(j, h1), ...P(i, h1)); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); add(g, color, kind);
    },
    quad(p0, p1, p2, p3, color, kind = 'plain') { /* puntos [u,h,v]; triangulos (0,1,2) (0,2,3) */
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p0, ...p1, ...p2, ...p0, ...p2, ...p3], 3)); add(g, color, kind);
    },
    finish() {
      const parts = []; for (const [kind, a] of Object.entries(acc)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(a.col, 3)); g.computeVertexNormals(); g.computeBoundingBox(); parts.push({ geo: g, kind }); }
      return parts;
    },
  };
  return api;
}

/* ---------- piezas comunes ---------- */
function deck(b, o) { /* losa + calzada + aceras; la cara superior queda en h=0 y el asfalto en h=.1, como el puente antiguo */
  const { L, hw, cw } = b, T = o.T || T_SLAB;
  b.box(-.4, L + .4, -hw, hw, -T, -.12, o.slab, o.slabKind || 'plain');
  for (const s of [-1, 1]) b.box(-.4, L + .4, s > 0 ? cw : -hw, s > 0 ? hw : -cw, -.12, 0, o.side, o.sideKind || 'floor');
  b.box(-.4, L + .4, -cw, cw, -.12, 0, '#55585e', 'plain');
  b.box(-.4, L + .4, -cw, cw, 0, .1, '#3c3f46', 'plain');
}
/* longitud de la cuña de estribo: hasta donde el terreno queda por debajo del fondo de la losa */
function abutLen(b, end, T) {
  const L = b.L; let len = 2.2;
  for (let d = 2.2; d <= 9; d += 1) { const u = end ? L - d : d; const t = Math.min(b.ter(u, -b.hw), b.ter(u, 0), b.ter(u, b.hw)); if (b.hOf(u, t) < -T - .15) len = d + 1; else break; }
  return len;
}
function pierBase(b, u0, u1, v0, v1) { let m = Infinity; for (const u of [u0, (u0 + u1) / 2, u1]) for (const v of [v0, (v0 + v1) / 2, v1]) m = Math.min(m, b.ter(u, v)); return m; }
/* bloque macizo desde el lecho (mundo) hasta la altura local 'top' */
function block(b, u0, u1, v0, v1, top, color, kind = 'plain', tag = 'pier') {
  const base = pierBase(b, u0, u1, v0, v1) - .6, hb = b.hOf((u0 + u1) / 2, base); if (top - hb < .15) return false;
  b.box(u0, u1, v0, v1, hb, top, color, kind); (tag === 'pier' ? b.piers : b.abut).push({ u: (u0 + u1) / 2, base, bed: pierBase(b, u0, u1, v0, v1), top: b.Y((u0 + u1) / 2) + top }); return true;
}
function abutments(b, o, topA, topB) { /* estribos: tapan el borde del terreno bajo los extremos de la cubierta */
  const T = o.T || T_SLAB, a0 = abutLen(b, 0, T), a1 = abutLen(b, 1, T);
  block(b, -.4, a0, -b.hw, b.hw, topA ?? -T, o.stone, o.stoneKind || 'plain', 'abut'); block(b, b.L - a1, b.L + .4, -b.hw, b.hw, topB ?? -T, o.stone, o.stoneKind || 'plain', 'abut'); return [a0, a1];
}
function spans(b, target, a0, a1) { const Lu = b.L - a0 - a1, n = Math.max(1, Math.round(Lu / target)); return n; }

/* arcos de piedra (varios vanos): paredes de tímpano + intradós + pilas. Devuelve false si no hay altura para arco. */
function stoneArches(b, o, a0, a1) {
  const { L, hw } = b, Lu = L - a0 - a1; let n = o.n; const pw = o.pw;
  while (n > 1 && (Lu - (n - 1) * pw) / n < 5) n--;
  const s = (Lu - (n - 1) * pw) / n; if (s < 4) return false;
  const arches = []; for (let i = 0; i < n; i++) { const uL = a0 + i * (s + pw), uc = uL + s / 2; arches.push({ uL, uR: uL + s, uc, a: s / 2 }); }
  let riseC = Infinity; for (const ar of arches) riseC = Math.min(riseC, CROWN - b.hOf(ar.uc, b.water + .25));
  if (riseC < .55) return false;
  const hs = CROWN - riseC; for (const ar of arches) ar.rise = Math.min(riseC, ar.a * (o.maxRatio || .95));
  const env = [[-.4, hs], [a0, hs]];
  for (const ar of arches) { const R = (ar.a * ar.a + ar.rise * ar.rise) / (2 * ar.rise), hc = hs + ar.rise - R, N = Math.max(8, Math.ceil(ar.a * 2 / 1.1));
    for (let k = 0; k <= N; k++) { const u = ar.uL + (ar.uR - ar.uL) * k / N, d = u - ar.uc; env.push([u, hc + Math.sqrt(Math.max(0, R * R - d * d))]); } }
  env.push([L - a1, hs], [L + .4, hs]);
  const hwO = hw + .02;
  for (let i = 0; i < env.length - 1; i++) { const [u0, l0] = env[i], [u1, l1] = env[i + 1]; if (u1 - u0 < 1e-4) continue;
    b.quad([u0, l0, hwO], [u1, l1, hwO], [u1, 0, hwO], [u0, 0, hwO], o.wall, 'plain'); b.quad([u0, 0, -hwO], [u1, 0, -hwO], [u1, l1, -hwO], [u0, l0, -hwO], o.wall, 'plain');
    if (l0 > hs + 1e-3 || l1 > hs + 1e-3) b.quad([u0, l0, -hw], [u1, l1, -hw], [u1, l1, hw], [u0, l0, hw], o.soffit || o.wall, 'plain'); }
  /* pilas y estribos hasta el arranque */
  for (let i = 0; i < n - 1; i++) { const pc = arches[i].uR + pw / 2; block(b, pc - pw / 2, pc + pw / 2, -hw, hw, hs, o.pier || o.wall, 'plain'); if (o.cutwater) cutwaters(b, pc, pw, hs, o); }
  return { arches, hs, n, pw };
}
function cutwaters(b, pc, pw, hs, o) { /* tajamares apuntados aguas arriba y abajo */
  const { hw } = b, tip = o.cutwater, base = pierBase(b, pc - pw / 2, pc + pw / 2, -hw - tip, hw + tip) - .6, hb = b.hOf(pc, base), top = hs + .55;
  for (const s of [-1, 1]) { const pts = [[pc - pw / 2, s * hw], [pc + pw / 2, s * hw], [pc, s * (hw + tip)]]; if (s < 0) pts.reverse();
    b.prism(pts, hb, top, o.pier || o.wall); b.cone(pc, s * (hw + tip * .45), top, top + .55, pw * .62, o.pier || o.wall, 'plain', 3, s > 0 ? Math.PI / 2 : -Math.PI / 2); }
}

/* losa con pilas intermedias (para estilos de viga) */
function slabPiers(b, o, target, pw, a0, a1, topH) {
  const Lu = b.L - a0 - a1, n = Math.max(1, Math.round(Lu / target)); for (let i = 1; i < n; i++) { const u = a0 + Lu * i / n; block(b, u - pw / 2, u + pw / 2, -b.hw + o.inset, b.hw - o.inset, topH ?? -(o.T || T_SLAB), o.pierColor, o.pierKind || 'plain'); } return n;
}
const lamp = (b, u, v, h) => b.lamps.push({ x: b.wx(u, v), y: b.Y(u) + h, z: b.wz(u, v), u, v, h });

/* ---------- KURITA: madera tradicional ---------- */
function kurita(b, R, cls) {
  const { L, hw } = b, red = pick(R, ['#a3262a', '#8e1f23', '#b8321f']), wood = '#4a3426', plank = pick(R, ['#7b5a3d', '#6d4f35', '#86633f']), stone = '#6f6a60', gold = '#c9a24a', lant = pick(R, ['#f3c86b', '#f0b45a', '#f6d98c']), round = R() < .5;
  const o = { slab: wood, slabKind: 'wood', side: plank, sideKind: 'plank', stone, T: T_SLAB };
  deck(b, o); const [a0, a1] = abutments(b, o); let structure = 'beam';
  const D = CROWN - b.hOf(L / 2, b.water + .3);
  if (cls === 'mid' && D > .6) { /* taiko-bashi: arcos lacados bajo la cubierta */
    structure = 'arch'; const uS = a0, uE = L - a1, a = (uE - uS) / 2, uc = (uS + uE) / 2, rise = Math.min(D, a * .9), hs = CROWN - rise - .15, R2 = (a * a + rise * rise) / (2 * rise), hc = hs + rise - R2, N = 14;
    const crv = (u) => hc + Math.sqrt(Math.max(0, R2 * R2 - (u - uc) ** 2));
    for (const vc of [-hw + 1.1, -hw * .35, hw * .35, hw - 1.1]) { for (let k = 0; k < N; k++) { const u0 = uS + (uE - uS) * k / N, u1 = uS + (uE - uS) * (k + 1) / N; b.slat(u0, crv(u0), u1, crv(u1), vc, .5, .9, red, 'wood'); }
      for (let u = uS + 1.8; u < uE - 1; u += 2.4) b.box(u - .17, u + .17, vc - .17, vc + .17, crv(u), -T_SLAB, red, 'wood'); }
    for (const s of [-1, 1]) { b.box(uS - .2, uS + .6, -hw, hw, -T_SLAB - .35, -T_SLAB, wood, 'wood'); b.box(uE - .6, uE + .2, -hw, hw, -T_SLAB - .35, -T_SLAB, wood, 'wood'); }
  } else if (cls === 'long') { /* viga con caballetes de pilotes de madera */
    structure = 'piers'; const Lu = L - a0 - a1, n = Math.max(2, Math.round(Lu / (b.coarse ? 22 : 11)));
    for (let i = 1; i < n; i++) { const u = a0 + Lu * i / n, vs = [-hw + 1, -hw / 3, hw / 3, hw - 1]; let ok = false;
      for (const v of vs) { const base = pierBase(b, u - .4, u + .4, v - .4, v + .4) - .5, hb = b.hOf(u, base); if (-T_SLAB - hb > .2) { ok = true; b.cyl(u, v, hb, -T_SLAB, .32, wood, 'wood', 6); b.piers.push({ u, base, bed: pierBase(b, u - .4, u + .4, v - .4, v + .4), top: b.Y(u) - T_SLAB }); } }
      if (ok) { b.box(u - .3, u + .3, -hw + .5, hw - .5, -T_SLAB - .35, -T_SLAB, wood, 'wood');
        const bw = b.ter(u, 0), hbm = Math.max(b.hOf(u, bw) + .4, -T_SLAB - 3); for (let k = 0; k < 3; k++) { b.rod([u + .38, vs[k], hbm], [u + .38, vs[k + 1], -T_SLAB - .35], .06, wood, 'wood'); b.rod([u + .38, vs[k + 1], hbm], [u + .38, vs[k], -T_SLAB - .35], .06, wood, 'wood'); } } }
  }
  /* barandilla de postes lacados, remates tipo giboshi y farolillos */
  const K = b.coarse ? 2 : 1, step = (L > 110 ? 3.2 : 2.4) * K, nP = Math.max(2, Math.round((L - 1.6) / step)), du = (L - 1.6) / nP;
  for (const s of [-1, 1]) { const v = s * (hw - .25);
    b.box(.8, L - .8, v - .07, v + .07, 1.0, 1.12, red, 'wood'); b.box(.8, L - .8, v - .05, v + .05, .5, .6, red, 'wood');
    for (let i = 0; i <= nP; i++) { const u = .8 + du * i, big = i % (L > 110 ? 3 : 4) === 0;
      b.box(u - .11, u + .11, v - .11, v + .11, 0, big ? 2.1 : 1.2, red, 'wood'); if (!big) b.cone(u, v, 1.2, 1.45, .15, gold, 'roof', 4);
      if (big) { lamp(b, u, v, 2.3); if (round) { b.cyl(u, v, 2.1, 2.75, .27, lant, 'plain', 8, .22); b.cone(u, v, 2.75, 3.05, .32, red, 'roof', 8); } else { b.box(u - .22, u + .22, v - .22, v + .22, 2.1, 2.75, lant, 'plain'); b.cone(u, v, 2.75, 3.1, .42, red, 'roof', 4, Math.PI / 4); } } } }
  return { structure, palette: { red, plank } };
}

/* ---------- LIAO: piedra, puente de luna ---------- */
function liao(b, R, cls) {
  const { L, hw } = b, stone = pick(R, ['#cfc9b8', '#c2bdb0', '#d8d2c0']), red = pick(R, ['#8a2f24', '#a1342a', '#9a2d2f']), lant = '#f0c060', T = T_SLAB;
  const o = { slab: stone, side: '#bdb7a6', stone, wall: stone, soffit: '#a9a496', pier: stone, T, n: 1, pw: 2.4, maxRatio: .98 };
  deck(b, o); const [a0, a1] = abutments(b, o); let structure = 'slab';
  if (cls !== 'short') { o.n = cls === 'mid' ? 1 : Math.max(2, Math.min(6, Math.round((L - a0 - a1) / (22 + R() * 6)))); const r = stoneArches(b, o, a0, a1); if (r) structure = r.n > 1 ? 'arches' : 'arch'; else slabPiers(b, { ...o, inset: .2, pierColor: stone }, 24, 2.4, a0, a1); }
  /* balaustrada: postes de piedra, pasamanos rojos y balaustres */
  const K = b.coarse ? 2 : 1, nP = Math.max(2, Math.round((L - 1) / (2.8 * K))), du = (L - 1) / nP;
  for (const s of [-1, 1]) { const v = s * (hw - .3);
    b.box(.5, L - .5, v - .08, v + .08, 1.0, 1.16, red, 'wood'); b.box(.5, L - .5, v - .06, v + .06, .42, .52, red, 'wood');
    for (let i = 0; i <= nP; i++) { const u = .5 + du * i; b.box(u - .18, u + .18, v - .18, v + .18, 0, 1.3, stone, 'plain'); b.box(u - .24, u + .24, v - .24, v + .24, 1.3, 1.42, stone, 'plain');
      if (i < nP && !b.coarse) for (const f of (L > 100 ? [.5] : [.33, .66])) b.rod([u + du * f, v, .1], [u + du * f, v, 1.0], .04, red, 'wood', 4); }
    for (const e of [0, 1]) { const u = e ? L - 1.3 : 1.3, vv = s * (hw - .55); /* leones en los extremos */
      b.box(u - .45, u + .45, vv - .45, vv + .45, 0, .6, stone, 'plain'); b.box(u - .27, u + .27, vv - .22, vv + .22, .6, 1.15, stone, 'plain'); b.box(u + (e ? -.42 : .42) - .2, u + (e ? -.42 : .42) + .2, vv - .2, vv + .2, .95, 1.45, stone, 'plain'); b.box(u - .2, u + .2, vv - .3, vv + .3, 1.15, 1.3, '#b8b2a0', 'plain'); }
    for (let u = 7 + (s > 0 ? 0 : 5); u < L - 5; u += 10) { const v2 = s * (hw - .32); b.box(u - .16, u + .16, v2 - .16, v2 + .16, 1.42, 2.5, stone, 'plain'); b.box(u - .26, u + .26, v2 - .26, v2 + .26, 2.5, 3.1, lant, 'plain'); b.cone(u, v2, 3.1, 3.6, .46, red, 'roof', 4, Math.PI / 4); lamp(b, u, v2, 2.8); } }
  return { structure, palette: { stone, red } };
}

/* ---------- DAVION: mamposteria medieval ---------- */
function davion(b, R, cls) {
  const { L, hw } = b, stone = pick(R, ['#a8a395', '#9b9585', '#b3ab98']), dark = '#85806f', T = T_SLAB, tops = pick(R, ['merlon', 'merlon', 'ball', 'merlon']), turrets = R() < .6 || L > 70, roofC = pick(R, ['#7a3b2e', '#5f6b4a', '#6b5a49']);
  const o = { slab: stone, side: '#9d988a', stone, wall: stone, soffit: dark, pier: dark, T, n: 1, pw: 2.8, cutwater: 1.7, maxRatio: .9 };
  deck(b, o); const [a0, a1] = abutments(b, o); let structure = 'slab';
  if (cls !== 'short') { o.n = cls === 'mid' ? 1 : Math.max(2, Math.min(6, Math.round((L - a0 - a1) / (20 + R() * 5)))); const r = stoneArches(b, o, a0, a1); if (r) structure = r.n > 1 ? 'arches' : 'arch'; else slabPiers(b, { ...o, inset: .2, pierColor: dark }, 22, 2.8, a0, a1); }
  for (const s of [-1, 1]) { const vo = s * (hw - .25);
    b.box(-.2, L + .2, vo - .25, vo + .27, 0, 1.0, stone, 'plain');
    if (tops === 'merlon') for (let u = .3; u < L - 1; u += 2.0 * (b.coarse ? 2 : 1)) b.box(u, u + .9, vo - .22, vo + .24, 1.0, 1.42, stone, 'plain');
    else for (let u = 1; u < L; u += 4) { b.box(u - .22, u + .22, vo - .27, vo + .29, 1.0, 1.5, dark, 'plain'); b.cone(u, vo, 1.5, 1.95, .24, dark, 'plain', 6); }
    if (turrets) for (const u of [1.6, L - 1.6]) { const v = s * (hw - 1.3); b.box(u - 1.1, u + 1.1, v - 1.1, v + 1.1, 0, 3.6, stone, 'plain'); b.box(u - 1.3, u + 1.3, v - 1.3, v + 1.3, 3.6, 4.1, dark, 'plain'); b.cone(u, v, 4.1, 5.7, 1.2, roofC, 'roof', 4, Math.PI / 4); }
    for (let u = 9 + (s > 0 ? 0 : 6); u < L - 7; u += 12) lamp(b, u, vo, 1.6); }
  return { structure, palette: { stone, tops } };
}

/* ---------- STEINER: industrial, acero remachado y hormigon ---------- */
function steiner(b, R, cls) {
  const { L, hw } = b, steel = pick(R, ['#6f7479', '#5d6a66', '#7a6a55', '#59626b']), conc = '#8f9093', plate = '#41454a', T = T_SLAB, pas = R() < .5 ? 1 : -1, ptype = R() < .5 ? 'pratt' : 'warren';
  const o = { slab: conc, side: '#a09d95', stone: conc, T, pierColor: conc, inset: .6 };
  deck(b, o); const [a0, a1] = abutments(b, o); let structure = 'girder';
  const vT = hw - .35;
  if (cls === 'short') { /* viga de chapa: el alma sirve de pretil */
    for (const s of [-1, 1]) { const v = s * (hw - .2); b.box(-.2, L + .2, v - .13, v + .13, -1.3, 1.15, steel, 'metal'); b.box(-.2, L + .2, v - .3, v + .3, 1.15, 1.28, steel, 'metal'); b.box(-.2, L + .2, v - .3, v + .3, -1.42, -1.3, steel, 'metal');
      for (let u = 1; u < L; u += 2) b.box(u - .08, u + .08, v + s * .14 - .06, v + s * .14 + .06, -1.25, 1.1, plate, 'metal'); }
  } else {
    structure = cls === 'mid' ? 'truss' : 'truss-continuous'; const Ht = cls === 'mid' ? 6.0 : 6.6, nPan = Math.max(4, Math.round(L / (b.coarse ? 9 : 4.5))), dp = L / nPan, hb = -.7;
    for (const s of [-1, 1]) { const v = s * vT, hi = (u0, u1) => 0;
      b.slat(0, hb + .2, L, hb + .2, v, .45, .4, steel, 'metal'); b.slat(0, Ht, L, Ht, v, .4, .4, steel, 'metal');
      for (let i = 0; i <= nPan; i++) { const u = dp * i; b.slat(u, hb + .2, u, Ht, v, .3, .3, steel, 'metal'); b.box(u - .38, u + .38, v - .24, v + .24, Ht - .45, Ht + .05, plate, 'metal'); b.box(u - .38, u + .38, v - .24, v + .24, hb - .05, hb + .45, plate, 'metal');
        if (i < nPan) { const left = (i + .5) < nPan / 2; if (ptype === 'pratt') { if (left) b.slat(u, Ht, u + dp, hb + .2, v, .22, .26, steel, 'metal'); else b.slat(u, hb + .2, u + dp, Ht, v, .22, .26, steel, 'metal'); } else { if (i % 2 === 0) b.slat(u, hb + .2, u + dp, Ht, v, .22, .26, steel, 'metal'); else b.slat(u, Ht, u + dp, hb + .2, v, .22, .26, steel, 'metal'); } } } }
    /* arriostrado superior sobre la calzada: siempre a >= 5.5 m de la cubierta */
    for (let i = 0; i <= nPan; i += (cls === 'mid' ? nPan : 3)) { const u = dp * i; b.box(u - .17, u + .17, -vT, vT, 5.6, 5.95, steel, 'metal'); }
    /* pasamanos interior */
    for (const s of [-1, 1]) { const v = s * (hw - .7); b.box(0, L, v - .04, v + .04, 1.0, 1.1, plate, 'metal'); b.box(0, L, v - .03, v + .03, .5, .56, plate, 'metal'); }
    if (cls === 'long') slabPiers(b, { ...o, inset: .6 }, 30, 3.0, a0, a1);
  }
  /* pasarela lateral con riel de servicio */
  { const v0 = pas * hw; const vv = pas > 0 ? [hw, hw + 1.3] : [-hw - 1.3, -hw]; b.box(0, L, vv[0], vv[1], -.55, -.45, plate, 'metal'); const vh = pas * (hw + 1.25); b.box(0, L, vh - .04, vh + .04, .5, .56, plate, 'metal'); b.box(0, L, vh - .04, vh + .04, 1.0, 1.1, plate, 'metal');
    for (let u = 1; u < L; u += 3) b.box(u - .05, u + .05, vh - .05, vh + .05, -.45, 1.0, plate, 'metal');
    for (const dv of [.35, .95]) { const vr = pas * (hw + dv); b.box(0, L, vr - .04, vr + .04, -.45, -.33, '#75706a', 'metal'); }
    for (let u = .6; u < L; u += b.coarse ? 6 : 3) { const vr = pas * (hw + .65); b.box(u - .08, u + .08, vr - .6, vr + .6, -.45, -.38, '#5a4a38', 'plank'); } }
  /* farolas industriales: brazo corto sobre la acera */
  for (const s of [-1, 1]) for (let u = 5 + (s > 0 ? 0 : 5); u < L - 3; u += 10) { const v = s * (hw - 1.4); b.rod([u, v, 0], [u, v, 5.2], .07, plate, 'metal', 6); b.box(u - .25, u + .25, v - .15 - s * .35, v + .15 - s * .35, 5.2, 5.35, '#e8e0b0', 'plain'); lamp(b, u, v - s * .35, 5.2); }
  return { structure, palette: { steel, ptype } };
}

/* ---------- MARIK: moderno, atirantado y colgante ---------- */
function marik(b, R, cls) {
  const { L, hw } = b, conc = '#cfd2d4', steel = '#aab0b4', cab = pick(R, ['#c0432c', '#e8e8e4', '#2d6b8f']), glass = pick(R, ['#9ec8d4', '#a9d0c8', '#b3cfe0']), T = T_SLAB;
  const o = { slab: conc, side: '#c4c6c8', stone: '#b9bbbd', T }; deck(b, o);
  /* viga de canto: por debajo, caja central */
  let structure = 'box-girder';
  const [a0, a1] = abutments(b, o);
  const rail = (u0, u1) => { for (const s of [-1, 1]) { const v = s * (hw - .2); b.box(u0, u1, v - .05, v + .05, 1.12, 1.22, steel, 'metal'); const nP = Math.max(1, Math.round((u1 - u0) / 3)), d = (u1 - u0) / nP;
    for (let i = 0; i <= nP; i++) b.box(u0 + d * i - .04, u0 + d * i + .04, v - .04, v + .04, 0, 1.2, steel, 'metal');
    for (let i = 0; i < nP; i++) b.box(u0 + d * i + .08, u0 + d * (i + 1) - .08, v - .015, v + .015, .18, 1.1, glass, GLASS_KIND); } };
  const poleAt = (u, s, hgt) => { const v = s * (hw - .35); b.rod([u, v, 0], [u, v, hgt], .07, steel, 'metal', 6); b.box(u - .1, u + .1, v - .06 - s * 1.0, v + .06 - s * .0, hgt, hgt + .08, steel, 'metal'); b.box(u - .18, u + .18, v - s * 1.0 - .08, v - s * 1.0 + .08, hgt - .1, hgt, '#f0f0e0', 'plain'); lamp(b, u, v - s * 1.0, hgt - .1); };
  if (cls === 'short') {
    b.box(1, L - 1, -hw + 2.2, hw - 2.2, -1.6, -T, conc, 'plain'); rail(-.2, L + .2);
    for (let u = 4; u < L - 2; u += 12) { poleAt(u, 1, 7); poleAt(u + 6, -1, 7); }
  } else if (cls === 'mid') { /* arco atirantado (bowstring) sobre las aceras */
    structure = 'tied-arch'; const Hr = Math.max(5, Math.min(8, L * .16)), uc = L / 2, a = L / 2 - .5, N = 16, crv = (u) => Hr * Math.max(0, 1 - ((u - uc) / a) ** 2) + .15;
    for (const s of [-1, 1]) { const v = s * (hw - .7);
      for (let k = 0; k < N; k++) { const u0 = .5 + 2 * a * k / N, u1 = .5 + 2 * a * (k + 1) / N; b.slat(u0, crv(u0), u1, crv(u1), v, .45, .45, conc, 'plain'); }
      for (let u = 2.5; u < L - 1.5; u += 3) b.rod([u, v, .3], [u, v, crv(u)], .035, steel, 'metal', 4);
      b.box(.3, L - .3, v - .22, v + .22, -1.4, -T, conc, 'plain'); }
    rail(-.2, L + .2); for (let u = 4; u < L - 2; u += 10) { poleAt(u, 1, 6.5); poleAt(u + 5, -1, 6.5); }
  } else { /* colgante: torres con cables y jarcias */
    structure = 'suspension'; const Ht = Math.max(11, Math.min(24, L * .22)), ut0 = Math.max(3.5, L * .16), ut1 = L - ut0, vL = hw - 1.3, hm = 3.2, span = ut1 - ut0, cc = (u) => Ht - (Ht - hm) * (1 - ((u - (ut0 + ut1) / 2) / (span / 2)) ** 2);
    const hg = Math.max(0, Math.min(.9, Math.min(b.Y(0), b.Y(L)) - b.water - .35 - T)); /* canto extra sin acercarse al agua */
    for (const s of [-1, 1]) b.box(0, L, s * (hw - .1) - .3, s * (hw - .1) + .3, -T - hg, -T, steel, 'metal');
    for (const ut of [ut0, ut1]) { for (const s of [-1, 1]) { const v = s * vL; const base = pierBase(b, ut - .65, ut + .65, v - .6, v + .6) - .6, hb = b.hOf(ut, base); b.box(ut - .65, ut + .65, v - .6, v + .6, hb, Ht, conc, 'plain'); b.piers.push({ u: ut, base, bed: pierBase(b, ut - .65, ut + .65, v - .6, v + .6), top: b.Y(ut) + Ht }); b.box(ut - .8, ut + .8, v - .75, v + .75, Ht, Ht + .3, steel, 'metal'); }
      for (const hh of [Math.max(6.2, Ht * .6), Ht * .9]) b.box(ut - .45, ut + .45, -vL + .6, vL - .6, hh, hh + .8, conc, 'plain'); }
    for (const s of [-1, 1]) { const v = s * (hw - .5), N = 24; let prev = null;
      for (let k = 0; k <= N; k++) { const u = ut0 + span * k / N, p = [u, v, cc(u) + .35]; if (prev) b.rod(prev, p, .09, cab, 'metal', 4); prev = p; }
      for (let u = ut0 + 3; u < ut1 - 2; u += 3.4) b.rod([u, v, .9], [u, v, cc(u) + .3], .03, steel, 'metal', 4);
      for (const [ut, ue] of [[ut0, 0], [ut1, L]]) b.rod([ut, v, Ht + .35], [ue, v, 1.1], .06, cab, 'metal', 4); }
    rail(-.2, L + .2); for (let u = 5; u < L - 3; u += 12) { if (Math.abs(u - ut0) > 2 && Math.abs(u - ut1) > 2) poleAt(u, u % 24 < 12 ? 1 : -1, 7); }
  }
  return { structure, palette: { cab, glass } };
}

const BUILDERS = { kurita, liao, davion, steiner, marik };

/* o: { A:{x,z,y}, B:{x,z,y}, width, length?, faction, seed, id, heightAt(x,z), waterLevel? } */
export function buildBridge(o) {
  const A = o.A, B = o.B, L = o.length || Math.hypot(B.x - A.x, B.z - A.z), W = o.width, yA = Math.max(1.2, A.y) + .75, yB = Math.max(1.2, B.y) + .75, faction = BUILDERS[o.faction] ? o.faction : 'davion', cls = bridgeClass(L);
  const R = stream((((o.seed | 0) ^ hashStr(String(o.id ?? 'b'))) >>> 0), 'bridge:' + faction).next;
  const b = makeBuilder({ A, B, L, W, yA, yB, heightAt: o.heightAt, water: o.waterLevel ?? 0 });
  let r = BUILDERS[faction](b, R, cls), parts = b.finish();
  if (b.st.tris > MAX_TRIS) { /* presupuesto: se reconstruye con menos detalle repetitivo */
    const b2 = makeBuilder({ A, B, L, W, yA, yB, heightAt: o.heightAt, water: o.waterLevel ?? 0 }); b2.coarse = true; const R2 = stream((((o.seed | 0) ^ hashStr(String(o.id ?? 'b'))) >>> 0), 'bridge:' + faction).next; r = BUILDERS[faction](b2, R2, cls); parts = b2.finish(); return pack(o, b2, r, parts, L, W, yA, yB, faction, cls); }
  return pack(o, b, r, parts, L, W, yA, yB, faction, cls);
}
export const MAX_TRIS = 6000;
function pack(o, b, r, parts, L, W, yA, yB, faction, cls) {
  return { parts, meta: { style: BRIDGE_STYLE[faction], faction, cls, structure: r.structure, palette: r.palette, length: L, width: W, deckA: yA, deckB: yB, tris: b.st.tris, umin: b.st.umin, umax: b.st.umax, clearance: b.st.clear, hmax: b.st.hmax, nan: b.st.nan, carriageHalf: b.cw, lamps: b.lamps, piers: b.piers, abutments: b.abut } };
}
