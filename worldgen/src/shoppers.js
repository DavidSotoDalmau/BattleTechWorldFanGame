/* Compradores del distrito comercial: simulacion propia y barata (independiente de los peatones de traffic.js) + dibujo instanciado.
   - Caminan por las aceras de las calles comerciales con las mismas zonas de cruce que stepPeds (cruzan solo en el paso de cebra cuando los coches tienen rojo,
     usando sigPhase de traffic.js), doblan esquinas por la acera y entran/salen de tiendas y centros comerciales (aparecen y desaparecen en la puerta).
   - Grupos (solos, parejas, familias con ninos), bolsas de colores tras comprar y algunos con carrito. Determinista por semilla de mundo. */
import * as THREE from 'three';
import { SM } from './mat.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sigPhase } from './traffic.js';
import { shopVenues } from './mallGeo.js';
import { mulberry32, hashStr } from './rng.js';

const SHIRT = ['#c0392b', '#2f5a7a', '#3d6b4a', '#d9a441', '#6a3a6e', '#e6e1d6', '#33363c', '#e07a5f', '#3a86ff', '#ff006e', '#06d6a0', '#f4d35e', '#8d99ae', '#a3141c', '#2a9d8f', '#f1faee'];
const PANTS = ['#2a2d33', '#3a4a6a', '#5a4a3a', '#6b6f75', '#1d2a44', '#7a5a3a', '#222428', '#4a3f35'];
const SKIN = ['#f0c8a0', '#d8a47a', '#b07850', '#8a5a3a', '#5e3b26', '#f5d5b8'];
const HAIR = ['#1a1410', '#2b2118', '#5a3a1e', '#8a6a3a', '#c9a85a', '#8a8a8a', '#101010', '#7a2a1a'];
const BAG = ['#e63946', '#ffbe0b', '#3a86ff', '#06d6a0', '#ff006e', '#8338ec', '#fb5607', '#f1faee', '#2a9d8f', '#f4a261'];

/* ---------- simulacion (sin three) ---------- */
export function createShopperSim(world, traffic, opts = {}) {
  const { nodes, edges } = world.roads, deg = traffic.deg, mw = traffic.mw, sdf = world.roads._sdf, rnd = mulberry32((world.seed ^ hashStr('shoppers:' + world.faction)) >>> 0);
  const G = (e) => e._sg || (e._sg = (() => { const A = nodes[e.a], B = nodes[e.b], L = e.length; return { A, B, L, ux: (B.x - A.x) / L, uz: (B.z - A.z) / L, ax: Math.abs(B.x - A.x) > Math.abs(B.z - A.z) ? 0 : 1 }; })());
  const CV = 2.1, cross = (w) => (w + 3) / CV + 1.5; /* paso ligero (rojo dura 11 s): las calzadas comerciales son anchas */
  const zd = (e, end) => mw[end ? e.b : e.a] / 2 + 3.5, signalised = (n) => deg[n] >= 3 && mw[n] >= 8;
  const comm = (x, z) => { const d = world.districtAt(x, z); return d >= 0 && world.districts[d].type === 'commercial'; };
  const E = edges.filter((e) => { if (e.bridge || e.type === 'pedestrian' || e.type === 'military' || e.width < 6 || e.length < zd(e, 0) + zd(e, 1) + 10) return false; const g = G(e), mx = (g.A.x + g.B.x) / 2, mz = (g.A.z + g.B.z) / 2; return comm(mx, mz) || comm(mx - g.uz * 14, mz + g.ux * 14) || comm(mx + g.uz * 14, mz - g.ux * 14); });
  const inE = new Set(E), adj = new Map(); for (const e of E) for (const n of [e.a, e.b]) (adj.get(n) || adj.set(n, []).get(n)).push(e);
  const pointOn = (e, s, lat) => { const g = G(e); return [g.A.x + g.ux * s + g.uz * lat, g.A.z + g.uz * s - g.ux * lat]; };
  const sidewalkLat = (e, side) => side * (e.width / 2 + 1.5);
  const okAt = (e, side, s) => { if (!sdf) return true; let v = e._sv; if (!v) { v = e._sv = {}; const n = Math.ceil(e.length) + 2; for (const sd of [1, -1]) { const a = new Uint8Array(n); for (let i = 0; i < n; i++) { const [x, z] = pointOn(e, Math.min(e.length, i), sidewalkLat(e, sd)); a[i] = sdf.at(x, z) > .3 ? 1 : 0; } v[sd] = a; } } return v[side][Math.min(v[side].length - 1, Math.max(0, Math.round(s)))] === 1; };
  const byId = new Map(edges.map((e) => [e.id, e])), venues = new Map(); let nv = 0;
  for (const b of world.buildings) { if (b.archetype !== 'shop_row' && b.archetype !== 'shopping_mall') continue; const e = byId.get(b.frontEdge); if (!e || !inE.has(e)) continue; const g = G(e), c = Math.cos(b.rotation), s = Math.sin(b.rotation), lo = zd(e, 0), hi = g.L - zd(e, 1);
    for (const q of shopVenues(b)) { const x = b.position.x + q.x * c + q.z * s, z = b.position.z - q.x * s + q.z * c, dx = x - g.A.x, dz = z - g.A.z, sA = dx * g.ux + dz * g.uz, lat = dx * g.uz - dz * g.ux; if (Math.abs(lat) > e.width / 2 + 34 || sA < lo - 4 || sA > hi + 4) continue;
      const sc = Math.min(hi - .5, Math.max(lo + .5, sA)), sdv = lat < 0 ? -1 : 1; if (!okAt(e, sdv, sc)) continue; const v = { e, s: sc, side: sdv, x, z, y: b.position.y + .2, big: q.big }; (venues.get(e) || venues.set(e, []).get(e)).push(v); nv++; } }
  const clearSeg = (x0, z0, x1, z1) => { if (!sdf) return false; const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 1.2)); for (let i = 0; i <= n; i++) if (sdf.at(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) < .25) return false; return true; };

  /* grupos y personas */
  const totalLen = E.reduce((a, e) => a + e.length, 0), N = E.length ? Math.max(opts.min ?? 120, Math.min(opts.max ?? 200, Math.round(totalLen / 8))) : 0, groups = [], people = [];
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const LAYOUT = { 1: [[0, 0]], 2: [[-.34, 0], [.34, 0]], 3: [[-.5, 0], [.1, .1], [.62, -.1]], 4: [[-.38, 0], [.38, 0], [-.18, -.9], [.3, -.95]] };
  const mkPerson = (g, k, kid) => { const hs = kid ? .64 + rnd() * .14 : .9 + rnd() * .2, p = { g, dl: LAYOUT[g.k][k][0], ds: LAYOUT[g.k][k][1], hs, wd: kid ? .85 : .92 + rnd() * .22, shirt: pick(SHIRT), pants: pick(PANTS), skin: pick(SKIN), hair: pick(HAIR), ph: rnd() * 6.28, kid, bags: [], cart: false };
    if (!kid && rnd() < .45) { p.bags.push(pick(BAG)); if (rnd() < .4) p.bags.push(pick(BAG)); } p.carry = p.bags.length > 0; return p; };
  const lens = E.map((e) => e.length), tot = lens.reduce((a, b) => a + b, 0), pickEdge = () => { let x = rnd() * tot, i = 0; while (i < E.length - 1 && (x -= lens[i]) > 0) i++; return E[i]; };
  let guard = 0; while (people.length < N) { const e = pickEdge(), g = G(e), r = rnd(), k = Math.min(N - people.length, r < .55 ? 1 : r < .85 ? 2 : r < .95 ? 3 : 4), /* tope duro: nunca mas de N personas */ lo = zd(e, 0), hi = g.L - zd(e, 1), s0 = lo + rnd() * (hi - lo), sd0 = rnd() < .5 ? 1 : -1; if (!okAt(e, sd0, s0)) { if (++guard > 4000) break; continue; }
    const grp = { e, s: s0, dir: rnd() < .5 ? 1 : -1, side: sd0, sp: .9 + rnd() * .55, mode: 'walk', cl: 0, k, vis: true, t: 0, cool: rnd() * 6, x: 0, z: 0, hd: 0, yo: .15, y: null, members: [], u: 0, v: null, f: 1 };
    for (let i = 0; i < k; i++) { const p = mkPerson(grp, i, k === 4 && i >= 2); grp.members.push(p); people.push(p); }
    if (k === 1 && rnd() < .1) { grp.members[0].cart = true; grp.members[0].bags = []; grp.members[0].carry = false; } else if (k === 2 && rnd() < .07) grp.members[0].cart = true;
    groups.push(grp); place(grp); }
  function place(g) { const e = g.e, gg = G(e), w = e.width, lat = sidewalkLat(e, g.side) * (g.mode === 'cross' ? 1 - 2 * g.cl : 1), [x, z] = pointOn(e, g.s, lat); g.x = x; g.z = z; const al = Math.abs(lat), k = Math.min(1, Math.max(0, (al - (w / 2 - .2)) / .4)); g.yo = .15 * k; g.y = null;
    g.hd = g.mode === 'cross' ? Math.atan2(-g.side * gg.uz, g.side * gg.ux) : Math.atan2(gg.ux * g.dir, gg.uz * g.dir); }
  const tryTurn = (g, n) => { const c = (adj.get(n) || []).filter((o) => o !== g.e); if (!c.length) return false; const e2 = pick(c), g2 = G(e2), dir2 = e2.a === n ? 1 : -1, s2 = dir2 > 0 ? zd(e2, 0) : g2.L - zd(e2, 1); let best = null, bd = 1e9;
    for (const sd of [1, -1]) { const [qx, qz] = pointOn(e2, s2, sidewalkLat(e2, sd)), d = Math.hypot(qx - g.x, qz - g.z); if (d < bd && d < 18 && clearSeg(g.x, g.z, qx, qz)) { bd = d; best = { sd, qx, qz }; } }
    if (!best) return false; g.mode = 'turn'; g.u = 0; g.len = Math.max(.5, bd); g.p0 = [g.x, g.z]; g.p1 = [best.qx, best.qz]; g.tn = { e: e2, s: s2, dir: dir2, side: best.sd }; return true; };
  const enter = (g, v) => { g.mode = 'in'; g.v = v; g.u = 0; const [sx, sz] = pointOn(v.e, v.s, sidewalkLat(v.e, v.side)); g.p0 = [g.x, g.z]; g.p1 = [v.x, v.z]; g.sy = world.terrain.heightAt(g.x, g.z) + .15; g.len = Math.max(1, Math.hypot(v.x - g.x, v.z - g.z)); g.sw = [sx, sz]; };
  const step = (dt, simT) => { for (const g of groups) { const e = g.e, gg = G(e), w = e.width; g.cool -= dt;
    switch (g.mode) {
      case 'walk': { const sp = g.s; g.s += g.dir * g.sp * dt; const lo = zd(e, 0), hi = gg.L - zd(e, 1); if (g.s > lo && g.s < hi && !okAt(e, g.side, g.s) && okAt(e, g.side, sp)) { g.s = sp; g.dir = -g.dir; }
        if (g.cool <= 0) { for (const v of venues.get(e) || []) if (v.side === g.side && (v.s - sp) * (v.s - g.s) < 0 && rnd() < (v.big ? .6 : .42)) { place(g); enter(g, v); break; } }
        if (g.mode === 'walk' && (g.s >= hi || g.s <= lo)) { const end = g.s >= hi ? 1 : 0, n = end ? e.b : e.a; g.s = end ? hi : lo; place(g); if (rnd() < (signalised(n) ? .6 : .6) && tryTurn(g, n)) break; if (signalised(n) && cross(w) < 10.9 && okAt(e, -g.side, g.s)) { g.mode = 'wait'; g.t = 0; } else g.dir = -g.dir; } break; }
      case 'wait': { const n = g.dir > 0 ? e.b : e.a, ph = traffic.sig ? traffic.sig.at(simT, n, e) : sigPhase(simT, n, gg.ax); g.t += dt; if (ph.state === 0 && ph.redLeft >= cross(w)) { g.mode = 'cross'; g.cl = 0; } else if (g.t > 36) { g.mode = 'walk'; g.dir = -g.dir; g.cool = 3; } break; }
      case 'cross': { g.cl += CV * dt / (w + 3); if (g.cl >= 1) { g.mode = 'walk'; g.side = -g.side; g.dir = -g.dir; g.cl = 0; } break; }
      case 'turn': { g.u += g.sp * dt / g.len; if (g.u >= 1) { const t = g.tn; g.e = t.e; g.s = t.s; g.dir = t.dir; g.side = t.side; g.mode = 'walk'; g.u = 0; place(g); break; }
        g.x = g.p0[0] + (g.p1[0] - g.p0[0]) * g.u; g.z = g.p0[1] + (g.p1[1] - g.p0[1]) * g.u; g.hd = Math.atan2(g.p1[0] - g.p0[0], g.p1[1] - g.p0[1]); break; }
      case 'in': case 'out': { const fw = g.mode === 'in'; g.u += g.sp * 1.05 * dt / g.len; const u = Math.min(1, g.u), a = fw ? g.p0 : g.p1, b2 = fw ? g.p1 : g.p0; g.x = a[0] + (b2[0] - a[0]) * u; g.z = a[1] + (b2[1] - a[1]) * u; g.hd = Math.atan2(b2[0] - a[0], b2[1] - a[1]);
        const sm = u * u * (3 - 2 * u), yD = g.v.y; g.y = fw ? g.sy + (yD - g.sy) * sm : yD + (g.sy - yD) * sm;
        g.f = fw ? 1 - Math.max(0, (u - .86) / .14) : Math.min(1, u / .14);
        if (g.u >= 1) { if (fw) { g.mode = 'inside'; g.vis = false; g.t = (g.v.big ? 14 : 5) + rnd() * (g.v.big ? 30 : 16); } else { g.mode = 'walk'; g.e = g.v.e; g.s = g.v.s; g.side = g.v.side; g.dir = rnd() < .5 ? 1 : -1; g.cool = 10; g.f = 1; place(g); } } break; }
      case 'inside': { g.t -= dt; if (g.t <= 0) { g.mode = 'out'; g.u = 0; g.vis = true; g.f = 0; const v = g.v, [sx, sz] = pointOn(v.e, v.s, sidewalkLat(v.e, v.side)); g.p0 = [sx, sz]; g.p1 = [v.x, v.z]; g.len = Math.max(1, Math.hypot(v.x - sx, v.z - sz)); g.sy = world.terrain.heightAt(sx, sz) + .15;
          for (const p of g.members) if (!p.kid && !p.cart) { if (!p.bags.length || rnd() < .4) p.bags = [pick(BAG), ...(rnd() < .35 ? [pick(BAG)] : [])]; p.carry = true; } } break; }
    }
    if (g.mode === 'walk' || g.mode === 'wait' || g.mode === 'cross') { place(g); g.f = 1; } } };
  return { groups, people, step, stats: () => ({ people: people.length, groups: groups.length, edges: E.length, venues: nv, inside: groups.filter((g) => !g.vis).length }), edges: E };
}

/* ---------- dibujo ---------- */
const hexc = new THREE.Color();
function bx(list, x, y, z, w, h, d, hex, part) { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y + h / 2, z); const n = g.attributes.position.count, c = new Float32Array(n * 3); hexc.set(hex); for (let i = 0; i < n; i++) { c[i * 3] = hexc.r; c[i * 3 + 1] = hexc.g; c[i * 3 + 2] = hexc.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1)); g.deleteAttribute('uv'); list.push(g); }

export function createShoppers(V, w, group) {
  if (!V.sim) return null; const S = createShopperSim(w, V.sim, V.P ? { min: V.P.maxShoppers, max: V.P.maxShoppers } : {}); if (!S.people.length) return null; const P = S.people, N = P.length, hT = w.terrain.heightAt;
  /* cuerpo: mismas proporciones que los peatones de viewer.js (piernas .85, torso .62, cabeza .24) con piezas coloreables por instancia */
  const parts = []; for (const sx of [-.1, .1]) { bx(parts, sx, 0, .03, .15, .85, .2, '#000', 1); bx(parts, sx, 0, .06, .16, .07, .27, '#1c1c20', 4); }
  bx(parts, 0, .85, 0, .46, .62, .26, '#fff', 0); for (const sx of [-.3, .3]) { bx(parts, sx, .98, 0, .12, .44, .16, '#fff', 0); bx(parts, sx, .86, 0, .1, .12, .14, '#000', 2); }
  bx(parts, 0, 1.47, 0, .2, .24, .2, '#000', 2); bx(parts, 0, 1.69, 0, .22, .08, .22, '#000', 3); bx(parts, 0, 1.52, -.09, .22, .18, .06, '#000', 3);
  const geo = mergeGeometries(parts, false), attr = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); geo.setAttribute(n, a); return a; }, aS = attr('cShirt'), aP = attr('cPants'), aK = attr('cSkin'), aH = attr('cHair'), aW = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); geo.setAttribute('aw', aW);
  const c = new THREE.Color(); P.forEach((p, i) => { for (const [a, hx] of [[aS, p.shirt], [aP, p.pants], [aK, p.skin], [aH, p.hair]]) { c.set(hx); a.setXYZ(i, c.r, c.g, c.b); } aW.setXY(i, p.ph, 0); });
  const U = { t: { value: 0 } }, mat = new SM({ vertexColors: true, roughness: .9 }); mat.customProgramCacheKey = () => 'shopper';
  mat.onBeforeCompile = (sh) => { sh.uniforms.uT = U.t;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; attribute vec3 cShirt, cPants, cSkin, cHair; attribute vec2 aw; uniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float sw = sin(uT * 7. + aw.x) * aw.y; float sg = sign(position.x), pv = 0., a = 0.;
        if ((part > .5 && part < 1.5) || (part > 3.5 && position.y < .1)) { pv = .85; a = sw * .6 * sg; } else if (abs(position.x) > .24 && position.y > .8 && position.y < 1.5) { pv = 1.42; a = -sw * .5 * sg; }
        if (a != 0.) { float dy = transformed.y - pv, z0 = transformed.z; transformed.y = pv + dy * cos(a) - z0 * sin(a); transformed.z = dy * sin(a) + z0 * cos(a); } }`)
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor = part < .5 ? cShirt : part < 1.5 ? cPants : part < 2.5 ? cSkin : part < 3.5 ? cHair : color;'); };
  (V.extraMats || (V.extraMats = [])).push(mat);
  const body = new THREE.InstancedMesh(geo, mat, N); body.frustumCulled = false; body.castShadow = true; group.add(body);
  /* bolsas (hasta 2 por persona, en la mano) y carritos */
  const bagParts = []; bx(bagParts, 0, -.36, 0, .3, .34, .14, '#fff', 4); bx(bagParts, 0, -.02, 0, .12, .04, .03, '#444', 4); bx(bagParts, -.05, -.06, 0, .02, .1, .03, '#444', 4); bx(bagParts, .05, -.06, 0, .02, .1, .03, '#444', 4); bx(bagParts, 0, -.2, .075, .22, .06, .01, '#ffffff', 4);
  const bagGeo = mergeGeometries(bagParts, false); bagGeo.deleteAttribute('part'); const bagMat = new SM({ vertexColors: true, roughness: .75 }); (V.extraMats).push(bagMat);
  const bags = new THREE.InstancedMesh(bagGeo, bagMat, N * 2); bags.frustumCulled = false; bags.castShadow = false; group.add(bags);
  const cp = []; bx(cp, 0, .3, 0, .5, .05, .8, '#9aa0a8', 4); bx(cp, 0, .35, .4, .5, .4, .03, '#b8bec6', 4); bx(cp, 0, .35, -.4, .5, .4, .03, '#b8bec6', 4); for (const sx of [-.25, .25]) bx(cp, sx, .35, 0, .03, .4, .8, '#b8bec6', 4);
  bx(cp, 0, .9, -.42, .5, .04, .04, '#e07a1f', 4); for (const sx of [-.25, .25]) { bx(cp, sx, .35, -.42, .03, .58, .03, '#8a9099', 4); bx(cp, sx, .02, -.3, .05, .1, .1, '#202226', 4); bx(cp, sx, .02, .3, .05, .1, .1, '#202226', 4); } bx(cp, 0, .42, .05, .3, .22, .4, '#d9a441', 4); bx(cp, .1, .42, -.1, .2, .3, .2, '#3a86ff', 4);
  const cartGeo = mergeGeometries(cp, false); cartGeo.deleteAttribute('part'); const carts = P.filter((p) => p.cart), cart = new THREE.InstancedMesh(cartGeo, bagMat, Math.max(1, carts.length)); cart.count = carts.length; cart.frustumCulled = false; cart.castShadow = true; group.add(cart);
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), q = new THREE.Quaternion(), qz = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ZA = new THREE.Vector3(0, 0, 1), pos = new THREE.Vector3(), sc = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  let T = 0, k = 0;
  const st = { sim: S, body, bags, cart, stats: S.stats,
    update(dt) { T += dt; U.t.value = T; S.step(dt, V.simT || 0); let bi = 0, ci = 0;
      P.forEach((p, i) => { const g = p.g; if (!g.vis) { if (st.glb) st.glb.px[i].hide = true; body.setMatrixAt(i, zero); for (let j = 0; j < 2; j++) bags.setMatrixAt(i * 2 + j, zero); if (p.cart) cart.setMatrixAt(ci++, zero); return; }
        const sn = Math.sin(g.hd), cs = Math.cos(g.hd), x = g.x + sn * p.ds + cs * p.dl, z = g.z + cs * p.ds - sn * p.dl, still = g.mode === 'wait', mv = still ? 0 : 1, y = (g.y !== null ? g.y : hT(x, z) + g.yo) + (still ? 0 : Math.abs(Math.sin(T * 7 + p.ph)) * .05 * p.hs);
        const f = g.f, s = p.hs * (.15 + .85 * f); if (st.glb) { const px = st.glb.px[i]; px.hide = false; px.x = x; px.z = z; px.hd = g.hd; px.yo = y - hT(x, z); px.dy = 0; px.mode = still ? 'wait' : 'walk'; px.sp = g.sp || 1.2; px.hsc = s; } aW.setXY(i, p.ph, mv * (p.cart ? .4 : 1) * (f > .99 ? 1 : .6));
        q.setFromAxisAngle(UP, g.hd); M.compose(pos.set(x, y, z), q, sc.set(s * p.wd, s, s * p.wd)); body.setMatrixAt(i, M);
        for (let j = 0; j < 2; j++) { const col = p.bags[j]; if (!p.carry || !col || p.cart) { bags.setMatrixAt(i * 2 + j, zero); continue; } const sx = j ? -.36 : .36 * p.wd, sw = Math.sin(T * 7 + p.ph + j) * .12 * mv;
          const hx = x + cs * sx + sn * .04, hz = z - sn * sx + cs * .04; qz.setFromAxisAngle(ZA, sw); q.setFromAxisAngle(UP, g.hd); q.multiply(qz); M2.compose(pos.set(hx, y + .88 * s, hz), q, sc.set(s, s, s)); bags.setMatrixAt(i * 2 + j, M2); bags.setColorAt(i * 2 + j, hexc.set(col)); }
        if (p.cart) { q.setFromAxisAngle(UP, g.hd); M2.compose(pos.set(x + sn * .85, y - (g.y !== null ? 0 : 0), z + cs * .85), q, sc.set(1, 1, 1)); cart.setMatrixAt(ci++, M2); } });
      if (st.glb) st.glb.c.update(dt); body.instanceMatrix.needsUpdate = bags.instanceMatrix.needsUpdate = cart.instanceMatrix.needsUpdate = true; aW.needsUpdate = true; if (bags.instanceColor) bags.instanceColor.needsUpdate = true; } };
  st.update(0); return st;
}
