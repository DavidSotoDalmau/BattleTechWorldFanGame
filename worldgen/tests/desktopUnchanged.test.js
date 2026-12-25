import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { generateWorld, FACTIONS } from '../src/world.js';
import { worldDigest } from './helpers/worldHash.js';

/* Pulido 52: con config.parks=false la ciudad es la de siempre (los parques sustituyen solares; ver parks.test.js). Regla dura: el mundo de escritorio (edificios, calles, props, granjas, trafico) es identico al de antes del perfil movil.
   tests/fixtures/desktopHash.json se genero con scripts/desktopHash.mjs ANTES de tocar nada (commit "linea base de escritorio"). */
const base = JSON.parse(readFileSync(new URL('./fixtures/desktopHash.json', import.meta.url), 'utf8'));
/* Pulido 55: los mundos CON mar (Marik de serie) incorporan el puerto, asi que su huella cambia por diseno. Con { port: false } la ciudad es la de antes, bit a bit (linea base original);
   la huella con puerto esta en fixtures/portHash.json (se regenera con WRITE_BASELINE=1 tras revisar con scripts/portMetrics.mjs que solo cambia la huella del puerto y su acceso). */
const portBase = JSON.parse(readFileSync(new URL('./fixtures/portHash.json', import.meta.url), 'utf8')), SEA = ['marik'];
describe('escritorio sin cambios: huella del mundo 5 facciones x semillas 11, 12 y 14', () => {
  for (const f of Object.keys(FACTIONS)) for (const s of [11, 12, 14]) {
    if (SEA.includes(f)) {
      it(`${f}:${s} config.port=false reproduce la ciudad anterior exactamente`, () => { expect(worldDigest(generateWorld(s, f, { port: false, parks: false }))).toEqual(base[f + ':' + s]); }, 180000);
      it(`${f}:${s} con puerto (huella propia)`, async () => { const h = worldDigest(generateWorld(s, f, { parks: false })); if (process.env.WRITE_BASELINE) { const fs = await import('node:fs'), fp = new URL('./fixtures/portHash.json', import.meta.url), all = JSON.parse(fs.readFileSync(fp, 'utf8')); all[f + ':' + s] = h; fs.writeFileSync(fp, JSON.stringify(all, null, 1) + '\n'); return; } expect(h).toEqual(portBase[f + ':' + s]); expect(h.all).not.toEqual(base[f + ':' + s].all); }, 180000);
    } else it(`${f}:${s}`, () => { expect(worldDigest(generateWorld(s, f, { parks: false }))).toEqual(base[f + ':' + s]); }, 180000);
  }
  it('la linea base cubre las 15 combinaciones', () => { expect(Object.keys(base).length).toBe(15); });
});
