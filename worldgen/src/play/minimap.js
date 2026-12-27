/* Pulido 77: MINIMAPA del modo jugable. Capa estatica (agua, calles, edificios, helipuertos) pintada una vez en un canvas y recortada en circulo cada fotograma,
   girando con la camara (arriba = hacia donde miras). Marcas: tu flecha, mision (dorada, se pega al borde si queda lejos), hospitales (cruz roja), comisarias (azul),
   helipuertos (H), coches, VTOL y mech. N cambia el zoom. */
/* offset de mundo -> pantalla del minimapa (px respecto al centro); delante = (-sin yaw, -cos yaw), derecha = (cos yaw, -sin yaw) */
export function miniPoint(dx, dz, yaw, ppm) { const f = -dx * Math.sin(yaw) - dz * Math.cos(yaw), r = dx * Math.cos(yaw) - dz * Math.sin(yaw); return { x: r * ppm, y: -f * ppm }; }
export const ZOOMS = [90, 200, 480];
export class Minimap {
  constructor(play, size = 190) {
    this.pl = play; this.S = size; this.zi = 1; if (typeof document === 'undefined') return;
    const c = document.createElement('canvas'); c.width = c.height = size; c.style.cssText = `position:fixed;right:14px;top:14px;width:${size}px;height:${size}px;pointer-events:none;border-radius:50%;border:2px solid #ffffffcc;box-shadow:0 0 10px #000a;background:#0d1117`; document.body.appendChild(c); this.cv = c; this.g = c.getContext && c.getContext('2d'); this.bake();
  }
  bake() {
    const pl = this.pl, v = pl.v, w = v.world, T = w.terrain, half = pl.half + 10, N = 1024, k = N / (half * 2); this.k = k; this.cx = pl.cx; this.cz = pl.cz; this.half = half;
    const bg = document.createElement('canvas'); bg.width = bg.height = N; const g = bg.getContext('2d'); if (!g) return; g.fillStyle = '#26301f'; g.fillRect(0, 0, N, N);
    const M = 256, id = g.createImageData(M, M), q = (half * 2) / M; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = pl.cx - half + (i + .5) * q, z = pl.cz - half + (j + .5) * q, h = T.heightAt(x, z), o = (j * M + i) * 4, wat = h < .15; id.data[o] = wat ? 38 : 46 + Math.min(40, h * 1.2); id.data[o + 1] = wat ? 78 : 62 + Math.min(40, h * 1.2); id.data[o + 2] = wat ? 120 : 40; id.data[o + 3] = 255; }
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = M; tmp.getContext('2d').putImageData(id, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(tmp, 0, 0, N, N);
    const X = (x) => (x - pl.cx + half) * k, Z = (z) => (z - pl.cz + half) * k;
    g.lineCap = 'round'; const nodes = w.roads.nodes, E = w.roads.edges;
    for (const pass of [0, 1]) { g.strokeStyle = pass ? '#d8d2c2' : '#3b3f46'; for (const e of E) { const a = nodes[e.a], b = nodes[e.b]; if (!a || !b) continue; g.lineWidth = Math.max(1.2, (e.width || 8) * k * (pass ? .62 : 1.15)); if (e.bridge && pass) g.strokeStyle = '#c9a56a'; g.beginPath(); g.moveTo(X(a.x), Z(a.z)); g.lineTo(X(b.x), Z(b.z)); g.stroke(); if (e.bridge && pass) g.strokeStyle = '#d8d2c2'; } }
    g.fillStyle = '#7c7468'; for (const b of w.buildings) { if (Math.abs(b.position.x - pl.cx) > half || Math.abs(b.position.z - pl.cz) > half) continue; const c = Math.cos(b.rotation), s = Math.sin(b.rotation), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2; g.beginPath(); [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].forEach(([lx, lz], i) => { const x = b.position.x + lx * c + lz * s, z = b.position.z - lx * s + lz * c; i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)); }); g.closePath(); g.fill(); }
    this.bg = bg;
  }
  update() {
    const g = this.g, pl = this.pl; if (!g || !this.bg) return; const S = this.S, R = S / 2, zoom = ZOOMS[this.zi], ppm = R / zoom, yaw = pl.camYaw, p = pl.p, k = this.k;
    g.save(); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip(); g.fillStyle = '#0d1117'; g.fillRect(0, 0, S, S);
    g.translate(R, R); g.rotate(yaw); /* delante = (-sin, -cos) apunta arriba tras girar */ g.scale(ppm / k, ppm / k); g.drawImage(this.bg, -(p.x - this.cx + this.half) * k, -(p.z - this.cz + this.half) * k); g.restore();
    const at = (x, z) => miniPoint(x - p.x, z - p.z, yaw, ppm), put = (x, z, fn, clamp) => { let o = at(x, z); const d = Math.hypot(o.x, o.y); if (d > R - 8) { if (!clamp) return; o = { x: o.x / d * (R - 9), y: o.y / d * (R - 9) }; } g.save(); g.translate(R + o.x, R + o.y); fn(d > R - 8); g.restore(); };
    g.save(); g.beginPath(); g.arc(R, R, R - 1, 0, Math.PI * 2); g.clip();
    for (const r of pl.roofPads || []) put(r.x, r.z, () => { g.fillStyle = '#1b1e24'; g.fillRect(-6, -6, 12, 12); g.strokeStyle = '#e0a33a'; g.lineWidth = 1.5; g.strokeRect(-6, -6, 12, 12); g.fillStyle = '#e0a33a'; g.font = 'bold 10px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 0, 1); });
    const svc = pl.v.world.services || [], by = pl.minB || (pl.minB = new Map(pl.v.world.buildings.map((b) => [b.id, b])));
    for (const s of svc) { const b = by.get(s.buildingId); if (!b) continue; put(b.position.x, b.position.z, () => { if (s.kind === 'hospital') { g.fillStyle = '#fff'; g.fillRect(-6, -6, 12, 12); g.fillStyle = '#d33'; g.fillRect(-1.8, -4.5, 3.6, 9); g.fillRect(-4.5, -1.8, 9, 3.6); } else if (s.kind === 'hotel' || s.kind === 'inn' || s.kind === 'barracks') { const c = s.kind === 'hotel' ? '#e0a33a' : s.kind === 'inn' ? '#8fd16a' : '#8a9a5a'; g.fillStyle = c; g.beginPath(); g.arc(0, 0, 6.5, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#111'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.kind === 'barracks' ? 'C' : 'H', 0, .5); } else { g.fillStyle = '#1f4fd0'; g.beginPath(); g.moveTo(0, -7); g.lineTo(6, -3); g.lineTo(5, 4); g.lineTo(0, 7); g.lineTo(-5, 4); g.lineTo(-6, -3); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); } }); }
    g.fillStyle = '#fff'; for (const c of pl.vehicles || []) put(c.st.x, c.st.z, () => { g.fillRect(-2, -2, 4, 4); });
    if (pl.foot) for (const e of pl.foot.enemies) if (!e.dead) put(e.x, e.z, () => { g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(0, 0, 3.2, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke(); });
    for (const c of [pl.vtol, pl.mech]) if (c) put(c.st.x, c.st.z, () => { g.fillStyle = c.kind === 'mech' ? '#e86a3a' : '#5fd0ff'; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke(); });
    const t = pl.mrun && pl.mrun.status === 'active' && pl.mrun.target(); if (t) put(t.x, t.z, (edge) => { g.fillStyle = '#ffd36a'; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath(); if (edge) { g.arc(0, 0, 6, 0, 7); } else { g.arc(0, 0, 7 + 1.5 * Math.sin(Date.now() / 220), 0, 7); } g.fill(); g.stroke(); g.fillStyle = '#000'; g.font = 'bold 9px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 0, .5); }, true);
    g.restore(); g.save(); g.translate(R, R); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 7); g.lineTo(0, 3.5); g.lineTo(-6, 7); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#000'; g.lineWidth = 3; const n = miniPoint(0, -1, yaw, 1), nn = Math.hypot(n.x, n.y) || 1; g.strokeText('N', n.x / nn * (R - 12), n.y / nn * (R - 12)); g.fillText('N', n.x / nn * (R - 12), n.y / nn * (R - 12)); g.restore();
  }
  zoom() { this.zi = (this.zi + 1) % ZOOMS.length; }
  dispose() { this.cv?.remove(); }
}
