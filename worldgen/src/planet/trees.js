/* Planeta · bosques en LOD cercano. Colocacion determinista por teselas fijas (nivel Lt = maxL-1) independientes del LOD del terreno:
   la misma tesela da siempre los mismos arboles. Parte pura (buildTreeTile) + capa THREE (TreeLayer, instanciado). */
import * as THREE from 'three';
import { faceDir, dirToFace } from './cubesphere.js';
import { patchCenterDir, edgeOf } from './chunk.js';
import { treeDensity } from './climate.js';
import { hash3 } from './noise3.js';

const PITCH = 11; // separacion de candidatos (m)
/* Devuelve { center:[x,y,z], n, d: Float32Array(n*6) [x,y,z (relativos al centro), escala, tipo(0 conifera,1 frondosa,2 selva), tono] } */
export function buildTreeTile(model, f, L, ix, iy) {
  const F = model.F, R = model.P.R, S = model.P.S, seed = model.P.seed, edge = edgeOf(R, L), nC = Math.max(4, Math.round(edge / PITCH)), n = 1 << L, da = 2 / n / nC, a0 = -1 + 2 * ix / n, b0 = -1 + 2 * iy / n;
  const cd = patchCenterDir(f, L, ix, iy), center = [cd[0] * R, cd[1] * R, cd[2] * R], G = nC + 3, H = new Float64Array(G * G), W = new Uint8Array(G * G), D = new Float64Array(G * G * 3), o = { h: 0, W: 0, rip: 0, rpaint: 0 }, d = [0, 0, 0], cl = { t: 0, m: 0, vw: 0 };
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { faceDir(f, a0 + (i - 1) * da, b0 + (j - 1) * da, d); F.sample(d[0], d[1], d[2], PITCH, o, true); const k = j * G + i; H[k] = o.h; W[k] = o.W > -Infinity ? 1 : 0; D[3 * k] = d[0]; D[3 * k + 1] = d[1]; D[3 * k + 2] = d[2]; }
  F.climate(cd[0], cd[1], cd[2], null, cl); const tB = cl.t, mB = cl.m, vwB = cl.vw, out = [], rd = { d: 0, hw: 0, sh: 0, hr: 0, bridge: 0 }, sv = { d: 0, r0: 0, r1: 0, hc: 0, k: 0 }, arcPitch = edge / nC;
  for (let j = 1; j <= nC; j++) for (let i = 1; i <= nC; i++) {
    const k = j * G + i; if (W[k]) continue; const h = H[k]; if (h < 3) continue;
    const sx = (H[k + 1] - H[k - 1]) / (2 * arcPitch), sz = (H[k + G] - H[k - G]) / (2 * arcPitch), slope = Math.atan(Math.hypot(sx, sz)), t = Math.max(0, Math.min(1, tB - F.lapse(h))), m = mB;
    const [dens, kind] = treeDensity(t, m, 1 - Math.cos(slope), h, vwB > .5 ? .5 : 0, 0, 0); if (dens <= 0) continue;
    const u = hash3(seed, ix * 977 + i, iy * 131 + j, f * 7919 + L), p = dens * .72; if (u > p) continue;
    const jx = hash3(seed, ix * 31 + i, iy * 17 + j, 11) - .5, jz = hash3(seed, ix * 13 + i, iy * 29 + j, 12) - .5; const kk = k, x = D[3 * kk] + (D[3 * (kk + 1)] - D[3 * kk]) * jx, y = D[3 * kk + 1] + (D[3 * (kk + 1) + 1] - D[3 * kk + 1]) * jx, z = D[3 * kk + 2] + (D[3 * (kk + 1) + 2] - D[3 * kk + 2]) * jx;
    const x2 = x + (D[3 * (kk + G)] - D[3 * kk]) * jz, y2 = y + (D[3 * (kk + G) + 1] - D[3 * kk + 1]) * jz, z2 = z + (D[3 * (kk + G) + 2] - D[3 * kk + 2]) * jz, l = Math.hypot(x2, y2, z2), px = x2 / l, py = y2 / l, pz = z2 / l;
    if (F.cityHook && F.cityHook.inside(px, py, pz, 40)) continue; /* Pulido 63: ni arboles del planeta dentro de la ciudad incrustada */ if (F.roads && F.roads.at(px, py, pz, rd) && rd.d < rd.hw + 5) continue; if (F.sett && F.sett.at(px, py, pz, sv) && sv.d < sv.r0 * 1.05) continue;
    const rr = R + H[k] - .25; const sc = (.75 + hash3(seed, i, j, ix + iy) * .7) * (kind === 2 ? 1.5 : 1) * (1 - .35 * (slope / .6));
    out.push(px * rr - center[0], py * rr - center[1], pz * rr - center[2], sc, kind, hash3(seed, i * 3, j * 5, f));
  }
  return { center, n: out.length / 6, d: Float32Array.from(out) };
}

function treeGeometry() { // arbol simple: tronco + dos conos (1 unidad = 1 m; ~ 5 m de alto)
  const trunk = new THREE.CylinderGeometry(.18, .28, 2.2, 5), c1 = new THREE.ConeGeometry(1.6, 3.0, 7), c2 = new THREE.ConeGeometry(1.15, 2.4, 7);
  trunk.translate(0, 1.1, 0); c1.translate(0, 3.2, 0); c2.translate(0, 4.5, 0); const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[3 * i] = c[0]; a[3 * i + 1] = c[1]; a[3 * i + 2] = c[2]; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const parts = [paint(trunk, [.28, .17, .09]), paint(c1, [1, 1, 1]), paint(c2, [1, 1, 1])]; const pos = [], col = [], nor = [], ind = []; let off = 0;
  for (const g of parts) { const gi = g.index ? g : g.toNonIndexed(); const p = gi.attributes.position, nn = gi.attributes.normal, cc = gi.attributes.color; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(nn.getX(i), nn.getY(i), nn.getZ(i)); col.push(cc.getX(i), cc.getY(i), cc.getZ(i)); } if (gi.index) for (let i = 0; i < gi.index.count; i++) ind.push(gi.index.getX(i) + off); else for (let i = 0; i < p.count; i++) ind.push(i + off); off += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind); return g;
}
const TONES = [[.16, .34, .2], [.26, .42, .15], [.12, .36, .14]]; // conifera, frondosa, selva

export class TreeLayer {
  constructor(model, parent, maxL) {
    this.model = model; this.group = new THREE.Group(); parent.add(this.group); this.Lt = Math.max(2, maxL - 1); this.tiles = new Map(); this.geo = treeGeometry(); this.mat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.radius = 900; this.queue = []; this.R = model.P.R; this.count = 0;
  }
  setRadius(r) { this.radius = r; }
  /* al activar/quitar una ciudad incrustada las teselas se recalculan (solo cambian las cercanas) */
  setHook() { for (const t of this.tiles.values()) if (t.mesh) { this.group.remove(t.mesh); t.mesh.dispose(); } this.tiles.clear(); }
  /* lista de teselas a menos de `radius` de la camara (muestreo en el plano tangente) */
  wanted(cam) {
    const R = this.R, cl = Math.hypot(cam.x, cam.y, cam.z), up = [cam.x / cl, cam.y / cl, cam.z / cl]; let ex = -up[2], ez = up[0]; const el = Math.hypot(ex, ez) || 1; ex /= el; ez /= el; const nx = up[1] * ez, ny = up[2] * ex - up[0] * ez, nz = -up[1] * ex, nl = Math.hypot(nx, ny, nz) || 1;
    const edge = edgeOf(R, this.Lt), step = edge * .8, set = new Map(), r = this.radius, n = 1 << this.Lt, fo = {};
    for (let dz = -r; dz <= r; dz += step) for (let dx = -r; dx <= r; dx += step) { if (dx * dx + dz * dz > r * r * 1.2) continue; let x = up[0] * R + ex * dx + nx / nl * dz, y = up[1] * R + ny / nl * dz, z = up[2] * R + ez * dx + nz / nl * dz; const l = Math.hypot(x, y, z); dirToFace(x / l, y / l, z / l, fo); const ix = Math.min(n - 1, Math.max(0, Math.floor((fo.a + 1) / 2 * n))), iy = Math.min(n - 1, Math.max(0, Math.floor((fo.b + 1) / 2 * n))), key = ((fo.face * 4096) + ix) * 4096 + iy; if (!set.has(key)) set.set(key, [fo.face, ix, iy]); }
    return set;
  }
  update(cam, budgetMs = 3) {
    if (this.radius <= 0) { for (const t of this.tiles.values()) t.mesh && (t.mesh.visible = false); return; }
    const want = this.wanted(cam), t0 = performance.now(), R2 = (this.radius * 1.8) ** 2;
    const order = [...want.entries()].filter(([k]) => !this.tiles.has(k)).map(([k, v]) => { const cd = patchCenterDir(v[0], this.Lt, v[1], v[2]); return [Math.hypot(cd[0] * this.R - cam.x, cd[1] * this.R - cam.y, cd[2] * this.R - cam.z), k, v]; }).sort((a, b) => a[0] - b[0]);
    for (const [, k, v] of order) { if (performance.now() - t0 > budgetMs) break; const td = buildTreeTile(this.model, v[0], this.Lt, v[1], v[2]); const tile = { td, mesh: null }; if (td.n > 0) tile.mesh = this.makeMesh(td); this.tiles.set(k, tile); }
    let cnt = 0; for (const [k, t] of this.tiles) { const cx = t.td.center[0] - cam.x, cy = t.td.center[1] - cam.y, cz = t.td.center[2] - cam.z, dd = cx * cx + cy * cy + cz * cz; if (dd > R2) { if (t.mesh) { this.group.remove(t.mesh); t.mesh.dispose(); } this.tiles.delete(k); continue; } if (t.mesh) { t.mesh.visible = want.has(k) || dd < (this.radius * 1.3) ** 2; t.mesh.position.set(cx, cy, cz); if (t.mesh.visible) cnt += t.td.n; } }
    this.count = cnt;
  }
  makeMesh(td) {
    const m = new THREE.InstancedMesh(this.geo, this.mat, td.n), mat = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(), y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    for (let i = 0; i < td.n; i++) { const b = 6 * i; pos.set(td.d[b], td.d[b + 1], td.d[b + 2]); up.set(td.center[0] + pos.x, td.center[1] + pos.y, td.center[2] + pos.z).normalize(); q.setFromUnitVectors(y, up); const kind = td.d[b + 4], s = td.d[b + 3];
      if (kind === 0) sc.set(s * .8, s * 1.35, s * .8); else if (kind === 2) sc.set(s * 1.15, s * 1.05, s * 1.15); else sc.set(s, s * .9, s); mat.compose(pos, q, sc); m.setMatrixAt(i, mat);
      const T = TONES[kind], v = .82 + .36 * td.d[b + 5]; col.setRGB(T[0] * v, T[1] * v, T[2] * v); m.setColorAt(i, col); }
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); this.group.add(m); return m;
  }
  dispose() { for (const t of this.tiles.values()) if (t.mesh) t.mesh.dispose(); this.geo.dispose(); this.mat.dispose(); this.group.parent && this.group.parent.remove(this.group); }
}
