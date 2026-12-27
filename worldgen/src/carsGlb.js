/* Pulido 72: coches GLB (aportados por el usuario, recortados por /tmp/gt/cars2.mjs a <=10k tris, orientados con el frente en +z y apoyados en y=0).
   Cada clase procedural (sedan, hatch, suv, coupe, furgon de reparto) pasa a tener variantes con su propio InstancedMesh y textura. Solo PC. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const decode = (url) => { if (typeof url !== 'string') return url; const s = atob(url.slice(url.indexOf(',') + 1)), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };

/* devuelve { cls: [{ id, geo, map, L, w }] } */
export async function loadCarVariants(assets, meta, alive = () => true) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), out = {};
  for (const [id, m] of Object.entries(meta)) { const k = Object.keys(assets).find((q) => q.endsWith('/' + id + '.glb')); if (!k) continue; if (!alive()) return null; await new Promise((r) => setTimeout(r, 0));
    try { const gl = await new Promise((res, rej) => loader.parse(decode(assets[k]), '', res, rej)); gl.scene.updateMatrixWorld(true); let mesh = null; gl.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; }); if (!mesh) continue;
      const geo = mesh.geometry.clone(); { const P = geo.attributes.position, f = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { f[i * 3] = P.getX(i); f[i * 3 + 1] = P.getY(i); f[i * 3 + 2] = P.getZ(i); } geo.setAttribute('position', new THREE.BufferAttribute(f, 3)); } /* posiciones cuantizadas (int16 normalizado): a float antes de aplicar la matriz */ geo.applyMatrix4(mesh.matrixWorld); const sg = stylizeCar(geo, id); sg.computeBoundingSphere(); (out[m.cls] || (out[m.cls] = [])).push({ id, geo: sg, map: mesh.material.map, L: m.L, w: m.w }); } catch (e) { console.warn('car', id, e); } }
  return out;
}

/* Pulido 75: las texturas de los GLB recortados son un atlas de 384 px destrozado (ruido blanco/negro, ruedas blancas). Se descarta y se pintan
   por vertice zonas limpias segun la geometria: pintura de carroceria por modelo, cristales oscuros, neumaticos, bajos, faros y pilotos. */
const BODY = { taxi: '#e3b021', police: '#26407a', mercedes: '#aeb3ba', mini: '#b8322a', suburban: '#2c3138', cullinan: '#3b4048', toy: '#d8d8d2', boxtruck: '#e4e4de', vw: '#2f6d8f', x5: '#6e747c', landcruiser: '#40583a', challenger: '#b8322a', hellcat: '#6a1f22', retro: '#2d6b58' };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function stylizeCar(g0, id) {
  const hasCol = !!g0.attributes.color; if (g0.index) g0 = g0.toNonIndexed(); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); if (!hasCol) g0.deleteAttribute('color');
  const geo = toCreasedNormals(g0, .72); /* sombreado suave salvo aristas vivas (la malla recortada trae normales a trozos) */
  if (hasCol) { const C = geo.attributes.color, f = new Float32Array(C.count * 3); for (let i = 0; i < f.length; i++) f[i] = Math.pow(C.array instanceof Float32Array ? C.array[i] : C.getComponent(Math.floor(i / 3), i % 3), 2.2); geo.setAttribute('color', new THREE.BufferAttribute(f, 3)); return geo; } /* el color real viene horneado en COLOR_0 (sRGB -> lineal) */
  const pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count; geo.computeBoundingBox(); const b = geo.boundingBox, H = b.max.y - b.min.y || 1, L = b.max.z - b.min.z || 1, hw = Math.max(b.max.x, -b.min.x) || 1;
  const body = new THREE.Color(BODY[id] || '#8a8f96'), tire = new THREE.Color('#121316'), glass = new THREE.Color('#0a1118'), under = new THREE.Color('#17181b'), head = new THREE.Color('#f6efd4'), tail = new THREE.Color('#a8141b'), c = new THREE.Color(), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = (pos.getY(i) - b.min.y) / H, zn = (pos.getZ(i) - b.min.z) / L, sx = Math.abs(pos.getX(i)) / hw, ny = nor.getY(i), nz = nor.getZ(i);
    c.copy(body);
    const wheel = 1 - sstep(.07, .13, Math.min(Math.abs(zn - .2), Math.abs(zn - .8))), tireW = wheel * (1 - sstep(.3, .38, u)) * sstep(.5, .65, sx) * (1 - sstep(.6, .85, Math.abs(ny)));
    const gl = sstep(.5, .56, u) * (1 - sstep(.88, .94, u)) * (1 - sstep(.45, .62, Math.abs(ny))) * (1 - sstep(.93, .99, sx));
    const hd = sstep(.5, .7, nz) * sstep(.28, .34, u) * (1 - sstep(.5, .58, u)) * sstep(.3, .4, sx), tl = sstep(.5, .7, -nz) * sstep(.3, .36, u) * (1 - sstep(.58, .66, u)) * sstep(.3, .4, sx);
    const un = 1 - sstep(.15, .21, u), bump = sstep(.4, .6, Math.abs(nz)) * (1 - sstep(.28, .36, u));
    c.lerp(under, Math.max(un, bump)).lerp(tire, tireW).lerp(glass, gl).lerp(head, hd).lerp(tail, tl);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo; }

export const carMaterial = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .4, metalness: .2, clearcoat: .8, clearcoatRoughness: .15, envMapIntensity: 1 });
export const pickVariant = (list, h) => { const tw = list.reduce((a, v) => a + v.w, 0); let u = (h >>> 0) / 4294967296 * tw; for (const v of list) { u -= v.w; if (u <= 0) return v; } return list[0]; };
