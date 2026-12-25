/* Planeta · seleccion de parches por LOD (quadtree por cara del cubo-esfera). Pura (sin THREE): se puede probar en Node.
   Division por distancia a la camara; solo se divide si los 4 hijos estan listos (si no, se dibuja el padre y se piden los hijos);
   si un nodo a dibujar no esta listo se pide y, si sus 4 hijos si lo estan, se dibujan estos (sin agujeros al fusionar). */
import { patchCenterDir, edgeOf, keyOf } from './chunk.js';

export function selectPatches(o) {
  // o: { R, maxL, minL, cam:[x,y,z], K, maxH, isReady(key), request(key,f,L,ix,iy,prio), visible(cx,cy,cz,rad)->bool, out:[] }
  const { R, maxL, cam, K, maxH, isReady, request, visible, out } = o, minL = o.minL || 0, cl = Math.hypot(cam[0], cam[1], cam[2]) || 1, cdx = cam[0] / cl, cdy = cam[1] / cl, cdz = cam[2] / cl;
  const horizon = (cl > R ? Math.acos(Math.min(1, R / cl)) : 0) + Math.acos(R / (R + maxH)), cd = [0, 0, 0];
  const info = (f, L, ix, iy) => { patchCenterDir(f, L, ix, iy, cd); const e = edgeOf(R, L), px = cd[0] * R, py = cd[1] * R, pz = cd[2] * R; return { cx: cd[0], cy: cd[1], cz: cd[2], e, d: Math.hypot(px - cam[0], py - cam[1], pz - cam[2]), ang: Math.acos(Math.max(-1, Math.min(1, cd[0] * cdx + cd[1] * cdy + cd[2] * cdz))), rad: e * .75 + maxH * .5 }; };
  const cullIt = (n) => n.ang > horizon + n.e * .75 / R + .01 || (visible && !visible(n.cx * R, n.cy * R, n.cz * R, n.rad));
  const kids = (f, L, ix, iy) => [[2 * ix, 2 * iy], [2 * ix + 1, 2 * iy], [2 * ix, 2 * iy + 1], [2 * ix + 1, 2 * iy + 1]];
  function visit(f, L, ix, iy) {
    const n = info(f, L, ix, iy); if (cullIt(n)) return; const key = keyOf(f, L, ix, iy);
    const split = L < maxL && (L < minL || n.d < K * n.e);
    if (split) { const ks = kids(f, L + 1 - 1, ix, iy); let all = true; for (const [a, b] of ks) { const k2 = keyOf(f, L + 1, a, b); if (!isReady(k2)) { all = false; request(k2, f, L + 1, a, b, L + 1 + n.d / (n.e * 8)); } }
      if (all) { for (const [a, b] of ks) visit(f, L + 1, a, b); return; } }
    if (isReady(key)) { out.push(key); return; }
    request(key, f, L, ix, iy, L * .5 + n.d / (n.e * 8) - 20);
    // el nodo no esta listo: dibuja hijos listos si los hay (fusion sin agujeros)
    if (L < maxL) { const ks = kids(f, L, ix, iy); if (ks.every(([a, b]) => isReady(keyOf(f, L + 1, a, b)))) for (const [a, b] of ks) visit(f, L + 1, a, b); }
  }
  for (let f = 0; f < 6; f++) visit(f, 0, 0, 0);
  return out;
}
