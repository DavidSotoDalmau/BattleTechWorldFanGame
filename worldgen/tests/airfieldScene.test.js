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

/* Pulido 50: piezas de los aerodromos en la escena de escritorio (periferia de terreno, pistas, estructuras, luces, valla). La ciudad sola esta en viewerMetrics.test.js (sin cambios). */
function airfieldPieces(v) { let tris = 0, meshes = 0, bad = 0; const names = {}; v.worldGroup.traverse((o) => { if (!o.name || !(o.name.startsWith('airfield_') || o.name === 'ext_terrain')) return; const g = o.geometry; if (!g) return; const n = o.isInstancedMesh ? o.count : 1, per = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += per * n; meshes++; names[o.name.split(':')[1] || o.name] = (names[o.name.split(':')[1] || o.name] || 0) + per * n; const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (!Number.isFinite(a[i] + a[i + 1] + a[i + 2])) { bad++; break; } }); return { tris: Math.round(tris), meshes, bad, names }; }
const CASES = [['kurita', 11], ['davion', 12]];
describe('aerodromos en la escena de escritorio', () => {
  const fp = new URL('./fixtures/airfieldScene.json', import.meta.url), base = existsSync(fp) ? JSON.parse(readFileSync(fp, 'utf8')) : null;
  for (const [f, s] of CASES) it(`${f}:${s}`, () => {
    const w = generateWorld(s, f, { parks: false, services: false }), v = new Viewer(fakeCanvas()); v.load(w, 'none'); v.setTod('night'); v.setQuality('medium');
    const pc = airfieldPieces(v), out = { pieces: { tris: pc.tris, meshes: pc.meshes } };
    expect(pc.bad).toBe(0); expect(pc.meshes).toBeGreaterThan(10); expect(v.airfieldApi).toBeTruthy(); expect(v.airfieldApi.lights.length).toBeGreaterThanOrEqual(4);
    /* vistas: despegue (camara libre en la cabecera) y aerea sobre la periferia */
    for (const kind of ['fighter', 'player', 'vtol', 'mech']) expect(v.toRunway(kind)).toBe(true);
    v.toRunway('fighter'); v.cam.position.copy(v.pos); v.cam.rotation.set(v.pitch, v.yaw, 0, 'YXZ'); applyChunkLod(v); out.runwayView = sceneStats(v);
    const sp = w.spawns.runway.find((q) => q.kind === 'player'); v.mode = 'walk'; v.pos.set(sp.x, sp.y + 2, sp.z); for (let i = 0; i < 30; i++) v.step(.05); expect(Number.isFinite(v.pos.y)).toBe(true); expect(Math.abs(v.pos.y - (sp.y - 1 + .5))).toBeLessThan(4);
    if (process.env.METRICS) console.log('AIRFIELD', f, s, JSON.stringify(pc.names), pc.tris, 'runwayView', JSON.stringify(out.runwayView));
    if (process.env.WRITE_BASELINE) { const all = existsSync(fp) ? JSON.parse(readFileSync(fp, 'utf8')) : {}; all[f + ':' + s] = out; writeFileSync(fp, JSON.stringify(all, null, 1) + '\n'); return; }
    expect(base, 'falta tests/fixtures/airfieldScene.json (WRITE_BASELINE=1)').toBeTruthy(); expect(out).toEqual(base[f + ':' + s]);
    expect(pc.tris).toBeLessThan(260000);
  }, 180000);
});
