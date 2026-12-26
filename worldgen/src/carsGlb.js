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
      const geo = mesh.geometry; geo.applyMatrix4(mesh.matrixWorld); geo.computeBoundingSphere(); (out[m.cls] || (out[m.cls] = [])).push({ id, geo, map: mesh.material.map, L: m.L, w: m.w }); } catch (e) { console.warn('car', id, e); } }
  return out;
}

export const carMaterial = (map) => new THREE.MeshStandardMaterial({ map, roughness: .5, metalness: .12 });
export const pickVariant = (list, h) => { const tw = list.reduce((a, v) => a + v.w, 0); let u = (h >>> 0) / 4294967296 * tw; for (const v of list) { u -= v.w; if (u <= 0) return v; } return list[0]; };
