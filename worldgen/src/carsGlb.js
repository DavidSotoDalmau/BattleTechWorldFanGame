/* Pulido 72: coches GLB (aportados por el usuario, recortados por /tmp/gt/cars2.mjs a <=10k tris, orientados con el frente en +z y apoyados en y=0).
   Cada clase procedural (sedan, hatch, suv, coupe, furgon de reparto) pasa a tener variantes con su propio InstancedMesh y textura. Solo PC. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const decode = (url) => { const s = atob(url.slice(url.indexOf(',') + 1)), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };

/* devuelve { cls: [{ id, geo, map, L, w }] } */
export async function loadCarVariants(assets, meta, alive = () => true) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), out = {};
  for (const [id, m] of Object.entries(meta)) { const k = Object.keys(assets).find((q) => q.endsWith('/' + id + '.glb')); if (!k) continue; if (!alive()) return null; await new Promise((r) => setTimeout(r, 0));
    try { const gl = await new Promise((res, rej) => loader.parse(decode(assets[k]), '', res, rej)); let mesh = null; gl.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; }); if (!mesh) continue;
      const geo = mesh.geometry; geo.applyMatrix4(mesh.matrixWorld); stylizeCar(geo, id); geo.computeBoundingSphere(); (out[m.cls] || (out[m.cls] = [])).push({ id, geo, map: mesh.material.map, L: m.L, w: m.w }); } catch (e) { console.warn('car', id, e); } }
  return out;
}

/* Pulido 75: las texturas de los GLB recortados son un atlas de 384 px destrozado (ruido blanco/negro, ruedas blancas). Se descarta y se pintan
   por vertice zonas limpias segun la geometria: pintura de carroceria por modelo, cristales oscuros, neumaticos, bajos, faros y pilotos. */
const BODY = { taxi: '#e3b021', police: '#1c2a4a', mercedes: '#aeb3ba', mini: '#b8322a', suburban: '#14161a', cullinan: '#23262b', toy: '#d8d8d2', boxtruck: '#e4e4de', vw: '#2f6d8f', x5: '#6e747c', landcruiser: '#40583a', challenger: '#b8322a', hellcat: '#26282c', retro: '#2d6b58' };
export function stylizeCar(geo, id) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count; geo.computeBoundingBox(); const b = geo.boundingBox, H = b.max.y - b.min.y || 1, L = b.max.z - b.min.z || 1, hw = Math.max(b.max.x, -b.min.x) || 1;
  const body = new THREE.Color(BODY[id] || '#8a8f96'), tire = new THREE.Color('#15161a'), glass = new THREE.Color('#0d141b'), under = new THREE.Color('#1b1c20'), head = new THREE.Color('#f3ecd0'), tail = new THREE.Color('#9c1218'), c = new THREE.Color(), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = (pos.getY(i) - b.min.y) / H, zn = (pos.getZ(i) - b.min.z) / L, sx = Math.abs(pos.getX(i)) / hw, ny = nor ? nor.getY(i) : 0, nz = nor ? nor.getZ(i) : 0;
    c.copy(body);
    const wheelZ = Math.min(Math.abs(zn - .2), Math.abs(zn - .8)) < .11;
    if (u < .17) c.copy(under);
    else if (u < .34 && sx > .6 && wheelZ && Math.abs(ny) < .75) c.copy(tire);
    else if (u > .52 && u < .93 && Math.abs(ny) < .55 && Math.abs(nz) < .97 && sx < .93) c.copy(glass);
    else if (u > .3 && u < .6 && nz > .6 && sx > .35) c.copy(head);
    else if (u > .3 && u < .62 && nz < -.6 && sx > .35) c.copy(tail);
    else if (u < .3 && Math.abs(nz) > .6) c.copy(under);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }

export const carMaterial = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .32 });
export const pickVariant = (list, h) => { const tw = list.reduce((a, v) => a + v.w, 0); let u = (h >>> 0) / 4294967296 * tw; for (const v of list) { u -= v.w; if (u <= 0) return v; } return list[0]; };
