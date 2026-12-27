import { describe, it, expect, vi } from 'vitest';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

vi.mock('three', async (orig) => { const T = await orig(); const { makeFakeRenderer, FakePMREM } = await import('./helpers/fakeEnv.js'); return { ...T, WebGLRenderer: makeFakeRenderer(T), PMREMGenerator: FakePMREM }; });
const stub = (name) => ({ [name]: class { constructor() { this.passes = []; } addPass() {} setSize() {} setPixelRatio() {} render() {} } });
vi.mock('three/examples/jsm/postprocessing/EffectComposer.js', () => stub('EffectComposer'));
vi.mock('three/examples/jsm/postprocessing/RenderPass.js', () => stub('RenderPass'));
vi.mock('three/examples/jsm/postprocessing/UnrealBloomPass.js', () => stub('UnrealBloomPass'));
vi.mock('three/examples/jsm/postprocessing/SSAOPass.js', () => stub('SSAOPass'));
vi.mock('three/examples/jsm/postprocessing/OutputPass.js', () => stub('OutputPass'));
vi.mock('three/examples/jsm/controls/OrbitControls.js', async () => { const T = await vi.importActual('three'); return { OrbitControls: class { constructor(cam) { this.cam = cam; this.target = new T.Vector3(); this.enabled = true; } update() { this.cam.lookAt(this.target); } } }; });

const { installFakeDom } = await import('./helpers/fakeEnv.js');
installFakeDom({ search: '' });
const { Viewer } = await import('../src/viewer.js');
const { generateWorld } = await import('../src/world.js');
const { sceneStats, applyChunkLod, renderSettings } = await import('./helpers/sceneStats.js');
const { fakeCanvas } = await import('./helpers/fakeEnv.js');

/* Escritorio: dev.html usa calidad 'medium' (selector por defecto) y atardecer. */
export function measureDesktop(seed, faction, quality = 'medium', cfg = {}) {
  const w = generateWorld(seed, faction, cfg), v = new Viewer(fakeCanvas()); v.load(w, 'none'); v.setTod('sunset'); v.setQuality(quality);
  const out = { settings: renderSettings(v) };
  v.setCamera('aerial', true); v.cam.position.set(w.core.x + 500, 650, w.core.z + 700); v.cam.lookAt(w.core.x, 20, w.core.z); applyChunkLod(v); out.aerial = sceneStats(v);
  v.setCamera('walk', true); v.step(0); applyChunkLod(v); out.walk = sceneStats(v);
  return out;
}
const CASES = [['kurita', 11], ['davion', 12], ['liao', 11]]; /* Pulido 56: Liao incluye el palacio imperial */
describe('escritorio: triangulos, draw calls y ajustes de render sin cambios', () => {
  const base = existsSync(new URL('./fixtures/desktopScene.json', import.meta.url)) ? JSON.parse(readFileSync(new URL('./fixtures/desktopScene.json', import.meta.url), 'utf8')) : null;
  for (const [f, s] of CASES) it(`${f}:${s}`, () => {
    const cur = measureDesktop(s, f, 'medium', { airfield: false, parks: false, services: false }); /* Pulido 52: tambien sin parques. Pulido 50: ciudad SIN aerodromo = linea base de siempre (las piezas del aerodromo se miden en airfieldScene.test.js) */
    if (process.env.WRITE_BASELINE) { const fp = new URL('./fixtures/desktopScene.json', import.meta.url), all = existsSync(fp) ? JSON.parse(readFileSync(fp, 'utf8')) : {}; all[f + ':' + s] = cur; writeFileSync(new URL('./fixtures/desktopScene.json', import.meta.url), JSON.stringify(all, null, 1) + '\n'); return; }
    expect(base, 'falta tests/fixtures/desktopScene.json').toBeTruthy(); expect(cur).toEqual(base[f + ':' + s]);
  }, 120000);
});
