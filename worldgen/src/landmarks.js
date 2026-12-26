import { makeCastle } from './castleRing.js';
/* Colocacion de hitos por facción y nivelacion del terreno bajo ellos. */
export function placeLandmarks(T, F, Dm, core, rng) {
  const out = [], zones = [], half = T.size / 2, step = 16, kd = Math.min(1, half / 900); let castle = null; /* Pulido 57: half y kd (escala de distancias de busqueda) valen 900 y 1 en la ciudad grande */
  const axis = chooseAxis(T, F, core, rng); /* eje urbano de la facción (hitos 'axis'): lo usan landmarks, calles y post-pase de identidad */
  const find = (fn, minD = 0, maxD = 700, pred = () => true) => { let best = null, bs = -1e18; for (let z = -half; z <= half; z += step) for (let x = -half; x <= half; x += step) { const d = Math.hypot(x - core.x, z - core.z); if (d < minD * kd || d > maxD * kd) continue;
      const h = T.heightAt(x, z); if (h < 2 || T.slopeAt(x, z) > .4 || !pred(x, z, h)) continue; if (zones.some((q) => Math.hypot(q.x - x, q.z - z) < (q.hard ? Math.max(q.r + 40, q.r - 5 + curR) : q.r + 40))) continue; const sc = fn(x, z, h, d) + rng.range(0, 1); if (sc > bs) { bs = sc; best = { x, z, h }; } } return best; };
  let curR = 0; /* Pulido 53: radio del hito en curso; la zona dura del pad (rectangulo de 280 x 180) excluye solares cuyo radio llegaria a pisarla */
  /* sitios de los hitos de eje (no usan RNG ni zonas): el espaciopuerto evita su entorno (castillo+explanada, catedral, palacios...) */
  const axisAvoid = []; { const tmp = []; for (const L of F.landmarks) { if (L.site !== 'axis') continue; const ref = L.relTo && tmp.find((q) => q.id === L.relTo), o = axisSite(T, axis, L, [], tmp, ref ? ref.along : 0); if (o) { tmp.push({ id: L.id, along: o.along }); axisAvoid.push({ x: o.x, z: o.z, r: L.radius + (L.explanade ? L.explanade + 60 : 0) }); } } }
  const distOf = (type) => Dm.districts.filter((d) => d.type === type);
  for (const L of F.landmarks) {
    if (L.site === 'main_road') continue; /* los torii se colocan tras las carreteras */
    const R = L.radius; curR = L.explanade ? L.explanade + 30 : R; let s = null, rotOv;
    const inType = (type) => (x, z) => Dm.typeAt(x, z) === type;
    switch (L.site) {
      case 'core': s = { x: core.x, z: core.z, h: T.heightAt(core.x, core.z) }; break;
      case 'dominant_hill': s = find((x, z, h) => h - Math.abs(Math.hypot(x - core.x, z - core.z) - 300) * .04, 160, 600, (x, z) => T.slopeAt(x, z) < .3); break;
      case 'hill_near_core': s = find((x, z, h) => h, 130, 380); break;
      case 'near_core': s = find((x, z, h, d) => -Math.abs(d - 190) - T.slopeAt(x, z) * 300, 110, 320); break;
      case 'military_edge': if (L.archetype === 'landing_pad') { /* espaciopuerto: cerca de hangares/almacenes -> zona industrial + militar + puerto espacial */
          const pts = []; const IW = { industrial: 2, military: 1.2, spaceport: 1.6 }; for (const D of Dm.districts) { const wgt = IW[D.type]; if (!wgt) continue; for (let z = -half; z < half; z += 24) for (let x = -half; x < half; x += 24) if (Dm.at(x, z) === D.id) pts.push([x, z, wgt]); }
          const near = (x, z) => { let c = 0; for (const p of pts) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < 250 * 250) c += p[2]; return c; };
          const okT = (x, z) => { const t = Dm.typeAt(x, z); return t === 'military' || t === 'industrial' || t === 'spaceport'; };
          s = find((x, z) => near(x, z) * .6 - T.slopeAt(x, z) * 300 - Math.max(0, Math.hypot(x, z) - 800) * .1 - Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - (half - R - 90)) * 6 - (axisAvoid.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 185) ? 1e5 : 0), 0, 820, okT); break; } /* Pulido 53: el rectangulo del pad (radio R) debe caber dentro del mundo: penaliza (sin consumir RNG) el borde */
        { const m = distOf('military'); const t = m[0]; s = t ? find((x, z, h, d) => -Math.hypot(x - t.cx, z - t.cz) - T.slopeAt(x, z) * 300, 0, 800, inType('military')) : null; break; }
      case 'industrial_edge': { const m = distOf('industrial'); const t = m[0]; s = t ? find((x, z, h, d) => d * .2 - Math.hypot(x - t.cx, z - t.cz) - T.slopeAt(x, z) * 300, 0, 800, inType('industrial')) : null; break; }
      case 'low_flat': s = find((x, z, h) => -h * 3 - T.slopeAt(x, z) * 800, 120, 700, inType('industrial')); break;
      case 'axis': { const ref = L.relTo && out.find((q) => q.key === L.relTo), o = axisSite(T, axis, L, zones, out, ref ? ref.along : 0); if (o) { s = o; rotOv = o.rot; } break; }
      case 'historical': s = find((x, z, h) => -T.slopeAt(x, z) * 500 - Math.abs(Math.hypot(x - core.x, z - core.z) - 220) * .1, 60, 520, inType('historical')); break;
      case 'cultural': s = find((x, z, h) => -T.slopeAt(x, z) * 500, 80, 600, inType('cultural')); break;
      case 'park': s = find((x, z, h) => -T.slopeAt(x, z) * 500, 80, 650, inType('park')); break;
      case 'historic': s = find((x, z, h, d) => -Math.abs(d - 130), 60, 300); break;
      default: s = find(() => 0, 100, 600);
    }
    if (!s) s = find(() => 0, 100, 700) || { x: core.x + 120, z: core.z + 120, h: T.heightAt(core.x + 120, core.z + 120) };
    const level = L.site === 'dominant_hill' ? s.h * .94 : Math.max(2.2, T.heightAt(s.x, s.z));
    if (L.explanade) { castle = makeCastle(s.x, s.z, level, L.explanade); T.flatten(s.x, s.z, castle.base + 20, level, 50); } else if (L.flatten) T.flatten(s.x, s.z, R, level, L.blend || R * .7);
    const lm = { id: 'landmark_' + L.id, key: L.id, archetype: L.archetype, x: s.x, z: s.z, y: level, radius: R, district: Dm.at(s.x, s.z) }; if (rotOv !== undefined) lm.rot = rotOv; if (s.along !== undefined) lm.along = s.along; if (L.explanade) { lm.explanade = L.explanade; lm.castle = castle; } if (L.w) { lm.w = L.w; lm.d = L.d || R; } if (L.ring) { lm.ring = L.ring; lm.shipClass = L.shipClass; } out.push(lm); zones.push({ x: s.x, z: s.z, r: R + (L.archetype === 'landing_pad' ? 10 : 4), hard: L.archetype === 'landing_pad', ...(L.solid ? { solid: true } : {}) }); if (L.explanade) zones.push({ x: s.x, z: s.z, r: L.explanade, explanade: true });
  }
  /* Pulido 53: los hitos posteriores pueden haber nivelado (flatten) parte de la huella del pad: se vuelve a nivelar su rectangulo al final (rampa de 8 m) */
  for (const q of out) if (q.archetype === 'landing_pad') T.flatten(q.x, q.z, q.ring ? q.radius : 176, q.y, 8);
  return { landmarks: out, zones, axis, castle };
}

/* Eje urbano: direccion desde el nucleo con mas suelo edificable (Liao: alineado con la rejilla de calles y pegado a una linea de la rejilla, para que la avenida
   ceremonial coincida con ella). {ox,oz}: origen, {dx,dz}: sentido, run: longitud edificable continua (m). */
export function chooseAxis(T, F, core, rng) {
  if (F.identity && F.identity.imperial) return imperialAxis(T, F, core, rng); /* Pulido 46: eje del nucleo imperial de Kurita, alineado con la rejilla maestra */
  const grid = F.roads.pattern === 'axial', U = Math.round(F.roads.spacing.residential_low * 1.25 / 2), n = grid ? 4 : 16, ok = (x, z) => T.heightAt(x, z) > 1.8 && T.slopeAt(x, z) < .33;
  let best = null, bs = -1e18;
  for (let k = 0; k < n; k++) { const a = grid ? k * Math.PI / 2 : k * Math.PI * 2 / n + rng.range(-.08, .08), dx = Math.sin(a), dz = Math.cos(a);
    const ox = grid && Math.abs(dx) < .5 ? Math.round(core.x / U) * U : core.x, oz = grid && Math.abs(dz) < .5 ? Math.round(core.z / U) * U : core.z; let run = 0;
    for (let t = 0; t <= 560; t += 8) { if (!ok(ox + dx * t, oz + dz * t) || Math.abs(ox + dx * t) > T.size / 2 - 50 || Math.abs(oz + dz * t) > T.size / 2 - 50) break; run = t; }
    const sc = Math.min(run, 520) + rng.range(0, 6) - (grid ? 0 : Math.abs(((a + Math.PI) % (Math.PI / 2)) - Math.PI / 4) * 0); if (sc > bs) { bs = sc; best = { ox, oz, dx, dz, run, ang: a }; } }
  return best;
}
/* Sitio sobre el eje: along = distancia a lo largo, across = desplazamiento lateral (px a la izquierda). Si el punto no es valido se desplaza a lo largo del eje. */
function axisSite(T, ax, L, zones, placed, base = 0) {
  const R = L.radius, Rw = L.explanade ? L.explanade + 40 : 0, dry = (x, z) => { if (!Rw) return true; for (let k = 0; k < 16; k++) for (const rr of [Rw * .5, Rw]) if (T.heightAt(x + Math.cos(k * .3927) * rr, z + Math.sin(k * .3927) * rr) < 1.8) return false; return true; }, ok = (x, z, slack = 0) => dry(x, z) && T.heightAt(x, z) > 2 && T.slopeAt(x, z) < .38 && (L.rectSite ? rectFails(x, z) <= slack : [[R * .7, 0], [-R * .7, 0], [0, R * .7], [0, -R * .7]].every(([a, b]) => T.heightAt(x + a, z + b) > 1.6));
  const rectFails = (x, z) => [[.9, 0], [-.9, 0], [0, .9], [0, -.9], [.9, .9], [.9, -.9], [-.9, .9], [-.9, -.9]].filter(([a, b]) => T.heightAt(x + ax.dx * b * (L.d || R) / 2 - ax.dz * a * L.w / 2, z + ax.dz * b * (L.d || R) / 2 + ax.dx * a * L.w / 2) <= 1.6).length; /* Pulido 56: muestras de la huella rectangular del recinto que caen en agua */
  for (const slack of (L.rectSite ? [0, 2] : [0])) for (const k of (L.explanade ? [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 8, -8] : L.slide ? [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8, 10, -10] : [0, 1, -1, 2, -2, 3, -3])) { const al = base + (L.along || 0) + k * 10, ac = L.across || 0, x = ax.ox + ax.dx * al - ax.dz * ac, z = ax.oz + ax.dz * al + ax.dx * ac;
    if (!ok(x, z, slack)) continue; let rot; const f = L.facing || 'axis';
    if (f === 'origin') rot = Math.atan2(ax.ox - x, ax.oz - z); else if (f === 'axisline') { const sg = ac > 0 ? 1 : -1; rot = Math.atan2(ax.dz * sg, -ax.dx * sg); } else rot = Math.atan2(ax.dx, ax.dz);
    return { x, z, h: T.heightAt(x, z), rot, along: al }; }
  return null;
}

/* Pulido 46 · Kurita: eje imperial. Cuatro direcciones a 90 grados con el angulo de rejilla th0 (mismo calculo que roads.js cuando no hay gradiente en el nucleo);
   el origen se ajusta a la interseccion de rejilla (multiplos de 2U, las lineas del distrito de gobierno) mas cercana al nucleo, asi la avenida cae sobre una linea de calle. */
function imperialAxis(T, F, core, rng) {
  const U2 = Math.round(F.roads.spacing.residential_low * 1.25 / 2) * 2, th0 = rng.range(-1, 1) * F.roads.gridAngleJitter * .6, c = Math.cos(th0), s = Math.sin(th0);
  const u = core.x * c + core.z * s, v = -core.x * s + core.z * c, ok = (x, z) => T.heightAt(x, z) > 1.8 && T.slopeAt(x, z) < .33, fromL = (a, b) => [a * c - b * s, a * s + b * c];
  /* el recinto (r ~ 56 m) tiene que caer sobre una interseccion de rejilla con suelo seco y llano: se prueban las vecinas del nucleo por distancia */
  const cand = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const uu = (Math.round(u / U2) + i) * U2, vv = (Math.round(v / U2) + j) * U2, [x, z] = fromL(uu, vv); cand.push({ x, z, d: Math.hypot(x - core.x, z - core.z) }); }
  cand.sort((a, b) => a.d - b.d); let o = cand[0];
  for (const q of cand) { let good = ok(q.x, q.z) && Math.abs(q.x) < T.size / 2 - 200 && Math.abs(q.z) < T.size / 2 - 200; for (let k = 0; k < 16 && good; k++) for (const rr of [28, 56]) if (!ok(q.x + Math.cos(k * .3927) * rr, q.z + Math.sin(k * .3927) * rr) || T.slopeAt(q.x + Math.cos(k * .3927) * rr, q.z + Math.sin(k * .3927) * rr) > .22) good = false; if (good) { o = q; break; } }
  const ox = o.x, oz = o.z; let best = null, bs = -1e18;
  for (let k = 0; k < 4; k++) { const t = th0 + k * Math.PI / 2, dx = Math.cos(t), dz = Math.sin(t); let run = 0;
    for (let d = 0; d <= 560; d += 8) { if (!ok(ox + dx * d, oz + dz * d) || Math.abs(ox + dx * d) > T.size / 2 - 50 || Math.abs(oz + dz * d) > T.size / 2 - 50) break; run = d; }
    let climb = 0; for (let d = 40; d <= 260; d += 20) climb = Math.max(climb, Math.abs(T.heightAt(ox + dx * d, oz + dz * d) - T.heightAt(ox, oz)));
    const sc = Math.min(run, 300) - climb * 5 + rng.range(0, 6); if (sc > bs) { bs = sc; best = { ox, oz, dx, dz, run, ang: Math.atan2(dx, dz), th0 }; } } /* la avenida prefiere el sentido con suelo llano y poca subida */
  return best;
}
