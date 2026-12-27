/* Parcelas frontales y definiciones de edificio. El plan urbano precede a la geometria.
   - Distrito `commercial`: frentes continuos de calle (retranqueo constante, separacion 0-2,6 m, medianeras compartidas, esquinas ocupadas).
   - `b.frontSides`: lados de la huella que dan a una calle (convencion local: 0 = +z frente, 1 = +x, 2 = -z, 3 = -x; ver frontSides.js). */
import { roadSdf } from './roadSdf.js';
import { IDENTITY_FOOT, IDENTITY_LANDMARK_H, IDENTITY_STONE } from './identityGeo.js';
import { inEsplanade } from './castleRing.js';
import { identityFamilies } from './identityBuildings.js';
export const FOOT = { // familia: [wmin,wmax,dmin,dmax,hmin,hmax,material]
  jp_house: [8, 12, 9, 14, 5, 8, 'wood'], pagoda: [10, 14, 10, 14, 22, 36, 'wood'], temple: [16, 24, 18, 26, 9, 14, 'wood'], jp_apartment: [14, 22, 14, 20, 14, 28, 'concrete'],
  fut_apartment: [22, 34, 22, 34, 32, 110, 'concrete'], corp_tower: [26, 40, 26, 40, 70, 230, 'glass'], glass_tower: [24, 38, 24, 38, 60, 200, 'glass'],
  factory: [40, 70, 32, 50, 12, 22, 'steel'], warehouse: [34, 60, 26, 40, 8, 14, 'steel'], bunker: [20, 36, 20, 32, 6, 10, 'reinforced'], hangar: [40, 64, 36, 52, 18, 30, 'steel'], terminal: [60, 90, 40, 60, 14, 24, 'glass'],
  euro_historic: [10, 16, 12, 18, 12, 22, 'stone'], gothic: [20, 32, 24, 38, 20, 45, 'stone'], alpine_chalet: [10, 14, 10, 14, 7, 11, 'wood'], euro_block: [24, 40, 20, 28, 18, 32, 'stone'],
  neoclassical: [26, 44, 22, 34, 14, 26, 'stone'], palace: [44, 70, 30, 44, 20, 30, 'stone'], georgian_house: [11, 16, 12, 16, 9, 14, 'stone'], modern_residential: [24, 36, 22, 32, 30, 80, 'concrete'],
  university: [34, 56, 28, 40, 16, 26, 'stone'], research_facility: [30, 50, 26, 40, 12, 20, 'reinforced'], cn_courtyard: [16, 26, 16, 26, 6, 10, 'wood'], cn_pagoda: [12, 16, 12, 16, 24, 40, 'wood'], cn_gate: [14, 20, 8, 10, 10, 14, 'wood'],
  cn_tower_block: [24, 36, 24, 36, 50, 140, 'concrete'], cn_admin_mega: [44, 70, 34, 50, 60, 150, 'concrete'], imperial_hall: [30, 46, 26, 38, 18, 30, 'wood'],
  renaissance: [14, 22, 16, 22, 14, 24, 'stone'], arcade_row: [24, 40, 14, 20, 12, 20, 'stone'], med_house: [9, 13, 11, 15, 8, 12, 'stucco'], med_block: [22, 34, 20, 28, 18, 30, 'stucco'],
  renaissance_palace: [44, 70, 30, 44, 22, 32, 'stone'], domed_hall: [30, 44, 30, 44, 25, 38, 'stone'], port_crane_shed: [36, 60, 28, 40, 12, 20, 'steel'], mech_factory: [70, 110, 50, 80, 28, 40, 'steel'],
  shopping_mall: [60, 92, 50, 62, 10.4, 16, 'concrete'], shop_row: [24, 44, 12, 17, 6.2, 11, 'stucco'],
};
/* Pulido 46: huellas estrechas de las manzanas densas de gobierno de Kurita (bloques de ~36 m entre calles) */
const GOV_FOOT = { jp_ministry: [24, 36, 16, 22], corp_tower: [26, 35, 24, 33], jp_apartment: [14, 22, 13, 17] }, GOV_MIN = { jp_ministry: 14, corp_tower: 20, jp_apartment: 12 }, GOV_DMIN = { jp_ministry: 12, corp_tower: 18, jp_apartment: 11 };
Object.assign(FOOT, IDENTITY_FOOT); /* Pulido 39: arquetipos de identidad */
const SIZE = { historical: 1, residential_low: 1, residential_high: 1, commercial: 1, government: 1, industrial: 1, military: 1, cultural: 1, spaceport: 1 };
const MAXRANGE = { wood: 2.6, concrete: 3.2, glass: 3.2, steel: 3.5, reinforced: 3.5, stone: 3, stucco: 2.8 };
const STRUCT = { wood: [400, 30], concrete: [1500, 80], glass: [1000, 50], steel: [1800, 110], reinforced: [3500, 200], stone: [2200, 120], stucco: [1000, 60] };

function sat(a, b) { // OBB overlap (cx,cz,hw,hd,tx,tz)
  const ax = [[a.tx, a.tz], [-a.tz, a.tx]], bx = [[b.tx, b.tz], [-b.tz, b.tx]], dx = b.x - a.x, dz = b.z - a.z;
  for (const ax2 of ax.concat(bx)) { const ra = a.hw * Math.abs(ax2[0] * a.tx + ax2[1] * a.tz) + a.hd * Math.abs(ax2[0] * -a.tz + ax2[1] * a.tx), rb = b.hw * Math.abs(ax2[0] * b.tx + ax2[1] * b.tz) + b.hd * Math.abs(ax2[0] * -b.tz + ax2[1] * b.tx); if (Math.abs(dx * ax2[0] + dz * ax2[1]) > ra + rb) return false; } return true; }

/* Pulido 57: `sz` (opcional) = parametros de tamano de ciudad { hcap (altura maxima de torres), mallCap (centros comerciales garantizados) }; sin `sz` es la ciudad de siempre */
/* Pulido 83: version por pasos (cede el control cada arista / edificio para que la ciudad incrustada no congele el descenso); generateBuildings es la sync de siempre */
export function generateBuildings(...a) { const it = generateBuildingsGen(...a); let r; while (!(r = it.next()).done); return r.value; }
export function* generateBuildingsGen(T, F, Dm, graph, mask, zones, landmarks, core, rng, seed, mob, sz = {}) {
  const YB = ['Levantando edificios', .46];
  const farM = mob ? (x, z) => Math.hypot(x - mob.cx, z - mob.cz) > mob.maxD : null; /* solo perfil movil: ignora lo lejano al nucleo */
  const CS = (landmarks.find((l) => l.castle) || {}).castle || null; /* Pulido 45: explanada del castillo (hasta la acera interior de la perimetral) */
  const out = [], hash = new Map(), K = 48, key = (i, j) => i * 7919 + j;
  const put = (r) => { for (let i = Math.floor((r.x - 60) / K); i <= Math.floor((r.x + 60) / K); i++) for (let j = Math.floor((r.z - 60) / K); j <= Math.floor((r.z + 60) / K); j++) { const k = key(i, j); (hash.get(k) || hash.set(k, []).get(k)).push(r); } };
  const hit = (r) => { for (let i = Math.floor((r.x - 60) / K); i <= Math.floor((r.x + 60) / K); i++) for (let j = Math.floor((r.z - 60) / K); j <= Math.floor((r.z + 60) / K); j++) { const l = hash.get(key(i, j)); if (l) for (const q of l) if (sat(r, q)) return true; } return false; };
  const rect = (x, z, tx, tz, hw, hd, grow = 0) => ({ x, z, tx, tz, hw: hw + grow, hd: hd + grow });
  /* huella libre: muestreo denso (cada ~3 m, incluidos bordes) contra calzada+acera, agua/cota baja, zonas de hitos y distritos agricolas */
  const footOk = (r) => { const nx = Math.max(1, Math.ceil(r.hw * 2 / 3)), nz = Math.max(1, Math.ceil(r.hd * 2 / 3)), RR = Math.hypot(r.hw, r.hd) + 1, zn = zones.filter((q) => Math.hypot(q.x - r.x, q.z - r.z) < q.r + 2 + RR); /* solo zonas que pueden tocar la huella: mismo resultado, menos trabajo */
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const a = (i / nx * 2 - 1) * r.hw, c = (j / nz * 2 - 1) * r.hd, x = r.x + r.tx * a - r.tz * c, z = r.z + r.tz * a + r.tx * c;
      if (mask.at(x, z) || T.heightAt(x, z) < 1.3 || (CS && inEsplanade(CS, x, z, -1)) || zn.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 2)) return false; const di = Dm.at(x, z); if (di >= 0 && Dm.districts[di].type === 'agricultural') return false; }
    /* el limite del distrito agricola se comprueba tambien 1,5 m fuera de la huella, para que el muestreo de 3 m no se salte una esquina del limite */
    for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1], [1, 0], [-1, 0]]) for (let k = 0; k <= 4; k++) { const aa = a * (r.hw + 1.5) * (a ? 1 : (k / 2 - 1)), cc = c * (r.hd + 1.5) * (c ? 1 : (k / 2 - 1)), x = r.x + r.tx * aa - r.tz * cc, z = r.z + r.tz * aa + r.tx * cc, di = Dm.at(x, z); if (di >= 0 && Dm.districts[di].type === 'agricultural') return false; }
    return true; };
  const rcOf = new Map(); /* edificio -> rect (para calcular lados con calle sin contarse a si mismo) */
  const corners = (r) => { const o = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) o.push([r.x + r.tx * r.hw * a - r.tz * r.hd * b, r.z + r.tz * r.hw * a + r.tx * r.hd * b]); return o; };
  /* hitos primero */
  let id = 0; const bid = () => 'building_' + String(++id).padStart(4, '0');
  for (const L of landmarks) { if (farM && farM(L.x, L.z)) continue; const w = L.w || L.radius * 1.2, d = L.d || L.radius * 1.0; let h = { ...IDENTITY_LANDMARK_H, jp_castle: 42, temple: 16, torii: 12, military_academy: 22, mountain_fortress: 38, government_palace: 34, heavy_industrial_complex: 26, mech_factory: 36, jp_palace_compound: 14, jp_plaza: 10, university: 24, research_center: 18, imperial_palace: 40, cn_admin_mega: 110, garden: 4, military_hq: 26, civic_plaza: 5, renaissance_palace: 30, commercial_exchange: 24, historic_monument: 18, landing_pad: 6 }[L.archetype] || 24; if (L.h) h = L.h;
    const rot = L.rot !== undefined ? L.rot : Math.atan2(core.x - L.x, core.z - L.z); const mat = ([...IDENTITY_STONE, 'jp_castle', 'mountain_fortress', 'government_palace', 'renaissance_palace', 'university', 'historic_monument'].includes(L.archetype)) ? 'stone' : 'reinforced';
    const b = { id: bid(), faction: F.id, district: L.district >= 0 ? Dm.districts[L.district].type : 'government', archetype: L.archetype, landmark: true, key: L.key, position: { x: L.x, y: L.y, z: L.z }, rotation: rot, dimensions: { width: w, height: h, depth: d },
      structure: { material: mat, integrity: w * d * h * .12, maxIntegrity: w * d * h * .12, armor: 150 }, tactical: { blocksLineOfSight: L.archetype !== 'garden' && L.archetype !== 'civic_plaza' && L.archetype !== 'landing_pad' && L.archetype !== 'jp_plaza', coverValue: .9, traversable: L.archetype === 'garden' || L.archetype === 'civic_plaza' || L.archetype === 'landing_pad' || L.archetype === 'jp_plaza' }, destructionState: 'intact', foundation: { level: L.y, depth: 0 } }; if (L.ring) { b.ring = L.ring; b.shipClass = L.shipClass; }
    if (L.castle) b.explanade = { rx: L.castle.rx, base: L.castle.base, amp: L.castle.amp, ph: L.castle.ph, ringW: L.castle.ringW, x: L.castle.x, z: L.castle.z };
    out.push(b); put(rect(L.x, L.z, Math.cos(rot), -Math.sin(rot), w / 2, d / 2, 2)); }
  const coreD = (x, z) => Math.hypot(x - core.x, z - core.z);
  /* anillo obligatorio de hangares y almacenes alrededor del espaciopuerto (antes de las parcelas de calle) */
  for (const L of landmarks) { if (L.archetype !== 'landing_pad' || (farM && farM(L.x, L.z))) continue; let placedN = 0; const want = 8, cand = [];
    for (let a = 0; a < 72; a++) for (const rr of [55, 65, 75, 85, 95, 105, 115, 125, 135, 145, 155, 165, 175].map((q) => L.radius + q * (L.ring ? Math.max(.55, L.ring / 55 * .6) : 1))) cand.push([a * Math.PI / 36 + rng.range(-.03, .03), rr + rng.range(-8, 8), rng.next()]);
    cand.sort((p, q) => (p[1] + p[2] * 40) - (q[1] + q[2] * 40)); /* Pulido 53: los mas cercanos al pad primero (con azar); los lejanos solo si el terreno no deja sitio cerca */
    for (const [ang, rr] of cand) { if (placedN >= want) break;
      const fam = placedN % 3 === 2 ? 'warehouse' : (placedN % 2 ? 'hangar' : 'warehouse'), fp = FOOT[fam], w = rng.range(fp[0], fp[1] * .9), d = rng.range(fp[2], fp[3] * .9), cx = L.x + Math.cos(ang) * rr, cz = L.z + Math.sin(ang) * rr, rot = Math.atan2(L.x - cx, L.z - cz), tx = Math.cos(rot), tz = -Math.sin(rot), r = rect(cx, cz, tx, tz, w / 2, d / 2);
      if (Dm.at(cx, cz) < 0 || Dm.districts[Dm.at(cx, cz)].type === 'park') continue; const pts = corners(r);
      if (!footOk(r)) continue;
      const hs = pts.map(([x, z]) => T.heightAt(x, z)), hmax = Math.max(...hs), hmin = Math.min(...hs), mat = fp[6]; if (hmax - hmin > MAXRANGE[mat] * Math.max(1, w / 18)) continue; if (hit(rect(cx, cz, tx, tz, w / 2, d / 2, 1.5))) continue;
      const height = Math.round(fp[4] + (fp[5] - fp[4]) * rng.next() * .6), level = Math.max(hs.reduce((x, y) => x + y, 0) / hs.length, hmax - .5), [im, ar] = STRUCT[mat], vol = w * d * height, D = Dm.districts[Dm.at(cx, cz)];
      out.push({ id: bid(), faction: F.id, district: D.type, districtId: D.id, archetype: fam, position: { x: cx, y: level, z: cz }, rotation: rot, dimensions: { width: +w.toFixed(1), height, depth: +d.toFixed(1) },
        structure: { material: mat, integrity: Math.round(vol * im / 1000), maxIntegrity: Math.round(vol * im / 1000), armor: ar }, tactical: { blocksLineOfSight: true, coverValue: .85, traversable: false },
        destructionState: 'intact', foundation: { level: +level.toFixed(2), depth: +Math.max(0, level - hmin).toFixed(2) }, frontEdge: null, seed: Math.floor(rng.next() * 1e9), padRing: true });
      put(rect(cx, cz, tx, tz, w / 2, d / 2)); placedN++; } }
  /* huellas del distrito comercial: manzanas de ~36-42 m entre calles, asi que las hileras se estrechan y los centros comerciales
   (60-92 x 50-62 en otros usos) se reducen a galerias que si caben sin pisar calzada ni acera */
  const COM_FOOT = { shop_row: [14, 27, 16, 22], shopping_mall: [34, 46, 26, 32], corp_tower: [24, 36, 24, 34], glass_tower: [24, 36, 24, 34], fut_apartment: [22, 32, 22, 32], cn_tower_block: [24, 34, 24, 34], euro_block: [24, 38, 20, 28], neoclassical: [26, 40, 22, 32], arcade_row: [24, 38, 14, 20], baroque_block: [20, 32, 16, 22], corp_complex: [28, 44, 24, 34] }; /* Pulido 41: arquetipos de identidad en frente comercial (huellas estrechas para frentes continuos) */
  const COM_MIN = { shop_row: 12, shopping_mall: 30 }, COM_DMIN = { shop_row: 11, shopping_mall: 22 }; /* anchura minima al estrechar una parcela comercial */
  const COM_SB = 1.8; /* retranqueo constante del distrito comercial: los frentes quedan alineados de una parcela a la siguiente */
  /* centro comercial garantizado: cada distrito comercial reserva (antes de las parcelas corrientes) el mejor solar para un shopping_mall,
     probando tamanos decrecientes porque el trazado de calles puede dejar manzanas mas pequenas que el modelo grande */
  let mallN = 0;
  if (F.families.commercial && F.families.commercial.some((q) => q[0] === 'shopping_mall') && sz.mallCap !== 0) {
    const fp = COM_FOOT.shopping_mall, mat = FOOT.shopping_mall[6], medges = graph.edges.filter((e) => !e.bridge && e.width >= 9 && e.length > 20).sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const D of Dm.districts) { if (D.type !== 'commercial' || !D.cells) continue; if (sz.mallCap !== undefined && mallN >= sz.mallCap) break; let done = false;
      for (const sc of [1, .9, .8, .7]) { if (done) break; let best = null, bd = 1e18;
        for (const e of medges) { const A = graph.nodes[e.a], B = graph.nodes[e.b], len = e.length, ux = (B.x - A.x) / len, uz = (B.z - A.z) / len;
          for (const side of [1, -1]) { const nx = -uz * side, nz = ux * side;
            for (let t = 4; t < len - 4; t += 7) { const px = A.x + ux * (t + 6), pz = A.z + uz * (t + 6); if (Dm.at(px + nx * 14, pz + nz * 14) !== D.id) continue;
              const w = Math.max(COM_MIN.shopping_mall, (fp[0] + fp[1]) / 2 * sc), d = Math.max(COM_DMIN.shopping_mall, (fp[2] + fp[3]) / 2 * sc), off = e.width / 2 + 5 + d / 2, cx = A.x + ux * (t + w / 2) + nx * off, cz = A.z + uz * (t + w / 2) + nz * off, dd = Math.hypot(cx - D.cx, cz - D.cz); if (dd >= bd || Dm.at(cx, cz) !== D.id) continue;
              const r = rect(cx, cz, ux, uz, w / 2, d / 2), pts = corners(r); 
              if (!footOk(r)) continue; /* muestreo denso: calzada/acera, agua, hitos y zona agricola */
              const hs = pts.map(([x, z]) => T.heightAt(x, z)), hmax = Math.max(...hs), hmin = Math.min(...hs); if (hmax - hmin > MAXRANGE[mat] * Math.max(1, w / 18) || hit(rect(cx, cz, ux, uz, w / 2, d / 2, 1.2))) continue;
              bd = dd; best = { e, ux, uz, nx, nz, cx, cz, w, d, hs, hmax, hmin }; } } }
        if (!best) continue; const { e, ux, uz, nx, nz, cx, cz, w, d, hs, hmax, hmin } = best, height = Math.round(FOOT.shopping_mall[4] + (FOOT.shopping_mall[5] - FOOT.shopping_mall[4]) * rng.next() * .6), level = Math.max(hs.reduce((a, b) => a + b, 0) / hs.length, hmax - .5), [im, ar] = STRUCT[mat], vol = w * d * height;
        out.push({ id: bid(), faction: F.id, district: D.type, districtId: D.id, archetype: 'shopping_mall', position: { x: cx, y: level, z: cz }, rotation: Math.atan2(-nx, -nz), dimensions: { width: +w.toFixed(1), height, depth: +d.toFixed(1) },
          structure: { material: mat, integrity: Math.round(vol * im / 1000), maxIntegrity: Math.round(vol * im / 1000), armor: ar }, tactical: { blocksLineOfSight: true, coverValue: .85, traversable: false },
          destructionState: 'intact', foundation: { level: +level.toFixed(2), depth: +Math.max(0, level - hmin).toFixed(2) }, frontEdge: e.id, seed: Math.floor(rng.next() * 1e9) });
        put(rect(cx, cz, ux, uz, w / 2, d / 2)); done = true; mallN++; } } }
  const edges = graph.edges.filter((e) => !e.bridge && e.kind !== 'access' || e.kind === 'access').slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const e of edges) { yield YB; if (e.bridge) continue; if (farM && farM((graph.nodes[e.a].x + graph.nodes[e.b].x) / 2, (graph.nodes[e.a].z + graph.nodes[e.b].z) / 2)) continue; const A = graph.nodes[e.a], B = graph.nodes[e.b], len = e.length, ux = (B.x - A.x) / len, uz = (B.z - A.z) / len;
    for (const side of [1, -1]) { const nx = -uz * side, nz = ux * side; let t = 3; const rowSb = rng.range(1.5, 3.5);
      while (t < len - 3) { const px = A.x + ux * (t + 6), pz = A.z + uz * (t + 6), dId = Dm.at(px + nx * 14, pz + nz * 14); if (dId < 0) { t += 8; continue; } const D = Dm.districts[dId], isCom = D.type === 'commercial', dense = !!(F.identity && F.identity.imperial) && D.type === 'government'; /* Pulido 46: manzanas de gobierno densas (Kurita) */
        if (D.type === 'park' || D.type === 'agricultural' || (e.width < 6 && D.type !== 'historical' && D.type !== 'cultural')) { t += 8; continue; }
        let placed = false, fam = null, fp = null;
        for (let attempt = 0; attempt < 3 && !placed; attempt++) { fam = rng.weighted(identityFamilies(F, D, e, px + nx * 14, pz + nz * 14, core, Dm) || (F.families[D.type].length ? F.families[D.type] : [['warehouse', 1]])); if (fam === 'shopping_mall' && sz.mallCap !== undefined) fam = 'shop_row'; fp = FOOT[fam]; if (!fp) continue; /* Pulido 57: pueblos/medianas sin centros comerciales aleatorios */
        for (let row = 0; row < (isCom ? 1 : 2) && !placed; row++) {
          const cw = isCom ? COM_FOOT[fam] : dense ? GOV_FOOT[fam] : null, w0 = cw ? rng.range(cw[0], cw[1]) : rng.range(fp[0], fp[1]), d0 = cw ? rng.range(cw[2], cw[3]) : rng.range(fp[2], fp[3]), setback = D.type === 'historical' ? 1 : isCom ? COM_SB : dense ? 2 : rowSb; rng.range(0, 1);
          for (const wf of isCom || dense ? [1, .8, .64, .5, .4] : [1]) { /* en el comercial, si no cabe, se prueba una parcela mas estrecha (rellena huecos y esquinas) */
          const w = wf === 1 ? w0 : Math.max(dense ? GOV_MIN[fam] || 12 : COM_MIN[fam] || 18, w0 * wf); if (wf < 1 && w >= w0 - 1) continue;
          for (const df of isCom || dense ? [1, .78] : [1]) { const d = df === 1 ? d0 : Math.max(dense ? GOV_DMIN[fam] || 11 : COM_DMIN[fam] || 12, d0 * df); if (df < 1 && d >= d0 - 1) continue;
          const off = e.width / 2 + 3 + setback + d / 2 + row * (d + 6), cx = A.x + ux * (t + w / 2) + nx * off, cz = A.z + uz * (t + w / 2) + nz * off, r = rect(cx, cz, ux, uz, w / 2, d / 2);
          const pts = corners(r); const ok = Dm.at(cx, cz) >= 0 && Dm.districts[Dm.at(cx, cz)].type !== 'park' && Dm.districts[Dm.at(cx, cz)].type !== 'agricultural' && footOk(r);
          if (!ok) continue; const hs = pts.map(([x, z]) => T.heightAt(x, z)), hmax = Math.max(...hs), hmin = Math.min(...hs), mat = fp[6];
          if (hmax - hmin > MAXRANGE[mat] * Math.max(1, w / 18)) continue; if (hit(rect(cx, cz, ux, uz, w / 2, d / 2, isCom ? .05 : dense ? .8 : 1.2))) continue;
          let dist = coreD(cx, cz), dens = Math.max(.35, 1 - dist / (T.size / 2 - 50)), height = Math.round(fp[4] + (fp[5] - fp[4]) * Math.pow(rng.next(), 1.6) * (fam === 'corp_tower' || fam === 'glass_tower' || fam === 'fut_apartment' || fam === 'cn_tower_block' || fam === 'modern_residential' || fam === 'cn_admin_mega' ? dens : 1));
          if (sz.hcap && height > sz.hcap) height = sz.hcap; /* Pulido 57: altura maxima (pueblo/ciudad mediana: sin rascacielos) */
          const level = Math.max(hs.reduce((a, b) => a + b, 0) / hs.length, hmax - .5), [im, ar] = STRUCT[mat], vol = w * d * height;
          const b = { id: bid(), faction: F.id, district: D.type, districtId: D.id, archetype: fam, position: { x: cx, y: level, z: cz }, rotation: Math.atan2(-nx, -nz), dimensions: { width: +w.toFixed(1), height, depth: +d.toFixed(1) },
            structure: { material: mat, integrity: Math.round(vol * im / 1000), maxIntegrity: Math.round(vol * im / 1000), armor: ar }, tactical: { blocksLineOfSight: height > 4, coverValue: mat === 'wood' ? .5 : mat === 'glass' ? .6 : .85, traversable: false },
            destructionState: 'intact', foundation: { level: +level.toFixed(2), depth: +Math.max(0, level - hmin).toFixed(2) }, frontEdge: e.id, seed: Math.floor(rng.next() * 1e9) };
          out.push(b); const rc = rect(cx, cz, ux, uz, w / 2, d / 2); put(rc); rcOf.set(b, rc); placed = true; t += w + (isCom ? (rng.chance(.45) ? .12 : rng.range(.3, 2.6)) : dense ? rng.range(.3, 1.6) : rng.range(.5, 2.5)); } } } }
        if (!placed) t += isCom ? 1 : dense ? 1.5 : 4; } } }
  frontSidesPass(out, rcOf, hash, K, graph, T);
  return out;
}

/* Lados de la huella que dan a calle: se prueba el centro de cada lado (0,6 m hacia fuera) contra la distancia al borde de calzada
   (< 12 m), que el lado no este tapado por otro edificio (punto a 1,6 m dentro de otra huella) y que, alejandose 8 m, la calle se acerque
   (o ya este a < 6 m): asi un lado lateral junto a un vecino pegado o paralelo a la calle no cuenta. El frente (0) siempre cuenta. */
const LSIDE = [[0, 1], [1, 0], [0, -1], [-1, 0]];
function frontSidesPass(list, rcOf, hash, K, graph, T) {
  const sdf = roadSdf(graph, T.size, 1.5, 20), key = (i, j) => i * 7919 + j;
  const inside = (x, z, self) => { const l = hash.get(key(Math.floor(x / K), Math.floor(z / K))); if (l) for (const q of l) { if (q === self) continue; const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.tx + dz * q.tz) < q.hw && Math.abs(-dx * q.tz + dz * q.tx) < q.hd) return true; } return false; };
  for (const b of list) { if (b.landmark) continue; const c = Math.cos(b.rotation), s = Math.sin(b.rotation), { width: w, depth: d } = b.dimensions, self = rcOf.get(b), fs = [];
    const W = (lx, lz) => [b.position.x + lx * c + lz * s, b.position.z - lx * s + lz * c], dd = [];
    for (let k = 0; k < 4; k++) { const [ox, oz] = LSIDE[k], mx = ox * w / 2, mz = oz * d / 2, [x0, z0] = W(mx + ox * .6, mz + oz * .6), [x1, z1] = W(mx + ox * 8, mz + oz * 8), d0 = sdf.at(x0, z0), d1 = sdf.at(x1, z1);
      if (d0 < 12 && (d1 < d0 - 1.5 || d0 < 6)) { const [xb, zb] = W(mx + ox * 1.6, mz + oz * 1.6); if (!inside(xb, zb, self)) { fs.push(k); dd[k] = d0; } } }
    if (b.frontEdge && !fs.includes(0)) fs.unshift(0);
    /* fuera del distrito comercial (bloques y torres con podio de zonas densas) solo el frente y, como mucho, el lado con calle mas cercano: contiene los triangulos */
    if (b.district !== 'commercial' && fs.length > 2) { const o = fs.filter((k) => k !== 0).sort((p, q) => dd[p] - dd[q])[0]; fs.length = 0; fs.push(0, o); }
    b.frontSides = fs.sort(); } }
