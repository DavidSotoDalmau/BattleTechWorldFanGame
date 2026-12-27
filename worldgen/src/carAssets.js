/* modelos GLB de coches. Pulido 75: ya NO van incrustados en index.html: viven en un fichero aparte (`cars.pack`, lo genera scripts/carPack.mjs) que se descarga al arrancar.
   Si no esta (abierto desde file://, artefacto sin ese fichero, movil/planeta con __CROWD__ = false) quedan los coches procedurales. */
/* global __CROWD__ */
import META from './assets/cars/meta.json';
export const CAR_META = META;
export const CAR_ASSETS = {}; /* se rellena con loadCarPack(): { './assets/cars/<id>.glb': ArrayBuffer } */
let pack = null;
export function parseCarPack(buf, into = CAR_ASSETS) {
  const dv = new DataView(buf), hl = dv.getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), base = 4 + hl;
  for (const [id, [o, l]] of Object.entries(idx)) into['./assets/cars/' + id + '.glb'] = buf.slice(base + o, base + o + l);
  return into;
}
export function loadCarPack(url = './cars.pack') {
  if (!pack) pack = (async () => {
    if (typeof __CROWD__ !== 'undefined' && !__CROWD__) return CAR_ASSETS;
    try { const r = await fetch(url); if (r.ok) parseCarPack(await r.arrayBuffer()); } catch (e) { console.warn('cars.pack no disponible: coches procedurales', e && e.message); }
    return CAR_ASSETS; })();
  return pack;
}
