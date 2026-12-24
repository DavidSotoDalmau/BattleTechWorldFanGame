import * as THREE from 'three';
/* Cuenta lo que dibujaria three: mallas visibles dentro del frustum (draw calls) y triangulos, mas la memoria aproximada de geometrias y texturas. */
export function sceneStats(v) {
  const cam = v.cam; cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); v.scene.updateMatrixWorld(true);
  const fr = new THREE.Frustum(), m = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(m);
  let draws = 0, tris = 0, shDraws = 0, shTris = 0; const geos = new Set(), texs = new Set(), byMat = {}, sph = new THREE.Sphere();
  const walk = (o, vis) => { vis = vis && o.visible; if (!vis) return;
    if (o.isMesh || o.isLine || o.isPoints) { const g = o.geometry; let inF = true;
      if (o.frustumCulled && g) { if (!g.boundingSphere) g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); inF = fr.intersectsSphere(sph); }
      const n = o.isInstancedMesh ? o.count : 1, per = o.isMesh ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0;
      if (inF && o.isMesh && n > 0) { draws++; tris += per * n; const k = (Array.isArray(o.material) ? o.material[0] : o.material).type; byMat[k] = (byMat[k] || 0) + 1; }
      if (o.isMesh && o.castShadow && n > 0) { shDraws++; shTris += per * n; }
      geos.add(g); const mats = Array.isArray(o.material) ? o.material : [o.material]; for (const mt of mats) for (const k of Object.keys(mt)) if (mt[k] && mt[k].isTexture) texs.add(mt[k]); }
    for (const c of o.children) walk(c, vis); };
  walk(v.scene, true);
  let gb = 0; for (const g of geos) { if (!g) continue; for (const a of Object.values(g.attributes)) gb += (a.array ? a.array.byteLength : 0); if (g.index) gb += g.index.array.byteLength; }
  let tb = 0; for (const t of texs) { const im = t.image; if (im && im.width) tb += im.width * im.height * 4 * (t.generateMipmaps === false ? 1 : 1.33); else if (t.source && t.source.data && t.source.data.width) tb += t.source.data.width * t.source.data.height * 4 * 1.33; }
  return { draws, tris: Math.round(tris), shadowDraws: shDraws, shadowTris: Math.round(shTris), geoMB: +(gb / 1048576).toFixed(1), texMB: +(tb / 1048576).toFixed(1), byMat };
}
/* misma logica de LOD de chunks que frame() de viewer.js en escritorio */
export function applyChunkLod(v) { const far0 = v.quality === 'low' ? 380 : 560; for (const c of v.chunks || []) { const far = Math.hypot(c.x - v.cam.position.x, c.z - v.cam.position.z) > far0; for (const m of c.lod0) m.visible = !far; for (const m of c.lod1) m.visible = far; } }
export function renderSettings(v) { return { pixelRatio: v.r.getPixelRatio(), shadowsEnabled: v.r.shadowMap.enabled, sunCast: v.sun.castShadow, shadowMap: [v.sun.shadow.mapSize.x, v.sun.shadow.mapSize.y], lights: v.scene.children.filter((c) => c.isLight).length, antialias: v.r.opts.antialias, fogFar: v.scene.fog.far, quality: v.quality, clouds: !!v.clouds, matTypes: Object.fromEntries(Object.entries(v.mats).map(([k, m]) => [k, m.type])) }; }
