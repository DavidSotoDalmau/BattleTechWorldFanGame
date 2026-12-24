/* Colocacion de hitos por facción y nivelacion del terreno bajo ellos. */
export function placeLandmarks(T, F, Dm, core, rng) {
  const out = [], zones = [], half = 900, step = 16;
  const find = (fn, minD = 0, maxD = 700, pred = () => true) => { let best = null, bs = -1e18; for (let z = -half; z <= half; z += step) for (let x = -half; x <= half; x += step) { const d = Math.hypot(x - core.x, z - core.z); if (d < minD || d > maxD) continue;
      const h = T.heightAt(x, z); if (h < 2 || T.slopeAt(x, z) > .4 || !pred(x, z, h)) continue; if (zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 40)) continue; const sc = fn(x, z, h, d) + rng.range(0, 1); if (sc > bs) { bs = sc; best = { x, z, h }; } } return best; };
  const distOf = (type) => Dm.districts.filter((d) => d.type === type);
  for (const L of F.landmarks) {
    if (L.site === 'main_road') continue; /* los torii se colocan tras las carreteras */
    const R = L.radius; let s = null;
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
          s = find((x, z) => near(x, z) * .6 - T.slopeAt(x, z) * 300 - Math.max(0, Math.hypot(x, z) - 800) * .1, 0, 820, okT); break; }
        { const m = distOf('military'); const t = m[0]; s = t ? find((x, z, h, d) => -Math.hypot(x - t.cx, z - t.cz) - T.slopeAt(x, z) * 300, 0, 800, inType('military')) : null; break; }
      case 'industrial_edge': { const m = distOf('industrial'); const t = m[0]; s = t ? find((x, z, h, d) => d * .2 - Math.hypot(x - t.cx, z - t.cz) - T.slopeAt(x, z) * 300, 0, 800, inType('industrial')) : null; break; }
      case 'low_flat': s = find((x, z, h) => -h * 3 - T.slopeAt(x, z) * 800, 120, 700, inType('industrial')); break;
      case 'cultural': s = find((x, z, h) => -T.slopeAt(x, z) * 500, 80, 600, inType('cultural')); break;
      case 'park': s = find((x, z, h) => -T.slopeAt(x, z) * 500, 80, 650, inType('park')); break;
      case 'historic': s = find((x, z, h, d) => -Math.abs(d - 130), 60, 300); break;
      default: s = find(() => 0, 100, 600);
    }
    if (!s) s = find(() => 0, 100, 700) || { x: core.x + 120, z: core.z + 120, h: T.heightAt(core.x + 120, core.z + 120) };
    const level = L.site === 'dominant_hill' ? s.h * .94 : Math.max(2.2, T.heightAt(s.x, s.z));
    if (L.flatten) T.flatten(s.x, s.z, R, level, R * .7);
    const lm = { id: 'landmark_' + L.id, key: L.id, archetype: L.archetype, x: s.x, z: s.z, y: level, radius: R, district: Dm.at(s.x, s.z) }; out.push(lm); zones.push({ x: s.x, z: s.z, r: R + (L.archetype === 'landing_pad' ? 10 : 4), hard: L.archetype === 'landing_pad' });
  }
  return { landmarks: out, zones };
}
