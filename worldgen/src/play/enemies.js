/* Pulido 78: enemigos del modo jugable (modulo PURO). Estados: idle -> alert (te ve) -> chase / shoot / melee; muere a 0 de vida.
   Tiros a distancia con probabilidad que baja con la distancia; `blocked(from, to)` (inyectado) dice si un edificio tapa el tiro. */
export const ENEMY_KINDS = {
  thug: { hp: 55, speed: 4.4, melee: { dmg: 11, rate: 1, reach: 1.7 }, aggro: 38, color: '#a8442f', label: 'pandillero' },
  gunner: { hp: 70, speed: 3.2, ranged: { dmg: 7, rate: 1.1, range: 34, hit: .55 }, melee: { dmg: 8, rate: 1.2, reach: 1.7 }, aggro: 55, color: '#8a2a2a', label: 'pistolero' },
  trooper: { hp: 110, speed: 3.6, ranged: { dmg: 9, rate: .45, range: 60, hit: .5 }, melee: { dmg: 12, rate: 1.1, reach: 1.8 }, aggro: 75, color: '#3d4a2f', label: 'soldado' },
};
export class Enemy {
  constructor(kind, x, y, z, id) { const k = ENEMY_KINDS[kind]; this.kind = kind; this.k = k; this.id = id; this.x = x; this.y = y; this.z = z; this.hd = Math.random() * 6.28; this.hp = k.hp; this.dead = false; this.state = 'idle'; this.cd = .6 + Math.random(); this.r = .4; this.deadT = 0; this.flash = 0; this.t = Math.random() * 10; this.speed = 0; this.shot = null; this.swing = 0; this.burst = 0; this.coverT = 0; this.cover = null; this.moveT = 0; this.hurtT = 0; this.hitT = 0; this.decide = 0; this.slot = ((id || '').split('').reduce((a, c) => a + c.charCodeAt(0) * 31, 7) % 628) / 100; this.shout = false; }
  get cyl() { return { x: this.x, z: this.z, y0: this.y, y1: this.y + 1.85, r: .42 }; }
  get head() { return { x: this.x, y: this.y + 1.55, z: this.z }; }
  hit(dmg) { if (this.dead) return false; this.hp -= dmg; this.flash = .12; this.hitT = .3; this.hurtT = 2.5; if (this.state === 'idle') this.state = 'chase'; if (this.hp <= 0) { this.dead = true; this.deadT = 0; this.state = 'dead'; return true; } return false; }
  /* player = { x, y, z, hp }; env = { ground(x,z), collide(q,r), blocked(a,b)->bool, rnd(), onShoot(e, hit:boolean, dmg), onMelee(e, dmg) } */
  step(dt, player, env) {
    if (this.dead) { this.deadT += dt; return; } this.t += dt; if (this.flash > 0) this.flash -= dt; if (this.swing > 0) this.swing -= dt; this.cd -= dt;
    const dx = player.x - this.x, dz = player.z - this.z, d = Math.hypot(dx, dz), k = this.k, alive = player.hp > 0;
    if (this.state === 'idle' && alive && d < k.aggro * (player.sneak ? .5 : 1) && Math.abs(player.y - this.y) < 25 && !env.blocked({ x: this.x, y: this.y + 1.5, z: this.z }, { x: player.x, y: player.y + 1.4, z: player.z })) this.state = 'chase';
    if (this.state === 'idle') { this.speed = 0; return; } if (!alive) { this.state = 'idle'; this.speed = 0; return; }
    this.hurtT = Math.max(0, this.hurtT - dt); this.hitT = Math.max(0, this.hitT - dt); this.decide -= dt;
    /* los tiradores se resguardan tras una esquina cuando les hieren o tras una rafaga, esperan y vuelven a asomar */
    if (this.state === 'cover') { this.moveT += dt; const cx = this.cover.x - this.x, cz = this.cover.z - this.z, cd = Math.hypot(cx, cz);
      if (cd > .8 && this.moveT < 4.5) { const w2 = Math.atan2(cx, cz); let q2 = w2 - this.hd; q2 = Math.atan2(Math.sin(q2), Math.cos(q2)); this.hd += q2 * Math.min(1, 10 * dt); const q = { x: this.x + Math.sin(w2) * k.speed * 1.35 * dt, y: this.y, z: this.z + Math.cos(w2) * k.speed * 1.35 * dt }; env.collide(q, this.r); this.x = q.x; this.z = q.z; this.y = env.ground(this.x, this.z); this.speed = k.speed * 1.35; }
      else { this.speed = 0; this.coverT -= dt; if (this.coverT <= 0) { this.state = 'chase'; this.cover = null; this.burst = 0; } } return; }
    /* destino: acercarse en abanico (cada uno por su lado) en vez de en fila india */
    let tx = player.x, tz = player.z; if (d > 9) { tx += Math.cos(this.slot) * 6; tz += Math.sin(this.slot) * 6; }
    const want = Math.atan2(tx - this.x, tz - this.z), face = Math.atan2(dx, dz);
    const ranged = k.ranged && d <= k.ranged.range && d > 6, clear = ranged && !env.blocked({ x: this.x, y: this.y + 1.5, z: this.z }, { x: player.x, y: player.y + 1.3, z: player.z });
    { let da = (d > 9 && !clear ? want : face) - this.hd; da = Math.atan2(Math.sin(da), Math.cos(da)); this.hd += da * Math.min(1, 9 * dt); }
    let mv = 0; if (d > (k.melee ? k.melee.reach * .8 : 2) && !(clear && d < (k.ranged.range * .7))) mv = k.speed; /* los tiradores se paran a disparar cuando ya estan a buen alcance */
    if (mv) { const q = { x: this.x + Math.sin(want) * mv * dt, y: this.y, z: this.z + Math.cos(want) * mv * dt }; env.collide(q, this.r); this.x = q.x; this.z = q.z; } this.y = env.ground(this.x, this.z); this.speed = mv;
    if (clear && this.cd <= 0) { this.cd = k.ranged.rate * (.8 + env.rnd() * .5); this.burst++; const f = Math.max(.15, 1 - d / k.ranged.range * .65), ok = env.rnd() < k.ranged.hit * f; this.shot = .08; env.onShoot(this, ok, k.ranged.dmg); }
    else if (k.melee && d < k.melee.reach + .5 && this.cd <= 0) { this.cd = k.melee.rate; this.swing = .25; env.onMelee(this, k.melee.dmg); }
    if (k.ranged && env.findCover && this.decide <= 0 && d > 8 && (this.burst >= 3 || (this.hurtT > 0 && clear))) { this.decide = 3; const c = env.findCover(this, player); if (c) { this.state = 'cover'; this.cover = c; this.coverT = 1.2 + env.rnd() * 1.8; this.moveT = 0; } else this.burst = 0; }
    if (this.shot) this.shot = Math.max(0, this.shot - dt);
  }
}
