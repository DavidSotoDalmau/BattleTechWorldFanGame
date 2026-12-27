import { describe, it, expect } from 'vitest';
import path from 'path';
import { loadPerson } from './helpers/glbNoTex.js';
import { bakeVAT } from '../src/crowd.js';
import * as THREE from 'three';

const dir = path.resolve(__dirname, '../src/assets/people');
describe('poses de combate horneadas en el VAT', () => {
  for (const name of ['man-in-t-shirt', 'female-soldier']) {
    it(name + ': aim, swing, die y trayectoria de la mano', async () => {
      const g = await loadPerson(path.join(dir, name + '.glb')), plain = bakeVAT(await loadPerson(path.join(dir, name + '.glb'))), b = bakeVAT(g, 16, { combat: true });
      expect(plain.clips).toBeNull(); expect(plain.frames).toBe(16); expect(b.walkFrames).toBe(16); expect(b.frames).toBe(16 + 16 + 16 + 12 + 6 + 18);
      for (const k of ['walk', 'aim1', 'aim2', 'swing', 'hit', 'die']) expect(b.clips[k]).toBeTruthy(); expect(b.clips.walk.track.length).toBe(96);
      const d = b.tex.image.data; let bad = 0; for (let i = 0; i < b.V * b.frames; i++) if (!Number.isFinite(d[i * 4]) || !Number.isFinite(d[i * 4 + 1])) bad++; expect(bad).toBe(0);
      const H = b.height, ext = (clip, f) => { const c = b.clips[clip], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let v = 0; v < b.V; v++) { const o = ((clip === 'walk' ? 0 : c.start) + f) * b.V * 4 + v * 4; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], d[o + k]); hi[k] = Math.max(hi[k], d[o + k]); } } return { lo, hi }; };
      /* apuntar: la mano derecha esta delante y a la altura del pecho/hombro */
      for (const k of ['aim1', 'aim2']) for (const f of [0, 8]) { const t = b.clips[k].track, h = { y: t[f * 6 + 1] / H, z: t[f * 6 + 2] / H }; expect(h.z).toBeGreaterThan(.12); expect(h.y).toBeGreaterThan(.55); expect(h.y).toBeLessThan(.9); }
      /* el brazo del arma apunta hacia delante en aim1 (direccion del antebrazo ~ +z) */
      expect(b.clips.aim1.track[5]).toBeGreaterThan(.8);
      /* golpe: arriba y atras al armar, adelante al golpear */
      const sw = b.clips.swing.track, up = sw[3 * 6 + 1] / H, fwd = sw[6 * 6 + 2] / H; expect(up).toBeGreaterThan(.8); expect(fwd).toBeGreaterThan(.2);
      /* muerte: el ultimo fotograma esta tumbado: poca altura, mucho largo en z, y no se hunde bajo el suelo */
      const e0 = ext('die', 0), eN = ext('die', 17); expect(e0.hi[1] - e0.lo[1]).toBeGreaterThan(H * .9); const ht = eN.hi[1] - eN.lo[1], ln = eN.hi[2] - eN.lo[2]; expect(ht).toBeLessThan(H * .42); expect(ln).toBeGreaterThan(H * .7); expect(eN.lo[1]).toBeGreaterThan(b.minY - H * .02);
      /* andar y aim comparten pies: el suelo no cambia */
      expect(Math.abs(ext('aim2', 5).lo[1] - ext('walk', 5).lo[1])).toBeLessThan(H * .05);
    });
  }
});

import { buildCrowd } from '../src/crowd.js';
import { strippedDataUrl } from './helpers/glbNoTex.js';
describe('multitud con clips: update, atributo de rango y mano', () => {
  it('cada instancia elige su clip, la fase y el rango llegan al atributo y handAt devuelve la mano en el mundo', async () => {
    const url = strippedDataUrl(path.join(dir, 'man-in-t-shirt.glb')), V = { world: { terrain: { heightAt: () => 2 } } }, grp = new THREE.Group();
    const items = [{ x: 10, z: 5, hd: 0, mode: 'wait', sp: 0, yo: 0, dy: 0 }, { x: 0, z: 0, hd: Math.PI / 2, mode: 'walk', sp: 2, yo: 0, dy: 0, clip: 'aim2' }, { x: 0, z: 0, hd: 0, mode: 'wait', sp: 0, yo: 0, dy: 0, clip: 'die', ct: .5 }];
    const c = await buildCrowd(V, items, grp, { './a/man-in-t-shirt.glb': url }, 'davion', { only: 'man-in-t-shirt', combat: true }); expect(c).toBeTruthy(); c.update(.1);
    const m = Object.values(c.ims)[0], r = m.rng.array, st = (i) => Array.from(r.slice(items[i].gs * 4, items[i].gs * 4 + 4));
    expect(st(0)).toEqual([0, 16, 1, 0]); expect(st(1)).toEqual([32, 16, 1, 0]); expect(st(2)).toEqual([66, 18, 0, 0]);
    expect(m.ph.array[items[2].gs]).toBeCloseTo(.5, 5); expect(m.ph.array[items[0].gs]).toBe(0);
    const h0 = c.handAt(items[0], {}), h1 = c.handAt(items[1], {}); expect(h0).toBeTruthy(); expect(h0.y).toBeGreaterThan(2 + .7); expect(h0.y).toBeLessThan(2 + 1.2);
    /* aim2 con yaw +90 grados: lo que estaba delante (+z) pasa a +x; la mano queda a la derecha del cuerpo (-x local -> +z mundo) y delante (+x mundo) */
    expect(h1.x).toBeGreaterThan(.25); expect(h1.y).toBeGreaterThan(2 + 1.1); expect(h1.dx).toBeGreaterThan(.7);
    const plain = await buildCrowd(V, [{ x: 0, z: 0, hd: 0, mode: 'walk', sp: 1, yo: 0, dy: 0 }], grp, { './a/man-in-t-shirt.glb': url }, 'davion', { only: 'man-in-t-shirt' }); plain.update(.1); expect(plain.handAt(plain.items[0])).toBeNull(); expect(Object.values(plain.ims)[0].rng.array.slice(0, 4)).toEqual(new Float32Array([0, 16, 1, 0]));
  });
});
