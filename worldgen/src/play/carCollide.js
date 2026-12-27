/* Pulido 75: colisiones coche contra coche (puro, sin three). Cada coche = 3 circulos (morro, centro, cola) sobre su eje.
   resolveCars(a, others) empuja al coche del jugador `a` fuera de cada otro y reparte el impulso:
   - otros jugables ({st:{x,z,hd,v}}, `mass`): se mueven y reciben velocidad;
   - trafico/aparcados ({x,z,hd,v,fixed:true}): no se mueven (los frena la capa de juego): el jugador rebota.
   a = {x,z,hd,v}. Devuelve {hit: velocidad de choque maxima (m/s), who: lista de coches tocados}. */
export const CAR_R = 1.0, CAR_HALF = 2.1;
export const circles = (x, z, hd, half = CAR_HALF) => { const fx = Math.sin(hd), fz = Math.cos(hd), o = Math.max(0, half - CAR_R); return [[x + fx * o, z + fz * o], [x, z], [x - fx * o, z - fz * o]]; };

export function resolveCars(a, others, { e = .28, ma = 1.4, aHalf = CAR_HALF } = {}) {
  let hit = 0; const who = [];
  for (const o of others) {
    const os = o.st || o, oh = o.half || CAR_HALF, dx0 = os.x - a.x, dz0 = os.z - a.z, reach = aHalf + oh + CAR_R * 2; if (dx0 * dx0 + dz0 * dz0 > reach * reach) continue;
    const mo = o.fixed ? 1e6 : (o.mass || 1.2);
    for (let it = 0; it < 2; it++) {
      let best = null; const ca = circles(a.x, a.z, a.hd, aHalf), co = circles(os.x, os.z, os.hd, oh);
      for (const p of ca) for (const q of co) { const dx = p[0] - q[0], dz = p[1] - q[1], d = Math.hypot(dx, dz), pen = CAR_R * 2 - d; if (pen > 0 && (!best || pen > best.pen)) best = { pen, nx: d > 1e-6 ? dx / d : Math.sin(a.hd + Math.PI), nz: d > 1e-6 ? dz / d : Math.cos(a.hd + Math.PI), px: p[0], pz: p[1] }; }
      if (!best) break;
      const wa = 1 / ma, wo = o.fixed ? 0 : 1 / mo, ws = wa + wo; /* separacion proporcional a la inversa de la masa */
      a.x += best.nx * best.pen * wa / ws; a.z += best.nz * best.pen * wa / ws; if (!o.fixed) { os.x -= best.nx * best.pen * wo / ws; os.z -= best.nz * best.pen * wo / ws; }
      const va = [Math.sin(a.hd) * a.v, Math.cos(a.hd) * a.v], vo = o.fixed ? [Math.sin(os.hd) * (os.v || 0), Math.cos(os.hd) * (os.v || 0)] : [Math.sin(os.hd) * os.v, Math.cos(os.hd) * os.v];
      const closing = -((va[0] - vo[0]) * best.nx + (va[1] - vo[1]) * best.nz);
      if (closing > 0) { const j = (1 + e) * closing / ws; hit = Math.max(hit, closing);
        const nva = [va[0] + best.nx * j * wa, va[1] + best.nz * j * wa]; const fa = [Math.sin(a.hd), Math.cos(a.hd)]; a.v = nva[0] * fa[0] + nva[1] * fa[1];
        /* giro por el golpe descentrado: el lado del contacto respecto al eje */
        const side = (best.px - a.x) * fa[1] - (best.pz - a.z) * fa[0]; a.hd += Math.max(-.25, Math.min(.25, side * j * .02)) * Math.sign(a.v || 1) * (o.fixed ? 1 : .7);
        if (!o.fixed) { const nvo = [vo[0] - best.nx * j * wo, vo[1] - best.nz * j * wo], fo = [Math.sin(os.hd), Math.cos(os.hd)]; os.v = nvo[0] * fo[0] + nvo[1] * fo[1]; os.hd -= Math.max(-.25, Math.min(.25, side * j * .02)) * .7; } }
      if (!who.includes(o)) who.push(o);
    }
  }
  return { hit, who };
}
