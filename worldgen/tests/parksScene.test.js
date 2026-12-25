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
const { sceneStats } = await import('./helpers/sceneStats.js');

/* Pulido 52: los parques en la escena de escritorio (mallas 'park:<id>:<cubo>'); la ciudad sola se mide con parks:false en viewerMetrics.test.js */
function pieces(v) { let tris = 0, meshes = 0, bad = 0; const per = {}; v.worldGroup.traverse((o) => { if (!o.name || !o.name.startsWith('park:')) return; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += t; meshes++; per[o.name.split(':')[1]] = (per[o.name.split(':')[1]] || 0) + t; for (const x of g.attributes.position.array) if (!Number.isFinite(x)) { bad++; break; } }); return { tris, meshes, bad, per }; }
describe('parques en la escena de escritorio', () => {
  for (const [f, s] of [['marik', 11], ['liao', 12]]) it(`${f}:${s}`, () => {
    const w = generateWorld(s, f, { airfield: false }), v = new Viewer(fakeCanvas()); v.load(w, 'none'); v.setTod('night'); v.setQuality('medium');
    const pc = pieces(v), city = generateWorld(s, f, { airfield: false, parks: false }); expect(v.parkApi).toBeTruthy(); expect(pc.bad).toBe(0); expect(pc.meshes).toBeGreaterThanOrEqual(w.parks.length * 2); expect(Object.keys(pc.per).length).toBe(w.parks.length);
    expect(Math.round(pc.tris)).toBe(v.parkApi.api.tris); expect(pc.tris).toBeLessThan(40000); expect(pc.tris / 5.3e6).toBeLessThan(.08); /* parques <= +8 % de triangulos de la escena (aerea ~5,3 M) */
    for (let i = 0; i < 5; i++) v.parkApi.update(i * .3); v.setCamera('aerial', true); expect(sceneStats(v).draws).toBeGreaterThan(50); expect(city.parks.length).toBe(0);
    if (process.env.METRICS) console.log('PARKS', f, s, w.parks.length, Math.round(pc.tris), JSON.stringify(v.parkApi.api.parks.map((p) => p.style + ':' + p.tris)));
  }, 180000);
  it('movil nivel 0: malla unica por cubo, sin animacion', async () => {
    const { levelProfile } = await import('../src/mobileProfile.js'), P = levelProfile(0, {}), w = generateWorld(11, 'marik', { profile: P }), v = new Viewer(fakeCanvas(), P); v.load(w, 'none');
    const pc = pieces(v); expect(w.parks.length).toBeGreaterThan(0); expect(pc.bad).toBe(0); expect(pc.meshes).toBeLessThanOrEqual(5); expect(pc.tris).toBeLessThanOrEqual(w.parks.length * 860);
  }, 180000);
});

/* Pulido 60: texturas y materiales realistas en escritorio */
describe('parques realistas (Pulido 60)', () => {
  const STYLE_NEEDS = { barrio: ['lawn'], plaza_fuente: ['stone'], parterre: ['lawn', 'hedge'], zen: ['gravel'], chino: ['lawn', 'water'], estanque: ['lawn', 'water'], soportales: ['stone'], arboreto: ['lawn'], deportivo: ['paved'] };
  it('todos los cubos de escritorio con textura tienen mapa y normal; sin cubo desconocido', () => {
    const w = generateWorld(12, 'liao', { airfield: false }), v = new Viewer(fakeCanvas()); v.load(w, 'none'); const { mats, textured } = v.parkApi.api;
    for (const k of ['lawn', 'fringe', 'ground', 'path', 'paved', 'gravel', 'stone', 'rock', 'brick', 'roof', 'wood', 'hedge', 'foliage']) { expect(textured, k).toContain(k); expect(mats[k].map, k).toBeTruthy(); expect(mats[k].normalMap, k).toBeTruthy(); }
    expect(mats.water.normalMap).toBeTruthy(); expect(mats.fringe.transparent).toBe(true);
    const names = new Set(); v.worldGroup.traverse((o) => { if (o.name && o.name.startsWith('park:')) { names.add(o.name.split(':')[2]); expect(o.material.map || o.material.metalness !== undefined, o.name).toBeTruthy(); } });
    for (const n of names) expect(mats[n], n).toBeTruthy();
  }, 180000);
  it('presupuesto por parque: triangulos y llamadas de dibujo', () => {
    for (const [f, s] of [['davion', 11], ['kurita', 12], ['liao', 14]]) { const w = generateWorld(s, f, { airfield: false }), v = new Viewer(fakeCanvas()); v.load(w, 'none');
      for (const p of v.parkApi.api.parks) { expect(p.tris, `${f} ${p.id} ${p.style}`).toBeLessThan(p.kind === 'pocket' ? 2000 : p.kind === 'neigh' ? 4000 : 7500); expect(p.draws, `${f} ${p.id}`).toBeLessThanOrEqual(15); }
      const pc = pieces(v); expect(pc.tris / 5.3e6, 'parques <= +6 % de la escena').toBeLessThan(.06); void STYLE_NEEDS; }
  }, 240000);
});
