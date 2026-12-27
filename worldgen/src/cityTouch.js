/* Pulido 80: controles tactiles para la ciudad que abre el juego en el movil (iframe de indexcity.html).
   Joystick flotante a la izquierda (v.analog), arrastre a la derecha para mirar y botones E (usar / entrar) y Q (ascensor abajo). */
export function cityTouch(v, doc = document) {
  const mk = (css, html = '') => { const d = doc.createElement('div'); d.style.cssText = css; d.innerHTML = html; doc.body.appendChild(d); return d; };
  const joy = mk('position:fixed;left:0;bottom:0;width:50%;height:66%;z-index:30;touch-action:none'), look = mk('position:fixed;right:0;top:0;width:50%;height:100%;z-index:29;touch-action:none');
  const base = mk('position:fixed;z-index:31;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:2px solid #fff5;background:#ffffff14;display:none;pointer-events:none', '<div style="position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:#e0a33acc"></div>'), knob = base.firstChild;
  const R = 56; let id = null, cx = 0, cy = 0; const set = (x, y) => { v.analog = { s: x, f: -y }; knob.style.transform = `translate(${x * R}px,${y * R}px)`; };
  joy.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; joy.setPointerCapture(id); cx = e.clientX; cy = e.clientY; base.style.left = cx + 'px'; base.style.top = cy + 'px'; base.style.display = 'block'; set(0, 0); e.preventDefault(); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } set(Math.abs(dx) < .12 ? 0 : dx, Math.abs(dy) < .12 ? 0 : dy); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; base.style.display = 'none'; v.analog = null; }; joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  let lid = null, lx = 0, ly = 0; look.addEventListener('pointerdown', (e) => { if (lid !== null) return; lid = e.pointerId; look.setPointerCapture(lid); lx = e.clientX; ly = e.clientY; e.preventDefault(); });
  look.addEventListener('pointermove', (e) => { if (e.pointerId !== lid) return; const k = .0052; v.yaw -= (e.clientX - lx) * k; v.pitch = Math.max(-1.5, Math.min(1.5, v.pitch - (e.clientY - ly) * k)); lx = e.clientX; ly = e.clientY; });
  const lend = (e) => { if (e.pointerId === lid) lid = null; }; look.addEventListener('pointerup', lend); look.addEventListener('pointercancel', lend);
  const btn = (txt, bottom, code) => { const b = mk(`position:fixed;right:18px;bottom:${bottom}px;width:64px;height:64px;border-radius:50%;z-index:32;background:#0a0e14dd;border:2px solid #e0a33a;color:#fff;font:700 24px system-ui;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none`, txt);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); }); return b; };
  btn('E', 24, 'KeyE'); btn('Q', 104, 'KeyQ');
  for (const ev of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) doc.addEventListener(ev, (e) => e.preventDefault());
  return { dispose() { for (const d of [joy, look, base]) d.remove(); } };
}
