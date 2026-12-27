import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { packCars } from '../scripts/carPack.mjs';
import { parseCarPack } from '../src/carAssets.js';

describe('cars.pack', () => {
  it('empaqueta y vuelve a leer cada GLB byte a byte', () => {
    const d = mkdtempSync(join(tmpdir(), 'cp-')), a = Buffer.from([1, 2, 3, 4, 5]), b = Buffer.from([9, 8, 7]);
    writeFileSync(join(d, 'aa.glb'), a); writeFileSync(join(d, 'bb.glb'), b); writeFileSync(join(d, 'meta.json'), '{}');
    const out = join(d, 'x.pack'), r = packCars(pathToFileURL(d + '/'), pathToFileURL(out));
    expect(r.ids).toEqual(['aa.glb', 'bb.glb']);
    const f = readFileSync(out), buf = f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength), m = parseCarPack(buf, {});
    expect(Object.keys(m)).toEqual(['./assets/cars/aa.glb', './assets/cars/bb.glb']);
    expect([...new Uint8Array(m['./assets/cars/aa.glb'])]).toEqual([...a]); expect([...new Uint8Array(m['./assets/cars/bb.glb'])]).toEqual([...b]);
  });
});
