/* Medicion del perfil movil (arnes Node): requiere que el test que lo importa haya hecho vi.mock de three/WebGLRenderer (ver mobileMetrics.test.js). */
import { sceneStats, renderSettings } from './sceneStats.js';
import { installFakeDom, fakeCanvas } from './fakeEnv.js';
import { worldDigest } from './worldHash.js';
export async function measureMobile(seed, faction, P, opt = {}) {
  const { Viewer } = await import('../../src/viewer.js'), { generateWorld } = await import('../../src/world.js'), { worldBudget } = await import('../../src/mobileProfile.js');
  installFakeDom({ w: 411, h: 890, dpr: 2.7 });
  const t0 = performance.now(), w = generateWorld(seed, faction, { profile: P }), t1 = performance.now(), v = new Viewer(fakeCanvas(), P); v.load(w, 'none'); v.setTod('sunset'); v.setQuality('low'); const t2 = performance.now();
  const out = { genMs: Math.round(t1 - t0), viewMs: Math.round(t2 - t1), settings: renderSettings(v), budget: worldBudget(w, P) };
  const lod = () => { for (const c of v.chunks || []) { const far = Math.hypot(c.x - v.cam.position.x, c.z - v.cam.position.z) > v.P.lodDist; for (const m of c.lod0) m.visible = !far; for (const m of c.lod1) m.visible = far; } v.updateNearVis(); v.commercial?.update(0); };
  v.setCamera('aerial', true); v.cam.lookAt(w.core.x, 20, w.core.z); lod(); out.aerial = sceneStats(v);
  v.setCamera('walk', true); v.step(0); lod(); out.walk = sceneStats(v);
  v.setCamera('fly', true); v.step(0); lod(); out.fly = sceneStats(v);
  { const sb = w.buildings.filter((b) => b.archetype === 'shop_row' || b.archetype === 'shopping_mall').sort((a, b) => (a.position.x - w.core.x) ** 2 + (a.position.z - w.core.z) ** 2 - (b.position.x - w.core.x) ** 2 - (b.position.z - w.core.z) ** 2)[0];
    if (sb) { v.setCamera('fly', true); v.pos.set(sb.position.x, sb.position.y + 3, sb.position.z + 18); v.step(0); lod(); out.shop = sceneStats(v); } } /* peor caso: camara dentro del distrito comercial */
  out.commercial = v.commercial ? { ...v.commercial.stats } : null; out.blob = v.blob ? v.blob.count : 0; out.world = { buildings: w.buildings.length, lamps: w.props.filter((p) => p.type === 'lamp').length, commLamps: w.props.filter((p) => p.type === 'lamp' && p.commercial).length, shops: w.buildings.filter((b) => b.archetype === 'shop_row' || b.archetype === 'shopping_mall').length };
  if (opt.digest) out.digest = worldDigest(w);
  return out;
}
export const MOCKS = null;
