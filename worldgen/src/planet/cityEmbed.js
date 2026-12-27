/* Planeta · montador de ciudades incrustadas (THREE). Una sola ciudad (o campo de aterrizaje) a la vez.
   La ciudad REAL (generateWorld con la semilla de la ciudad del planeta) se construye con el mismo `Viewer` de las ciudades en modo incrustado
   (renderer ajeno, sin bucle ni controles: ver `opts.renderer` en viewer.js; por defecto nada cambia) y su grupo se coloca en el marco local del
   asentamiento (plano tangente + curvatura absorbida por el terreno del planeta, ver landing.js). Estados: idle -> generating -> building -> ready.
   Carga a < 3 km, descarga a > 6 km (histeresis) salvo que el aterrizaje la fije. Pueblos y aldeas: campo marcado (disco plano + anillo). */
import * as THREE from 'three';
import { Viewer } from '../viewer.js';
import { WP_INV } from '../materials.js';
import { shared } from './planetMats.js';
import { generateWorldAsync } from '../world.js';
import { cityEmbedFrame, cityRefHeight, makeCityHook, makeDiscHook, padTarget, villagePadSite, roadEnds, embeds, LOAD_DIST, DROP_DIST, RING } from './landing.js';
import { ROAD_KINDS } from './roads.js';
/* Fundido de bordes del terreno de la ciudad (suelo cuadrado): tramado (alphaHash) sobre los ultimos `fade` m para que el planeta asome
   sin costura recta. Encadena el onBeforeCompile del material (addDetail) sin tocar el visor de ciudades. */
/* Pulido 85: color medio del suelo de la ciudad (malla de terreno con detalle), en lineal, para teñir el planeta circundante */
function groundColor(group) {
  let r = 0, g = 0, b = 0, n = 0;
  group.traverse((o) => { const m = o.isMesh && o.material && !Array.isArray(o.material) ? o.material : null; if (!m || !m.vertexColors || !m.userData || !m.userData.detail) return; const c = o.geometry.attributes.color; if (!c) return; const st = Math.max(1, Math.floor(c.count / 400)); for (let i = 0; i < c.count; i += st) { r += c.getX(i); g += c.getY(i); b += c.getZ(i); n++; } });
  return n ? new THREE.Color(r / n, g / n, b / n) : null;
}
function fadeTerrainEdges(group, half, fade) {
  group.traverse((o) => {
    const m = o.isMesh && o.material && !Array.isArray(o.material) ? o.material : null; if (!m || !m.vertexColors || !m.userData || !m.userData.detail || m.userData.edgeFade) return;
    m.userData.edgeFade = true; const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.alphaHash = true;
    m.onBeforeCompile = (sh, r) => {
      prev && prev(sh, r); sh.uniforms.uEdgeHalf = { value: half }; sh.uniforms.uEdgeFade = { value: fade };
      sh.vertexShader = 'varying vec2 vEdgeXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdgeXZ = position.xz;');
      sh.fragmentShader = 'varying vec2 vEdgeXZ; uniform float uEdgeHalf; uniform float uEdgeFade;\n' + sh.fragmentShader.replace('#include <alphahash_fragment>', 'diffuseColor.a *= smoothstep(0.0, 1.0, clamp((uEdgeHalf - max(abs(vEdgeXZ.x), abs(vEdgeXZ.y))) / uEdgeFade, 0.0, 1.0));\n#include <alphahash_fragment>');
    };
    m.customProgramCacheKey = () => prevKey + 'edgefade'; m.needsUpdate = true;
  });
}


const V3 = THREE.Vector3;
export const embedConfig = (size) => ({ citySize: size, airfield: false, sea: false });
const TOD_BY_SUN = (night, elev) => (night > .6 ? 'night' : elev > .5 ? 'noon' : elev > .2 ? 'morning' : 'sunset');
const NEXT = () => new Promise((r) => setTimeout(r, 0));

export class CityEmbed {
  constructor(pv) {
    this.pv = pv; this.state = 'idle'; this.city = null; this.pinned = false; this.root = new THREE.Group(); this.root.name = 'ciudad-incrustada'; pv.scene.add(this.root); this.progress = ['', 0]; this.token = 0; this.visible = false; this.host = null; this.target = null; this.msBudget = 10; this.stats = {};
    this._m = new THREE.Matrix4(); this._v = new V3(); this._cam = new V3(); this.lastTod = 0; this.failed = null;
  }
  get ready() { return this.state === 'ready'; }
  get frame() { return this.target && this.target.frame; }
  /* distancia (m) de un punto del planeta (V3) al origen del marco activo o de la ciudad pedida */
  distTo(cam, city) { const R = this.pv.R, o = city.dir; return Math.hypot(cam.x - o[0] * (R + city.hc), cam.y - o[1] * (R + city.hc), cam.z - o[2] * (R + city.hc)); }

  request(city, { pin = false } = {}) {
    if (this.city && this.city.id === city.id && this.state !== 'idle' && this.state !== 'failed') { this.pinned = this.pinned || pin; return; }
    this.release(); this.city = city; this.pinned = pin; this.state = 'generating'; this.failed = null; const tok = ++this.token, pv = this.pv, model = pv.model;
    if (embeds(city)) {
      const t0 = performance.now(); this.progress = ['Generando ciudad', 0];
      generateWorldAsync(city.citySeed, city.faction, embedConfig(city.size), (m, f) => { if (tok === this.token) this.progress = [m, f * .6]; }, NEXT).then((world) => {
        if (tok !== this.token) return; this.stats.genMs = performance.now() - t0; this.world = world; this.startBuild(city, world);
      }).catch((e) => { if (tok === this.token) { this.state = 'failed'; this.failed = String(e && e.message || e); console.error(e); } });
    } else { this.progress = ['Marcando el campo', .5]; this.buildField(city); }
  }

  /* ----- ciudad real ----- */
  startBuild(city, world) {
    const pv = this.pv; this.state = 'building'; const host = new Viewer(pv.canvas, null, { renderer: pv.r }); host.setCamera = () => {}; host.mode = 'aerial'; this.host = host; this._exposure = pv.r.toneMappingExposure; this.it = host.loadSteps(world, 'none'); this.buildT0 = performance.now();
  }
  stepBuild(budget) {
    const t0 = performance.now(); let r; do { r = this.it.next(); if (r.done) return this.finishBuild(); this.progress = [r.value[0], .6 + .4 * r.value[1]]; } while (performance.now() - t0 < budget);
  }
  finishBuild() {
    const pv = this.pv, host = this.host, world = this.world, city = this.city, T = world.terrain;
    const frame = cityEmbedFrame(pv.model, city); frame.hRef = cityRefHeight(T); const hook = makeCityHook(frame, T), pad = padTarget(world, 1);
    this.target = { kind: 'city', city, frame, hook, world, pad, group: host.worldGroup };
    this.root.add(host.worldGroup); host.worldGroup.matrixAutoUpdate = false; this.routeInterior(host); fadeTerrainEdges(host.worldGroup, T.size / 2, Math.min(320, T.size * .2)); this._tintCol = groundColor(host.worldGroup); this.noCast(host.worldGroup); host.scene.environment && this.applyEnv(); this.connectors(frame, world, T);
    this.activate(hook, frame); this.stats.buildMs = performance.now() - this.buildT0; this.state = 'ready'; this.progress = ['Listo', 1]; if (pv.r.toneMappingExposure !== this._exposure) pv.r.toneMappingExposure = this._exposure;
  }
  /* el interior (Pulido 64) cuelga de host.scene: lo llevamos al grupo de la ciudad para que se dibuje en la escena del planeta */
  routeInterior(host) {
    const sc = host.scene, add = sc.add.bind(sc), rem = sc.remove.bind(sc), self = this;
    sc.add = function (...o) { for (const x of o) { if (x && x.name === 'interior' && self.target) self.target.group.add(x); else add(x); } return sc; };
    sc.remove = function (...o) { for (const x of o) { if (x && x.parent && x.parent !== sc) x.parent.remove(x); else rem(x); } return sc; };
  }
  /* la ciudad no proyecta sombras sobre el planeta (a sol bajo daban manchas oscuras de cientos de metros) */
  noCast(g) { g.traverse((o) => { if (o.castShadow) o.castShadow = false; }); }
  /* cintas de union: carretera del planeta (extremo en el borde) -> nodo mas cercano de la red viaria de la ciudad */
  connectors(frame, world, T) {
    const pv = this.pv, ends = roadEnds(pv.model, frame), nodes = world.roads.nodes.filter((n) => !n.rb); if (!ends.length || !nodes.length) { this.stats.links = 0; return; }
    const pos = [], ind = [], col = [], c = new THREE.Color(0x4a4d54); let nLink = 0;
    for (const e of ends.slice(0, 16)) { let best = null, bd = 1e18; for (const n of nodes) { const d = (n.x - e.x) ** 2 + (n.z - e.z) ** 2; if (d < bd) { bd = d; best = n; } } if (!best) continue;
      const L = Math.sqrt(bd), steps = Math.max(1, Math.ceil(L / 6)), hw = ROAD_KINDS[e.kind].hw, ux = (best.x - e.x) / (L || 1), uz = (best.z - e.z) / (L || 1), nx = -uz * hw, nz = ux * hw, v0 = pos.length / 3; nLink++;
      for (let s = 0; s <= steps; s++) { const t = s / steps, x = e.x + (best.x - e.x) * t, z = e.z + (best.z - e.z) * t, y = T.heightAt(x, z) + .34; pos.push(x + nx, y, z + nz, x - nx, y, z - nz); col.push(c.r, c.g, c.b, c.r, c.g, c.b); if (s) { const b = v0 + 2 * s; ind.push(b - 2, b, b - 1, b - 1, b, b + 1); } } }
    this.stats.links = nLink; if (!ind.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.name = 'enlaces-carretera'; this.target.group.add(m);
  }
  applyEnv() {
    const env = this.host.scene.environment; if (!env) return; const seen = new Set();
    this.target.group.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.isMeshStandardMaterial && !seen.has(m)) { seen.add(m); if (m.envMap !== env) { m.envMap = env; m.needsUpdate = true; } } });
  }

  /* ----- campo marcado (pueblos y aldeas) ----- */
  buildField(city) {
    const pv = this.pv, frame = villagePadSite(pv.model, city), hook = makeDiscHook(frame), g = new THREE.Group(); g.name = 'campo-de-aterrizaje';
    const disc = new THREE.Mesh(new THREE.CircleGeometry(frame.r0 - 3, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x77736a, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); disc.position.y = .25; g.add(disc);
    const ring = (a, b, y, c) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.y = y; g.add(m); };
    ring(RING - 1.2, RING, .32, 0xe6b91c); ring(RING * .3 - .5, RING * .3, .33, 0xe8e8e2); const bar = new THREE.BoxGeometry(1.2, .05, 7), mw = new THREE.MeshBasicMaterial({ color: 0xe8e8e2 }); for (const [x, z, r] of [[-2, 0, 0], [2, 0, 0], [0, 0, Math.PI / 2]]) { const b = new THREE.Mesh(bar, mw); b.position.set(x * 1.4, .36, z); b.rotation.y = r; if (r) b.scale.z = .45; g.add(b); }
    const lampG = new THREE.CylinderGeometry(.15, .15, 3, 5), lampM = new THREE.MeshBasicMaterial({ color: 0xffd24a }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, m = new THREE.Mesh(lampG, lampM); m.position.set(Math.cos(a) * (RING + 2.5), 1.5, Math.sin(a) * (RING + 2.5)); g.add(m); }
    g.matrixAutoUpdate = false; this.root.add(g); this.target = { kind: 'field', city, frame, hook, world: null, pad: { x: 0, z: 0, y: .35, r: RING, n: 1, nose: [0, 1] }, group: g };
    this.activate(hook, frame); this.state = 'ready'; this.progress = ['Listo', 1];
  }

  /* ----- activacion: gancho de altura, parches, carreteras, bosques ----- */
  activate(hook, frame) {
    const pv = this.pv; pv.model.F.cityHook = hook; this.setTint(frame); const reach = (frame.rFoot || frame.r1) + (frame.margin || 90) + 200; pv.invalidateNear(frame.up, reach, frame.R);
    pv.roadsR && pv.roadsR.setHook(hook); pv.trees && pv.trees.setHook(hook); if (pv.settleV) pv.settleV.hideId = this.city.id;
  }
  setTint(frame) { const U = shared; if (frame && frame.kind === 'city' && this._tintCol) { U.uCityK.value = 1; U.uCityC.value.set(...frame.origin); U.uCityX.value.set(...frame.ex); U.uCityZ.value.set(...frame.ez); U.uCityGeo.value.set(frame.half, frame.margin * 1.4); U.uCityCol.value.copy(this._tintCol); } else U.uCityK.value = 0; }
  deactivate() {
    shared.uCityK.value = 0;
    const pv = this.pv, t = this.target; if (!t) return; if (pv.model && pv.model.F.cityHook === t.hook) pv.model.F.cityHook = null; const f = t.frame; if (pv.model) pv.invalidateNear(f.up, (f.rFoot || f.r1) + (f.margin || 90) + 200, f.R);
    pv.roadsR && pv.roadsR.setHook(null); pv.trees && pv.trees.setHook(null); if (pv.settleV) pv.settleV.hideId = -1;
  }
  release() {
    this.token++; WP_INV.value.identity(); const t = this.target; this.deactivate();
    if (t) { this.root.remove(t.group); t.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    if (this.host) { const h = this.host; try { h.flowers && h.flowers.dispose(); } catch (e) { /* ya liberado */ } for (const m of [...Object.values(h.mats || {}), ...(h.extraMats || [])]) m && m.dispose && m.dispose(); h.scene.environment && h.scene.environment.dispose && h.scene.environment.dispose(); this.host = null; }
    this.target = null; this.world = null; this.city = null; this.state = 'idle'; this.pinned = false; this.it = null; this.visible = false; this.broken = false;
  }

  /* ----- por fotograma ----- */
  update(dt, cam, night = 0, sunElev = .5) {
    const pv = this.pv;
    if (this.state === 'building') this.stepBuild(this.msBudget);
    if (this.state === 'idle' && !pv.landing?.active && pv.model) { // vuelo libre: carga a < 3 km de una ciudad o ciudad mediana
      let best = null, bd = LOAD_DIST; for (const s of pv.model.settle.list) { if (s.cat > 1) continue; const d = this.distTo(cam, s); if (d < bd) { bd = d; best = s; } } if (best) this.request(best);
    }
    if (this.state === 'ready' && !this.pinned) { if (this.distTo(cam, this.city) > DROP_DIST) { this.release(); return; } }
    if (this.state !== 'ready') return;
    const t = this.target, f = t.frame, d = Math.hypot(cam.x - f.origin[0], cam.y - f.origin[1], cam.z - f.origin[2]); this.dist = d; this.visible = d < DROP_DIST * 1.3; t.group.visible = this.visible; if (!this.visible) return;
    if (t.kind === 'city' && (this._nc = (this._nc || 0) + 1) % 45 === 0) this.noCast(t.group);
    const m = this._m; m.makeBasis(this._v.set(...f.ex), new V3(...f.up), new V3(...f.ez)); m.setPosition(f.origin[0] - f.up[0] * f.hRef - cam.x, f.origin[1] - f.up[1] * f.hRef - cam.y, f.origin[2] - f.up[2] * f.hRef - cam.z); t.group.matrix.copy(m); WP_INV.value.copy(m).invert(); t.group.matrixWorldNeedsUpdate = true;
    if (t.kind === 'city' && !this.broken) { try { this.hostFrame(dt, cam, night, sunElev); } catch (e) { this.broken = true; console.error('ciudad incrustada: error en la animacion (se desactiva)', e); } }
  }
  /* equivalente de Viewer.frame() para el modo incrustado: simulacion y luces de la ciudad con la camara en coordenadas locales de la ciudad */
  hostFrame(dt, cam, night, sunElev) {
    const h = this.host, f = this.target.frame, rel = new V3(cam.x - f.origin[0], cam.y - f.origin[1], cam.z - f.origin[2]), cl = rel.x * f.ex[0] + rel.y * f.ex[1] + rel.z * f.ex[2], cu = rel.x * f.up[0] + rel.y * f.up[1] + rel.z * f.up[2], cz = rel.x * f.ez[0] + rel.y * f.ez[1] + rel.z * f.ez[2];
    h.cam.position.set(cl, cu + f.hRef, cz); h.cam.updateMatrixWorld(); const key = TOD_BY_SUN(night, sunElev), now = performance.now();
    if (key !== h.todKey && now - this.lastTod > 2500) { this.lastTod = now; const ex = this.pv.r.toneMappingExposure; h.setTod(key); this.pv.r.toneMappingExposure = ex; this.applyEnv(); }
    h.simT = (h.simT || 0) + dt; { const h0 = { morning: 7, noon: 12, sunset: 18.5, night: 21.5 }[h.todKey] ?? 21; h.winU.uH.value = 18 + (((h0 < 18 ? h0 + 24 : h0) - 18 + h.simT / 25) % 13); h.winU.uT.value = h.simT; }
    if (this.dist > 2200) return; // lejos: sin simulacion (trafico, peatones, luces)
    h.updateLampNight(); h.updateSignals(); h.updateTraffic(dt); h.updatePeds(dt); h.farm?.update(h.cam.position, h.simT); h.shoppers?.update(dt); h.portApi?.update(dt, h.simT || 0); h.commercial?.update(dt); h.venues?.update(dt); h.flowers?.update(dt); if (h.parkApi) h.parkApi.update(now / 1000);
    if (h.chunks && (h.lodK = ((h.lodK || 0) + 1) % 10) === 0) for (const c of h.chunks) { const far = Math.hypot(c.x - h.cam.position.x, c.z - h.cam.position.z) > 560; for (const m of c.lod0) m.visible = !far; for (const m of c.lod1) m.visible = far; }
  }
  dispose() { this.release(); this.root.parent && this.root.parent.remove(this.root); }
}
