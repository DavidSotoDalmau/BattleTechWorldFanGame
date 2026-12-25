/* Pulido 53 · disposicion (pura, sin THREE) de la plataforma de dropships `landing_pad`.
   Ejes locales como el resto de edificios: x = ancho, z = fondo, +z = lado de la puerta (cara que mira al nucleo).
   Referencia de escala: DropShip Leopard CV (aerodino, 1.900 t) 70,2 x 53 x 19,8 m (Leopard 65,5 x 51,6 x 22,4 m; Sarna).
   Cada circulo de aterrizaje tiene anillo amarillo de radio RING = 55 m (diametro 110): la diagonal de la caja de una Leopard CV (88 m,
   caso peor con cualquier rumbo) cabe con >= 10 m de margen por lado. Entre circulos queda una calle de rodadura de >= 20 m libres y torre,
   radar, depositos, mastiles y farolas quedan a >= 15 m del borde de cada anillo. Si la huella no da para dos circulos grandes (pad modular),
   se pone un circulo grande + uno pequeno como ultimo recurso. */
export const PAD = { W: 280, D: 180, RING: 55, EDGE: 2, SAFE: 15, LANE: 20, GATE: 14, ED: 8 };
export const LEOPARD = { len: 65.5, wid: 51.6, cvLen: 70.2, cvWid: 53 }; /* m */
/* contorno simplificado de una Leopard (aerodino): x = envergadura (+-25,8), z = eje del fuselaje (morro hacia +z, hacia la puerta); ocupa 51,6 x 65,5 m */
export const LEOPARD_OUTLINE = [[0, 32.75], [6.5, 27], [9.5, 12], [25.8, 2], [25.8, -9], [10, -14], [9, -32.75], [-9, -32.75], [-10, -14], [-25.8, -9], [-25.8, 2], [-9.5, 12], [-6.5, 27]];

export function padLayout(w, d) {
  const R = PAD.RING, ext = R + PAD.EDGE, circles = [], objects = [];
  const canTwo = w >= 4 * ext + PAD.LANE + 2 * PAD.ED && d >= 2 * (ext + PAD.SAFE + 10);
  if (canTwo) { const gap = Math.min(40, w - 4 * ext - 2 * PAD.ED - 4), ox = gap / 2 + ext; for (const s of [-1, 1]) circles.push({ n: s < 0 ? 1 : 2, x: s * ox, z: 0, r: R, rClear: ext, big: true }); }
  else if (w >= 2 * ext + 2 * PAD.ED + 20 + 40) { /* un circulo grande + uno pequeno (ultimo recurso) */
    const r2 = Math.max(10, Math.floor((w - 2 * ext - 2 * PAD.ED - PAD.LANE) / 2 - PAD.EDGE)); circles.push({ n: 1, x: -(w / 2 - ext - PAD.ED), z: 0, r: R, rClear: ext, big: true }, { n: 2, x: w / 2 - r2 - PAD.EDGE - PAD.ED, z: 0, r: r2, rClear: r2 + PAD.EDGE, big: false }); }
  else { const r1 = Math.max(6, Math.min(w * .21, d * .4)); circles.push({ n: 1, x: 0, z: -d * .02, r: r1, rClear: r1 + PAD.EDGE, big: false }); } /* huella minima (pruebas con pads pequenos) */
  const big = canTwo, bz = d / 2 - 10; /* franjas z de objetos: detras (z<0) y delante (z>0), fuera de los circulos */
  const hx = big ? w * .36 : w * .42, tz = -(big ? d * .43 : d * .4);
  objects.push({ kind: 'tower', x: hx, z: tz, r: 6 }, { kind: 'radar', x: -hx, z: tz, r: 5 });
  for (const mx of big ? [-w * .12, 0, w * .12] : [-w * .12, w * .06, w * .15]) objects.push({ kind: 'mast', x: mx, z: tz + (big ? -2 : 0), r: 1.5 });
  const tx0 = big ? -w * .46 : -w * .4; for (let q = 0; q < 3; q++) objects.push({ kind: 'tank', x: tx0 + q * 7.5, z: d * .36, r: 3.2 });
  const lz = d * .47; if (big) { for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = s * (20 + k * 34); objects.push({ kind: 'lamp', x, z: lz, r: .3 }, { kind: 'lamp', x, z: -lz, r: .3 }); } } else for (let i = -4; i <= 4; i++) if (Math.abs(i) > 0) objects.push({ kind: 'lamp', x: i * w * .1, z: lz, r: .3 });
  for (const sx of [-1, 1]) objects.push({ kind: 'cone', x: sx * w * .49, z: -d * .3, r: .4 });
  return { w, d, big, circles, objects, lane: big ? { x: 0, w: 12 } : null, fence: { fx: w / 2 + 2, fz: d / 2 + 2, gate: PAD.GATE } };
}
/* metricas de escala/espacio de un pad (usadas por el arnes y por los tests) */
export function padMetrics(w, d, ship = [LEOPARD.cvLen, LEOPARD.cvWid]) {
  const L = padLayout(w, d), [c1, c2] = L.circles, diag = Math.hypot(ship[0], ship[1]);
  let edgeGap = 1e9, objGap = 1e9; for (const c of L.circles) edgeGap = Math.min(edgeGap, w / 2 - Math.abs(c.x) - c.rClear, d / 2 - Math.abs(c.z) - c.rClear);
  for (const o of L.objects) for (const c of L.circles) objGap = Math.min(objGap, Math.hypot(o.x - c.x, o.z - c.z) - o.r - c.r);
  return { w, d, circles: L.circles.length, diam: c1.r * 2, freeDiam: c1.rClear * 2, ringGap: c2 ? Math.hypot(c1.x - c2.x, c1.z - c2.z) - c1.r - c2.r : null, edgeGap, objGap, shipDiag: diag, marginDiag: c1.r - diag / 2, marginAxis: c1.r - ship[0] / 2, fits: c1.r >= diag / 2, layout: L };
}
