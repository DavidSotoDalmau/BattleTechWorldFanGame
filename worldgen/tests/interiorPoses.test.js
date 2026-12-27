/* Pulido 87: poses de interior horneadas en el VAT de la multitud (sentado, trabajando, rezando, durmiendo). */
import { describe, it, expect } from 'vitest';
import path from 'path';
import { loadPerson } from './helpers/glbNoTex.js';
import { bakeVAT } from '../src/crowd.js';
const dir = path.resolve(__dirname, '../src/assets/people');
describe('poses de interior', () => {
  for (const name of ['man-in-t-shirt', 'business-woman', 'ninja']) {
    it(name + ': sit/work/pray/sleep tienen la geometria esperada', async () => {
      const b = bakeVAT(await loadPerson(path.join(dir, name + '.glb')), 16, { interior: true }); expect(b.frames).toBe(20);
      for (const k of ['walk', 'sit', 'work', 'pray', 'sleep']) expect(b.clips[k]).toBeTruthy();
      const H = b.height, d = b.tex.image.data, ext = (clip) => { const c = b.clips[clip], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let v = 0; v < b.V; v++) { const o = (c.start) * b.V * 4 + v * 4; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], d[o + k]); hi[k] = Math.max(hi[k], d[o + k]); } } return { lo, hi }; };
      let bad = 0; for (let i = 0; i < b.V * b.frames; i++) if (!Number.isFinite(d[i * 4 + 1])) bad++; expect(bad).toBe(0);
      const rel = (e) => ({ ylo: (e.lo[1] - b.minY) / H, yhi: (e.hi[1] - b.minY) / H, zlo: e.lo[2] / H, zhi: e.hi[2] / H });
      const sit = rel(ext('sit')), work = rel(ext('work')), pray = rel(ext('pray')), sl = rel(ext('sleep'));
      /* sentado: la cabeza queda a ~1.1-1.35 m del origen (cadera .46 + torso) y las rodillas/muslos salen hacia delante (+z) */
      expect(sit.yhi * 1.75).toBeGreaterThan(1.05); expect(sit.yhi * 1.75).toBeLessThan(1.4); expect(sit.zhi).toBeGreaterThan(.2); expect(sit.ylo * 1.75).toBeLessThan(0); /* los pies cuelgan hasta el suelo (por debajo de la raiz) */ expect(sit.ylo * 1.75).toBeGreaterThan(-.65);
      expect(work.zhi).toBeGreaterThan(.2);
      /* de rodillas: poco alto (< 1.15 m), apoyado en el suelo */
      expect(pray.ylo).toBeGreaterThan(-.01); expect(pray.yhi * 1.75).toBeLessThan(1.4);
      /* durmiendo: tumbado (alto < .35 m, largo > 1.2 m) y la cabeza hacia -z */
      expect(sl.yhi * 1.75).toBeLessThan(.6); expect((sl.zhi - sl.zlo) * 1.75).toBeGreaterThan(1.2); expect(Math.abs(sl.zlo)).toBeGreaterThan(Math.abs(sl.zhi)); expect(sl.ylo).toBeGreaterThan(-.01);
    }, 60000);
  }
});

import { GlbOcc } from '../src/interior/glbOcc.js';
import { strippedDataUrl } from './helpers/glbNoTex.js';
describe('GlbOcc: ocupantes de interior con GLB', () => {
  it('asigna casillas por id, elige el clip segun la pose y oculta los que salen', async () => {
    const assets = { './a/man-in-t-shirt.glb': strippedDataUrl(path.join(dir, 'man-in-t-shirt.glb')) }, g = new GlbOcc(4); expect(await g.build('davion', assets)).toBe(g);
    const mk = (id, pose, x) => ({ active: true, x, y: 3, z: 1, yaw: .5, pose, def: { id, scale: 1 } });
    expect(g.update([mk('a', 'sit', 1), mk('b', 'sleep', 2), mk('c', 'walk', 3), mk('d', 'stand', 4)], 0, 0, .1)).toBe(4);
    const m = Object.values(g.crowd.ims)[0], r = m.rng.array, st = (i) => Array.from(r.slice(g.items[i].gs * 4, g.items[i].gs * 4 + 4));
    expect(g.items.map((i) => i.clip)).toEqual(['sit', 'sleep', null, null]); expect(st(0)).toEqual([16, 1, 0, 0]); expect(st(1)).toEqual([19, 1, 0, 0]); expect(st(2)).toEqual([0, 16, 1, 0]);
    expect(g.items[0].yo).toBe(3); expect(g.items[1].yo).toBeCloseTo(2.94, 5); expect(g.items[2].mode).toBe('walk'); expect(g.items[3].mode).toBe('wait');
    expect(g.update([mk('c', 'walk', 3)], .1, 0, .1)).toBe(1); expect(g.items.filter((i) => !i.hide).length).toBe(1); expect(g.slot.get('c')).toBe(2);
    g.dispose();
  }, 60000);
});

import { Batch } from '../src/interior/mesh.js';
describe('malla de interiores: sentido de las caras', () => {
  it('cilindros, cajas y cajas giradas: la normal geometrica coincide con la declarada (no se ven por dentro)', () => {
    const chk = (fn) => { const B = new Batch(); fn(B); let bad = 0, n = 0; for (let i = 0; i < B.pos.length; i += 9) { const p = B.pos, a = [p[i], p[i + 1], p[i + 2]], b = [p[i + 3], p[i + 4], p[i + 5]], c = [p[i + 6], p[i + 7], p[i + 8]], u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...g); if (l < 1e-9) continue; n++; if (g[0] * B.nor[i] + g[1] * B.nor[i + 1] + g[2] * B.nor[i + 2] < 0) bad++; } return { bad, n }; };
    expect(chk((B) => B.cyl(1, 0, 2, 1.1, .05, [1, 1, 1], 8, true))).toEqual({ bad: 0, n: 8 * 4 }); expect(chk((B) => B.cyl(0, 0, 0, .5, 1, [1, 1, 1], 14)).bad).toBe(0);
    expect(chk((B) => B.boxR(0, 0, 0, 1, 1, 1, .7, [1, 1, 1])).bad).toBe(0);
  });
});
