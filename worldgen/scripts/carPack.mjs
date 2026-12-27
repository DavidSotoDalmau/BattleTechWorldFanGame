// Empaqueta src/assets/cars/*.glb en worldgen/cars.pack (formato: u32 LE = largo del indice JSON, indice {id:[offset,largo]}, GLBs seguidos).
// El artefacto de escritorio lo descarga al arrancar (src/carAssets.js loadCarPack); sube cars.pack junto a index.html.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
export function packCars(dir = new URL('../src/assets/cars/', import.meta.url), out = new URL('../cars.pack', import.meta.url)) {
  const ids = readdirSync(dir).filter((f) => f.endsWith('.glb')).sort(), idx = {}, bufs = []; let off = 0;
  for (const f of ids) { const b = readFileSync(new URL(f, dir)); idx[f.replace(/\.glb$/, '')] = [off, b.length]; bufs.push(b); off += b.length; }
  const head = Buffer.from(JSON.stringify(idx)), len = Buffer.alloc(4); len.writeUInt32LE(head.length);
  const all = Buffer.concat([len, head, ...bufs]); writeFileSync(out, all); return { ids, bytes: all.length };
}
if (process.argv[1] && process.argv[1].endsWith('carPack.mjs')) { const r = packCars(); console.log('cars.pack:', r.ids.length, 'coches,', (r.bytes / 1e6).toFixed(2), 'MB'); }
