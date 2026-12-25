import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { generateWorld, FACTIONS } from '../src/world.js';
import { worldDigest } from './helpers/worldHash.js';

/* Pulido 52: con config.parks=false la ciudad es la de siempre (los parques sustituyen solares; ver parks.test.js). Regla dura: el mundo de escritorio (edificios, calles, props, granjas, trafico) es identico al de antes del perfil movil.
   tests/fixtures/desktopHash.json se genero con scripts/desktopHash.mjs ANTES de tocar nada (commit "linea base de escritorio"). */
const base = JSON.parse(readFileSync(new URL('./fixtures/desktopHash.json', import.meta.url), 'utf8'));
describe('escritorio sin cambios: huella del mundo 5 facciones x semillas 11, 12 y 14', () => {
  for (const f of Object.keys(FACTIONS)) for (const s of [11, 12, 14]) it(`${f}:${s}`, () => { expect(worldDigest(generateWorld(s, f, { parks: false }))).toEqual(base[f + ':' + s]); }, 180000);
  it('la linea base cubre las 15 combinaciones', () => { expect(Object.keys(base).length).toBe(15); });
});
