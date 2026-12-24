/* Parcelas frontales y definiciones de edificio. El plan urbano precede a la geometria. */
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
const SIZE = { historical: 1, residential_low: 1, residential_high: 1, commercial: 1, government: 1, industrial: 1, military: 1, cultural: 1, spaceport: 1 };
const MAXRANGE = { wood: 2.6, concrete: 3.2, glass: 3.2, steel: 3.5, reinforced: 3.5, stone: 3, stucco: 2.8 };
const STRUCT = { wood: [400, 30], concrete: [1500, 80], glass: [1000, 50], steel: [1800, 110], reinforced: [3500, 200], stone: [2200, 120], stucco: [1000, 60] };

function sat(a, b) { // OBB overlap (cx,cz,hw,hd,tx,tz)
  const ax = [[a.tx, a.tz], [-a.tz, a.tx]], bx = [[b.tx, b.tz], [-b.tz, b.tx]], dx = b.x - a.x, dz = b.z - a.z;
  for (const ax2 of ax.concat(bx)) { const ra = a.hw * Math.abs(ax2[0] * a.tx + ax2[1] * a.tz) + a.hd * Math.abs(ax2[0] * -a.tz + ax2[1] * a.tx), rb = b.hw * Math.abs(ax2[0] * b.tx + ax2[1] * b.tz) + b.hd * Math.abs(ax2[0] * -b.tz + ax2[1] * b.tx); if (Math.abs(dx * ax2[0] + dz * ax2[1]) > ra + rb) return false; } return true; }

export function generateBuildings(T, F, Dm, graph, mask, zones, landmarks, core, rng, seed) {
  const out = [], hash = new Map(), K = 48, key = (i, j) => i * 7919 + j;
  const put = (r) => { for (let i = Math.floor((r.x - 60) / K); i <= Math.floor((r.x + 60) / K); i++) for (let j = Math.floor((r.z - 60) / K); j <= Math.floor((r.z + 60) / K); j++) { const k = key(i, j); (hash.get(k) || hash.set(k, []).get(k)).push(r); } };
  const hit = (r) => { for (let i = Math.floor((r.x - 60) / K); i <= Math.floor((r.x + 60) / K); i++) for (let j = Math.floor((r.z - 60) / K); j <= Math.floor((r.z + 60) / K); j++) { const l = hash.get(key(i, j)); if (l) for (const q of l) if (sat(r, q)) return true; } return false; };
  const rect = (x, z, tx, tz, hw, hd, grow = 0) => ({ x, z, tx, tz, hw: hw + grow, hd: hd + grow });
  const corners = (r) => { const o = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) o.push([r.x + r.tx * r.hw * a - r.tz * r.hd * b, r.z + r.tz * r.hw * a + r.tx * r.hd * b]); return o; };
  /* hitos primero */
  let id = 0; const bid = () => 'building_' + String(++id).padStart(4, '0');
  for (const L of landmarks) { const w = L.radius * 1.2, d = L.radius * 1.0, h = { jp_castle: 42, temple: 16, torii: 12, military_academy: 22, mountain_fortress: 38, government_palace: 34, heavy_industrial_complex: 26, mech_factory: 36, university: 24, research_center: 18, imperial_palace: 40, cn_admin_mega: 110, garden: 4, military_hq: 26, civic_plaza: 5, renaissance_palace: 30, commercial_exchange: 24, historic_monument: 18, landing_pad: 6 }[L.archetype] || 24;
    const rot = Math.atan2(core.x - L.x, core.z - L.z) ; const mat = (['jp_castle', 'mountain_fortress', 'government_palace', 'renaissance_palace', 'university', 'historic_monument'].includes(L.archetype)) ? 'stone' : 'reinforced';
    const b = { id: bid(), faction: F.id, district: L.district >= 0 ? Dm.districts[L.district].type : 'government', archetype: L.archetype, landmark: true, key: L.key, position: { x: L.x, y: L.y, z: L.z }, rotation: rot, dimensions: { width: w, height: h, depth: d },
      structure: { material: mat, integrity: w * d * h * .12, maxIntegrity: w * d * h * .12, armor: 150 }, tactical: { blocksLineOfSight: L.archetype !== 'garden' && L.archetype !== 'civic_plaza' && L.archetype !== 'landing_pad', coverValue: .9, traversable: L.archetype === 'garden' || L.archetype === 'civic_plaza' || L.archetype === 'landing_pad' }, destructionState: 'intact', foundation: { level: L.y, depth: 0 } };
    out.push(b); put(rect(L.x, L.z, Math.cos(rot), -Math.sin(rot), w / 2, d / 2, 2)); }
  const coreD = (x, z) => Math.hypot(x - core.x, z - core.z);
  /* anillo obligatorio de hangares y almacenes alrededor del espaciopuerto (antes de las parcelas de calle) */
  for (const L of landmarks) { if (L.archetype !== 'landing_pad') continue; let placedN = 0; const want = 8, cand = [];
    for (let a = 0; a < 36; a++) for (const rr of [185, 205, 225, 245]) cand.push([a * Math.PI / 18 + rng.range(-.06, .06), rr + rng.range(-8, 8), rng.next()]);
    cand.sort((p, q) => p[2] - q[2]);
    for (const [ang, rr] of cand) { if (placedN >= want) break;
      const fam = placedN % 3 === 2 ? 'warehouse' : (placedN % 2 ? 'hangar' : 'warehouse'), fp = FOOT[fam], w = rng.range(fp[0], fp[1] * .9), d = rng.range(fp[2], fp[3] * .9), cx = L.x + Math.cos(ang) * rr, cz = L.z + Math.sin(ang) * rr, rot = Math.atan2(L.x - cx, L.z - cz), tx = Math.cos(rot), tz = -Math.sin(rot), r = rect(cx, cz, tx, tz, w / 2, d / 2);
      if (Dm.at(cx, cz) < 0 || Dm.districts[Dm.at(cx, cz)].type === 'park') continue; const pts = corners(r); let ok = true;
      for (const [x, z] of pts) { if (mask.at(x, z) || T.heightAt(x, z) < 1.3 || zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 2)) { ok = false; break; } } if (!ok) continue;
      const hs = pts.map(([x, z]) => T.heightAt(x, z)), hmax = Math.max(...hs), hmin = Math.min(...hs), mat = fp[6]; if (hmax - hmin > MAXRANGE[mat] * Math.max(1, w / 18)) continue; if (hit(rect(cx, cz, tx, tz, w / 2, d / 2, 1.5))) continue;
      const height = Math.round(fp[4] + (fp[5] - fp[4]) * rng.next() * .6), level = Math.max(hs.reduce((x, y) => x + y, 0) / hs.length, hmax - .5), [im, ar] = STRUCT[mat], vol = w * d * height, D = Dm.districts[Dm.at(cx, cz)];
      out.push({ id: bid(), faction: F.id, district: D.type, districtId: D.id, archetype: fam, position: { x: cx, y: level, z: cz }, rotation: rot, dimensions: { width: +w.toFixed(1), height, depth: +d.toFixed(1) },
        structure: { material: mat, integrity: Math.round(vol * im / 1000), maxIntegrity: Math.round(vol * im / 1000), armor: ar }, tactical: { blocksLineOfSight: true, coverValue: .85, traversable: false },
        destructionState: 'intact', foundation: { level: +level.toFixed(2), depth: +Math.max(0, level - hmin).toFixed(2) }, frontEdge: null, seed: Math.floor(rng.next() * 1e9), padRing: true });
      put(rect(cx, cz, tx, tz, w / 2, d / 2)); placedN++; } }
  /* centro comercial garantizado: cada distrito comercial reserva (antes de las parcelas corrientes) el mejor solar para un shopping_mall,
     probando tamanos decrecientes porque el trazado de calles puede dejar manzanas mas pequenas que el modelo grande */
  if (F.families.commercial && F.families.commercial.some((q) => q[0] === 'shopping_mall')) {
    const fp = FOOT.shopping_mall, mat = fp[6], medges = graph.edges.filter((e) => !e.bridge && e.width >= 9 && e.length > 20).sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const D of Dm.districts) { if (D.type !== 'commercial' || !D.cells) continue; let done = false;
      for (const sc of [1, .85, .72, .6]) { if (done) break; let best = null, bd = 1e18;
        for (const e of medges) { const A = graph.nodes[e.a], B = graph.nodes[e.b], len = e.length, ux = (B.x - A.x) / len, uz = (B.z - A.z) / len;
          for (const side of [1, -1]) { const nx = -uz * side, nz = ux * side;
            for (let t = 4; t < len - 4; t += 7) { const px = A.x + ux * (t + 6), pz = A.z + uz * (t + 6); if (Dm.at(px + nx * 14, pz + nz * 14) !== D.id) continue;
              const w = (fp[0] + fp[1]) / 2 * sc, d = (fp[2] + fp[3]) / 2 * sc, off = e.width / 2 + 5 + d / 2, cx = A.x + ux * (t + w / 2) + nx * off, cz = A.z + uz * (t + w / 2) + nz * off, dd = Math.hypot(cx - D.cx, cz - D.cz); if (dd >= bd || Dm.at(cx, cz) !== D.id) continue;
              const r = rect(cx, cz, ux, uz, w / 2, d / 2), pts = corners(r); let ok = true;
              for (const [x, z] of pts) { if (mask.at(x, z) || T.heightAt(x, z) < 1.3 || zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 2)) { ok = false; break; } } if (!ok) continue;
              const hs = pts.map(([x, z]) => T.heightAt(x, z)), hmax = Math.max(...hs), hmin = Math.min(...hs); if (hmax - hmin > MAXRANGE[mat] * Math.max(1, w / 18) || hit(rect(cx, cz, ux, uz, w / 2, d / 2, 1.2))) continue;
              bd = dd; best = { e, ux, uz, nx, nz, cx, cz, w, d, hs, hmax, hmin }; } } }
        if (!best) continue; const { e, ux, uz, nx, nz, cx, cz, w, d, hs, hmax, hmin } = best, height = Math.round(fp[4] + (fp[5] - fp[4]) * rng.next() * .6), level = Math.max(hs.reduce((a, b) => a + b, 0) / hs.length, hmax - .5), [im, ar] = STRUCT[mat], vol = w * d * height;
        out.push({ id: bid(), faction: F.id, district: D.type, districtId: D.id, archetype: 'shopping_mall', position: { x: cx, y: level, z: cz }, rotation: Math.atan2(-nx, -nz), dimensions: { width: +w.toFixed(1), height, depth: +d.toFixed(1) },
          structure: { material: mat, integrity: Math.round(vol * im / 1000), maxIntegrity: Math.round(vol * im / 1000), armor: ar }, tactical: { blocksLineOfSight: true, coverValue: .85, traversable: false },
          destructionState: 'intact', foundation: { level: +level.toFixed(2), depth: +Math.max(0, level - hmin).toFixed(2) }, frontEdge: e.id, seed: Math.floor(rng.next() * 1e9) });
        put(rect(cx, cz, ux, uz, w / 2, d / 2)); done = true; } } }
  const edges = graph.edges.filter((e) => !e.bridge && e.kind !== 'access' || e.kind === 'access').slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const e of edges) { if (e.bridge) continue; const A = graph.nodes[e.a], B = graph.nodes[e.b], len = e.length, ux = (B.x - A.x) / len, uz = (B.z - A.z) / len;
    for (const side of [1, -1]) { const nx = -uz * side, nz = ux * side; let t = 3; const rowSb = rng.range(1.5, 3.5);
      while (t < len - 3) { const px = A.x + ux * (t + 6), pz = A.z + uz * (t + 6), dId = Dm.at(px + nx * 14, pz + nz * 14); if (dId < 0) { t += 8; continue; } const D = Dm.districts[dId];
        if (D.type === 'park' || D.type === 'agricultural' || (e.width < 6 && D.type !== 'historical' && D.type !== 'cultural')) { t += 8; continue; }
        let placed = false, fam = null, fp = null;
        for (let attempt = 0; attempt < 3 && !placed; attempt++) { fam = rng.weighted(F.families[D.type].length ? F.families[D.type] : [['warehouse', 1]]);
          fp = FOOT[fam]; if (!fp) continue;
        for (let row = 0; row < 2 && !placed; row++) {
          const w = rng.range(fp[0], fp[1]), d = rng.range(fp[2], fp[3]), setback = D.type === 'historical' ? 1 : rowSb; rng.range(0, 1);
          const off = e.width / 2 + 3 + setback + d / 2 + row * (d + 6), cx = A.x + ux * (t + w / 2) + nx * off, cz = A.z + uz * (t + w / 2) + nz * off, r = rect(cx, cz, ux, uz, w / 2, d / 2);
          const pts = corners(r); let ok = Dm.at(cx, cz) >= 0 && Dm.districts[Dm.at(cx, cz)].type !== 'park' && Dm.districts[Dm.at(cx, cz)].type !== 'agricultural';
          if (ok) for (const [x, z] of pts) { if (mask.at(x, z) || T.heightAt(x, z) < 1.3 || zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 2)) { ok = false; break; } }
          if (!ok) continue; const hs = pts.map(([x, z]) => T.heightAt(x, z)), hmax = Math.max(...hs), hmin = Math.min(...hs), mat = fp[6];
          if (hmax - hmin > MAXRANGE[mat] * Math.max(1, w / 18)) continue; if (hit(rect(cx, cz, ux, uz, w / 2, d / 2, 1.2))) continue;
          const dist = coreD(cx, cz), dens = Math.max(.35, 1 - dist / 850), height = Math.round(fp[4] + (fp[5] - fp[4]) * Math.pow(rng.next(), 1.6) * (fam === 'corp_tower' || fam === 'glass_tower' || fam === 'fut_apartment' || fam === 'cn_tower_block' || fam === 'modern_residential' || fam === 'cn_admin_mega' ? dens : 1));
          const level = Math.max(hs.reduce((a, b) => a + b, 0) / hs.length, hmax - .5), [im, ar] = STRUCT[mat], vol = w * d * height;
          const b = { id: bid(), faction: F.id, district: D.type, districtId: D.id, archetype: fam, position: { x: cx, y: level, z: cz }, rotation: Math.atan2(-nx, -nz), dimensions: { width: +w.toFixed(1), height, depth: +d.toFixed(1) },
            structure: { material: mat, integrity: Math.round(vol * im / 1000), maxIntegrity: Math.round(vol * im / 1000), armor: ar }, tactical: { blocksLineOfSight: height > 4, coverValue: mat === 'wood' ? .5 : mat === 'glass' ? .6 : .85, traversable: false },
            destructionState: 'intact', foundation: { level: +level.toFixed(2), depth: +Math.max(0, level - hmin).toFixed(2) }, frontEdge: e.id, seed: Math.floor(rng.next() * 1e9) };
          out.push(b); put(rect(cx, cz, ux, uz, w / 2, d / 2)); placed = true; t += w + rng.range(.5, 2.5); } }
        if (!placed) t += 4; } } }
  return out;
}
