/* Rotondas (Pulido 37): deteccion de cruces de 3+ calles y datos para SDF, mascara, trafico y dibujo (sin three).
   CRITERIO: un nodo del grafo se convierte en rotonda si confluyen >= 3 CALLES distintas, donde una "calle" es un par de tramos
   casi colineales (desviacion <= 30 grados de 180) o un tramo suelto sin pareja. Es decir:
     - grado >= 5 con >= 3 calles (p. ej. horizontal + vertical + diagonal = 6 tramos), o
     - grado 4 con >= 3 calles (un par colineal + 2 tramos sueltos) y al menos 3 de ellas de >= 12 m de ancho.
   Un cruce normal de dos calles (cuadricula, grado 4 con dos pares colineales) y los cruces en T NO son rotonda.
   Se descartan: puentes, casco antiguo ('historical'), distrito 'spaceport', cercania a zonas de hitos (zones; las 'hard' con margen extra),
   terreno inclinado o con agua, tramos demasiado cortos para el anillo, y rotondas demasiado juntas entre si.
   PULIDO 43 (criterio B, cruces de dos vias multicarril): ademas, un nodo de 4 ramas formando DOS calles que se cruzan (cada una un par casi colineal)
   con ejes entre 45 y 135 grados, o de 3 ramas en T (calle principal = par colineal + ramal), donde TODAS las calles son 'multicarril', es rotonda.
   'Multicarril' (isMultilane): calle con >= 2 carriles por sentido y (tipo de calle arterial/axis/avenue, o >= 6 carriles, o ancho >= 17 m). Las
   calles locales de 4 carriles de 14-16 m no cuentan (son casi toda la cuadricula), y un ramal residencial de un carril contra una arteria queda con semaforo/ceda.
   Anillo de UN carril (ver README Pulido 43); radio hasta 20 m si hay vias de 20+ m.
   Radio exterior R: 9-16 m (hasta 20 m en cruces multicarril de vias de 20+ m), el menor que permita que las bocas de entrada adyacentes no se solapen. La isla central mide R - anillo. */
const TAU = Math.PI * 2;
export const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
const mod2pi = (a) => ((a % TAU) + TAU) % TAU;
export const ringWidthFor = (R) => Math.max(5.4, Math.min(7.4, R * .46));

/* calle multicarril: >= 2 carriles por sentido (lanes >= 4 en doble sentido) y arteria/eje/avenida, o >= 6 carriles, o ancho >= 17 m */
export const isMultilane = (e) => !e.bridge && e.type !== 'pedestrian' && (e.oneway ? false : (e.lanes >= 6 || (e.lanes >= 4 && (e.kind === 'arterial' || e.kind === 'axis' || e.kind === 'avenue' || e.width >= 17))));

export function detectRoundabouts(graph, T, Dm, zones = [], opts = {}) {
  const why = opts.why;
  const rej = (k) => { if (why) why[k] = (why[k] || 0) + 1; };
  const rep = opts.report; /* lista de cruces multicarril y su resultado: {n, x, z, deg, result} */
  const { nodes, edges } = graph, inc = nodes.map(() => []);
  for (const e of edges) { inc[e.a].push(e); inc[e.b].push(e); }
  const drivable = (e) => e.type !== 'pedestrian' && e.type !== 'military' && e.width >= 6 && !e.bridge;
  const wmax = (n) => inc[n].reduce((a, e) => Math.max(a, e.width), 0);
  const cands = [];
  nodes.forEach((N, n) => {
    const es = inc[n]; if (es.length < 3 || es.some((e) => e.bridge || e.kind === 'castle_ring' || e.kind === 'castle_link')) return; /* Pulido 45: sin rotondas en la perimetral del castillo */
    const arms = es.map((e) => { const o = nodes[e.a === n ? e.b : e.a]; return { e, ang: Math.atan2(o.z - N.z, o.x - N.x), hw: e.width / 2, other: e.a === n ? e.b : e.a, ok: drivable(e) }; }).sort((p, q) => p.ang - q.ang);
    const dr = arms.filter((a) => a.ok); if (dr.length < 3) return;
    /* calles: pares colineales + sueltos (solo tramos transitables) */
    const used = new Set(); let streets = []; const sInfo = [];
    for (let i = 0; i < dr.length; i++) { if (used.has(i)) continue; let bj = -1, bd = .53; for (let j = i + 1; j < dr.length; j++) { if (used.has(j)) continue; const d = Math.abs(Math.abs(angDiff(dr[i].ang, dr[j].ang)) - Math.PI); if (d < bd) { bd = d; bj = j; } } used.add(i); if (bj >= 0) used.add(bj); streets.push(bj >= 0 ? Math.max(dr[i].e.width, dr[bj].e.width) : dr[i].e.width); sInfo.push({ pair: bj >= 0, ang: dr[i].ang, multi: isMultilane(dr[i].e) || (bj >= 0 && isMultilane(dr[bj].e)) }); }
    const nStreets = streets.length, nWide = streets.filter((w) => w >= 12).length;
    /* criterio B: dos calles multicarril que se cruzan (4 ramas) o T de dos calles multicarril (3 ramas) */
    let multiX = false;
    if (nStreets === 2 && sInfo.every((q) => q.multi)) { if (dr.length === 4 && sInfo.every((q) => q.pair)) { const d = Math.abs(angDiff(sInfo[0].ang, sInfo[1].ang)), cr = Math.min(d, Math.PI - d); multiX = cr >= Math.PI / 4 - .01; } else if (dr.length === 3 && sInfo.some((q) => q.pair)) multiX = true; }
    const rej0 = rej, rj = (k) => { if (multiX && rep) rep.push({ n, x: N.x, z: N.z, deg: dr.length, result: k }); return rej0(k); };
    const critA = dr.length >= 4 && nStreets >= 3 && !(dr.length === 4 && nWide < 3);
    if (!critA && !multiX) return rej0(nStreets < 3 ? 'streets' : 'wide4');
    const x = N.x, z = N.z; const di = Dm.at(x, z); if (di < 0) return rj('district'); const ty = Dm.districts[di].type; if (ty === 'historical' || ty === 'spaceport') return rj('district');
    if (T.heightAt(x, z) < 1.7 || T.slopeAt(x, z) > .14) return rj('terrain');
    /* radio: el menor entre 9 y 16 m para el que las bocas adyacentes caben */
    const hwMax = Math.max(...arms.map((a) => a.hw)); let R = 0; const rMax = multiX && hwMax >= 10 ? 20.01 : 16.01;
    for (let r = Math.max(9, hwMax + 2.5); r <= rMax; r += .5) { let ok = true; const rho = r - ringWidthFor(r) / 2, dl = (w) => Math.asin(Math.min(.9, Math.min(2.6, w * .19) / rho));
      for (let i = 0; i < arms.length && ok; i++) { const a = arms[i], b = arms[(i + 1) % arms.length], gap = i < arms.length - 1 ? b.ang - a.ang : arms[0].ang + TAU - a.ang;
        /* bocas: se admite cierto solape de asfalto entre bocas muy anchas (se funden con el anillo), pero los carriles de salida/entrada contiguos deben quedar separados */
        if (2 * r * Math.sin(Math.min(Math.PI, gap) / 2) < .4 * (a.hw + b.hw) + 2 || gap < dl(a.hw * 2) + dl(b.hw * 2) + .12) ok = false; }
      if (ok) { R = r; break; } }
    if (!R) { if (opts.dbg) opts.dbg.push(arms.map((a) => (a.ang * 57.3).toFixed(0) + ':' + a.e.width).join(' ')); return rj('mouths'); }
    for (const a of arms) { const oth = a.other, need = R + 12 + (inc[oth].length >= 3 ? wmax(oth) / 2 : 3); if (a.e.length < need) return rj('short'); }
    for (const q of zones) { if (Math.hypot(q.x - x, q.z - z) < q.r + R + (q.hard ? 40 : 6)) return rj('zone'); }
    /* terreno bajo el anillo: sin agua ni desniveles fuertes */
    let hmin = 1e9, hmax = -1e9, smax = 0; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, px = x + Math.cos(a) * (R + 3), pz = z + Math.sin(a) * (R + 3), h = T.heightAt(px, pz); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h); smax = Math.max(smax, T.slopeAt(px, pz)); const d2 = Dm.at(px, pz); if (d2 >= 0 && Dm.districts[d2].type === 'historical') return rj('district'); }
    if (hmin < 1.4 || hmax - hmin > 1.4 || smax > .22) return rj('ring terrain');
    cands.push({ n, x, z, R, arms, streets: nStreets, deg: dr.length, wide: nWide, multiX, byA: critA, score: nStreets * 10 + dr.length * 2 + nWide + (multiX ? 0 : 0) });
  });
  cands.sort((p, q) => q.score - p.score || p.n - q.n);
  const out = [];
  for (const c of cands) { if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < o.radius + c.R + 18)) { if (c.multiX && !c.byA && rep) rep.push({ n: c.n, x: c.x, z: c.z, deg: c.deg, result: 'spacing' }); continue; }
    if (c.multiX && rep) rep.push({ n: c.n, x: c.x, z: c.z, deg: c.deg, result: 'ok' });
    const ringW = ringWidthFor(c.R), rI = c.R - ringW;
    out.push({ node: c.n, x: c.x, z: c.z, y: nodes[c.n].y, radius: c.R, islandRadius: rI, ringWidth: ringW, laneRadius: rI + ringW / 2, streets: c.streets, degree: c.deg, multi: c.multiX && !c.byA,
      arms: c.arms.map((a) => ({ edge: a.e.id, other: a.other, ang: a.ang, hw: a.hw, drivable: a.ok })), variety: 0 }); }
  /* variedad determinista de la isla central */
  out.sort((p, q) => p.node - q.node);
  out.forEach((r, i) => { const h = Math.abs(Math.sin((r.node * 12.9898 + (opts.seed || 0) * 78.233 + i) * 43758.5453)) % 1; const small = r.islandRadius < 4.6;
    r.variety = small ? (h < .5 ? 'tree' : 'garden') : ['tree', 'fountain', 'monument', 'garden'][Math.floor(h * 4) % 4]; });
  return out;
}

/* Lamparas (props 'lamp') alrededor del anillo, en la acera entre bocas; reutiliza el modelo y la iluminacion nocturna de las farolas */
export function roundaboutLamps(world) {
  const out = [], T = world.terrain, sdf = world.roads._sdf;
  for (const r of world.roundabouts || []) { const arms = r.arms.map((a) => a.ang).sort((p, q) => p - q), n = arms.length, mine = [];
    for (let i = 0; i < n; i++) { const a0 = arms[i], a1 = i === n - 1 ? arms[0] + TAU : arms[i + 1], gap = a1 - a0;
      for (const f of [.5, .3, .7]) { const a = a0 + gap * f; let done = false;
        for (const dr of [1.5, 1.1, 2.0]) { const rr = r.radius + dr, x = r.x + Math.cos(a) * rr, z = r.z + Math.sin(a) * rr;
          if (sdf) { const sd = sdf.at(x, z); if (!(sd > .5 && sd < 2.6)) continue; } if (T.heightAt(x, z) < 1.4 || mine.some((q) => Math.hypot(q.x - x, q.z - z) < 7)) continue;
          const l = { type: 'lamp', x, y: T.heightAt(x, z) + .15, z, rot: Math.atan2(-Math.cos(a), -Math.sin(a)), banner: false, rb: r.node }; mine.push(l); out.push(l); done = true; break; }
        if (done && f === .5) break; } }
    /* respaldo: si las bocas anchas se funden y casi no queda acera en el anillo, farolas en la acera de cada rama junto a la entrada */
    for (const ar of r.arms) { if (mine.length >= 4) break; for (const sg of [1, -1]) { if (mine.length >= 4) break; const o = [Math.cos(ar.ang), Math.sin(ar.ang)], tn = [-o[1], o[0]], s0 = r.radius + 7, l = sg * (ar.hw + .9), x = r.x + o[0] * s0 + tn[0] * l, z = r.z + o[1] * s0 + tn[1] * l;
        if (sdf) { const sd = sdf.at(x, z); if (!(sd > .5 && sd < 2.6)) continue; } if (T.heightAt(x, z) < 1.4 || mine.some((q) => Math.hypot(q.x - x, q.z - z) < 7)) continue;
        const l2 = { type: 'lamp', x, y: T.heightAt(x, z) + .15, z, rot: Math.atan2(-tn[0] * sg, -tn[1] * sg), banner: false, rb: r.node }; mine.push(l2); out.push(l2); } } }
  return out;
}

/* arboles de la isla central (props 'tree': los dibuja la capa de vegetacion existente) */
export function roundaboutTrees(world, kind) {
  const out = [], T = world.terrain;
  for (const r of world.roundabouts || []) { const y = T.heightAt(r.x, r.z) + .25;
    if (r.variety === 'tree') { out.push({ type: 'tree', kind, x: r.x, y, z: r.z, s: Math.min(1.35, .8 + r.islandRadius * .08), rot: r.node * 1.7, rb: r.node });
      if (r.islandRadius > 6.5) for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .6, d = r.islandRadius * .62; out.push({ type: 'tree', kind, x: r.x + Math.cos(a) * d, y: T.heightAt(r.x + Math.cos(a) * d, r.z + Math.sin(a) * d) + .25, z: r.z + Math.sin(a) * d, s: .7, rot: k, rb: r.node }); } }
    else if (r.variety === 'garden' && r.islandRadius > 5.2) { for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + r.node, d = r.islandRadius * .5; out.push({ type: 'tree', kind, x: r.x + Math.cos(a) * d, y: T.heightAt(r.x + Math.cos(a) * d, r.z + Math.sin(a) * d) + .25, z: r.z + Math.sin(a) * d, s: .6, rot: k, rb: r.node }); } } }
  return out;
}
