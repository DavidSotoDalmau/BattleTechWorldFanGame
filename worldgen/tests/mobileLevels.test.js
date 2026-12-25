import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('three', async (orig) => { const T = await orig(); const { makeFakeRenderer, FakePMREM } = await import('./helpers/fakeEnv.js'); return { ...T, WebGLRenderer: makeFakeRenderer(T), PMREMGenerator: FakePMREM }; });
const stub = (name) => ({ [name]: class { constructor() { this.passes = []; } addPass() {} setSize() {} setPixelRatio() {} render() {} } });
vi.mock('three/examples/jsm/postprocessing/EffectComposer.js', () => stub('EffectComposer'));
vi.mock('three/examples/jsm/postprocessing/RenderPass.js', () => stub('RenderPass'));
vi.mock('three/examples/jsm/postprocessing/UnrealBloomPass.js', () => stub('UnrealBloomPass'));
vi.mock('three/examples/jsm/postprocessing/SSAOPass.js', () => stub('SSAOPass'));
vi.mock('three/examples/jsm/postprocessing/OutputPass.js', () => stub('OutputPass'));
vi.mock('three/examples/jsm/controls/OrbitControls.js', async () => { const T = await vi.importActual('three'); return { OrbitControls: class { constructor(cam) { this.cam = cam; this.target = new T.Vector3(); this.enabled = true; } update() { this.cam.lookAt(this.target); } } }; });
const { installFakeDom } = await import('./helpers/fakeEnv.js'); installFakeDom({ search: '' });
const { measureMobile } = await import('./helpers/mobileMeasure.js');
const { generateWorld, generateWorldAsync, FACTIONS } = await import('../src/world.js');
const { worldDigest } = await import('./helpers/worldHash.js');
const M = await import('../src/mobileProfile.js');
const { MOBILE_PROFILE, MOBILE_HIGH, levelProfile, adaptProfile, nextLevel, clampLevel, nextResScale2, lowFpsTracker, trimProps } = M;
const base = JSON.parse(readFileSync(new URL('./fixtures/mobileBaseline.json', import.meta.url), 'utf8')); /* linea base medida ANTES de Pulido 48 (perfil unico de Pulido 47) */
const ALL = process.env.METRICS ? Object.keys(FACTIONS).flatMap((f) => [11, 12].map((s) => [f, s])) : [['kurita', 11], ['davion', 12], ['liao', 11]];

describe('niveles de calidad movil (Pulido 48)', () => {
  it('3 niveles de interfaz (0 alto, 1 seguro, 2 ligero) + 1 de emergencia, de mas a menos pesados', () => {
    const P = [0, 1, 2, 3].map((l) => levelProfile(l, {}));
    expect(P.map((p) => p.level)).toEqual([0, 1, 2, 3]); expect(P.every((p) => p.mobile)).toBe(true);
    for (let i = 1; i < 4; i++) { expect(P[i].radius).toBeLessThan(P[i - 1].radius); expect(P[i].maxBuildings).toBeLessThan(P[i - 1].maxBuildings); expect(P[i].maxTrees).toBeLessThanOrEqual(P[i - 1].maxTrees); }
    expect(P[0].radius).toBe(480); expect(P[0].terrainStride).toBe(2); expect(P[0].maxTrees).toBe(450); expect(P[0].maxLamps).toBe(200); expect(P[0].maxParked).toBe(70); expect(P[0].maxCars).toBe(40); expect(P[0].maxPeds).toBe(45);
    expect(P[0].dprMax).toBeGreaterThanOrEqual(1.25); expect(P[0].dprMax).toBeLessThanOrEqual(1.5); expect(P[0].resMin).toBeLessThanOrEqual(.5); expect(P[0].resStart * P[0].dprMax).toBeCloseTo(1.25, 1);
    expect(P[0].budget).toMatchObject({ tris: 700000, draws: 140 }); expect(P[0].budget.totalMB).toBeLessThanOrEqual(400);
    expect(P[0].commercial).toBeTruthy(); expect(P[1].commercial).toBeUndefined(); expect(P[1].blob).toBeUndefined(); expect(P[2].commercial).toBeUndefined();
  });
  it('nivel 1 = perfil de Pulido 47 sin tocar (mismos campos que la linea base congelada)', () => {
    expect(JSON.parse(JSON.stringify(MOBILE_PROFILE))).toEqual(base.profile);
    const p = levelProfile(1, {}), { level, levelName, ...rest } = p, { level: l0, ...ref } = adaptProfile(MOBILE_PROFILE, {}, 0); expect(level).toBe(1); expect(rest).toEqual(ref); expect(levelName).toBe("Normal (segura)"); });
  it('nivel 2 y 3 equivalen a los antiguos niveles 2 y 3 de recorte', () => { for (const [n, k] of [[2, 2], [3, 3]]) { const a = levelProfile(n, {}), b = adaptProfile(MOBILE_PROFILE, {}, k); expect(a.radius).toBe(b.radius); expect(a.maxTrees).toBe(b.maxTrees); expect(a.terrainStride).toBe(b.terrainStride); } });
  it('reintentos tras fallo: 0 -> 1 -> 2 (-> 3 de emergencia) y se detiene', () => { expect([nextLevel(0), nextLevel(1), nextLevel(2), nextLevel(3)]).toEqual([1, 2, 3, null]); expect(nextLevel(2, 2)).toBe(null); expect(clampLevel('x')).toBe(0); expect(clampLevel(9)).toBe(3); expect(clampLevel('-2')).toBe(0); expect(clampLevel('1')).toBe(1); });
  it('limites de GPU siguen aplicandose al nivel 0 sin mutar los perfiles base', () => { const a = levelProfile(0, { maxTextureSize: 2048, maxVertexUniforms: 64, uint32: false }); expect(a.winCell).toBeLessThan(MOBILE_HIGH.winCell); expect(a.maxCars).toBeLessThan(MOBILE_HIGH.maxCars); expect(a.terrainStride).toBeGreaterThanOrEqual(4); expect(MOBILE_HIGH.terrainStride).toBe(2); });
  it('trimProps: las farolas comerciales tienen cupo propio solo en el nivel 0', () => {
    const props = []; for (let i = 0; i < 600; i++) props.push({ type: 'lamp', x: i % 60 * 5 - 150, z: Math.floor(i / 60) * 5 - 25, commercial: i % 4 === 0 });
    const hi = trimProps(props, { x: 0, z: 0 }, MOBILE_HIGH), lo = trimProps(props, { x: 0, z: 0 }, MOBILE_PROFILE);
    expect(hi.length).toBe(MOBILE_HIGH.maxLamps); expect(hi.filter((p) => p.commercial).length).toBe(MOBILE_HIGH.maxCommLamps); expect(lo.length).toBe(MOBILE_PROFILE.maxLamps); });
});

describe('escalado dinamico v2 (ventana ~1 s, 26/32 fps, histeresis) y bajada automatica de nivel', () => {
  it('baja con <26 fps, sube con >32 fps, espera entre subidas y respeta limites', () => {
    const o = { cap: 60, min: .5, max: 1 }; let s = { scale: .84 }; s = nextResScale2(s, 30, 1000, o); expect(s.scale).toBeCloseTo(.84); /* 26..32: zona muerta */
    s = nextResScale2(s, 40, 2000, o); expect(s.scale).toBeCloseTo(.89); const held = nextResScale2(s, 40, 3000, o); expect(held.scale).toBeCloseTo(.89); /* en espera */
    s = nextResScale2(s, 40, 8000, o); expect(s.scale).toBeCloseTo(.94);
    s = nextResScale2(s, 22, 9000, o); expect(s.scale).toBeLessThan(.94); const d = s.scale; expect(nextResScale2(s, 22, 9500, o).scale).toBeLessThan(d);
    for (let i = 0; i < 30; i++) s = nextResScale2(s, 8, 20000 + i * 1000, o); expect(s.scale).toBeCloseTo(.5); for (let i = 0; i < 80; i++) s = nextResScale2(s, 60, 100000 + i * 20000, o); expect(s.scale).toBeLessThanOrEqual(1); expect(s.scale).toBeCloseTo(1); });
  it('histeresis: una subida seguida de caida duplica la espera antes de volver a subir', () => {
    const o = { cap: 60, min: .5, max: 1 }; let s = nextResScale2({ scale: .8 }, 50, 1000, o); expect(s.scale).toBeCloseTo(.85); s = nextResScale2(s, 20, 5000, o); expect(s.backoff).toBe(2); expect(s.holdUntil - 5000).toBeGreaterThanOrEqual(12000); });
  it('con tope de 30 fps (niveles 1-3) tambien puede subir (>~29 fps) sin pasar de 1', () => { const o = { cap: 30, min: .55, max: 1 }; let s = nextResScale2({ scale: .7 }, 30, 1000, o); expect(s.scale).toBeCloseTo(.75); s = nextResScale2(s, 30, 99000, o); s = nextResScale2(s, 30, 199000, o); expect(s.scale).toBeLessThanOrEqual(1); });
  it('<20 fps durante 6 s en la resolucion minima => pide bajar de nivel; una buena ventana reinicia la cuenta', () => {
    let t = {}; for (let i = 0; i < 5; i++) { t = lowFpsTracker(t, 15, .5, .5, i * 1000); expect(t.drop).toBe(false); } t = lowFpsTracker(t, 15, .5, .5, 5000); expect(t.drop).toBe(true);
    t = lowFpsTracker({ secs: 5 }, 28, .5, .5, 1); expect(t.secs).toBe(0); t = lowFpsTracker({ secs: 5 }, 12, .8, .5, 1); expect(t.secs).toBe(0); /* aun puede bajar resolucion */ });
});

describe('nivel 1 (seguro) identico al perfil de Pulido 47', () => {
  for (const [f, s] of ALL) it(`${f}:${s}: huella del mundo y metricas de escena iguales a la linea base`, async () => {
    const P = levelProfile(1, {}), m = await measureMobile(s, f, P, { digest: true }), b = base.cases[f + ':' + s];
    if (process.env.WRITE_BASELINE) { /* regenerar tras un cambio legitimo y revisado (p.ej. Pulido 49: LOD1 de hitos) */ for (const k of ['aerial', 'walk', 'fly']) for (const q of ['tris', 'draws', 'geoMB', 'texMB']) b[k][q] = m[k][q]; b.digest = m.digest; b.budget = m.budget.got; (await import('node:fs')).writeFileSync(new URL('./fixtures/mobileBaseline.json', import.meta.url), JSON.stringify(base, null, 1) + '\n'); }
    expect(m.digest).toEqual(b.digest); expect(m.budget.got).toEqual(b.budget);
    for (const k of ['aerial', 'walk', 'fly']) { expect(m[k].tris, k).toBe(b[k].tris); expect(m[k].draws, k).toBe(b[k].draws); expect(m[k].geoMB, k).toBe(b[k].geoMB); expect(m[k].texMB, k).toBe(b[k].texMB); }
    expect(m.commercial).toBe(null); expect(m.blob).toBe(0); expect(m.settings).toMatchObject({ pixelRatio: 1, shadowsEnabled: false, antialias: false, lights: 2 }); }, 240000);
});

describe('nivel 0 (alto movil): presupuestos y luces del distrito comercial', () => {
  for (const [f, s] of ALL) it(`${f}:${s}`, async () => {
    const P = levelProfile(0, {}), m = await measureMobile(s, f, P), c = m.commercial;
    if (process.env.METRICS) console.log(JSON.stringify({ lvl0: f + ':' + s, genMs: m.genMs, viewMs: m.viewMs, world: m.world, comm: c, blob: m.blob, aerial: [m.aerial.tris, m.aerial.draws], walk: [m.walk.tris, m.walk.draws], fly: [m.fly.tris, m.fly.draws], shop: m.shop && [m.shop.tris, m.shop.draws], MB: m.aerial.geoMB + m.aerial.texMB + 15 }));
    expect(m.budget.ok, JSON.stringify(m.budget)).toBe(true);
    for (const k of ['aerial', 'walk', 'fly', 'shop']) { if (!m[k]) continue; expect(m[k].tris, k + ' tris').toBeLessThanOrEqual(700000); expect(m[k].draws, k + ' draws').toBeLessThanOrEqual(140); expect(m[k].geoMB + m[k].texMB + 15, k + ' MB').toBeLessThanOrEqual(400); }
    expect(m.genMs + m.viewMs, 'generacion en PC').toBeLessThanOrEqual(8000 * 2); expect(m.genMs, 'generacion en PC').toBeLessThanOrEqual(8000);
    expect(m.settings).toMatchObject({ pixelRatio: +(P.dprMax * P.resStart).toFixed(6), shadowsEnabled: false, sunCast: false, antialias: false, lights: 2, clouds: false }); expect(Object.keys(m.settings.matTypes)).not.toContain('MeshStandardMaterial');
    /* luces comerciales: halos (1 Points), charcos (1 InstancedMesh), escaparates emisivos, guirnaldas; sin luces reales */
    expect(m.world.shops, 'mundo con distrito comercial').toBeGreaterThan(0); expect(c, 'luces comerciales creadas en nivel 0').toBeTruthy();
    expect(c.shops).toBeGreaterThan(0); expect(c.shops).toBeLessThanOrEqual(P.commercial.maxShops); expect(c.lamps).toBeGreaterThan(0); expect(c.lamps).toBeLessThanOrEqual(P.maxCommLamps);
    expect(c.halos).toBeGreaterThan(0); expect(c.halos).toBeLessThanOrEqual(P.commercial.maxHalos); expect(c.pools).toBeGreaterThan(0); expect(c.pools).toBeLessThanOrEqual(P.commercial.maxPools); expect(c.tris).toBeGreaterThan(0);
    expect(m.blob).toBe(P.maxTrees + P.maxParked + P.maxCars); }, 240000);
});

describe('determinismo del mundo movil nivel 0', () => {
  it('misma semilla => mismo mundo; asincrono = sincrono; no altera el escritorio', async () => {
    const P = levelProfile(0, {}), a = worldDigest(generateWorld(12, 'davion', { profile: P })), b = worldDigest(generateWorld(12, 'davion', { profile: P })); expect(a).toEqual(b);
    const c = await generateWorldAsync(12, 'davion', { profile: P }, null, () => Promise.resolve()); expect(worldDigest(c)).toEqual(a);
    expect(a.all).not.toBe(worldDigest(generateWorld(12, 'davion', { profile: levelProfile(1, {}) })).all);
    const d0 = worldDigest(generateWorld(11, 'steiner')); generateWorld(11, 'steiner', { profile: P }); expect(worldDigest(generateWorld(11, 'steiner'))).toEqual(d0); }, 240000);
});
