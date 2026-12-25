import { describe, it, expect, vi } from 'vitest';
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
const { CITY_SIZES } = await import('../src/citySize.js');

/* Pulido 57: la escena (viewer) carga y se mide en los 4 tamanos; large debe coincidir con la linea base de escritorio (viewerMetrics) */
function measure(size, faction, seed = 11) {
  const t0 = performance.now(), w = generateWorld(seed, faction, { citySize: size, parks: false, airfield: false }), t1 = performance.now(), v = new Viewer(fakeCanvas()); v.load(w, 'none'); v.setTod('sunset'); v.setQuality('medium'); const t2 = performance.now();
  v.setCamera('aerial', true); v.cam.lookAt(w.core.x, 20, w.core.z); applyChunkLod(v); const aerial = sceneStats(v);
  v.setCamera('walk', true); v.step(0); applyChunkLod(v); const walk = sceneStats(v);
  return { w, aerial, walk, genMs: Math.round(t1 - t0), loadMs: Math.round(t2 - t1), chunks: v.chunks.length };
}
describe('escena por tamano de ciudad', () => {
  for (const size of Object.keys(CITY_SIZES)) for (const f of ['liao', 'marik']) it(`${size}:${f} carga y cuenta triangulos`, () => {
    const m = measure(size, f);
    console.log('ESCENA', size, f, 'gen', m.genMs, 'ms carga', m.loadMs, 'ms chunks', m.chunks, 'aerea', m.aerial.tris, 'tris', m.aerial.draws, 'draws', 'suelo', m.walk.tris, 'tris', m.walk.draws, 'draws');
    expect(m.w.size).toBe(CITY_SIZES[size].size); expect(m.aerial.tris).toBeGreaterThan(1000); expect(Number.isFinite(m.walk.tris)).toBe(true);
    expect(m.walk.tris).toBeLessThan(8.5e6); expect(m.aerial.tris).toBeLessThan(1e7);
  }, 300000);
});
