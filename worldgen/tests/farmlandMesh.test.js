import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { generateWorld, FACTIONS } from '../src/world.js';

/* canvas falso: buildFarmland solo necesita createElement('canvas').getContext('2d') para las texturas procedurales */
const ctx = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}, fillRect() {}, fillStyle: '' };
globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { buildFarmland } = await import('../src/farmlandMesh.js');
const mats = new Proxy({}, { get: (t, k) => t[k] || (t[k] = new THREE.MeshBasicMaterial()) });

describe('geometria de la zona agricola', () => {
  for (const f of Object.keys(FACTIONS)) it('buildFarmland ' + f + ': sin NaN y con campos, cercados y edificios', () => {
    const w = generateWorld(12, f), g = new THREE.Group(), r = buildFarmland({ mats }, w, g);
    if (!w.farmland.farms.length) { expect(r).toBeNull(); return; }
    let tris = 0, bad = 0; g.traverse((o) => { if (!o.geometry) return; const p = o.geometry.attributes.position.array; for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) { bad++; break; } tris += (o.geometry.index ? o.geometry.index.count : p.length / 3) / 3 * (o.isInstancedMesh ? o.count : 1); });
    expect(bad).toBe(0); expect(tris).toBeGreaterThan(1000); expect(tris).toBeLessThan(900000); expect(r.chunks.length).toBeGreaterThan(0);
  });
});
