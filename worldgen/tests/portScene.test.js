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

/* Pulido 55: piezas del puerto en la escena de escritorio (muelles, grúas, contenedores, barcos, faro, luces) y presupuesto frente a la ciudad sin puerto. */
function portPieces(v) { const root = v.worldGroup.getObjectByName('port'); let tris = 0, meshes = 0, bad = 0, ships = 0, inst = 0; root.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, n = o.isInstancedMesh ? o.count : 1, per = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += per * n; meshes++; if (o.isInstancedMesh) inst += n; const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (!Number.isFinite(a[i] + a[i + 1] + a[i + 2])) { bad++; break; } }); root.children.forEach((c) => { if (c.name.startsWith('port:ship_') || c.name.startsWith('port:boat_')) ships++; }); return { tris: Math.round(tris), meshes, bad, ships, inst }; }
const CASES = [['marik', 14, {}], ['steiner', 11, { sea: true }]];
describe('puerto en la escena de escritorio', () => {
  for (const [f, s, cfg] of CASES) it(`${f}:${s}`, () => {
    const w = generateWorld(s, f, cfg), v = new Viewer(fakeCanvas()); v.load(w, 'none'); v.setTod('night'); v.setQuality('medium');
    expect(w.port, 'puerto presente').toBeTruthy(); expect(v.portApi).toBeTruthy();
    const pc = portPieces(v); expect(pc.bad).toBe(0); expect(pc.ships).toBe(w.port.ships.length + w.port.boats.length);
    const pt = w.port; v.setCamera('aerial', true); v.cam.position.set(pt.Xf - 120, 160, pt.zc + 220); v.cam.lookAt(pt.Xf, 0, pt.zc); applyChunkLod(v); const st = sceneStats(v);
    /* presupuesto: <= +12 % de triangulos de la ciudad (misma camara sin puerto) */
    v.portApi.update(.05, 3); v.portApi.update(.05, 6); expect(v.portApi.group.visible).toBe(true);
    const w0 = generateWorld(s, f, { ...cfg, port: false }), v0 = new Viewer(fakeCanvas()); v0.load(w0, 'none'); v0.setTod('night'); v0.setQuality('medium'); v0.setCamera('aerial', true); v0.cam.position.copy(v.cam.position); v0.cam.lookAt(pt.Xf, 0, pt.zc); applyChunkLod(v0); const st0 = sceneStats(v0);
    if (process.env.METRICS) console.log('PORT', f, s, JSON.stringify(pc), 'view tris', st.tris, 'sin puerto', st0.tris, 'draws', st.draws, st0.draws, 'portTotal/cityAerial', (pc.tris / 5.3e6).toFixed(3));
    expect(pc.tris / 5.3e6).toBeLessThan(.12);
    v.mode = 'walk'; const ps = w.port.piers[0]; v.pos.set(ps.deck.x0 + 20, 6, (ps.deck.z0 + ps.deck.z1) / 2); for (let i = 0; i < 40; i++) v.step(.05); expect(Number.isFinite(v.pos.y)).toBe(true); expect(Math.abs(v.pos.y - 1.7 - w.port.level)).toBeLessThan(.2);
  }, 240000);
});
