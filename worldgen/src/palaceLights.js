/* Pulido 56 · Luz nocturna del palacio imperial de Liao: farolillos rojos (InstancedMesh emisivo) + halos aditivos (Points). Sin luces reales.
   Las posiciones salen de la propia geometria (buildPalace con una API muda que solo recoge `lights`), asi nunca se desincronizan de los farolillos dibujados. */
import * as THREE from 'three';
import { buildPalace } from './palaceCompound.js';

const stubA = () => { const noop = () => {}, A = new Proxy({ parts: [], lights: [] }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } }); return A; };
/* posiciones locales [x,y,z] de los farolillos del palacio (b = edificio imperial_palace) */
export function palaceLightSpots(b) { const A = stubA(); buildPalace(A, b, { lite: false }); return A.lights; }

let glow = null;
const glowTex = () => { if (glow) return glow; const N = 32, d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = Math.hypot(i - N / 2 + .5, j - N / 2 + .5) / (N / 2), a = Math.max(0, 1 - r); const k = (j * N + i) * 4; d[k] = 255; d[k + 1] = 150; d[k + 2] = 90; d[k + 3] = Math.round(255 * a * a); } glow = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); glow.needsUpdate = true; return glow; };

export function buildPalaceLights(viewer, world) {
  const b = world.buildings.find((q) => q.archetype === 'imperial_palace' && q.landmark); if (!b || b.lite) return null;
  const spots = palaceLightSpots(b), c = Math.cos(b.rotation), s = Math.sin(b.rotation), P = b.position, grp = new THREE.Group(); grp.name = 'palaceLights';
  const mt = new THREE.MeshBasicMaterial({ color: '#ff5a30' }), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .55, .5), mt, spots.length), m = new THREE.Matrix4(), pos = new Float32Array(spots.length * 3);
  spots.forEach(([lx, ly, lz], i) => { const x = P.x + lx * c + lz * s, z = P.z - lx * s + lz * c, y = P.y + ly; m.makeTranslation(x, y, z); im.setMatrixAt(i, m); pos.set([x, y, z], i * 3); }); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; grp.add(im);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pm = new THREE.PointsMaterial({ size: 5, sizeAttenuation: true, map: glowTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ff8a50' }), pts = new THREE.Points(g, pm); pts.frustumCulled = false; grp.add(pts);
  const base = new THREE.Color('#ff5a30'), api = { count: spots.length, set(win) { const k = Math.max(0, Math.min(1, (win - .1) / .6)); mt.color.copy(base).multiplyScalar(.3 + .7 * k); pm.opacity = .8 * k; pts.visible = k > .02; } };
  return { group: grp, api };
}
