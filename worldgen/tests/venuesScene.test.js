import { describe, it, expect, vi } from 'vitest';

vi.mock('three', async (orig) => { const T = await orig(); const { makeFakeRenderer, FakePMREM } = await import('./helpers/fakeEnv.js'); return { ...T, WebGLRenderer: makeFakeRenderer(T), PMREMGenerator: FakePMREM }; });
const stub = (name) => ({ [name]: class { constructor() { this.passes = []; } addPass() {} setSize() {} setPixelRatio() {} render() {} } });
vi.mock('three/examples/jsm/postprocessing/EffectComposer.js', () => stub('EffectComposer'));
vi.mock('three/examples/jsm/postprocessing/RenderPass.js', () => stub('RenderPass'));
vi.mock('three/examples/jsm/postprocessing/UnrealBloomPass.js', () => stub('UnrealBloomPass'));
vi.mock('three/examples/jsm/postprocessing/SSAOPass.js', () => stub('SSAOPass'));
vi.mock('three/examples/jsm/postprocessing/OutputPass.js', () => stub('OutputPass'));
vi.mock('three/examples/jsm/controls/OrbitControls.js', async () => { const T = await vi.importActual('three'); return { OrbitControls: class { constructor(cam) { this.cam = cam; this.target = new T.Vector3(); this.enabled = true; } update() { this.cam.lookAt(this.target); } } }; });

const { installFakeDom, fakeCanvas } = await import('./helpers/fakeEnv.js');
installFakeDom({ search: '' });
const { Viewer } = await import('../src/viewer.js');
const { generateWorld } = await import('../src/world.js');
const { sceneStats, applyChunkLod } = await import('./helpers/sceneStats.js');
const { levelProfile } = await import('../src/mobileProfile.js');

function measure(cfg) { const w = generateWorld(11, 'davion', { airfield: false, ...cfg }), v = new Viewer(fakeCanvas()); v.load(w, 'none'); v.setTod('night'); v.setQuality('medium');
  v.setCamera('aerial', true); v.cam.position.set(w.core.x + 500, 650, w.core.z + 700); v.cam.lookAt(w.core.x, 20, w.core.z); applyChunkLod(v); return { w, v, s: sceneStats(v) }; }

describe('Pulido 54: escena con locales de ocio', () => {
  it('PC: <= +6 % de triangulos de ciudad y pocas llamadas de dibujo extra; el viewer anima de noche', () => {
    const a = measure({ venues: false }), b = measure({});
    const ratio = b.s.tris / a.s.tris; console.log('tris', a.s.tris, b.s.tris, ratio.toFixed(4), 'draws', a.s.draws, b.s.draws, JSON.stringify(b.v.venues.stats), JSON.stringify(b.v.commercial.stats));
    expect(ratio).toBeLessThanOrEqual(1.06); expect(b.s.draws - a.s.draws).toBeLessThanOrEqual(40);
    const V = b.v.venues; expect(V).toBeTruthy(); expect(V.stats.sitters).toBeLessThanOrEqual(40); expect(V.stats.queue).toBeLessThanOrEqual(48);
    b.v.tod.win = 1; V.update(.1); expect(V.beams === null || V.beams.visible).toBe(true); expect(V.queue === null || V.queue.visible).toBe(true);
    b.v.tod.win = 0; V.update(.1); expect(V.beams === null || V.beams.visible).toBe(false); expect(V.queue === null || V.queue.visible).toBe(false);
    expect(a.v.venues).toBeNull();
  }, 240000);
  it('movil nivel 0: locales sin clientes ni rayos; niveles 1-3 sin locales', () => {
    const P = levelProfile(0, {}), w = generateWorld(11, 'davion', { profile: P }), v = new Viewer(fakeCanvas(), P); v.load(w, 'none');
    expect(w.venues.length).toBeGreaterThan(0); expect(w.venues.length).toBeLessThanOrEqual(10); expect(w.venueSitters.length).toBe(0); expect(v.venues.sitters).toBeNull(); expect(v.venues.beams).toBeNull(); expect(v.venues.queue).toBeNull();
    for (const l of [1, 2, 3]) { const w1 = generateWorld(11, 'davion', { profile: levelProfile(l, {}) }); expect(w1.venues.length).toBe(0); expect(w1.buildings.some((b) => b.archetype === 'venue')).toBe(false); }
  }, 240000);
});
