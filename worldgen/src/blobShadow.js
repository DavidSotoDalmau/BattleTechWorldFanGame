/* Sombras de contacto baratas (perfil movil nivel 0, Pulido 48): un unico InstancedMesh de cuadrados con textura radial oscura bajo arboles,
   coches aparcados y coches de trafico. Sin shadow map. 1 draw call, 2 triangulos por instancia. Solo se crea con profile.blob. */
import * as THREE from 'three';

export function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(.45, 'rgba(0,0,0,.5)'); gr.addColorStop(.8, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* intensidad segun la hora: sol fuerte = sombra marcada; noche = muy tenue */
export function blobOpacity(tod) { const si = tod && tod.si != null ? tod.si : 2; return Math.max(.16, Math.min(.62, .16 + .23 * si)); }

export function createBlobShadows(V, w, group) {
  const hT = w.terrain.heightAt, trees = w.props.filter((p) => p.type === 'tree'), parked = w.props.filter((p) => p.type === 'car'), cars = V.sim ? V.sim.cars : [];
  const N = trees.length + parked.length + cars.length; if (!N) return null;
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, opacity: blobOpacity(V.tod), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const im = new THREE.InstancedMesh(g, mat, N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(); let i = 0;
  const put = (x, y, z, rot, sx, sz) => { Q.setFromAxisAngle(UP, rot); M.compose(P3.set(x, y, z), Q, S3.set(sx, 1, sz)); im.setMatrixAt(i++, M); };
  for (const p of trees) { const r = Math.max(2.2, (p.s || 1) * (p.kind === 'conifer' ? 3.4 : p.kind === 'cypress' ? 2.4 : 4.6)); put(p.x + .6, hT(p.x, p.z) + .2, p.z + .5, 0, r, r); }
  for (const p of parked) { const s = Math.min(p.s || 1, 1.15); put(p.x, hT(p.x, p.z) + .2, p.z, p.rot || 0, 2.9 * s, 5.8 * s); }
  const base = i; for (let k = 0; k < cars.length; k++) put(0, -999, 0, 0, 1, 1);
  im.frustumCulled = false; im.renderOrder = 2; im.instanceMatrix.needsUpdate = true; group.add(im);
  const st = { mesh: im, mat, count: N, trees: trees.length, parked: parked.length, cars: cars.length,
    setTod(t) { mat.opacity = blobOpacity(t); },
    updateCars() { for (let k = 0; k < cars.length; k++) { const c = cars[k]; Q.setFromAxisAngle(UP, c.hd || 0); M.compose(P3.set(c.x, (c.yd != null ? c.yd : hT(c.x, c.z)) + .2, c.z), Q, S3.set(2.8, 1, 5.6)); im.setMatrixAt(base + k, M); } im.instanceMatrix.needsUpdate = true; } };
  st.updateCars(); return st;
}
