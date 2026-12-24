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

import { MOBILE_PROFILE, worldBudget } from '../src/mobileProfile.js';
import { FACTIONS } from '../src/world.js';
export function measureMobile(seed, faction, P = MOBILE_PROFILE) {
  installFakeDom({ w: 411, h: 890, dpr: 2.7 });
  const t0 = performance.now(), w = generateWorld(seed, faction, { profile: P }), t1 = performance.now(), v = new Viewer(fakeCanvas(), P); v.load(w, 'none'); v.setTod('sunset'); v.setQuality('low'); const t2 = performance.now();
  const out = { genMs: Math.round(t1 - t0), viewMs: Math.round(t2 - t1), settings: renderSettings(v), budget: worldBudget(w, P) };
  v.setCamera('aerial', true); v.cam.lookAt(w.core.x, 20, w.core.z); applyMobileLod(v); out.aerial = sceneStats(v);
  v.setCamera('walk', true); v.step(0); applyMobileLod(v); out.walk = sceneStats(v);
  v.setCamera('fly', true); v.step(0); applyMobileLod(v); out.fly = sceneStats(v);
  return out;
}
function applyMobileLod(v) { for (const c of v.chunks || []) { const far = Math.hypot(c.x - v.cam.position.x, c.z - v.cam.position.z) > v.P.lodDist; for (const m of c.lod0) m.visible = !far; for (const m of c.lod1) m.visible = far; } }
const TEX_MB = 15; /* 10 texturas webp de 512 px decodificadas (el arnes no las carga) */
describe('movil: metricas y presupuestos (Redmi 13: <=500k tris, <=100 draw calls, <=250 MB)', () => {
  const list = process.env.METRICS ? Object.keys(FACTIONS).flatMap((f) => [11, 12].map((s) => [f, s])) : [['kurita', 11], ['davion', 12]];
  for (const [f, s] of list) it(`${f}:${s}`, () => { const m = measureMobile(s, f); if (process.env.METRICS) console.log(JSON.stringify({ case: f + ':' + s, genMs: m.genMs, viewMs: m.viewMs, budget: m.budget.got, ok: m.budget.ok, aerial: m.aerial, walk: m.walk, fly: m.fly }));
    expect(m.budget.ok).toBe(true);
    for (const k of ['aerial', 'walk', 'fly']) { expect(m[k].tris, k + ' tris').toBeLessThanOrEqual(MOBILE_PROFILE.budget.tris); expect(m[k].draws, k + ' draws').toBeLessThanOrEqual(MOBILE_PROFILE.budget.draws); expect(m[k].geoMB + m[k].texMB + TEX_MB, k + ' MB').toBeLessThanOrEqual(250); }
    expect(m.settings).toMatchObject({ pixelRatio: 1, shadowsEnabled: false, sunCast: false, antialias: false, lights: 2, clouds: false, quality: 'low' }); expect(Object.values(m.settings.matTypes).every((t) => t === 'MeshLambertMaterial')).toBe(true); }, 180000);
});
