/* Planeta · DropShip Leopard procedural (THREE) + toberas con llama, envoltura de plasma de reentrada y estela/humo por particulas baratas.
   Geometria propia a partir del contorno de padLayout (LEOPARD_OUTLINE, 65,5 x 51,6 m): ejes del modelo x = envergadura, y = arriba, z = morro.
   Origen = centro del casco; con el tren extendido las patas llegan a y = -SHIP.contact (8,2 m). Sin texturas ni modelos de terceros. */
import * as THREE from 'three';
import { LEOPARD_OUTLINE } from '../padLayout.js';
import { SHIP } from './landing.js';

const V3 = THREE.Vector3;
function hullGeometry() {
  // planta extruida (casco-ala) + fuselaje dorsal; la silueta pintada en el espaciopuerto es la misma planta
  const sh = new THREE.Shape(); LEOPARD_OUTLINE.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
  const wing = new THREE.ExtrudeGeometry(sh, { depth: 3.2, bevelEnabled: true, bevelSize: 1.1, bevelThickness: 1.1, bevelSegments: 1, curveSegments: 1 }); wing.rotateX(-Math.PI / 2); wing.translate(0, -1.3, 0); // plano XZ, y de -1,3 a 4,3
  return wing;
}
const lambert = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .62, metalness: .2, ...o });
const glowMat = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });

export class Dropship {
  constructor(parent, opts = {}) {
    this.group = new THREE.Group(); this.group.name = 'dropship'; parent.add(this.group); this.mats = [];
    const hull = lambert(opts.hull ?? 0x8c939b), dark = lambert(0x2a2e34, { roughness: .8 }), accent = lambert(opts.accent ?? 0xb9892a), glass = lambert(0x0d1a26, { roughness: .15, metalness: .6 });
    const add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; this.body.add(o); return o; };
    this.body = new THREE.Group(); this.group.add(this.body);
    add(hullGeometry(), hull);
    { const g = new THREE.CapsuleGeometry(1, 1, 6, 14); g.rotateX(Math.PI / 2); g.scale(8.8, 7.5, 34); add(g, hull, 0, 4.5, 0); } // fuselaje dorsal: ~68 m de largo
    { const g = new THREE.CapsuleGeometry(1, 1, 4, 10); g.rotateX(Math.PI / 2); g.scale(5, 4.4, 13); for (const s of [-1, 1]) add(g, hull, s * 17, 2, -3); } // bodegas en las alas
    { const g = new THREE.SphereGeometry(1, 14, 8); g.scale(5.2, 3.6, 6.2); add(g, glass, 0, 8.4, 27); } // cabina
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(5, .5, 22); add(g, accent, s * 20, 4.5, -4); add(new THREE.BoxGeometry(4.2, 5.5, 5), dark, s * 24.6, 3.4, -9); } // franja y derivas
    add(new THREE.BoxGeometry(16, .4, 8), dark, 0, 11.9, -20); // radiador
    // toberas ventrales (4) y principales (2)
    this.flames = []; const nozGeo = new THREE.CylinderGeometry(1.8, 2.6, 2.4, 10, 1, true), flameGeo = new THREE.ConeGeometry(2.2, 1, 10, 1, true); flameGeo.rotateX(Math.PI); flameGeo.translate(0, -.5, 0);
    const fm = glowMat(0xffa24a, .85), fm2 = glowMat(0xfff0c8, .9);
    const noz = (x, y, z, ax, big) => { const n = new THREE.Mesh(nozGeo, dark); n.position.set(x, y, z); if (ax === 'z') n.rotation.x = Math.PI / 2; this.body.add(n); const f = new THREE.Group(); f.position.set(x, y + (ax === 'z' ? 0 : -1.2), z + (ax === 'z' ? -1.2 : 0)); if (ax === 'z') f.rotation.x = Math.PI / 2; const o = new THREE.Mesh(flameGeo, fm), c = new THREE.Mesh(flameGeo, fm2); c.scale.set(.5, .6, .5); f.add(o, c); this.body.add(f); this.flames.push({ f, o, c, big }); };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) noz(sx * 11, -.8, sz * 13, 'y', 1);
    for (const sx of [-1, 1]) noz(sx * 6, 4.5, -34.5, 'z', 1.4);
    // luces de navegacion
    this.nav = []; for (const [x, z, c] of [[-25.8, -2, 0xff3030], [25.8, -2, 0x30ff60], [0, -33, 0xffffff]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.7, 6, 4), new THREE.MeshBasicMaterial({ color: c, fog: false })); m.position.set(x, 3.8, z); this.body.add(m); this.nav.push(m); }
    // tren de aterrizaje: 4 patas con pie; pivote en el casco, plegadas hacia dentro
    this.legs = []; const legG = new THREE.CylinderGeometry(.55, .8, 1, 6); legG.translate(0, -.5, 0); const footG = new THREE.CylinderGeometry(2.6, 3, .6, 10);
    for (const [x, z] of [[-14, 15], [14, 15], [-14, -14], [14, -14]]) { const p = new THREE.Group(); p.position.set(x, -.9, z); const l = new THREE.Mesh(legG, dark); l.scale.y = SHIP.contact - 1.2; const ft = new THREE.Mesh(footG, hull); ft.position.y = -(SHIP.contact - .9); p.add(l, ft); this.body.add(p); this.legs.push({ p, sx: Math.sign(x), sz: Math.sign(z) }); }
    // envoltura de plasma de reentrada (bajo el casco y delante del morro, hacia la velocidad)
    this.plasma = new THREE.Group(); { const g = new THREE.SphereGeometry(1, 18, 10); g.scale(36, 14, 52); const o = new THREE.Mesh(g, glowMat(0xff7a2a, .0)), i = new THREE.Mesh(g, glowMat(0xffe0a0, .0)); i.scale.setScalar(.72); this.plasma.add(o, i); this.plasma.position.set(0, -4, 6); this.plasmaMats = [o.material, i.material]; this.group.add(this.plasma); }
    this.group.traverse((o) => { o.frustumCulled = false; }); this.t = 0;
  }
  /* pose: posicion relativa a la camara (render), cuaternion [x,y,z,w] del marco del planeta; s = { gear, thr, plasma } */
  update(dt, rel, q, s) {
    this.t += dt; const g = this.group; g.position.set(rel[0], rel[1], rel[2]); g.quaternion.set(q[0], q[1], q[2], q[3]); g.updateMatrixWorld(true);
    const gear = s.gear, thr = Math.max(0, Math.min(1, s.thr)), fl = .85 + .15 * Math.sin(this.t * 53) * Math.sin(this.t * 31 + 1);
    for (const l of this.legs) { const a = (1 - gear) * 1.35; l.p.rotation.set(l.sz * -a * .4, 0, -l.sx * a); l.p.scale.y = .55 + .45 * gear; }
    this.flames.forEach((o, i) => { const L = thr * (o.big === 1 ? 17 : 26) * fl * (i < 4 ? 1 : 1); o.f.visible = thr > .02; o.o.scale.set(1 + .25 * thr, Math.max(.01, L), 1 + .25 * thr); o.c.scale.set(.5, Math.max(.01, L * .6), .5); });
    const p = Math.max(0, Math.min(1, s.plasma)); this.plasma.visible = p > .02; if (p > .02) { this.plasmaMats[0].opacity = p * .45 * fl; this.plasmaMats[1].opacity = p * .55; this.plasma.scale.setScalar(.9 + .25 * p); }
    const blink = (this.t % 1) < .12 ? 1 : .15; this.nav.forEach((m, i) => { m.visible = i === 2 ? blink > .5 : true; });
  }
  /* puntos de emision de las toberas en el sistema del planeta (para humo): devuelve array de V3 relativas a la camara */
  nozzleWorld(out) { out.length = 0; for (const o of this.flames) { const v = new V3(); o.f.getWorldPosition(v); out.push(v); } return out; }
  dispose() { this.group.traverse((o) => { o.geometry && o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); this.group.parent && this.group.parent.remove(this.group); }
}

/* Estela / humo: anillo de partículas con posicion en el sistema del planeta (doble precision) y dibujo relativo a la camara. */
export class Trail {
  constructor(parent, n = 360, additive = true) {
    this.n = n; this.i = 0; this.P = new Float64Array(n * 3); this.V = new Float32Array(n * 3); this.age = new Float32Array(n).fill(9); this.life = new Float32Array(n).fill(1); this.size = new Float32Array(n); this.col = new Float32Array(n * 3);
    this.pos = new Float32Array(n * 3); this.aAge = new Float32Array(n); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aAge', new THREE.BufferAttribute(this.aAge, 1)); g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 3)); g.boundingSphere = new THREE.Sphere(new V3(), 1e7);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uScale: { value: 600 } },
      vertexShader: 'attribute float aAge; attribute float aSize; attribute vec3 aCol; varying float vA; varying vec3 vC; uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv; float s = aSize * (1. + 2.5*aAge); gl_PointSize = clamp(s * uScale / max(1., -mv.z), 0., 160.); vA = (1.-aAge) * step(aAge, .999); vC = aCol; }',
      fragmentShader: 'varying float vA; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d) * 2.; if (r > 1.) discard; float a = (1.-r*r) * vA * ' + (additive ? '1.0' : '.55') + '; gl_FragColor = vec4(vC, a); }' });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = additive ? 7 : 6; parent.add(this.pts); this.g = g;
  }
  emit(p, v, life, size, c) { const k = this.i; this.i = (k + 1) % this.n; this.P[3 * k] = p[0]; this.P[3 * k + 1] = p[1]; this.P[3 * k + 2] = p[2]; this.V[3 * k] = v[0]; this.V[3 * k + 1] = v[1]; this.V[3 * k + 2] = v[2]; this.age[k] = 0; this.life[k] = life; this.size[k] = size; this.col[3 * k] = c[0]; this.col[3 * k + 1] = c[1]; this.col[3 * k + 2] = c[2]; }
  update(dt, cam, scale) { this.mat.uniforms.uScale.value = scale;
    for (let k = 0; k < this.n; k++) { if (this.age[k] >= 1) { this.aAge[k] = 1; continue; } this.age[k] += dt / this.life[k]; this.P[3 * k] += this.V[3 * k] * dt; this.P[3 * k + 1] += this.V[3 * k + 1] * dt; this.P[3 * k + 2] += this.V[3 * k + 2] * dt; this.pos[3 * k] = this.P[3 * k] - cam.x; this.pos[3 * k + 1] = this.P[3 * k + 1] - cam.y; this.pos[3 * k + 2] = this.P[3 * k + 2] - cam.z; this.aAge[k] = Math.min(1, this.age[k]); }
    this.g.attributes.position.needsUpdate = this.g.attributes.aAge.needsUpdate = this.g.attributes.aSize.needsUpdate = this.g.attributes.aCol.needsUpdate = true; }
  clear() { this.age.fill(9); this.aAge.fill(1); }
  dispose() { this.g.dispose(); this.mat.dispose(); this.pts.parent && this.pts.parent.remove(this.pts); }
}
