/* Pulido 78b: sonido PROCEDURAL del combate (WebAudio, sin ficheros): disparos por arma, golpes, recarga, daño. No hace nada si no hay AudioContext (tests, moviles sin audio).
   El contexto se crea en el primer gesto del usuario (politica de autoplay). */
export class Sfx {
  constructor() { this.ctx = null; this.on = typeof AudioContext !== 'undefined' || typeof webkitAudioContext !== 'undefined'; this.noiseBuf = null; this.vol = .5; }
  unlock() { if (!this.on || this.ctx) { this.ctx && this.ctx.state === 'suspended' && this.ctx.resume(); return; } try { const C = typeof AudioContext !== 'undefined' ? AudioContext : webkitAudioContext; this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(this.ctx.destination);
    const n = this.ctx.sampleRate | 0, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = b; } catch (e) { this.on = false; } }
  /* ruido filtrado con envolvente: f = frecuencia del filtro, q, dur, ataque, vol, tipo */
  noise(f, q, dur, vol, type = 'bandpass', f2 = null) { const c = this.ctx; if (!c) return; const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = .8 + Math.random() * .4; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, c.currentTime); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, c.currentTime + dur); fl.Q.value = q; const g = c.createGain(); g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + dur); s.connect(fl); fl.connect(g); g.connect(this.master); s.start(); s.stop(c.currentTime + dur + .05); }
  tone(f0, f1, dur, vol, type = 'sine') { const c = this.ctx; if (!c) return; const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, c.currentTime); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), c.currentTime + dur); const g = c.createGain(); g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + dur); o.connect(g); g.connect(this.master); o.start(); o.stop(c.currentTime + dur + .05); }
  shot(id, k = 1) { if (!this.ctx) return; const v = k; if (id === 'pistol') { this.noise(2200, .7, .16, .9 * v, 'bandpass', 500); this.tone(190, 55, .12, .55 * v, 'triangle'); } else if (id === 'rifle') { this.noise(1500, .6, .2, 1 * v, 'bandpass', 300); this.tone(140, 45, .16, .7 * v, 'triangle'); } else if (id === 'shotgun') { this.noise(900, .5, .38, 1.2 * v, 'lowpass', 150); this.tone(95, 35, .3, .9 * v, 'sawtooth'); } }
  whoosh(heavy) { this.noise(heavy ? 600 : 1400, 1.2, heavy ? .3 : .18, .35, 'bandpass', heavy ? 2200 : 3000); }
  hit(flesh = true) { this.noise(flesh ? 500 : 1800, 1, .12, .6, 'lowpass'); this.tone(flesh ? 120 : 600, 60, .09, .4, 'square'); }
  hurt() { this.tone(220, 90, .22, .5, 'sawtooth'); this.noise(400, .8, .15, .4, 'lowpass'); }
  reload() { this.noise(3200, 4, .05, .5, 'highpass'); setTimeout(() => this.noise(2400, 5, .07, .5, 'highpass'), 380); }
  empty() { this.noise(3500, 6, .04, .4, 'highpass'); }
}
