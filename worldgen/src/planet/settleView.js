/* Planeta · asentamientos en LOD cercano (THREE): mancha urbana procedural (cajas instanciadas + calles de rejilla pintadas sobre la terraza + luces de noche).
   El terreno ya esta aplanado alrededor del centro (terraza en height()); aqui solo se dibuja. Determinista por (semilla, id). */
import * as THREE from 'three';
import { hash3 } from './noise3.js';
import { footprint } from './settlements.js';

const PAL = { davion: [0x8a6a58, 0x6b4f42, 0x9b8a7a], kurita: [0x7a6a55, 0x5a4a3c, 0xa9987a], marik: [0xb7a58b, 0x8c4a38, 0xc9b99d], liao: [0x9c3b34, 0x7d6a58, 0xb8a27a], steiner: [0x8f979f, 0x6c7580, 0xb2b8be] };
const HMAX = { metropolis: 150, large: 85, medium: 42, small: 12 };
const BLOCK = 55;
let streetTex = null;
function streets() {
  if (streetTex || typeof document === 'undefined') return streetTex; const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); g.clearRect(0, 0, N, N); const cell = N / 8, w = 11;
  g.fillStyle = 'rgba(70,66,62,0.55)'; g.fillRect(0, 0, N, N); g.fillStyle = 'rgba(30,30,32,0.95)'; for (let i = 0; i < 8; i++) { g.fillRect(i * cell - w / 2, 0, w, N); g.fillRect(0, i * cell - w / 2, N, w); g.fillRect(N - w / 2, 0, w / 2, N); g.fillRect(0, N - w / 2, N, w / 2); }
  streetTex = new THREE.CanvasTexture(cv); streetTex.wrapS = streetTex.wrapT = THREE.RepeatWrapping; streetTex.anisotropy = 8; streetTex.colorSpace = THREE.SRGBColorSpace; return streetTex;
}

export class SettlementView {
  constructor(model, parent) {
    this.model = model; this.group = new THREE.Group(); parent.add(this.group); this.items = new Map(); this.R = model.P.R; this.box = new THREE.BoxGeometry(1, 1, 1); this.box.translate(0, .5, 0);
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: false, color: 0xffffff }); this.lightMat = new THREE.PointsMaterial({ color: 0xffd9a0, size: 3.2, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }); this.lightMat.fog = false;
    this.ranges = { ciudad: 30000, mediana: 16000, pueblo: 7000, aldea: 3500 }; this.night = 0;
  }
  basis(s) { const c = s.dir, up = new THREE.Vector3(c[0], c[1], c[2]), east = new THREE.Vector3(-c[2], 0, c[0]); if (east.lengthSq() < 1e-8) east.set(1, 0, 0); east.normalize(); const north = new THREE.Vector3().crossVectors(up, east).normalize(); return { up, east, north }; }
  build(s) {
    const model = this.model, R = this.R, seed = model.P.seed, foot = footprint(s), { up, east, north } = this.basis(s), hc = s.hc, group = new THREE.Group();
    const center = new THREE.Vector3(s.dir[0], s.dir[1], s.dir[2]).multiplyScalar(R + hc), pal = PAL[s.faction] || PAL.davion, hmax = HMAX[s.size] || 12, cos = Math.cos(s.heading), sin = Math.sin(s.heading);
    const place = (x, z) => { const lx = x * cos - z * sin, lz = x * sin + z * cos, p = new THREE.Vector3().copy(up).multiplyScalar(R).addScaledVector(east, lx).addScaledVector(north, lz).normalize().multiplyScalar(R + hc); return p; };
    // decal de calles: casquete polar proyectado sobre la esfera
    const tex = streets(); let decal = null;
    if (tex && s.cat <= 2) { const rings = 8, segs = 40, pos = [], uv = [], col = [], ind = [], nor = []; const rad = foot * 1.12, rep = (rad * 2) / (BLOCK * 8);
      for (let r = 0; r <= rings; r++) for (let k = 0; k <= segs; k++) { const a = k / segs * Math.PI * 2, rr = r / rings * rad, x = Math.cos(a) * rr, z = Math.sin(a) * rr, p = place(x, z); const pu = new THREE.Vector3().copy(p).normalize(); p.addScaledVector(pu, .14).sub(center); pos.push(p.x, p.y, p.z); nor.push(pu.x, pu.y, pu.z); uv.push(x / (BLOCK * 8) + .5, z / (BLOCK * 8) + .5); const rn = r / rings; col.push(1, 1, 1, 1 - Math.min(1, Math.max(0, (rn - .78) / .22))); }
      for (let r = 0; r < rings; r++) for (let k = 0; k < segs; k++) { const a = r * (segs + 1) + k, b = a + 1, c = a + segs + 1, d = c + 1; ind.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(ind); g.computeBoundingSphere();
      decal = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); decal.renderOrder = 2; group.add(decal); }
    // edificios
    const inst = []; const nB = Math.ceil(foot / BLOCK); const sizeLimit = s.cat === 3 ? 4 : 99;
    for (let j = -nB; j <= nB; j++) for (let i = -nB; i <= nB; i++) { const x = (i + .5) * BLOCK, z = (j + .5) * BLOCK, r = Math.hypot(x, z) / foot; if (r > 1) continue; const occ = (s.cat === 3 ? .55 : s.cat === 2 ? .8 : .92) - r * .35; if (hash3(seed, s.id * 131 + i, j, 5) > occ) continue; if (inst.length / 6 > 2600) break;
      const nb = s.cat <= 1 ? 1 + (hash3(seed, i, j * 7 + s.id, 8) > .6 ? 1 : 0) : 1; for (let q = 0; q < nb; q++) { const jx = (hash3(seed, i * 5 + q, j, s.id) - .5) * 14, jz = (hash3(seed, i, j * 5 + q, s.id + 1) - .5) * 14, w = (s.cat <= 1 ? 22 : 12) + hash3(seed, i + q, j, 3) * (s.cat <= 1 ? 14 : 6), dpt = w * (.7 + hash3(seed, i, j + q, 4) * .6);
        const core = 1 - r, hh = s.cat === 3 ? 4 + hash3(seed, i, j, 6) * 3 : Math.max(5, hmax * (.12 + .88 * Math.pow(core, 1.7) * hash3(seed, i + 3, j + 9, 7) * (1 + .3 * hash3(seed, i, j, 9)))); inst.push(x + jx, z + jz, w, dpt, hh, hash3(seed, s.id + i, j, 10)); } }
    const n = inst.length / 6; const im = new THREE.InstancedMesh(this.box, this.mat, Math.max(1, n)), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color(), bas = new THREE.Matrix4(); const lights = [];
    for (let k = 0; k < n; k++) { const x = inst[6 * k], z = inst[6 * k + 1], w = inst[6 * k + 2], d = inst[6 * k + 3], h = inst[6 * k + 4], t = inst[6 * k + 5]; const p = place(x, z), pu = p.clone().normalize(); const ex = new THREE.Vector3().copy(east).multiplyScalar(cos).addScaledVector(north, sin); ex.addScaledVector(pu, -ex.dot(pu)).normalize(); const nz = new THREE.Vector3().crossVectors(ex, pu).normalize(); // x local, y = radial, z = ex x up
      bas.makeBasis(ex, pu, nz); q.setFromRotationMatrix(bas); p.sub(center); sc.set(w, h, d); m4.compose(p, q, sc); im.setMatrixAt(k, m4); const c = pal[Math.floor(t * 3) % 3]; col.setHex(c).multiplyScalar(.85 + .3 * t); im.setColorAt(k, col);
      if (hash3(seed, k, s.id, 77) < .8) { const nl = Math.min(6, 1 + Math.floor(h / 10)); for (let l = 0; l < nl; l++) { const lp = p.clone().addScaledVector(pu, (l + .6) * h / (nl + .3) + 1).addScaledVector(ex, (hash3(seed, k, l, 3) - .5) * w * .9).addScaledVector(nz, d * .5 * (l % 2 ? 1 : -1)); lights.push(lp.x, lp.y, lp.z); } } }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.count = n; im.computeBoundingSphere(); group.add(im);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3)); lg.computeBoundingSphere(); const pts = new THREE.Points(lg, this.lightMat); group.add(pts);
    this.group.add(group); return { group, center, n, tris: n * 12 };
  }
  update(cam, sun) {
    const R = this.R; let tris = 0, vis = 0;
    for (const s of this.model.settle.list) {
      if (s.id === this.hideId) { const h = this.items.get(s.id); if (h) h.group.visible = false; continue; } /* Pulido 63: la ciudad real sustituye a la mancha */
      const dx = s.dir[0] * (R + s.hc) - cam.x, dy = s.dir[1] * (R + s.hc) - cam.y, dz = s.dir[2] * (R + s.hc) - cam.z, d = Math.hypot(dx, dy, dz), range = this.ranges[s.catId] * (s.size === 'metropolis' ? 1.3 : 1);
      let it = this.items.get(s.id);
      if (d < range) { if (!it) { it = this.build(s); this.items.set(s.id, it); } it.group.visible = true; it.group.position.set(dx, dy, dz); vis++; tris += it.tris; }
      else if (it) { if (d > range * 1.6) { this.group.remove(it.group); it.group.traverse((o) => { if (o.geometry && o.geometry !== this.box) o.geometry.dispose(); if (o.dispose && o.isInstancedMesh) o.dispose(); }); this.items.delete(s.id); } else it.group.visible = false; }
    }
    this.lightMat.opacity = this.night; this.visible = vis; this.tris = tris;
  }
  dispose() { for (const it of this.items.values()) it.group.traverse((o) => { if (o.geometry && o.geometry !== this.box) o.geometry.dispose(); }); this.box.dispose(); this.mat.dispose(); this.lightMat.dispose(); this.group.parent && this.group.parent.remove(this.group); }
}
