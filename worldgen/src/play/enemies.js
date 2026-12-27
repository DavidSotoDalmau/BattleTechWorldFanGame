/* Pulido 78: enemigos del modo jugable (modulo PURO). Estados: idle -> alert (te ve) -> chase / shoot / melee; muere a 0 de vida.
   Tiros a distancia con probabilidad que baja con la distancia; `blocked(from, to)` (inyectado) dice si un edificio tapa el tiro. */
export const ENEMY_KINDS = {
  thug: { hp: 55, speed: 4.4, melee: { dmg: 11, rate: 1, reach: 1.7 }, aggro: 38, color: '#a8442f', label: 'pandillero' },
  gunner: { hp: 70, speed: 3.2, ranged: { dmg: 7, rate: 1.1, range: 34, hit: .55 }, melee: { dmg: 8, rate: 1.2, reach: 1.7 }, aggro: 55, color: '#8a2a2a', label: 'pistolero' },
  trooper: { hp: 110, speed: 3.6, ranged: { dmg: 9, rate: .45, range: 60, hit: .5 }, melee: { dmg: 12, rate: 1.1, reach: 1.8 }, aggro: 75, color: '#3d4a2f', label: 'soldado' },
};
export class Enemy {
  constructor(kind, x, y, z, id) { const k = ENEMY_KINDS[kind]; this.kind = kind; this.k = k; this.id = id; this.x = x; this.y = y; this.z = z; this.hd = Math.random() * 6.28; this.hp = k.hp; this.dead = false; this.state = 'idle'; this.cd = .6 + Math.random(); this.r = .4; this.deadT = 0; this.flash = 0; this.t = Math.random() * 10; this.speed = 0; this.shot = null; this.swing = 0; }
  get cyl() { return { x: this.x, z: this.z, y0: this.y, y1: this.y + 1.85, r: .42 }; }
  get head() { return { x: this.x, y: this.y + 1.55, z: this.z }; }
  hit(dmg) { if (this.dead) return false; this.hp -= dmg; this.flash = .12; if (this.state === 'idle') this.state = 'chase'; if (this.hp <= 0) { this.dead = true; this.deadT = 0; this.state = 'dead'; return true; } return false; }
  /* player = { x, y, z, hp }; env = { ground(x,z), collide(q,r), blocked(a,b)->bool, rnd(), onShoot(e, hit:boolean, dmg), onMelee(e, dmg) } */
  step(dt, player, env) {
    if (this.dead) { this.deadT += dt; return; } this.t += dt; if (this.flash > 0) this.flash -= dt; if (this.swing > 0) this.swing -= dt; this.cd -= dt;
    const dx = player.x - this.x, dz = player.z - this.z, d = Math.hypot(dx, dz), k = this.k, alive = player.hp > 0;
    if (this.state === 'idle' && alive && d < k.aggro * (player.sneak ? .5 : 1) && Math.abs(player.y - this.y) < 25 && !env.blocked({ x: this.x, y: this.y + 1.5, z: this.z }, { x: player.x, y: player.y + 1.4, z: player.z })) this.state = 'chase';
    if (this.state === 'idle') { this.speed = 0; return; } if (!alive) { this.state = 'idle'; this.speed = 0; return; }
    const want = Math.atan2(dx, dz); let da = want - this.hd; da = Math.atan2(Math.sin(da), Math.cos(da)); this.hd += da * Math.min(1, 9 * dt);
    const ranged = k.ranged && d <= k.ranged.range && d > 6, clear = ranged && !env.blocked({ x: this.x, y: this.y + 1.5, z: this.z }, { x: player.x, y: player.y + 1.3, z: player.z });
    let mv = 0; if (d > (k.melee ? k.melee.reach * .8 : 2) && !(clear && d < (k.ranged.range * .7))) mv = k.speed; /* los tiradores se paran a disparar cuando ya estan a buen alcance */
    if (mv) { const q = { x: this.x + Math.sin(want) * mv * dt, y: this.y, z: this.z + Math.cos(want) * mv * dt }; env.collide(q, this.r); this.x = q.x; this.z = q.z; } this.y = env.ground(this.x, this.z); this.speed = mv;
    if (clear && this.cd <= 0) { this.cd = k.ranged.rate * (.8 + env.rnd() * .5); const f = Math.max(.15, 1 - d / k.ranged.range * .65), ok = env.rnd() < k.ranged.hit * f; this.shot = .08; env.onShoot(this, ok, k.ranged.dmg); }
    else if (k.melee && d < k.melee.reach + .5 && this.cd <= 0) { this.cd = k.melee.rate; this.swing = .25; env.onMelee(this, k.melee.dmg); }
    if (this.shot) this.shot = Math.max(0, this.shot - dt);
  }
}
