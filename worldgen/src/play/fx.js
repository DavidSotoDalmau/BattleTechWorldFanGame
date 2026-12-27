/* Pulido 73: efectos (particulas de fuego y humo, escombros balisticos, rayos, destello). Todo en pools; sin asignaciones por fotograma. */
import * as THREE from 'three';

function pool(n, additive) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), size = new Float32Array(n), vel = new Float32Array(n * 3), life = new Float32Array(n), max = new Float32Array(n), s0 = new Float32Array(n), s1 = new Float32Array(n), c0 = new Float32Array(n * 4), c1 = new Float32Array(n * 4), up = new Float32Array(n), drag = new Float32Array(n);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 4)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uScale: { value: 600 } },
    vertexShader: 'attribute vec4 aCol; attribute float aSize; uniform float uScale; varying vec4 vC; void main(){ vC = aCol; vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aSize * uScale / max(1., -mv.z), 0., 700.); }',
    fragmentShader: 'varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .12, d); if (a < .01) discard; gl_FragColor = vec4(vC.rgb, vC.a * a); }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; let head = 0;
  return { pts, mat, emit(x, y, z, vx, vy, vz, l, a0, a1, rgba0, rgba1, upv = 0, dr = 0) { const i = head; head = (head + 1) % n; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; life[i] = max[i] = l; s0[i] = a0; s1[i] = a1; for (let k = 0; k < 4; k++) { c0[i * 4 + k] = rgba0[k]; c1[i * 4 + k] = rgba1[k]; } up[i] = upv; drag[i] = dr; },
    update(dt) { for (let i = 0; i < n; i++) { if (life[i] <= 0) { col[i * 4 + 3] = 0; size[i] = 0; continue; } life[i] -= dt; const f = 1 - Math.max(0, life[i]) / max[i], dk = Math.max(0, 1 - drag[i] * dt); vel[i * 3] *= dk; vel[i * 3 + 1] = vel[i * 3 + 1] * dk + up[i] * dt; vel[i * 3 + 2] *= dk; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt; size[i] = s0[i] + (s1[i] - s0[i]) * f; for (let k = 0; k < 4; k++) col[i * 4 + k] = c0[i * 4 + k] + (c1[i * 4 + k] - c0[i * 4 + k]) * f; } geo.attributes.position.needsUpdate = geo.attributes.aCol.needsUpdate = geo.attributes.aSize.needsUpdate = true; } };
}

export class Fx {
  constructor(scene, ground) {
    this.scene = scene; this.ground = ground; this.fire = pool(1600, true); this.smoke = pool(2600, false); scene.add(this.fire.pts, this.smoke.pts);
    /* escombros */
    const N = this.N = 360; this.deb = { im: new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#7c756a', roughness: .95 }), N), p: new Float32Array(N * 3), v: new Float32Array(N * 3), r: new Float32Array(N * 3), w: new Float32Array(N * 3), s: new Float32Array(N * 3), life: new Float32Array(N), head: 0 }; this.deb.im.castShadow = true; this.deb.im.frustumCulled = false; scene.add(this.deb.im);
    const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) this.deb.im.setMatrixAt(i, z);
    /* rayos */
    this.beams = []; const bg = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); bg.rotateX(Math.PI / 2); for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: '#ff3b2a', transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.frustumCulled = false; scene.add(m); this.beams.push({ m, t: 0 }); }
    this.light = new THREE.PointLight('#ffb060', 0, 120, 1.6); scene.add(this.light); this.lightT = 0; this._q = new THREE.Quaternion(); this._m = new THREE.Matrix4(); this._o = new THREE.Object3D();
  }
  setView(cam, h) { const u = h / (2 * Math.tan(cam.fov * Math.PI / 360)); this.fire.mat.uniforms.uScale.value = u; this.smoke.mat.uniforms.uScale.value = u; }
  beam(a, b, color = '#ff3b2a', w = .35) { const k = this.beams.find((q) => q.t <= 0) || this.beams[0], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1; k.m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); k.m.lookAt(b.x, b.y, b.z); k.m.scale.set(w, w, L); k.m.material.color.set(color); k.m.visible = true; k.t = .06; }
  spark(x, y, z, n = 3, size = 1) { for (let i = 0; i < n; i++) this.fire.emit(x, y, z, (Math.random() - .5) * 14, Math.random() * 10, (Math.random() - .5) * 14, .35 + Math.random() * .3, .9 * size, .2, [1, .8, .35, 1], [1, .25, .05, 0], -12, 1.2); }
  smokeAt(x, y, z, size = 1, life = 4) { this.smoke.emit(x + (Math.random() - .5) * 2, y, z + (Math.random() - .5) * 2, (Math.random() - .5) * 1.5, 2 + Math.random() * 2, (Math.random() - .5) * 1.5, life * (.7 + Math.random() * .6), 2.5 * size, 9 * size, [.28, .27, .26, .55], [.5, .5, .5, 0], .4, .15); }
  debris(x, y, z, n, spread = 8, up = 12, sz = 1) { const d = this.deb; for (let k = 0; k < n; k++) { const i = d.head; d.head = (d.head + 1) % this.N; d.p[i * 3] = x + (Math.random() - .5) * spread * .3; d.p[i * 3 + 1] = y; d.p[i * 3 + 2] = z + (Math.random() - .5) * spread * .3; const a = Math.random() * Math.PI * 2, sp = Math.random() * spread; d.v[i * 3] = Math.cos(a) * sp; d.v[i * 3 + 1] = up * (.4 + Math.random() * .8); d.v[i * 3 + 2] = Math.sin(a) * sp; d.r[i * 3] = Math.random() * 6; d.r[i * 3 + 1] = Math.random() * 6; d.r[i * 3 + 2] = Math.random() * 6; d.w[i * 3] = (Math.random() - .5) * 9; d.w[i * 3 + 1] = (Math.random() - .5) * 9; d.w[i * 3 + 2] = (Math.random() - .5) * 9; const s = (.35 + Math.random() * .9) * sz; d.s[i * 3] = s * (.6 + Math.random()); d.s[i * 3 + 1] = s * (.5 + Math.random() * .7); d.s[i * 3 + 2] = s * (.6 + Math.random()); d.life[i] = 7 + Math.random() * 4; } }
  explode(x, y, z, size = 1) { for (let i = 0; i < 34 * size; i++) { const a = Math.random() * 6.283, e = Math.random() * 3.14 - .3, sp = (6 + Math.random() * 16) * size; this.fire.emit(x, y, z, Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp * .8 + 3, Math.sin(a) * Math.cos(e) * sp, .5 + Math.random() * .7, 3 * size, 7 * size, [1, .85, .45, 1], [.9, .15, .02, 0], 2, 1.6); }
    for (let i = 0; i < 20 * size; i++) this.smokeAt(x + (Math.random() - .5) * 4 * size, y + Math.random() * 3 * size, z + (Math.random() - .5) * 4 * size, 1.4 * size, 5); this.debris(x, y + 1, z, Math.round(6 * size), 12 * size, 14 * size, .8); this.light.position.set(x, y + 4, z); this.light.intensity = 900 * size; this.lightT = .35; }
  /* nube de polvo del derrumbe de un edificio (w x d, alto h, base en y) */
  dust(x, y, z, w, d, h) { const n = Math.min(260, Math.round(w * d * .5)); for (let i = 0; i < n; i++) { const ox = (Math.random() - .5) * w, oz = (Math.random() - .5) * d, oy = Math.random() * h * .6; const l = Math.hypot(ox, oz) || 1; this.smoke.emit(x + ox, y + oy, z + oz, ox / l * (3 + Math.random() * 7), 1 + Math.random() * 5, oz / l * (3 + Math.random() * 7), 4 + Math.random() * 5, 5, 16 + Math.random() * 10, [.52, .5, .47, .65], [.55, .54, .52, 0], .6, .35); } }
  update(dt) {
    this.fire.update(dt); this.smoke.update(dt); if (this.lightT > 0) { this.lightT -= dt; this.light.intensity *= Math.max(0, 1 - 7 * dt); if (this.lightT <= 0) this.light.intensity = 0; }
    for (const b of this.beams) if (b.t > 0) { b.t -= dt; if (b.t <= 0) b.m.visible = false; }
    const d = this.deb, o = this._o; for (let i = 0; i < this.N; i++) { if (d.life[i] <= 0) continue; d.life[i] -= dt; if (d.life[i] <= 0) { o.scale.set(0, 0, 0); o.updateMatrix(); d.im.setMatrixAt(i, o.matrix); continue; }
      d.v[i * 3 + 1] -= 22 * dt; d.p[i * 3] += d.v[i * 3] * dt; d.p[i * 3 + 1] += d.v[i * 3 + 1] * dt; d.p[i * 3 + 2] += d.v[i * 3 + 2] * dt; const g = this.ground(d.p[i * 3], d.p[i * 3 + 2]) + d.s[i * 3 + 1] * .4;
      if (d.p[i * 3 + 1] < g) { d.p[i * 3 + 1] = g; d.v[i * 3 + 1] *= -.28; d.v[i * 3] *= .6; d.v[i * 3 + 2] *= .6; for (let k = 0; k < 3; k++) d.w[i * 3 + k] *= .5; }
      for (let k = 0; k < 3; k++) d.r[i * 3 + k] += d.w[i * 3 + k] * dt; const sc = Math.min(1, d.life[i] * .6); o.position.set(d.p[i * 3], d.p[i * 3 + 1], d.p[i * 3 + 2]); o.rotation.set(d.r[i * 3], d.r[i * 3 + 1], d.r[i * 3 + 2]); o.scale.set(d.s[i * 3] * sc, d.s[i * 3 + 1] * sc, d.s[i * 3 + 2] * sc); o.updateMatrix(); d.im.setMatrixAt(i, o.matrix); }
    d.im.instanceMatrix.needsUpdate = true;
  }
  dispose() { for (const o of [this.fire.pts, this.smoke.pts, this.deb.im, this.light, ...this.beams.map((b) => b.m || b.mesh || b)]) { try { o && o.removeFromParent && o.removeFromParent(); } catch (e) { /* ya quitado */ } } }
}
