/* Pulido 39 · Identidad urbana: familias de edificio segun zona/calle y post-pase de elementos emblematicos
   (pailou y puerta de ciudad Liao, soportales de la plaza mayor Marik, muros de contencion y torii Kurita, chimeneas y vias Steiner, megaciudad Kurita)
   Todo determinista (sin rng propio salvo el stream que se pasa) y sin PRNG global. */

const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

/* ---- Marik: sub-zonas de barrio con estilo dominante distinto y transiciones ---- */
export const MARIK_STYLES = ['renaissance', 'mediterranean', 'central', 'modern'];
const STYLE_FAM = {
  renaissance: { historical: [['renaissance', 6], ['arcade_row', 3], ['med_house', 1]], residential_low: [['renaissance', 6], ['arcade_row', 2], ['med_house', 2]], residential_high: [['med_block', 4], ['renaissance', 3]], cultural: [['domed_hall', 3], ['renaissance', 4]], commercial: [['arcade_row', 4], ['renaissance', 2]] },
  mediterranean: { historical: [['med_house', 5], ['terrace_house', 4]], residential_low: [['terrace_house', 6], ['med_house', 5]], residential_high: [['med_block', 4], ['terrace_house', 3]], cultural: [['med_house', 3], ['domed_hall', 2]], commercial: [['terrace_house', 3], ['med_block', 2]] },
  central: { historical: [['baroque_block', 4], ['euro_historic', 5]], residential_low: [['euro_historic', 7], ['baroque_block', 2], ['alpine_chalet', 1]], residential_high: [['euro_block', 5], ['baroque_block', 3]], cultural: [['baroque_block', 3], ['euro_historic', 3]], commercial: [['baroque_block', 3], ['euro_block', 3]] },
  modern: { historical: [['modern_residential', 3], ['glass_tower', 2], ['fut_apartment', 2]], residential_low: [['modern_residential', 4], ['fut_apartment', 2]], residential_high: [['fut_apartment', 4], ['glass_tower', 3], ['modern_residential', 3]], cultural: [['glass_tower', 2], ['modern_residential', 2]], commercial: [['glass_tower', 5], ['fut_apartment', 2]] },
};
const zoneCache = new Map();
export function marikSubzones(core, n = 8, k = 1) {
  const key = core.x + ',' + core.z + ',' + n + ',' + k; let z = zoneCache.get(key); if (z) return z;
  z = []; const off = Math.floor(hash(core.x, core.z) * 4);
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + hash(i, core.x) * .6, r = (120 + hash(i + 3, core.z) * 600) * k; z.push({ x: core.x + Math.cos(a) * r, z: core.z + Math.sin(a) * r, style: MARIK_STYLES[(i + off) % 4], id: i }); }
  z.push({ x: core.x, z: core.z, style: MARIK_STYLES[off % 4], id: n }); /* el nucleo tambien es una sub-zona */
  if (zoneCache.size > 40) zoneCache.clear(); zoneCache.set(key, z); return z;
}
/* estilo en (x,z) y estilo vecino con peso de transicion: a menos de 45 m de la frontera se mezclan ambos */
export function marikStyleAt(core, x, z, k = 1) {
  const Z = marikSubzones(core, 8, k); let b = null, bd = 1e18, s = null, sd = 1e18;
  for (const q of Z) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { s = b; sd = bd; bd = d; b = q; } else if (d < sd) { sd = d; s = q; } }
  const gap = (sd - bd) / 2; /* distancia aproximada a la frontera */
  if (s && s.style !== b.style && gap < 45 && hash(Math.floor(x / 14), Math.floor(z / 14)) < .5 - gap / 90) return { style: s.style, mixed: true, zone: s.id };
  return { style: b.style, mixed: false, zone: b.id };
}

/* ---- Kurita: centro de la megaciudad (distrito comercial / residencial alto mas cercano al nucleo) ---- */
const megaCache = new WeakMap(); /* Pulido 41: por objeto Dm (antes clave districts.length+core: colisionaba entre semillas y devolvia el centro de otro mundo) */
export function kuritaMegaCenter(Dm, core) {
  if (megaCache.has(Dm)) return megaCache.get(Dm);
  let best = null, bd = 1e18; for (const D of Dm.districts) { if ((D.type !== 'commercial' && D.type !== 'residential_high') || !D.cells) continue; const d = Math.hypot(D.cx - core.x, D.cz - core.z) + (D.type === 'commercial' ? 0 : 80); if (d < bd) { bd = d; best = { x: D.cx, z: D.cz }; } }
  megaCache.set(Dm, best); return best;
}
export const KURITA_GOV = [['jp_ministry', 3], ['corp_tower', 6], ['jp_apartment', 2]];
export const MEGA_R = 190, MEGA_FAM = [['fut_apartment', 5], ['corp_tower', 5], ['jp_apartment', 1]];

/* familias de parcela por zona/calle; null = usar F.families[D.type] */
export function identityFamilies(F, D, e, x, z, core, Dm) {
  const I = F.identity; if (!I && F.id !== 'liao') return null;
  if (F.id === 'liao' && e && (e.kind === 'avenue' || e.kind === 'axis') && D.type !== 'park') return [['cn_courtyard', 8], ['imperial_hall', 1.2]]; /* cuadras cerradas de patios junto al eje */
  if (F.id === 'steiner' && e && e.kind === 'axis') return [['factory', 5], ['warehouse', 3], ['mech_factory', 1.5], ['corp_complex', 2]];
  if (F.id === 'marik' && I.subzones && STYLE_FAM.renaissance[D.type]) { const st = marikStyleAt(core, x, z, I.subzoneK || 1), base = STYLE_FAM[st.style][D.type]; if (D.type === 'commercial') return [...F.families.commercial, ...base.map(([k, v]) => [k, v * 1.2])]; return base; }
  if (F.id === 'kurita' && I.imperial && D.type === 'government') return KURITA_GOV; /* Pulido 46: ministerios con tejado japones, torres y bloques administrativos de huella estrecha */
  if (F.id === 'kurita' && I.megaCity && (D.type === 'commercial' || D.type === 'residential_high' || D.type === 'government')) { const c = kuritaMegaCenter(Dm, core); if (c && Math.hypot(c.x - x, c.z - z) < MEGA_R) return D.type === 'commercial' ? [...MEGA_FAM, ['shopping_mall', 2], ['shop_row', 6]] : MEGA_FAM; }
  return null;
}

/* ---- post-pase ---- */
const OBB = (b) => { const c = Math.cos(b.rotation), s = Math.sin(b.rotation); return { x: b.position.x, z: b.position.z, tx: c, tz: -s, hw: b.dimensions.width / 2, hd: b.dimensions.depth / 2 }; };
function sat(a, b) { const ax = [[a.tx, a.tz], [-a.tz, a.tx]], bx = [[b.tx, b.tz], [-b.tz, b.tx]], dx = b.x - a.x, dz = b.z - a.z;
  for (const q of ax.concat(bx)) { const ra = a.hw * Math.abs(q[0] * a.tx + q[1] * a.tz) + a.hd * Math.abs(q[0] * -a.tz + q[1] * a.tx), rb = b.hw * Math.abs(q[0] * b.tx + q[1] * b.tz) + b.hd * Math.abs(q[0] * -b.tz + q[1] * b.tx); if (Math.abs(dx * q[0] + dz * q[1]) > ra + rb) return false; } return true; }
const STRUCT = { wood: [400, 30], concrete: [1500, 80], glass: [1000, 50], steel: [1800, 110], reinforced: [3500, 200], stone: [2200, 120], stucco: [1000, 60] };
const TOWERS = new Set(['fut_apartment', 'corp_tower', 'glass_tower', 'jp_apartment']);

export function identityPass(ctx) {
  const { T, F, Dm, graph, mask, buildings, core, ident, landmarks } = ctx, zones = ctx.zones || [], I = F.identity || {}, out = [], stats = { pailou: 0, gate: 0, arcades: 0, terraceWalls: 0, torii: 0, smokestacks: 0, rails: 0, megaTowers: 0 };
  const rects = buildings.map((b) => ({ r: OBB(b), b })); let nid = 0;
  const hitAny = (r, grow = 0) => { const q = { ...r, hw: r.hw + grow, hd: r.hd + grow }; for (const o of rects) { if (Math.abs(o.r.x - q.x) > 90 || Math.abs(o.r.z - q.z) > 90) continue; if (sat(q, o.r)) return true; } return false; };
  const maskFree = (r) => { for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]]) { const x = r.x + r.tx * r.hw * a - r.tz * r.hd * c, z = r.z + r.tz * r.hw * a + r.tx * r.hd * c; if (mask.at(x, z) || T.heightAt(x, z) < 1.4) return false; } return true; };
  /* Pulido 41: ninguna esquina de la huella dentro de una zona reservada (hitos, espaciopuerto, rotondas); antes los soportales invadian la zona del parlamento */
  const zoneHit = (r) => { for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]]) { const x = r.x + r.tx * r.hw * a - r.tz * r.hd * c, z = r.z + r.tz * r.hw * a + r.tx * r.hd * c; for (const q of zones) if (Math.hypot(q.x - x, q.z - z) < q.r) return true; } return false; };
  const distType = (x, z) => { const i = Dm.at(x, z); return i >= 0 ? Dm.districts[i].type : 'infrastructure'; };
  const mkB = (arch, x, z, rot, w, d, h, mat, extra = {}) => { const y = Math.max(T.heightAt(x, z), 0), [im, ar] = STRUCT[mat] || STRUCT.stone, vol = w * d * h;
    const b = { id: 'building_i' + String(++nid).padStart(3, '0'), faction: F.id, district: extra.district || distType(x, z), archetype: arch, position: { x, y, z }, rotation: rot, dimensions: { width: +w.toFixed(1), height: +h.toFixed(1), depth: +d.toFixed(1) },
      structure: { material: mat, integrity: Math.round(vol * im / 1000) + 200, maxIntegrity: Math.round(vol * im / 1000) + 200, armor: ar }, tactical: { blocksLineOfSight: extra.los !== false, coverValue: .7, traversable: !!extra.trav }, destructionState: 'intact', foundation: { level: +y.toFixed(2), depth: 0 }, ...extra.fields };
    out.push(b); rects.push({ r: OBB(b), b }); return b; };
  /* Liao: pailou y puerta de la ciudad sobre la avenida ceremonial */
  if (ident && ident.avenue && ident.axis) { const ax = ident.axis, rot = Math.atan2(ax.dx, ax.dz), W = ident.avenue.width;
    const place = (arch, p, w, d, h, mat, st) => { /* se desplaza a lo largo del eje hasta encontrar hueco libre de edificios */
      for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4]) { const x = p.x + ax.dx * k * 5, z = p.z + ax.dz * k * 5, r = { x, z, tx: Math.cos(rot), tz: -Math.sin(rot), hw: w / 2, hd: d / 2 }; if (hitAny(r, .3)) continue; mkB(arch, x, z, rot, w, d, h, mat, { district: 'infrastructure', los: arch === 'city_gate', trav: true, fields: { landmark: true } }); stats[st]++; return; } };
    for (const p of ident.pailou) place('pailou', p, W + 14, 3, 15, 'wood', 'pailou');
    if (ident.gate) place('city_gate', ident.gate, 56, 14, 24, 'stone', 'gate'); }
  /* Kurita (Pulido 46): torii que cruza la avenida imperial hacia el 45 % de su longitud */
  if (ident && ident.imperial && ident.axis) { const av = ident.imperial, ax = ident.axis, t = av.t0 + (av.t1 - av.t0) * .45, x = ax.ox + ax.dx * t, z = ax.oz + ax.dz * t, rot = Math.atan2(ax.dx, ax.dz);
    for (const k of [0, 1, -1, 2, -2]) { const xx = x + ax.dx * k * 6, zz = z + ax.dz * k * 6, r = { x: xx, z: zz, tx: Math.cos(rot), tz: -Math.sin(rot), hw: (av.width + 8) / 2, hd: 1.5 }; if (hitAny(r, .3)) continue; mkB('torii', xx, zz, rot, av.width + 8, 3, 12, 'wood', { district: 'infrastructure', los: false, trav: true, fields: { landmark: true } }); stats.torii++; break; } }
  /* Marik: soportales alrededor de la plaza mayor (arcade_row de cara a la plaza, a 5 m del borde) */
  if (I.plazaArcades) { const pl = landmarks.find((l) => l.archetype === 'civic_plaza');
    if (pl) { const Rp = Math.hypot(pl.radius * 1.2 / 2, pl.radius / 2) + 4;
      for (const rr of [Rp + 12, Rp + 18, Rp + 26, Rp + 34, Rp + 44, Rp + 56, Rp + 70]) for (let k = 0; k < 48 && stats.arcades < 8; k++) { const a = (k * 7.5 + (rr % 7)) * Math.PI / 180, x = pl.x + Math.cos(a) * rr, z = pl.z + Math.sin(a) * rr, rot = Math.atan2(pl.x - x, pl.z - z), w = rr > Rp + 40 ? 18 : 22, d = 12, r = { x, z, tx: Math.cos(rot), tz: -Math.sin(rot), hw: w / 2, hd: d / 2 };
        if (!maskFree(r) || hitAny(r, 1.5) || zoneHit(r)) continue; const dm = Dm.at(x, z); if (dm < 0 || Dm.districts[dm].type === 'park' || Dm.districts[dm].type === 'agricultural') continue;
        const h = 12 + Math.floor(hash(x, z) * 5), b = mkB('arcade_row', x, z, rot, w, d, h, 'stone', { fields: { frontEdge: null, seed: Math.floor(hash(x + 1, z) * 1e9), frontSides: [0], plazaArcade: true } }); b.districtId = dm; stats.arcades++; } } }
  /* Kurita: muros de contencion con escalera junto a calles con desnivel lateral, torii en accesos a recintos y megaciudad alta */
  if (I.terraces) { let n = 0; const edges = graph.edges.filter((e) => !e.bridge && e.width >= 8 && e.type !== 'pedestrian' && e.length > 30).sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const e of edges) { const A = graph.nodes[e.a], B = graph.nodes[e.b], L = e.length, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L; let last = -99;
      for (let t = 16; t < L - 16 && n < 36; t += 6) { if (t - last < 14) continue; const cx = A.x + ux * t, cz = A.z + uz * t;
        for (const sd of [1, -1]) { const nx = -uz * sd, nz = ux * sd, o = e.width / 2 + 3.6, px = cx + nx * o, pz = cz + nz * o, hr = T.heightAt(cx, cz), hp = T.heightAt(px + nx * 2.2, pz + nz * 2.2), diff = hp - hr;
          if (diff < 1.3 || diff > 6) continue; const wl = 12, r = { x: px, z: pz, tx: ux, tz: uz, hw: wl / 2, hd: .6 }; if (!maskFree(r) || hitAny(r, .3)) continue;
          const hh = Math.min(3.6, diff + .6), rot = Math.atan2(-nx, -nz), y0 = T.heightAt(px - nx * .4, pz - nz * .4), b = mkB('terrace_wall', px, pz, rot, wl, 1.0, hh, 'stone', { district: distType(px, pz), los: false, fields: { landmark: true } }); b.position.y = y0; b.foundation.level = +y0.toFixed(2); n++; stats.terraceWalls++; last = t; break; } } } }
  if (I.torii) { const spots = landmarks.filter((l) => ['shrine_compound', 'temple', 'jp_castle'].includes(l.archetype)), have = buildings.filter((b) => b.archetype === 'torii').map((b) => b.position);
    for (const l of spots) { let best = null, bd = 1e18; for (const e of graph.edges) { if (e.bridge || e.width < 8) continue; const A = graph.nodes[e.a], B = graph.nodes[e.b], L = e.length;
        for (let t = 0; t <= L; t += 6) { const x = A.x + (B.x - A.x) * t / L, z = A.z + (B.z - A.z) * t / L, d = Math.hypot(x - l.x, z - l.z), sc = Math.abs(d - (l.radius + 14)); if (d > l.radius + 6 && d < l.radius + 34 && sc < bd) { bd = sc; best = { x, z, e, A, B }; } } }
      if (!best || have.some((p) => Math.hypot(p.x - best.x, p.z - best.z) < 40)) continue; mkB('torii', best.x, best.z, Math.atan2(best.B.x - best.A.x, best.B.z - best.A.z), best.e.width + 8, 3, 11, 'wood', { district: 'infrastructure', los: false, trav: true, fields: { landmark: true } }); have.push({ x: best.x, z: best.z }); stats.torii++; } }
  if (I.megaCity) { const c = kuritaMegaCenter(Dm, core); if (c) for (const b of buildings) { if (!TOWERS.has(b.archetype) || b.landmark || Math.hypot(b.position.x - c.x, b.position.z - c.z) > MEGA_R) continue;
      const k = 1 + .3 * (1 - Math.hypot(b.position.x - c.x, b.position.z - c.z) / MEGA_R); if (b.archetype === 'jp_apartment') continue; const nh = Math.round(b.dimensions.height * k); b.structure.integrity = Math.round(b.structure.integrity * nh / b.dimensions.height); b.structure.maxIntegrity = b.structure.integrity; b.dimensions.height = nh; stats.megaTowers++; } }
  /* Steiner: chimeneas junto a fabricas y vias de ferrocarril junto a los ejes industriales */
  if (I.smokestacks) { const heavy = landmarks.find((l) => l.archetype === 'heavy_industrial_complex'), fs = buildings.filter((b) => ['factory', 'mech_factory', 'heavy_industrial_complex'].includes(b.archetype)).sort((p, q) => (heavy ? Math.hypot(p.position.x - heavy.x, p.position.z - heavy.z) - Math.hypot(q.position.x - heavy.x, q.position.z - heavy.z) : 0) || (p.id < q.id ? -1 : 1));
    for (const f of fs) { if (stats.smokestacks >= I.smokestacks) break; const c = Math.cos(f.rotation), s = Math.sin(f.rotation), W2 = f.dimensions.width, D2 = f.dimensions.depth;
      for (const [lx, lz] of [[W2 * .3, -D2 / 2 - 6], [-W2 * .3, -D2 / 2 - 6], [W2 / 2 + 6, -D2 * .3], [-W2 / 2 - 6, -D2 * .3]]) { const x = f.position.x + lx * c + lz * s, z = f.position.z - lx * s + lz * c, r = { x, z, tx: 1, tz: 0, hw: 3.6, hd: 3.6 };
        { const dq = Dm.at(x, z); if (dq >= 0 && Dm.districts[dq].type === 'agricultural') continue; } /* Pulido 51: ni una chimenea en el distrito agricola (en el borde industrial/agricola podia caer fuera) */
        if (T.size !== 1800 && (Math.abs(x) > T.size / 2 - 8 || Math.abs(z) > T.size / 2 - 8)) continue; /* Pulido 57: nada fuera del cuadrado en otros tamanos */
        if (!maskFree(r) || hitAny(r, 1.5)) continue; mkB('smokestack', x, z, 0, 7, 7, 38 + Math.floor(hash(x, z) * 20), 'reinforced', { fields: { landmark: false, frontEdge: null, seed: Math.floor(hash(x, z + 3) * 1e9) } }); stats.smokestacks++; break; } }
    for (const e of graph.edges) { if (e.kind !== 'axis' || e.bridge || e.length < 50 || stats.rails >= 8) continue; const A = graph.nodes[e.a], B = graph.nodes[e.b], L = e.length, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L;
      for (const sd of [1, -1]) { const nx = -uz * sd, nz = ux * sd; for (let t = 14; t < L - 40; t += 22) { const len = 30, mx = A.x + ux * (t + len / 2) + nx * (e.width / 2 + 3.4 + 2.6), mz = A.z + uz * (t + len / 2) + nz * (e.width / 2 + 3.4 + 2.6), rot = Math.atan2(-uz, ux), r = { x: mx, z: mz, tx: Math.cos(rot), tz: -Math.sin(rot), hw: len / 2, hd: 2.7 };
          if (!maskFree(r) || hitAny(r, .5)) continue; mkB('rail_siding', mx, mz, rot, len, 5, .6, 'steel', { los: false, trav: true, fields: { landmark: true } }); stats.rails++; break; } } } }
  buildings.push(...out); return stats;
}

/* ---- Liao: arboleda y farolas rojas de la avenida ceremonial (props 'tree' y 'lamp' con red:true) ---- */
export function identityProps(ctx) {
  const { T, graph, mask, buildings, props } = ctx, out = [], cands = graph.edges.filter((e) => !e.bridge && (e.kind === 'avenue' || e.kind === 'imperial') && e.length > 20);
  if (!cands.length) return out; const rects = buildings.filter((b) => !b.landmark || true).map(OBB), free = (x, z) => { for (const r of rects) { if (Math.abs(r.x - x) > 70 || Math.abs(r.z - z) > 70) continue; const dx = x - r.x, dz = z - r.z; if (Math.abs(dx * r.tx + dz * r.tz) < r.hw + 1 && Math.abs(-dx * r.tz + dz * r.tx) < r.hd + 1) return false; } return true; };
  /* se retiran las farolas corrientes pegadas a la avenida: la avenida lleva solo las suyas (rojas, cada 21 m) */
  const segD = (e, x, z) => { const A = graph.nodes[e.a], B = graph.nodes[e.b], dx = B.x - A.x, dz = B.z - A.z, t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(A.x + dx * t - x, A.z + dz * t - z); };
  for (let i = props.length - 1; i >= 0; i--) if (props[i].type === 'lamp' && cands.some((e) => segD(e, props[i].x, props[i].z) < e.width / 2 + 3.5)) props.splice(i, 1);
  const trees = props.filter((p) => p.type === 'tree'), nearTree = (x, z, r) => trees.some((p) => Math.hypot(p.x - x, p.z - z) < r) || out.some((p) => p.type === 'tree' && Math.hypot(p.x - x, p.z - z) < r);
  for (const e of cands) { const A = graph.nodes[e.a], B = graph.nodes[e.b], L = e.length, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, t0 = 4;
    for (let t = t0, k = 0; t < L - t0; t += 3.5, k++) for (const sd of [1, -1]) { const lampSlot = k % 6 === 1, nx = -uz * sd, nz = ux * sd, off = e.width / 2 + (lampSlot ? 1.0 : 1.7), x = A.x + ux * t + nx * off, z = A.z + uz * t + nz * off;
        if (mask.at(x, z) === 2 || T.heightAt(x, z) < 1.4 || !free(x, z)) continue;
        if (lampSlot) out.push({ type: 'lamp', x, y: T.heightAt(x, z) + .15, z, rot: Math.atan2(-nx, -nz), banner: false, red: true });
        else if (k % 2 === 0 && !nearTree(x, z, 5.5)) out.push({ type: 'tree', kind: e.kind === 'imperial' ? ((k / 2) % 2 ? 'maple' : 'cherry') : (k / 2) % 2 ? 'willow' : 'cypress', x, y: T.heightAt(x, z) + .15, z, s: 1 + (k % 4) * .06, rot: k * 1.7 }); } }
  return out;
}
