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

export function padLayout(w, d, ring = PAD.RING) {
  const R = ring, ext = R + PAD.EDGE, circles = [], objects = [], LANE = ring > PAD.RING ? Math.max(PAD.LANE, ring * .2) : PAD.LANE; /* ring = radio del anillo segun la clase de nave del tamano de ciudad (Pulido 69) */
  const canTwo = w >= 4 * ext + LANE + 2 * PAD.ED && d >= 2 * (ext + PAD.SAFE + 10);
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
  return { w, d, big, circles, objects, lane: big ? { x: 0, w: ring > PAD.RING ? Math.max(12, ring * .22) : 12 } : null, ring, fence: { fx: w / 2 + 2, fz: d / 2 + 2, gate: PAD.GATE } };
}
/* metricas de escala/espacio de un pad (usadas por el arnes y por los tests) */
export function padMetrics(w, d, ship = [LEOPARD.cvLen, LEOPARD.cvWid], ring = PAD.RING) {
  const L = padLayout(w, d, ring), [c1, c2] = L.circles, diag = Math.hypot(ship[0], ship[1]);
  let edgeGap = 1e9, objGap = 1e9; for (const c of L.circles) edgeGap = Math.min(edgeGap, w / 2 - Math.abs(c.x) - c.rClear, d / 2 - Math.abs(c.z) - c.rClear);
  for (const o of L.objects) for (const c of L.circles) objGap = Math.min(objGap, Math.hypot(o.x - c.x, o.z - c.z) - o.r - c.r);
  return { w, d, circles: L.circles.length, diam: c1.r * 2, freeDiam: c1.rClear * 2, ringGap: c2 ? Math.hypot(c1.x - c2.x, c1.z - c2.z) - c1.r - c2.r : null, edgeGap, objGap, shipDiag: diag, marginDiag: c1.r - diag / 2, marginAxis: c1.r - ship[0] / 2, fits: c1.r >= diag / 2, layout: L };
}

/* Pulido 69 · clase de nave de descenso por tamano de ciudad. ring = radio del anillo (m); el casco es la Leopard CV escalada por ring/55
   (la diagonal siempre cabe con >= 10 m por lado). large = Leopard (la ciudad de siempre, bit a bit); metropolis = clase Behemoth (supuesto de escala
   documentado en el README: ~2,7 x la huella de una Leopard); small/medium = naves ligeras proporcionales al tamano de la ciudad. */
export const PAD_CLASS = {
  small: { ring: 30, ship: 'Ligera', w: 170, d: 120, radius: 100 },
  medium: { ring: 42, ship: 'Media', w: 220, d: 140, radius: 135 },
  large: { ring: 55, ship: 'Leopard', w: 280, d: 180, radius: 180 },
  metropolis: { ring: 150, ship: 'Behemoth', w: 680, d: 380, radius: 400 },
};
export const shipScale = (ring) => ring / PAD.RING;
