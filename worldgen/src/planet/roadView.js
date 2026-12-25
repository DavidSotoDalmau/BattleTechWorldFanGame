/* Planeta · dibujo de carreteras y rios (THREE): lineas finas para la vista lejana y cintas de asfalto por trozos (chunks) en LOD cercano. */
import * as THREE from 'three';
import { makeFarLineMaterial } from './planetMats.js';
import { ROAD_KINDS } from './roads.js';

const KCOL = { autopista: 0xe8c04a, principal: 0xd9d4c4, secundaria: 0xb9b3a4, camino: 0x8a7d66 };
const lin = (h) => { const c = new THREE.Color(h); return c; };

export function buildFarLines(model) {
  const R = model.P.R, G = model.G, group = new THREE.Group(), res = {};
  { const pos = []; for (const r of model.roads.roads) { const step = 4; for (let i = 0; i < r.n - 1; i += step) { const j = Math.min(i + step, r.n - 1), rr = R + r.hr[i], rr2 = R + r.hr[j]; pos.push(r.dirs[3 * i] * rr, r.dirs[3 * i + 1] * rr, r.dirs[3 * i + 2] * rr, r.dirs[3 * j] * rr2, r.dirs[3 * j + 1] * rr2, r.dirs[3 * j + 2] * rr2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 1.2); const l = new THREE.LineSegments(g, makeFarLineMaterial(0xf0d27a, 1200)); l.frustumCulled = false; l.renderOrder = 3; group.add(l); res.roads = l; }
  { const RV = model.rv, pos = [], thr = model.P.C.riverThr * 2.5; for (let i = 0; i < RV.segs; i++) { if (RV.A1[i] < thr) continue; const x0 = RV.X0[3 * i], y0 = RV.X0[3 * i + 1], z0 = RV.X0[3 * i + 2], x1 = x0 + RV.E[3 * i], y1 = y0 + RV.E[3 * i + 1], z1 = z0 + RV.E[3 * i + 2]; pos.push(x0 * R, y0 * R, z0 * R, x1 * R, y1 * R, z1 * R); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 1.2); const l = new THREE.LineSegments(g, makeFarLineMaterial(0x3b8fd6, 2500, .0012)); l.frustumCulled = false; l.renderOrder = 2; group.add(l); res.rivers = l; }
  res.group = group; return res;
}

/* Cintas de carretera por trozos de CH muestras. */
const CH = 32;
export class RoadRibbons {
  constructor(model, parent) {
    this.model = model; this.group = new THREE.Group(); parent.add(this.group); this.meshes = new Map(); this.descs = []; const R = model.P.R;
    for (const r of model.roads.roads) for (let i = 0; i < r.n - 1; i += CH) { const j = Math.min(r.n - 1, i + CH), m = (i + j) >> 1; this.descs.push({ r, i, j, key: r.id * 100000 + i, cx: r.dirs[3 * m] * R, cy: r.dirs[3 * m + 1] * R, cz: r.dirs[3 * m + 2] * R }); }
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.R = R; this.range = 5200; this.queue = []; this.hook = null;
  }
  build(d) {
    const { r, i, j } = d, R = this.R, K = ROAD_KINDS[r.kind], n = j - i + 1, pos = [], col = [], nor = [], ind = [], c0 = [d.cx, d.cy, d.cz]; const base = new THREE.Color(KCOL[r.kind]).multiplyScalar(.42), line = new THREE.Color(r.kind === 'autopista' ? 0xf2d24a : 0xe6e2d2), deck = new THREE.Color(0x9a948a), side = new THREE.Color(0x58544e);
    const ring = (k, w, up) => { const dx = r.dirs[3 * k], dy = r.dirs[3 * k + 1], dz = r.dirs[3 * k + 2], k2 = Math.min(r.n - 1, k + 1), k1 = Math.max(0, k - 1); let tx = r.dirs[3 * k2] - r.dirs[3 * k1], ty = r.dirs[3 * k2 + 1] - r.dirs[3 * k1 + 1], tz = r.dirs[3 * k2 + 2] - r.dirs[3 * k1 + 2]; let px = dy * tz - dz * ty, py = dz * tx - dx * tz, pz = dx * ty - dy * tx; const l = Math.hypot(px, py, pz) || 1; px /= l; py /= l; pz /= l;
      const rr = R + (this.hook ? this.hook(dx, dy, dz, r.hr[k]) : r.hr[k]) + up, cx = dx * rr - c0[0], cy = dy * rr - c0[1], cz = dz * rr - c0[2]; return { l: [cx - px * w, cy - py * w, cz - pz * w], r: [cx + px * w, cy + py * w, cz + pz * w], n: [dx, dy, dz], p: [px, py, pz], c: [cx, cy, cz] }; };
    const hk = this.hook, ins = new Uint8Array(n); if (hk) for (let k = i; k <= j; k++) if (hk.inside(r.dirs[3 * k], r.dirs[3 * k + 1], r.dirs[3 * k + 2], 0)) ins[k - i] = 1; /* Pulido 63: dentro de la huella de la ciudad incrustada no hay cinta (termina en el borde) */
    const strip = (w, up, color, down = 0) => { const v0 = pos.length / 3; for (let k = i; k <= j; k++) { const q = ring(k, w, up); for (const e of [q.l, q.r]) { pos.push(e[0], e[1], e[2]); nor.push(q.n[0], q.n[1], q.n[2]); col.push(color.r, color.g, color.b); } } for (let k = 0; k < n - 1; k++) { if (ins[k] || ins[k + 1]) continue; const a = v0 + 2 * k; ind.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
    let anyBr = false; for (let k = i; k <= j; k++) if (r.flag[k] === 1) anyBr = true;
    strip(K.hw, .35, anyBr ? deck : base); strip(.16, .4, line);
    if (anyBr) { // costados del tablero del puente
      for (const sgn of [-1, 1]) { const v0 = pos.length / 3; for (let k = i; k <= j; k++) { const q = ring(k, K.hw, .35), e = sgn < 0 ? q.l : q.r; pos.push(e[0], e[1], e[2], e[0] - q.n[0] * 1.6, e[1] - q.n[1] * 1.6, e[2] - q.n[2] * 1.6); for (let z = 0; z < 2; z++) { nor.push(q.p[0] * sgn, q.p[1] * sgn, q.p[2] * sgn); col.push(side.r, side.g, side.b); } } for (let k = 0; k < n - 1; k++) { if (ins[k] || ins[k + 1]) continue; const a = v0 + 2 * k; if (sgn < 0) ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else ind.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.mat); m.userData.c0 = c0; return m;
  }
  update(cam, budget = 2) {
    let built = 0; const R2 = this.range * this.range;
    for (const d of this.descs) { const dx = d.cx - cam.x, dy = d.cy - cam.y, dz = d.cz - cam.z, dd = dx * dx + dy * dy + dz * dz; let m = this.meshes.get(d.key);
      if (dd < R2) { if (!m) { if (built >= budget) continue; m = this.build(d); this.meshes.set(d.key, m); this.group.add(m); built++; } m.visible = true; m.position.set(dx, dy, dz); }
      else if (m) { if (dd > R2 * 2.2) { this.group.remove(m); m.geometry.dispose(); this.meshes.delete(d.key); } else m.visible = false; } }
  }
  /* ciudad incrustada: recorta las cintas en su huella y adapta la cota al terreno fundido; las cintas ya construidas se rehacen */
  setHook(h) { this.hook = h; for (const m of this.meshes.values()) { this.group.remove(m); m.geometry.dispose(); } this.meshes.clear(); }
  dispose() { for (const m of this.meshes.values()) m.geometry.dispose(); this.mat.dispose(); this.group.parent && this.group.parent.remove(this.group); }
}
