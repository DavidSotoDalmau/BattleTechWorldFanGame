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
const { levelProfile } = await import('../src/mobileProfile.js');

/* Pulido 56: el palacio dentro del visor (PC y movil): luces, colisiones, LOD1 y presupuesto de dibujo */
describe('palacio imperial de Liao en el visor', () => {
  const w = generateWorld(11, 'liao', { airfield: false }), B = w.buildings.find((b) => b.archetype === 'imperial_palace');
  const v = new Viewer(fakeCanvas()); v.load(w, 'none'); v.setTod('night');
  it('PC: farolillos nocturnos y colisiones por muros (no un bloque macizo)', () => {
    expect(v.palaceApi && v.palaceApi.count).toBeGreaterThan(40); const gl = v.worldGroup.children.find((o) => o.name === 'palaceLights'); expect(gl).toBeTruthy(); const im = gl.children[0]; v.palaceApi.set(2); const day = im.material.color.r; v.palaceApi.set(-1); expect(im.material.color.r).toBeLessThan(day);
    const c = Math.cos(B.rotation), s = Math.sin(B.rotation), W = (lx, lz) => ({ x: B.position.x + lx * c + lz * s, y: B.position.y + 1, z: B.position.z - lx * s + lz * c }), probe = (lx, lz) => { const p = W(lx, lz), q = { ...p }; v.collide(q, .5); return Math.hypot(q.x - p.x, q.z - p.z) > .01; };
    expect(probe(-30, 65)).toBe(true); expect(probe(0, 62)).toBe(false); expect(probe(38, 65)).toBe(false); expect(probe(0, 21)).toBe(false); expect(probe(0, -15)).toBe(true); });
  it('PC: LOD1 de chunk conserva piezas grandes del palacio y menos triangulos que LOD0', () => {
    const tri = (ms) => ms.reduce((a, m) => a + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0), ch = v.chunks.find((c) => Math.hypot(c.x - B.position.x, c.z - B.position.z) < 150); expect(ch).toBeTruthy();
    expect(tri(ch.lod1)).toBeGreaterThan(5000); expect(tri(ch.lod1)).toBeLessThan(tri(ch.lod0)); });
  it('movil nivel 0: version lite, sin farolillos', () => {
    const P = levelProfile(0, {}), wm = generateWorld(11, 'liao', { profile: P }), Bm = wm.buildings.find((b) => b.archetype === 'imperial_palace');
    if (!Bm) return; /* fuera del radio movil */ expect(Bm.lite).toBe(true); const vm = new Viewer(fakeCanvas(), P); vm.load(wm, 'none'); expect(vm.palaceApi).toBe(null); }, 120000);
}, 600000);
