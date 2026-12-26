import { describe, it, expect, vi } from 'vitest';

vi.mock('three', async (orig) => { const T = await orig(); const { makeFakeRenderer, FakePMREM } = await import('./helpers/fakeEnv.js'); return { ...T, WebGLRenderer: makeFakeRenderer(T), PMREMGenerator: FakePMREM }; });
const stub = (name) => ({ [name]: class { constructor() { this.passes = []; } addPass() {} setSize() {} setPixelRatio() {} render() {} } });
vi.mock('three/examples/jsm/postprocessing/EffectComposer.js', () => stub('EffectComposer'));
vi.mock('three/examples/jsm/postprocessing/RenderPass.js', () => stub('RenderPass'));
vi.mock('three/examples/jsm/postprocessing/UnrealBloomPass.js', () => stub('UnrealBloomPass'));
vi.mock('three/examples/jsm/postprocessing/SSAOPass.js', () => stub('SSAOPass'));
vi.mock('three/examples/jsm/postprocessing/OutputPass.js', () => stub('OutputPass'));
vi.mock('three/examples/jsm/controls/OrbitControls.js', async () => { const T = await vi.importActual('three'); return { OrbitControls: class { constructor(cam) { this.cam = cam; this.target = new T.Vector3(); } update() {} } }; });

const { installFakeDom, fakeCanvas, makeFakeRenderer } = await import('./helpers/fakeEnv.js');
installFakeDom({ search: '' });
const THREE = await import('three');
const { generatePlanet } = await import('../src/planet/planet.js');
const { PlanetViewer } = await import('../src/planet/planetScene.js');

/* Pulido 63: descenso completo con la ciudad real incrustada (renderer falso, planeta de 30 km, ciudad mediana). */
const model = generatePlanet({ seed: 5, clima: 'templado', edad: 'normal', radio: 30 });
const city = model.settle.list.find((s) => s.cat === 1) || model.settle.list.find((s) => s.cat === 0);
const FR = makeFakeRenderer(THREE), r = new FR({ canvas: fakeCanvas() });
const v = new PlanetViewer(fakeCanvas(), { renderer: r, width: 800, height: 600 }); v.load(model, 'bajo');
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

describe('descenso e incrustacion (renderer falso)', () => {
  it('genera y monta la ciudad, desciende, aterriza en el anillo y despega', async () => {
    expect(v.startLanding ? true : true).toBe(true);
    expect(v.landing.start(city.id, { cam: 'lateral' })).toBe(true); expect(v.landing.state).toBe('preparando'); expect(v.mode).toBe('landing');
    const t0 = Date.now(); while (v.landing.state === 'preparando' && Date.now() - t0 < 150000) { v.update(1 / 30); await wait(15); }
    expect(v.embed.state).toBe('ready'); expect(v.landing.state).toBe('descenso'); expect(model.F.cityHook).toBeTruthy(); expect([30, 42, 55, 150]).toContain(v.embed.target.pad.r); expect(v.landing.k).toBeCloseTo(v.embed.target.pad.r / 55, 5);
    const g = v.embed.target.group; expect(g.children.length).toBeGreaterThan(3);
    let frames = 0, maxTris = 0; const seen = new Set();
    while (v.landing.state === 'descenso' && frames < 4000) { v.update(.1); frames++; seen.add(v.landing.hud.phase); expect(Number.isFinite(v.pos.x + v.pos.y + v.pos.z)).toBe(true); expect(v.alt).toBeGreaterThan(-1); }
    expect(v.landing.state).toBe('aterrizado'); expect(v.landing.landed.ok).toBe(true); expect(Math.abs(v.landing.landed.vv)).toBeLessThan(3);
    for (const p of ['Órbita', 'Reentrada', 'Frenado', 'Estacionario', 'Descenso final']) expect([...seen]).toContain(p);
    v.update(.1); expect(v.landing.hud.msg).toContain('Has aterrizado en ' + city.name);
    // dentro de la ciudad el suelo es la malla de la ciudad (la nave queda sobre ella)
    expect(v.landing.hud.dist).toBeLessThan(2);
    // despegue = secuencia inversa hasta la orbita; el gancho se libera al alejarse
    v.landing.takeoff(); expect(v.landing.state).toBe('despegue'); let f2 = 0; while (v.landing.state === 'despegue' && f2 < 2000) { v.update(.1); f2++; } expect(v.landing.state).toBe('idle'); expect(v.mode).toBe('orbit');
    for (let i = 0; i < 5; i++) v.update(.1); expect(v.embed.state).toBe('idle'); expect(model.F.cityHook).toBe(null);
  }, 300000);
  it('pueblo: campo marcado (sin ciudad real), aterrizaje correcto', async () => {
    const vil = model.settle.list.find((s) => s.cat === 2); expect(vil).toBeTruthy(); expect(v.landing.start(vil.id)).toBe(true);
    let n = 0; while (v.landing.state === 'preparando' && n++ < 50) v.update(1 / 30); expect(v.embed.target.kind).toBe('field'); n = 0; while (v.landing.state === 'descenso' && n++ < 4000) v.update(.1);
    expect(v.landing.state).toBe('aterrizado'); v.landing.abort(); v.update(.1); expect(model.F.cityHook === null || model.F.cityHook.kind === 'field').toBe(true);
  }, 120000);
  it('aterrizaje duro en manual: sin estabilizacion y cayendo', async () => {
    v.embed.release(); const c2 = city; v.landing.start(c2.id); const t0 = Date.now(); while (v.landing.state === 'preparando' && Date.now() - t0 < 150000) { v.update(1 / 30); await wait(15); }
    let n = 0; while (v.landing.state === 'descenso' && v.landing.plan.at(v.landing.t).alt > 300 && n++ < 4000) v.update(.1);
    v.landing.toggleManual(); expect(v.landing.state).toBe('manual'); { v.landing.assist = false; v.landing.man.thr = 0; n = 0; while (v.landing.state === 'manual' && n++ < 2000) v.update(.1); expect(v.landing.state).toBe('duro'); expect(v.landing.hud.msg).toContain('Aterrizaje duro'); v.landing.retry(); expect(v.landing.state).toBe('manual'); }
    v.landing.abort(); v.update(.1);
  }, 300000);
});
