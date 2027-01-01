/* RPG · terminales (modulo PURO). Cada terminal tiene nivel de seguridad 1-10, intentos y una o varias acciones;
   informatica los abre. Fallar sube la alerta; a 3 fallos salta la alarma (los guardias de la zona te buscan) y el terminal se bloquea un rato. */
export const TERMINAL_KINDS = {
  puerta: { label: 'Control de acceso', sec: 0, actions: ['abrir_puerta'] },
  correo: { label: 'Servidor de correo', sec: 1, actions: ['leer_correo', 'pista'] },
  seguridad: { label: 'Consola de seguridad', sec: 2, actions: ['apagar_torretas', 'apagar_camaras', 'abrir_puerta'] },
  banco: { label: 'Cuenta corporativa', sec: 3, actions: ['transferir'] },
};
export const dcFor = (sec) => 7 + sec * 1.5; /* seguridad 1 = CD 8,5; 10 = CD 22 (solo con habilidad alta o suerte) */
export function makeTerminal(id, kind, secLevel, rnd) {
  const k = TERMINAL_KINDS[kind], sec = Math.max(1, Math.min(10, Math.round(secLevel + k.sec)));
  return { id, kind, label: k.label, sec, dc: dcFor(sec), actions: k.actions.slice(), tries: 3, fails: 0, state: 'locked', alarm: false, lockUntil: 0, loot: kind === 'banco' ? Math.round(150 * sec * (.6 + rnd() * .8)) : 0, mail: kind === 'correo' ? 'Aviso: el turno de guardia cambia a las 02:00.' : null };
}
/* intento de hackeo. `now` en segundos de juego. Devuelve { ok, result, log:[], alarm } y modifica el terminal. El bonus viene de objetos (p.ej. deck) */
export function hack(term, ch, now, rnd = Math.random, bonus = 0) {
  if (term.state === 'open') return { ok: true, result: 'open', log: ['Ya está abierto.'] };
  if (now < term.lockUntil) return { ok: false, result: 'locked', log: [`Bloqueado ${Math.ceil(term.lockUntil - now)} s.`] };
  const r = ch.check('informatica', term.dc, rnd, bonus), log = [`Informática ${r.total} vs CD ${Math.round(term.dc * 10) / 10} (d20=${r.roll})`];
  if (r.ok) { term.state = 'open'; log.push(r.crit ? 'Acceso limpio: sin rastro.' : 'Acceso concedido.'); return { ok: true, result: 'open', log, roll: r }; }
  term.fails += r.fumble ? 2 : 1; term.tries = Math.max(0, 3 - term.fails); log.push(`Acceso denegado (${term.tries} intentos).`);
  if (term.fails >= 3) { term.alarm = true; term.lockUntil = now + 30; term.fails = 0; term.tries = 3; log.push('¡ALARMA! Los guardias han sido avisados.'); return { ok: false, result: 'alarm', log, alarm: true, roll: r }; }
  return { ok: false, result: 'denied', log, roll: r };
}
/* efectos de las acciones; `world` son callbacks del juego. Devuelve el texto para el jugador */
export function runAction(term, action, ch, fx = {}) {
  if (term.state !== 'open') return 'Terminal cerrado.';
  switch (action) {
    case 'abrir_puerta': fx.openDoor && fx.openDoor(term); return 'Puerta abierta.';
    case 'apagar_torretas': fx.turrets && fx.turrets(term); return 'Torretas desactivadas.';
    case 'apagar_camaras': fx.cameras && fx.cameras(term); return 'Cámaras apagadas: los guardias ven menos.';
    case 'transferir': { const n = term.loot; term.loot = 0; ch.cb += n; return n ? `Transferidos ${n} C-bills.` : 'Cuenta vacía.'; }
    case 'leer_correo': return term.mail || 'Sin correo.';
    case 'pista': return 'Un correo menciona un código en la caja fuerte del sótano.';
    default: return 'Acción desconocida.';
  }
}
