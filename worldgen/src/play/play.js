/* Trozo jugable (Pulido 73): jugador en tercera persona + coches conducibles sobre una ciudad generada, dentro de un cuadrado de 300x300 m.
   Se engancha al Viewer (render, mundo, colisiones con edificios, trafico); la fisica esta en physics.js (pura, con tests). Solo PC. */
import * as THREE from 'three';
import { carStep, walkStep, clampSlice, chaseCam, easeYaw, WALK, vtolStep, VTOL, mechStep, MECH } from './physics.js';
import { buildVtol } from './vtolGeo.js';
import { makeRoofPad, roofOk } from './roofPad.js';
import { Minimap } from './minimap.js';
import { FootCombat } from './foot.js';
import { planMissions, MissionRun, bearing, clock, pickDataRoom, planeFloor, padName } from './missions.js';
import { buildMech } from './mechGeo.js';
import { Fx } from './fx.js';
import { Destruct } from './destruct.js';
import { resolveCars } from './carCollide.js';
import { FACTIONS } from '../factions.js';
import { padLayout } from '../padLayout.js';
import { buildCrowd } from '../crowd.js';
import { loadCarVariants, carMaterial } from '../carsGlb.js';

export const SLICE_HALF = 150;


/* marcos de cabina: coordenadas 0-100 (se estiran a la pantalla); el volante es un div que gira */
function cockpitSvg(kind) {
  const F = '#0b0d10', G = 'url(#g)', head = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1f25"/><stop offset="1" stop-color="#07080a"/></linearGradient></defs>';
  if (kind === 'car') return head + `<polygon points="0,0 100,0 100,8 0,8" fill="${F}"/><polygon points="0,0 15,0 6,62 0,70" fill="${F}"/><polygon points="100,0 85,0 94,62 100,70" fill="${F}"/><rect x="45" y="8" width="10" height="4.5" rx="1" fill="#15181c" stroke="#2c323a" stroke-width=".3"/><path d="M0,100 L0,84 Q30,76 50,79 Q72,76 100,84 L100,100 Z" fill="${G}"/><path d="M0,84 Q30,76 50,79 Q72,76 100,84" fill="none" stroke="#2f3640" stroke-width=".5"/></svg><div id="ckw" style="position:absolute;left:calc(50% - 40vmin);bottom:-19vmin;width:38vmin;height:38vmin;border-radius:50%;border:2.6vmin solid #0a0b0d;box-shadow:inset 0 0 0 .4vmin #2a2f36;box-sizing:border-box"><i style="position:absolute;left:50%;top:0;bottom:50%;width:2vmin;margin-left:-1vmin;background:#0a0b0d"></i><i style="position:absolute;top:50%;left:0;right:0;height:2vmin;margin-top:-1vmin;background:#0a0b0d"></i></div>`;
  if (kind === 'vtol') return head + `<polygon points="0,0 100,0 100,9 0,13" fill="${F}"/><polygon points="0,13 8,11 24,76 12,84 0,84" fill="${F}"/><polygon points="100,13 92,11 76,76 88,84 100,84" fill="${F}"/><polygon points="48,0 52,0 51.6,11 48.4,11" fill="${F}"/><path d="M0,100 L0,86 L30,79 L70,79 L100,86 L100,100 Z" fill="${G}"/><path d="M0,86 L30,79 L70,79 L100,86" fill="none" stroke="#e0a33a" stroke-width=".35" opacity=".7"/></svg>`;
  return head + `<polygon points="0,0 100,0 100,22 72,29 28,29 0,22" fill="${F}"/><polygon points="0,100 100,100 100,76 72,69 28,69 0,76" fill="${F}"/><polygon points="0,22 7,29 7,69 0,76" fill="${F}"/><polygon points="100,22 93,29 93,69 100,76" fill="${F}"/><path d="M0,22 L28,29 L72,29 L100,22 M0,76 L28,69 L72,69 L100,76 M7,29 L7,69 M93,29 L93,69" fill="none" stroke="#e0a33a" stroke-width=".35" opacity=".65"/></svg>`;
}
export class Play {
  constructor(viewer, { people, cars, carMeta, faction = 'marik', person = 'hiker', whole = false, skill = 3, gateE = null, onHijack = null, missions = true, spawnVehicles = true }) {
    this.spawnVehicles = spawnVehicles;
    this.useMissions = missions;
    this.skill = Math.max(0, Math.min(10, +skill || 0)); this.gateE = gateE; this.onHijack = onHijack; this.hj = null; this.stolen = [];
    this.whole = whole; this.v = viewer; this.people = people; this.cars = cars; this.carMeta = carMeta; this.faction = faction; this.person = person; this.active = false;
    this.p = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, hd: 0, onGround: true }; this.veh = null; this.vehicles = []; this.item = null;
    this.fp = (() => { try { return localStorage.getItem('bt_fp') !== '0'; } catch (e) { return true; } })(); /* Pulido 96: primera persona por defecto (V cambia) */ this.bobT = 0; this.camYaw = 0; this.camPitch = -.25; this.msg = ''; this.msgT = 0; this.hud = null;
    this._key = (e) => { if (!this.active || e.repeat) return; if (e.code === 'KeyE' && !(this.gateE && this.gateE()) && !(this.v.interior && (this.v.interior.active || this.v.interior.nearest))) this.interact(); if (e.code === 'Backspace') { this.respawn(); this.foot && (this.foot.hp = this.foot.maxHp); } if (e.code === 'KeyM') this.missionKey(); if (e.code === 'KeyN') this.mini && this.mini.zoom(); if (e.code === 'KeyF') this.startVolley(); if (e.code === 'KeyV') this.toggleView(); }; addEventListener('keydown', this._key);
    this.fire = { l: false }; this.missiles = []; this.volley = 0; this.volleyT = 0; this.cool = 0; this.used = [];
    this._md = (e) => { if (!this.active || !document.pointerLockElement) return; this.foot && this.foot.sfx.unlock(); if (this.foot && !this.veh) { if (e.button === 0) this.foot.btn.l = true; if (e.button === 2) this.foot.btn.r = true; } if (e.button === 0) this.fire.l = true; if (e.button === 2) this.startVolley(); }; this._mu = (e) => { if (e.button === 0) this.fire.l = false; if (this.foot) { if (e.button === 0) this.foot.btn.l = false; if (e.button === 2) this.foot.btn.r = false; } }; this._cm = (e) => { if (this.active) e.preventDefault(); };
    addEventListener('mousedown', this._md); addEventListener('mouseup', this._mu); addEventListener('contextmenu', this._cm);
  }
  async init() {
    const v = this.v, w = v.world, s = w.spawns.player; this.cx = this.whole ? 0 : s.x; this.cz = this.whole ? 0 : s.z; this.half = this.whole ? w.terrain.size / 2 - 6 : SLICE_HALF; if (this.whole && w.airfields && w.airfields.length) { for (const a of w.airfields) { const q = a.patch || a.bounds; if (q) this.half = Math.max(this.half, Math.abs(q.x0), Math.abs(q.x1), Math.abs(q.z0), Math.abs(q.z1)) ; } } const ground = (x, z) => w.terrain.heightAt(x, z); this.ground = ground;
    /* persona: un modelo GLB riggeado con la animacion de caminar horneada (misma maquinaria que la multitud) */
    this.item = { x: s.x, z: s.z, hd: 0, mode: 'wait', sp: 0, yo: 0, dy: 0 }; const grp = new THREE.Group(); v.scene.add(grp); this.grp = grp;
    try { this.crowd = await buildCrowd(v, [this.item], grp, this.people, this.faction, { only: this.person, combat: true }); } catch (e) { console.warn('play: persona', e); }
    if (!this.crowd) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.3, 1.1, 4, 8), new THREE.MeshStandardMaterial({ color: '#d9a441' })); m.position.y = .85; this.fallback = new THREE.Group(); this.fallback.add(m); grp.add(this.fallback); }
    /* coches */
    const V = await loadCarVariants(this.cars, this.carMeta); const list = Object.values(V).flat(); this.carList = list;
    if (this.spawnVehicles) list.forEach((c, i) => { const mesh = new THREE.Mesh(c.geo, carMaterial(c.map)); mesh.castShadow = true; mesh.receiveShadow = false; grp.add(mesh);
      const a = (i / list.length) * Math.PI * 2 + .6, d = 9 + (i % 2) * 5; let x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; const q = { x, y: ground(x, z), z }; v.collide(q, 2.6); x = q.x; z = q.z;
      this.vehicles.push({ id: c.id, L: c.L, half: Math.max(1.8, Math.min(3, (c.L || 4.2) / 2)), mesh, st: { x, z, hd: a + Math.PI / 2, v: 0, steer: 0 }, y: ground(x, z), pitch: 0, roll: 0 }); });
    this.vehicles.forEach((c) => this.placeVeh(c, 0));
    this.accent = FACTIONS[this.faction]?.palette?.accent || '#c9a227'; this.fx = new Fx(v.scene, ground); this.destruct = new Destruct(v, this.fx, { cx: this.cx, cz: this.cz, half: this.half });
    if (this.spawnVehicles) this.buildVtolPad(); else { this.vtols = []; this.buildExtraVtols(); this.vtol = this.vtols[0] || null; } this.buildRoofPads(); if (this.spawnVehicles) this.buildMechPad(); this.respawn(); this.border(); this.makeHud(); if (this.useMissions) this.buildMissions(); this.foot = new FootCombat(this); await this.foot.init(); try { this.mini = new Minimap(this); } catch (e) { console.warn('minimapa', e); }
  }
    /* Pulido 76: helipuertos en azoteas. Edificios de techo plano y huella >= 19 m (torres, bloques, centros...) llevan una plataforma H con balizas y un haz ambar;
     el VTOL (y el jugador a pie) se apoyan en el tejado: gnd() devuelve la cota del techo si se esta por encima de el. */
  buildRoofPads() {
    const v = this.v, w = v.world, s = w.spawns.player, OK = new Set(['glass_tower', 'modern_residential', 'research_center', 'research_facility', 'university', 'shopping_mall', 'terminal', 'warehouse', 'factory', 'hangar', 'military_academy']);
    const m = 28, cand = w.buildings.filter((b) => OK.has(b.archetype) && b.dimensions.height >= 14 && Math.min(b.dimensions.width, b.dimensions.depth) >= 19 && roofOk(b, FACTIONS[w.faction]) && Math.abs(b.position.x - this.cx) < this.half - m && Math.abs(b.position.z - this.cz) < this.half - m);
    cand.sort((a, b) => (b.dimensions.height - a.dimensions.height) || (a.id < b.id ? -1 : 1)); const near = cand.slice().sort((a, b) => Math.hypot(a.position.x - s.x, a.position.z - s.z) - Math.hypot(b.position.x - s.x, b.position.z - s.z))[0];
    const sp = (v.servicePads || []).filter((r) => Math.abs(r.x - this.cx) < this.half && Math.abs(r.z - this.cz) < this.half).length, gap = this.whole ? 140 : 60, max = Math.max(1, (this.whole ? 6 : 3) - sp), pick = []; if (near) pick.push(near); for (const b of cand) { if (pick.length >= max) break; if (pick.every((q) => Math.hypot(q.position.x - b.position.x, q.position.z - b.position.z) > gap)) pick.push(b); }
    this.roofPads = (v.servicePads || []).slice(); const have = new Set(this.roofPads.map((r) => r.id)), keep = pick.filter((b) => !have.has(b.id));
    for (const b of keep) { const m = makeRoofPad(b, { F: FACTIONS[w.faction] }); this.grp.add(m.group); this.roofPads.push(m.data); }
    /* Pulido 89: la caseta tambien se usa para salir del interior a la azotea (controller.exitRoof) */
    v.roofDoors = new Map(this.roofPads.map((r) => { const lx = r.door.x - r.hut.x, wx = r.x + r.door.x * r.c + r.door.z * r.s, wz = r.z - r.door.x * r.s + r.door.z * r.c; return [r.id, { x: wx, y: r.top, z: wz, yaw: Math.atan2(-(lx * r.c), -(-lx * r.s)) }]; }));
  }
  /* cota de techo de un edificio con helipuerto bajo (x,z) si se esta a su altura o por encima; null si no */
  roofAt(x, z, y) { const L = this.roofPads; if (!L) return null; for (const r of L) { if (y < r.top - .9) continue; const dx = x - r.x, dz = z - r.z, lx = dx * r.c - dz * r.s, lz = dx * r.s + dz * r.c; if (Math.abs(lx) < r.hw && Math.abs(lz) < r.hd) return r.top + (Math.hypot(dx, dz) < (r.padR || 8.2) ? .3 : 0); } return null; }
  /* empuja al jugador fuera de la caseta (solo si esta a la altura del tejado) */
  roofPush(p) { const L = this.roofPads; if (!L) return; for (const r of L) { if (p.y < r.top - .9 || p.y > r.top + 2.2) continue; const dx = p.x - r.x, dz = p.z - r.z, lx = dx * r.c - dz * r.s, lz = dx * r.s + dz * r.c, h = r.hut, hx = h.hx + .45, hz = h.hz + .45, ux = lx - h.x, uz = lz - h.z;
      if (Math.abs(ux) < hx && Math.abs(uz) < hz) { let nx = 0, nz = 0; if (hx - Math.abs(ux) < hz - Math.abs(uz)) nx = Math.sign(ux || 1) * (hx - Math.abs(ux)); else nz = Math.sign(uz || 1) * (hz - Math.abs(uz)); p.x += nx * r.c + nz * r.s; p.z += -nx * r.s + nz * r.c; } } }
  /* puerta de azotea cercana al jugador (a pie, sobre el tejado) */
  roofDoorNear(p, d = 2.6) { const L = this.roofPads; if (!L || this.veh) return null; for (const r of L) { if (Math.abs(p.y - (r.top + (Math.hypot(p.x - r.x, p.z - r.z) < 8.2 ? .3 : 0))) > 1.4) continue; const wx = r.x + r.door.x * r.c + r.door.z * r.s, wz = r.z - r.door.x * r.s + r.door.z * r.c; if (Math.hypot(p.x - wx, p.z - wz) < d) return r; } return null; }
  enterRoof(r) { const ok = this.v.enterBuilding && this.v.enterBuilding(r.id, { floor: 'top' }); if (ok === false || !this.v.enterBuilding) { this.say('La puerta está cerrada'); return; } this._wasInt = true; this.grp.visible = false; this.say(''); }
  resumeFromInterior() { if (!this._wasInt) return; this._wasInt = false; this.grp.visible = true; const q = this.v.pos, p = this.p; p.x = q.x; p.z = q.z; p.y = Math.max(this.ground(q.x, q.z), q.y - 1.7); p.vx = p.vz = p.vy = 0; this.camYaw = this.v.yaw; this.say(''); }
  gnd(x, z, y) { const r = this.roofAt(x, z, y); return r === null ? this.ground(x, z) : r; }
  /* helipuerto con el VTOL: busca un solar plano y libre cerca del inicio */
  /* solar plano y libre (radio 'clear') cerca del inicio y lejos de otros helipuertos */
  findSite(clear, from = 14) { const v = this.v, w = v.world, s = w.spawns.player; for (let r = from; r <= 110; r += 8) for (let a = 0; a < 24; a++) { const x = s.x + Math.cos(a * .2618) * r, z = s.z + Math.sin(a * .2618) * r, q = { x, y: this.ground(x, z), z }; v.collide(q, clear); if (q.x === x && q.z === z && w.terrain.slopeAt(x, z) < .06 && Math.abs(x - this.cx) < this.half - clear - 8 && Math.abs(z - this.cz) < this.half - clear - 8 && this.used.every((u) => Math.hypot(u.x - x, u.z - z) > u.r + clear + 4)) { this.used.push({ x, z, r: clear }); return { x, z }; } } return null; }
  buildVtolPad() { const v = this.v, w = v.world, s = w.spawns.player; let site = this.findSite(9);
    site = site || { x: s.x + 20, z: s.z }; const y = this.ground(site.x, site.z), pad = new THREE.Group(); pad.position.set(site.x, y + .06, site.z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(8, 40), new THREE.MeshStandardMaterial({ color: '#3a3f46', roughness: .9 })); disc.rotation.x = -Math.PI / 2; pad.add(disc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.6, 7.2, 40), new THREE.MeshBasicMaterial({ color: '#e0a33a' })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; pad.add(ring);
    for (const [bx, bz, w2, d2] of [[-1.6, 0, .6, 4.4], [1.6, 0, .6, 4.4], [0, 0, 3.2, .6]]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w2, d2), new THREE.MeshBasicMaterial({ color: '#e0a33a' })); b.rotation.x = -Math.PI / 2; b.position.set(bx, .03, bz); pad.add(b); }
    this.grp.add(pad); const geo = buildVtol(), hd = Math.atan2(this.cx - site.x, this.cz - site.z); this.grp.add(geo.group);
    this.vtol = this.makeVtol(geo, site, hd, y); this.vtols = [this.vtol]; this.placeVtol(0, this.vtol); this.buildExtraVtols(); }
  makeVtol(geo, site, hd, y, id = 'VTOL') { return { id, kind: 'vtol', geo, home: { x: site.x, z: site.z, hd }, st: { x: site.x, y: y + VTOL.clear, z: site.z, hd, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, fan: 0, onGround: true, speed: 0 } }; }
  /* Pulido 89: VTOL tambien en el espaciopuerto (uno en cada circulo de aterrizaje, junto al anillo) y en cada aerodromo (en las plazas del apron) */
  buildExtraVtols() {
    const w = this.v.world, sites = [], near = (x, z) => this.vtols.some((q) => Math.hypot(q.home.x - x, q.home.z - z) < 14);
    for (const b of w.buildings) { if (b.archetype !== 'landing_pad') continue; const L = padLayout(b.dimensions.width, b.dimensions.depth, b.ring || undefined), cs = Math.cos(b.rotation), sn = Math.sin(b.rotation);
      for (const c of L.circles) { const lx = c.x, lz = c.z + (c.r > 20 ? c.r * .62 : 0), x = b.position.x + cs * lx + sn * lz, z = b.position.z - sn * lx + cs * lz; sites.push({ x, z, hd: b.rotation + Math.PI, y: b.position.y + .5, src: 'dropport' }); } }
    for (const a of w.airfields || []) { let n = 0; for (const ap of a.aprons || []) for (const st of (ap.stands || [])) { if (n >= 2) break; if (st.size && st.size !== 'fighter' && st.size !== 'vtol' && st.size !== 'small') continue; sites.push({ x: st.x, z: st.z, hd: st.heading || 0, y: a.runways && a.runways[0] ? a.runways[0].elevation : null, src: 'airfield' }); n++; } }
    let k = 0; for (const s of sites) { if (near(s.x, s.z) || sites.length > 10 && k >= 10) continue; const q = { x: s.x, z: s.z }; this.v.collide(q, 3); if (Math.hypot(q.x - s.x, q.z - s.z) > 1.5) continue; const y = this.ground(s.x, s.z), geo = buildVtol(); this.grp.add(geo.group); const c = this.makeVtol(geo, s, s.hd, y, 'VTOL ' + (s.src === 'dropport' ? 'espaciopuerto' : 'aeródromo')); this.vtols.push(c); this.placeVtol(0, c); k++; }
  }
  buildMechPad() { const v = this.v, s = v.world.spawns.player, site = this.findSite(12, 20) || { x: s.x - 24, z: s.z + 6 }, y = this.ground(site.x, site.z), pad = new THREE.Group(); pad.position.set(site.x, y + .06, site.z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(11, 40), new THREE.MeshStandardMaterial({ color: '#34383f', roughness: .9 })); disc.rotation.x = -Math.PI / 2; pad.add(disc); const ring = new THREE.Mesh(new THREE.RingGeometry(9.2, 10, 40), new THREE.MeshBasicMaterial({ color: '#c0392b' })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; pad.add(ring);
    this.grp.add(pad); const geo = buildMech(this.accent), hd = Math.atan2(this.cx - site.x, this.cz - site.z); this.grp.add(geo.group);
    this.mech = { id: 'BattleMech', kind: 'mech', reach: 9, geo, home: { x: site.x, z: site.z, hd }, st: { x: site.x, y, z: site.z, hd, torso: hd, v: 0, vy: 0, fuel: MECH.fuelMax, phase: 0, onGround: true, speed: 0 }, aimPitch: 0 }; this.placeMech(0); }
  placeMech(dt) { const c = this.mech, st = c.st; c.geo.group.position.set(st.x, st.y, st.z); c.geo.pose(st, c.aimPitch, this.veh === c && this.v.keys.Space && st.fuel > 0, (this._t = (this._t || 0) + dt)); c.geo.group.updateMatrixWorld(true); }
  /* Pulido 75: coche del jugador contra otros coches jugables y contra el trafico/aparcados del mapa; el trafico cede el paso (se detiene mientras haya un coche delante) */
  carContacts(c, dt) {
    const st = c.st, near = [], T = this.v.traffic, items = T && T.items;
    for (const o of this.vehicles) if (o !== c) near.push(o);
    if (items) for (const it of items) { if (it.stolen || it.x === undefined || (it.x - st.x) ** 2 + (it.z - st.z) ** 2 > 196) continue; near.push({ x: it.x, z: it.z, hd: it.hd, v: it.v || 0, half: 2.2, fixed: true, it }); }
    const r = resolveCars(st, near, { aHalf: c.half || 2.1 }); st.hd = ((st.hd + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    for (const o of r.who) if (o.it) { o.it.v = 0; o.it.hitT = 1.2; } else { o.st.steer = 0; }
    if (items) { const fx = Math.sin(st.hd), fz = Math.cos(st.hd); for (const o of near) { if (!o.it) continue; const dx = o.x - st.x, dz = o.z - st.z, d = Math.hypot(dx, dz); if (d < 9 && (dx * fx + dz * fz) > d * .5 && (o.v || 0) < 8) o.it.v = Math.min(o.it.v || 0, 0); } }
    if (r.hit > 2) { this.bump = Math.max(this.bump || 0, Math.min(1, r.hit / 18)); if (r.hit > 9 && this.fx) this.fx.spark(st.x + Math.sin(st.hd) * 2, this.ground(st.x, st.z) + .7, st.z + Math.cos(st.hd) * 2, 6); if (r.hit > 6) this.say(r.hit > 14 ? '¡Choque fuerte!' : 'Choque'); }
    return r;
  }
  mechHud() { const st = this.mech.st; return `${Math.round(Math.abs(st.v) * 3.6)} km/h · jets ${Math.round(st.fuel)}% · derribados ${this.destruct.destroyed}/${this.destruct.total}`; }
  /* rayo de apuntado desde la camara por el centro de la pantalla */
  aimRay() { const v = this.v, o = v.cam.position.clone(), d = new THREE.Vector3(); v.cam.getWorldDirection(d); const o2 = { x: o.x + d.x * 22, y: o.y + d.y * 22, z: o.z + d.z * 22 }; /* empieza tras el mech */ const hit = this.destruct.raycast(o2, d, 900); const far = hit ? hit.point : { x: o.x + d.x * 500, y: o.y + d.y * 500, z: o.z + d.z * 500 }; return { d, hit, far }; }
  mechTick(c, dt) {
    const v = this.v, k = v.keys, st = c.st, m = this.mech; const aim = this.camYaw + Math.PI;
    mechStep(st, { f: (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), turn: (k.KeyA ? 1 : 0) - (k.KeyD ? 1 : 0), jet: k.Space, run: k.ShiftLeft || k.ShiftRight, aim }, dt, this.ground, (q, r) => v.collide(q, r));
    if (clampSlice(st, this.cx, this.cz, this.half - 6)) { st.v *= .5; this.say('Límite del mapa jugable'); }
    m.geo.group.updateMatrixWorld(true); const { hit, far } = this.aimRay(); const mz = m.geo.muzzle(0), hz = Math.hypot(far.x - mz.x, far.z - mz.z) || 1; c.aimPitch = Math.max(-.5, Math.min(.6, Math.atan2(far.y - mz.y, hz)));
    this.target = hit && hit.entry ? hit.entry : null; this.cool -= dt; this.volleyT -= dt;
    if (this.fire.l) {
      for (let i = 0; i < 2; i++) { const a = m.geo.muzzle(i), dir = { x: far.x - a.x, y: far.y - a.y, z: far.z - a.z }, L = Math.hypot(dir.x, dir.y, dir.z) || 1, d1 = { x: dir.x / L, y: dir.y / L, z: dir.z / L }, h2 = this.destruct.raycast({ x: a.x, y: a.y, z: a.z }, d1, 700), b = h2 ? h2.point : { x: a.x + d1.x * 600, y: a.y + d1.y * 600, z: a.z + d1.z * 600 };
        this.fx.beam(a, b, '#ff3b2a', .35); if (h2) { this.fx.spark(b.x, b.y, b.z, 2); if (h2.entry) this.destruct.damage(h2.entry, 150 * dt, b); } } }
    if (this.volley > 0 && this.volleyT <= 0) { this.volley--; this.volleyT = .14; const a = m.geo.muzzle(2), jit = 4; const tp = { x: far.x + (Math.random() - .5) * jit, y: far.y + (Math.random() - .5) * jit * .5, z: far.z + (Math.random() - .5) * jit }; const dir = new THREE.Vector3(tp.x - a.x, tp.y - a.y, tp.z - a.z).normalize(); this.missiles.push({ p: a.clone(), v: dir.clone().multiplyScalar(50).add(new THREE.Vector3((Math.random() - .5) * 8, 10 + Math.random() * 6, (Math.random() - .5) * 8)), tp, age: 0 }); }
    const tg = this.target; this.tgtEl.textContent = tg ? `${tg.b.archetype || 'edificio'} · ${Math.round(this.destruct.ratio(tg) * 100)}%` : '';
  }
  /* Pulido 77: misiones (traslado de organo/paciente, infiltracion por la azotea). M = empezar la siguiente / abandonar. */
  buildMissions() {
    const v = this.v, w = v.world, s = w.spawns.player, by = new Map(w.buildings.map((b) => [b.id, b])), svc = new Map((w.services || []).map((q) => [q.buildingId, q]));
    const pads = (this.roofPads || []).map((r) => { const b = by.get(r.id), q = svc.get(r.id); return { id: r.id, x: r.x, z: r.z, top: r.top, archetype: b && b.archetype, hospital: !!(q && q.kind === 'hospital'), name: q && q.name }; });
    const lz = []; for (let i = 0; i < 8; i++) { const a = i * 2.4 + .7, d = 70 + (i % 4) * 28; let x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; const q = { x, y: this.ground(x, z), z }; v.collide(q, 3); q.y = this.ground(q.x, q.z); if (Math.abs(q.x - this.cx) < this.half - 22 && Math.abs(q.z - this.cz) < this.half - 22) lz.push(q); }
    this.missions = planMissions({ seed: w.seed, pads, lz, cx: this.cx, cz: this.cz, half: this.half }); this.mrun = null; this.mnext = 0; this.credits = 0;
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#ffd36a', transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 90, 20, 1, true), mat); beam.position.y = 45; g.add(beam); const ring = new THREE.Mesh(new THREE.RingGeometry(5.5, 6.4, 40), mat); ring.rotation.x = -Math.PI / 2; ring.position.y = .4; g.add(ring); g.visible = false; this.grp.add(g); this.mBeam = g;
    const ic = v.interior; if (ic) { ic.onEnter = (b, plan) => this.missionEnter(b, plan); ic.onItem = (it) => this.mrun && this.mrun.event('item', { id: it.id }); ic.onExit = (id) => this.mrun && this.mrun.event('exit', { id }); }
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:14px;top:14px;max-width:340px;pointer-events:none;font:13px system-ui,sans-serif;color:#fff;text-shadow:0 0 4px #000,0 0 8px #000;line-height:1.35'; document.body.appendChild(d); this.mhud = d;
  }
  onEnemyKilled(e) { if (this.mrun && this.mrun.status === 'active' && this.mrun.m.id === e.tag) this.mrun.event('kill'); }
  onFootDeath() { if (this.mrun && this.mrun.status === 'active' && this.mrun.m.kind === 'combat') { this.foot.clear(this.mrun.m.id); this.mrun.abandon(); this.mrun = null; this.say('Misión fallida: te han abatido'); } }
  missionKey() { if (!this.missions || !this.missions.length) { this.say('No hay misiones en esta zona'); return; } if (this.mrun && this.mrun.status === 'active') { this.mrun.abandon(); this.foot && this.foot.clear(this.mrun.m.id); this.mrun = null; this.say('Misión abandonada'); return; } const m = this.missions[this.mnext % this.missions.length]; this.mnext++; this.mrun = new MissionRun(m); if (m.spawns && this.foot) this.foot.spawnMission(m); this.say(m.title + ': ' + m.blurb); }
  /* al entrar en el edificio objetivo se coloca el objeto de datos (el plano se regenera de forma determinista, asi que se vuelve a poner cada vez) */
  missionEnter(b, plan) {
    const r = this.mrun; if (!r || r.status !== 'active' || r.m.kind !== 'infil' || r.m.buildingId !== b.id) return; r.event('enter', { id: b.id }); if (!r.stage || r.stage.type !== 'item') return;
    const k = planeFloor(plan), d = pickDataRoom(plan, k); if (!d) return; const f = plan.floor(k); { const old = f.items.find((q) => q.id === 'mission_data'); if (old) old.taken = false; } if (!f.items.some((q) => q.id === 'mission_data')) f.items.push({ id: 'mission_data', type: 'mission', label: 'datos del servidor', x: d.x, z: d.z, y: f.y, room: d.room.id, taken: false });
    const c = Math.cos(b.rotation), sn = Math.sin(b.rotation), st = r.stages.find((q) => q.type === 'item'); st.x = b.position.x + d.x * c + d.z * sn; st.z = b.position.z - d.x * sn + d.z * c; st.y = b.position.y + f.y;
  }
  missionTick(dt) {
    const r = this.mrun, el = this.mhud; if (!el) return; const v = this.v, p = this.p;
    if (!r) { this.mBeam.visible = false; el.textContent = this.missions && this.missions.length ? `M: misión disponible · ${this.missions[this.mnext % this.missions.length].title}` + (this.credits ? ` · ${this.credits} C-bills` : '') : ''; return; }
    const was = r.status, n = r.log.length; if (r.status === 'active') r.update(dt, { x: p.x, y: p.y, z: p.z });
    for (let i = n; i < r.log.length; i++) this.say(r.log[i]); if (was === 'active' && r.status === 'done') { this.credits += r.m.reward; if (this.foot && r.m.unlock) this.foot.unlock(r.m.unlock, r.m.ammo); } if (was === 'active' && r.status === 'failed' && this.foot) this.foot.clear(r.m.id); if (was === 'active' && r.status !== 'active') this.mDone = 6;
    if (r.status !== 'active') { this.mBeam.visible = false; this.mDone = (this.mDone || 0) - dt; el.textContent = r.status === 'done' ? `✔ ${r.m.title} cumplida · ${this.credits} C-bills` : r.status === 'failed' ? `✘ ${r.m.title} fallida` : ''; if (this.mDone <= 0 && !this.veh) { this.mrun = null; } return; }
    const t = r.target(), inside = v.interior && v.interior.active; let line = `${r.m.title}\n${r.stage.label}` + (r.stage.type === 'kill' ? ` · quedan ${r.stage.left}` : '');
    if (t) { const b = bearing(p, t, this.camYaw), ar = Math.abs(b.rel) < .35 ? '↑' : Math.abs(b.rel) > 2.6 ? '↓' : b.rel > 0 ? (b.rel > 1.2 ? '→' : '↗') : (b.rel < -1.2 ? '←' : '↖'); line += `\n${ar} ${Math.round(b.dist)} m` + (Math.abs(b.dy) > 3 ? (b.dy > 0 ? ` · ${Math.round(b.dy)} m más arriba` : ` · ${Math.round(-b.dy)} m más abajo`) : ''); this.mBeam.position.set(t.x, t.y, t.z); this.mBeam.visible = !inside; this.mBeam.children[0].material.opacity = .22 + .12 * Math.sin(performance.now?.() / 250 || 0); } else this.mBeam.visible = false;
    if (r.cargo) line += `\nCarga: ${r.cargo}`; if (r.timed) line += `\nTiempo: ${clock(r.left)}`; el.innerHTML = ''; for (const [i, l] of line.split('\n').entries()) { const q = document.createElement('div'); q.textContent = l; if (i === 0) q.style.cssText = 'font-weight:700;font-size:15px;color:#ffd36a'; el.appendChild(q); }
  }
  startVolley() { if (this.veh && this.veh.kind === 'mech' && this.volley <= 0 && this.cool <= 0) { this.volley = 6; this.volleyT = 0; this.cool = 4; } }
  missileTick(dt) { const a = this.missiles; for (let i = a.length - 1; i >= 0; i--) { const q = a[i]; q.age += dt; const tv = new THREE.Vector3(q.tp.x - q.p.x, q.tp.y - q.p.y, q.tp.z - q.p.z), dist = tv.length(); tv.normalize(); const sp = Math.min(95, q.v.length() + 60 * dt); q.v.lerp(tv.multiplyScalar(sp), Math.min(1, 3.2 * dt)).setLength(sp); const np = q.p.clone().addScaledVector(q.v, dt), seg = np.clone().sub(q.p), L = seg.length(); let boom = dist < 2.5 || q.age > 6 || np.y < this.ground(np.x, np.z) + .3;
      if (!boom && L > 0) { const h = this.destruct.raycast({ x: q.p.x, y: q.p.y, z: q.p.z }, { x: seg.x / L, y: seg.y / L, z: seg.z / L }, L + .5); if (h) { boom = true; np.set(h.point.x, h.point.y, h.point.z); } }
      this.fx.smokeAt(q.p.x, q.p.y, q.p.z, .35, 1.6); this.fx.spark(q.p.x, q.p.y, q.p.z, 1, .5); q.p.copy(np);
      if (boom) { this.fx.explode(np.x, np.y, np.z, 1.2); this.destruct.splash(np.x, np.y, np.z, 14, 380); a.splice(i, 1); } } }
  placeVtol(dt, c = this.vtol) { const st = c.st; c.geo.update(dt, st, this.veh === c ? 1 : Math.max(0, 1 - (c._idle = (c._idle || 0) + dt) * .5)); c.geo.group.position.set(st.x, st.y - VTOL.clear, st.z); c.geo.group.rotation.set(st.pitch, st.hd, st.roll, 'YXZ'); }
  border() { if (this.whole) return; const v = this.v, h = this.half, pts = [], steps = 40, g = (x, z) => this.ground(x, z) + .3, at = (t) => { const u = ((t % 4) + 4) % 4, f = u % 1; return [[-h + 2 * h * f, -h], [h, -h + 2 * h * f], [h - 2 * h * f, h], [-h, h - 2 * h * f]][Math.floor(u)]; };
    const pos = [], idx = []; for (let i = 0; i <= steps * 4; i++) { const [x, z] = at(i / steps), X = this.cx + x, Z = this.cz + z, y = g(X, Z); pos.push(X, y - 1, Z, X, y + 9, Z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    const cur = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying float vy; void main(){ vy = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); vh = vec2(position.x, position.z); }'.replace('varying float vy;', 'varying float vy; varying vec2 vh;'), fragmentShader: 'varying float vy; varying vec2 vh; uniform float t; void main(){ float s = step(.5, fract((vh.x + vh.y) * .08 + t * .15)); gl_FragColor = vec4(1., .35, .15, .16 + .1 * s); }' }));
    cur.frustumCulled = false; this.grp.add(cur); this.curtain = cur; }
  makeHud() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;pointer-events:none;font:14px system-ui,sans-serif;color:#fff;text-shadow:0 0 4px #000,0 0 8px #000;text-align:center;padding-bottom:18px'; d.innerHTML = '<div id="pp" style="font-size:18px;min-height:24px"></div><div id="pm" style="min-height:20px;color:#ffd36a"></div><div id="pc" style="opacity:.8;margin-top:4px;font-size:12px"></div>'; document.body.appendChild(d); this.hud = d;
    const sp = document.createElement('div'); sp.style.cssText = 'position:fixed;right:18px;bottom:18px;pointer-events:none;font:700 38px system-ui,sans-serif;color:#fff;text-shadow:0 0 6px #000;text-align:right;display:none'; document.body.appendChild(sp); this.spd = sp;
    const cr = document.createElement('div'); cr.style.cssText = 'position:fixed;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;pointer-events:none;display:none;border:2px solid #ff5a3c;border-radius:50%;box-shadow:0 0 6px #000;'; cr.innerHTML = '<div style="position:absolute;left:11px;top:11px;width:4px;height:4px;background:#ff5a3c;border-radius:50%"></div>'; document.body.appendChild(cr); this.cross = cr;
    const tg = document.createElement('div'); tg.style.cssText = 'position:fixed;left:50%;top:calc(50% + 28px);transform:translateX(-50%);pointer-events:none;display:none;font:600 13px system-ui,sans-serif;color:#fff;text-shadow:0 0 4px #000;text-align:center'; document.body.appendChild(tg); this.tgtEl = tg; }
  respawn() { const s = this.v.world.spawns.player; this.exitVeh(true); Object.assign(this.p, { x: s.x, z: s.z, y: this.ground(s.x, s.z), vx: 0, vz: 0, vy: 0, onGround: true, hd: 0 }); this.camYaw = Math.PI; this.camPitch = -.25; this.v.yaw = this.camYaw; this.v.pitch = this.camPitch; }
  nearVeh(r = 4.5) { let best = null, bd = 1e9; for (const c of this.vehicles.concat(this.vtols || [], this.mech ? [this.mech] : [])) { const rr = c.reach || r, d = (c.st.x - this.p.x) ** 2 + (c.st.z - this.p.z) ** 2 + (c.kind === 'vtol' ? ((c.st.y - VTOL.clear - this.p.y) * .5) ** 2 : 0); if (d < rr * rr && d < bd) { bd = d; best = c; } } return best; }
  interact() { if (this.veh) { this.exitVeh(); return; } const rd = this.roofDoorNear(this.p); if (rd) { this.enterRoof(rd); return; } const c = this.nearVeh(); if (c) { this.enterVeh(c); return; } const pk = this.parkedNear(); if (pk) this.startHijack(pk); }
  /* Pulido 89: cualquier coche aparcado (props 'car' y trafico aparcado) se puede robar: mantener E = forzar la cerradura y puentear; la tirada depende de la habilidad (0-10) */
  parkedNear(r = 3.6) {
    const v = this.v, p = this.p, T = v.traffic; let best = null, bd = r * r;
    if (T) for (const it of T.items) { if (it.state !== 'parked' || it.stolen) continue; const d = (it.x - p.x) ** 2 + (it.z - p.z) ** 2; if (d < bd) { bd = d; best = { kind: 'traffic', ref: it, x: it.x, z: it.z, hd: it.hd, model: it.model }; } }
    for (const pk of v._parked || []) for (const [q] of pk.list) { if (q.stolen) continue; const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; best = { kind: 'prop', ref: q, x: q.x, z: q.z, hd: q.rot, model: pk.m }; } }
    return best;
  }
  hijackChance() { return Math.max(.2, Math.min(.95, .4 + .06 * this.skill)); }
  startHijack(c) {
    if (this.hj || (c.ref.coolUntil || 0) > performance.now()) { if (!this.hj) this.say('La alarma sigue sonando: espera un momento'); return; }
    this.hj = { c, t: 0, need: 2.6 }; this.say('Forzando la cerradura… mantén E');
  }
  hijackTick(dt) {
    const h = this.hj; if (!h) return; const k = this.v.keys;
    if (this.veh || !k.KeyE || Math.hypot(h.c.x - this.p.x, h.c.z - this.p.z) > 4.4) { this.hj = null; this.say('Has dejado el coche'); return; }
    h.t += dt; if (h.t < h.need) return; this.hj = null; const ok = Math.random() < this.hijackChance(), ref = h.c.ref;
    if (this.onHijack) try { this.onHijack({ ok, skill: this.skill }); } catch (e) { /* anfitrion */ }
    if (!ok) { ref.coolUntil = performance.now() + 4000; this.bump = Math.max(this.bump || 0, .35); this.foot && this.foot.sfx && this.foot.sfx.unlock && 0; this.say('¡Se ha disparado la alarma! No has conseguido puentearlo (' + Math.round(this.hijackChance() * 100) + ' %)'); return; }
    this.stealCar(h.c); this.say('Has puenteado el coche. ' + 'W/S acelerar y frenar, A/D girar, Espacio freno de mano, E bajar');
  }
  stealCar(c) {
    const list = this.carList; if (!list || !list.length) return; const m = list[Math.abs(c.model | 0) % list.length], v = this.v;
    const mesh = new THREE.Mesh(m.geo, carMaterial(m.map)); mesh.castShadow = true; mesh.receiveShadow = false; this.grp.add(mesh);
    const car = { id: m.id, L: m.L, half: Math.max(1.8, Math.min(3, (m.L || 4.2) / 2)), mesh, st: { x: c.x, z: c.z, hd: c.hd, v: 0, steer: 0 }, y: this.ground(c.x, c.z), pitch: 0, roll: 0, stolen: true };
    if (c.kind === 'traffic') c.ref.stolen = true; else { c.ref.stolen = true; v.hideParkedProp(c.ref); }
    this.vehicles.push(car); this.placeVeh(car, 0); this.stolen.push(car);
    while (this.stolen.length > 16) { const o = this.stolen.shift(); if (o === this.veh) { this.stolen.push(o); break; } const i = this.vehicles.indexOf(o); if (i >= 0) this.vehicles.splice(i, 1); o.mesh.removeFromParent(); }
    this.enterVeh(car);
  }
  enterVeh(c) { this.veh = c; if (c.kind === 'mech') { this.v.pitch = -.15; this.say('BattleMech: W/S andar · A/D girar piernas · ratón apunta el torso · Mayús correr · Espacio jets · clic izq. láseres · clic der./F misiles · E bajar'); } else if (c.kind === 'vtol') { c._idle = 0; this.v.pitch = -.2; this.say('VTOL: Espacio subir · C/Ctrl bajar · W/S adelante/atrás · A/D girar · Mayús turbo · aterriza (también en las azoteas con H ámbar) y pulsa E para bajar'); } else { c.st.v = 0; this.say('Conduciendo: W/S acelerar y frenar, A/D girar, Espacio freno de mano, E bajar'); } }
  exitVeh(quiet) { const c = this.veh; if (!c) return; this.fire.l = false; if (c.kind === 'mech' && quiet) { Object.assign(c.st, { x: c.home.x, z: c.home.z, hd: c.home.hd, torso: c.home.hd, y: this.ground(c.home.x, c.home.z), v: 0, vy: 0, fuel: MECH.fuelMax, onGround: true, speed: 0 }); this.veh = null; this.placeMech(0); return; } if (c.kind === 'mech' && !quiet && !c.st.onGround) { this.say('Aterriza para bajar'); return; } if (c.kind === 'vtol' && !quiet && !(c.st.onGround && c.st.speed < 3)) { this.say('Aterriza para bajar'); return; } if (c.kind === 'vtol' && quiet) { Object.assign(c.st, { x: c.home.x, z: c.home.z, hd: c.home.hd, y: this.ground(c.home.x, c.home.z) + VTOL.clear, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, fan: 0, onGround: true, speed: 0 }); this.veh = null; this.placeVtol(0, c); return; } const side = c.st.hd + Math.PI / 2; this.p.x = c.st.x + Math.sin(side) * 2.4; this.p.z = c.st.z + Math.cos(side) * 2.4; const q = { x: this.p.x, y: c.kind === 'vtol' ? c.st.y - VTOL.clear : 0, z: this.p.z }; this.v.collide(q, .5); this.p.x = q.x; this.p.z = q.z; this.p.y = c.kind === 'vtol' ? this.gnd(this.p.x, this.p.z, c.st.y - VTOL.clear + .5) : this.ground(this.p.x, this.p.z); this.p.vx = this.p.vz = this.p.vy = 0; this.p.hd = c.st.hd; c.st.v = 0; this.veh = null; if (!quiet) this.say(''); }

  /* ---- Pulido 96: primera persona (a pie) y vista desde la cabina (coche, VTOL, mech) ---- */
  toggleView() { this.fp = !this.fp; try { localStorage.setItem('bt_fp', this.fp ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } this.say(this.fp ? 'Vista en primera persona' : 'Vista en tercera persona'); }
  eyePos() {
    const p = this.p, c = this.veh, T = this._eye || (this._eye = new THREE.Vector3());
    if (!c) { const sp = this.item && this.item.mode === 'walk' ? Math.min(1, (this.item.sp || 0) / 4) : 0; this.bobT += (this._dt || .016) * (7 + sp * 3) * sp; return T.set(p.x, p.y + 1.62 + Math.sin(this.bobT) * .035 * sp, p.z); }
    if (c.kind === 'vtol') { c.geo.group.updateMatrixWorld(true); return c.geo.group.localToWorld(T.set(0, 2.72, 2.5)); }
    if (c.kind === 'mech') { c.geo.group.updateMatrixWorld(true); c.geo.head.getWorldPosition(T); const a = this.camYaw + Math.PI; return T.set(T.x + Math.sin(a) * .9, T.y + .35, T.z + Math.cos(a) * .9); }
    c.mesh.updateMatrixWorld(true); const L = c.L || 4.4, left = !this.v.world || this.v.world.drive !== 'left'; return c.mesh.localToWorld(T.set((left ? 1 : -1) * L * .105, L * .27, -L * .02)); /* volante a la izquierda si se conduce por la derecha */
  }
  fpCamera(dt) {
    const v = this.v, cam = v.cam; this._dt = dt; if (!this._near0) this._near0 = cam.near; if (cam.near !== .12) { cam.near = .12; cam.updateProjectionMatrix(); }
    const e = this.eyePos(), cp = Math.cos(this.camPitch), sx = this.bump > .01 ? (Math.random() - .5) * this.bump * .35 : 0; if (this.bump > .01) this.bump *= Math.max(0, 1 - dt * 5);
    cam.position.set(e.x + sx, e.y + sx, e.z + sx); cam.lookAt(cam.position.x - Math.sin(this.camYaw) * cp, cam.position.y + Math.sin(this.camPitch), cam.position.z - Math.cos(this.camYaw) * cp); cam.updateMatrixWorld(true); v.pos.copy(cam.position);
    if (!this.veh && this.foot && this.foot.fpHand) this.foot.fpHand(dt); this.cockpit();
  }
  /* marco de la cabina (SVG) y volante: solo dentro de un vehiculo en primera persona */
  cockpit() {
    if (typeof document === 'undefined' || !document.body) return; const k = this.veh ? this.veh.kind : ''; if (!this.cock) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:14;display:none'; document.body.appendChild(d); this.cock = d; }
    if (!k) { this.cock.style.display = 'none'; return; } this.cock.style.display = 'block';
    if (this._ck !== k) { this._ck = k; this.cock.innerHTML = cockpitSvg(k); this._wheel = this.cock.querySelector('#ckw'); }
    if (this._wheel && k === 'car') this._wheel.style.transform = `rotate(${(-this.veh.st.steer * 240).toFixed(1)}deg)`;
  }
  say(t) { this.msg = t; this.msgT = t ? 6 : 0; }
  placeVeh(c, dt) { const g = this.ground, st = c.st, fx = Math.sin(st.hd), fz = Math.cos(st.hd), h = c.L * .35, yf = g(st.x + fx * h, st.z + fz * h), yb = g(st.x - fx * h, st.z - fz * h), y = (yf + yb) / 2, pitch = Math.atan2(yf - yb, h * 2);
    c.y += (y - c.y) * Math.min(1, dt ? 14 * dt : 1); c.pitch += (pitch - c.pitch) * Math.min(1, dt ? 10 * dt : 1); c.roll += ((-st.steer * st.v * .006) - c.roll) * Math.min(1, dt ? 6 * dt : 1);
    c.mesh.position.set(st.x, c.y + .02, st.z); c.mesh.rotation.set(0, 0, 0); c.mesh.rotateY(st.hd); c.mesh.rotateX(-c.pitch); c.mesh.rotateZ(c.roll); }
  step(dt) {
    const v = this.v, k = v.keys, p = this.p; if (v.waterU) v.waterU.time.value += dt; this.curtain && (this.curtain.material.uniforms.t.value += dt);
    this.camYaw = v.yaw; this.camPitch = this.fp ? Math.max(-1.45, Math.min(1.45, v.pitch)) : Math.max(-1.1, Math.min(.5, v.pitch));
    if (this.veh && this.veh.kind === 'vtol') { const c = this.veh, st = c.st; vtolStep(st, { f: (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), yaw: (k.KeyA ? 1 : 0) - (k.KeyD ? 1 : 0), up: (k.Space ? 1 : 0) - (k.KeyC || k.ControlLeft ? 1 : 0), boost: k.ShiftLeft || k.ShiftRight }, dt, (x, z) => this.gnd(x, z, st.y - VTOL.clear), (q, r) => v.collide(q, r));
      if (clampSlice(st, this.cx, this.cz, this.half - 4)) { st.vx *= .5; st.vz *= .5; this.say('Límite del mapa jugable'); } this.placeVtol(dt, c); Object.assign(p, { x: st.x, z: st.z, y: st.y - VTOL.clear });
      if (Math.abs(v.yaw - (this._ly ?? v.yaw)) > 1e-4) this.mouseT = .9; this.mouseT = (this.mouseT || 0) - dt; if (this.mouseT <= 0 && st.speed > 5) { this.camYaw = easeYaw(this.camYaw, st.hd + Math.PI, dt * 1.4); v.yaw = this.camYaw; } this._ly = v.yaw; }
    else if (this.veh && this.veh.kind === 'mech') { const c = this.veh, st = c.st; this.mechTick(c, dt); this.placeMech(dt); Object.assign(p, { x: st.x, z: st.z, y: st.y }); }
    else if (this.veh) { const c = this.veh, st = c.st; st.y = c.y; carStep(st, { thr: k.KeyW ? 1 : 0, brake: k.KeyS ? 1 : 0, steer: (k.KeyD ? -1 : 0) + (k.KeyA ? 1 : 0), hand: k.Space }, dt, (q, r) => v.collide(q, r)); if (clampSlice(st, this.cx, this.cz, this.half - 2)) { st.v *= .5; this.say('Límite del mapa jugable'); }
      this.carContacts(c, dt); this.placeVeh(c, dt); Object.assign(p, { x: st.x, z: st.z, y: c.y }); if (Math.abs(v.yaw - (this._ly ?? v.yaw)) > 1e-4) this.mouseT = .9; this.mouseT = (this.mouseT || 0) - dt; if (this.mouseT <= 0 && Math.abs(st.v) > 3) { this.camYaw = easeYaw(this.camYaw, st.hd + Math.PI, dt * 1.6); v.yaw = this.camYaw; } this._ly = v.yaw; }
    else { this._ly = undefined; const mv = walkStep(p, { f: (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s: (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), sprint: k.ShiftLeft || k.ShiftRight, jump: k.Space, yaw: this.camYaw }, dt, (x, z) => this.gnd(x, z, p.y), (q, r) => v.collide(q, r)); this.roofPush(p); if (clampSlice(p, this.cx, this.cz, this.half - 1)) this.say('Límite del mapa jugable'); { const rd = this.roofDoorNear(p); if (rd && !this._rdHint) { this._rdHint = true; this.say('E: entrar al edificio por la azotea'); } else if (!rd) this._rdHint = false; }
      Object.assign(this.item, { x: p.x, z: p.z, hd: p.hd, dy: p.y - this.gnd(p.x, p.z, p.y), mode: mv.speed > .4 ? 'walk' : 'wait', sp: Math.max(.8, mv.speed) }); }
    this.hijackTick(dt);
    { const f = this._focus || (this._focus = { x: 0, y: 0, z: 0 }); f.x = this.p.x; f.y = this.p.y + 1.7; f.z = this.p.z; this.v.focus = this.veh ? false : f; }
    for (const c of this.vehicles) if (c !== this.veh) { if (Math.abs(c.st.v) > .1) carStep(c.st, {}, dt, (q, r) => v.collide(q, r)); this.placeVeh(c, dt); }
    for (const q of this.vtols || []) if (this.veh !== q) this.placeVtol(dt, q);
    if (this.mech && this.veh !== this.mech) this.placeMech(dt);
    this.foot && this.foot.update(dt); this.missileTick(dt); this.destruct.update(dt); this.fx.setView(v.cam, typeof innerHeight === 'number' ? innerHeight : 800); this.fx.update(dt);
    if (this.crowd) { this.crowd.update(dt); const im = Object.values(this.crowd.ims)[0]?.im; if (im) im.visible = !this.veh && !this.fp; } else if (this.fallback) { this.fallback.visible = !this.veh && !this.fp; this.fallback.position.set(p.x, p.y, p.z); }
    /* camara */
    if (this.fp) this.fpCamera(dt); else {
    if (this.cock) this.cock.style.display = 'none'; if (this._near0 && v.cam.near !== this._near0) { v.cam.near = this._near0; v.cam.updateProjectionMatrix(); }
    const tgt = { x: p.x, y: p.y + (this.veh ? (this.veh.kind === 'vtol' ? 3.6 : this.veh.kind === 'mech' ? 8.5 : 1.6) : 1.55), z: p.z }, dist = this.veh ? (this.veh.kind === 'vtol' ? 17 : this.veh.kind === 'mech' ? 25 : 7.5) : (this.foot ? this.foot.camDist() : 4.2), c3 = chaseCam(tgt, this.camYaw, this.camPitch, dist), gy = this.ground(c3.x, c3.z) + .6; if (c3.y < gy) c3.y = gy; if (this.bump > .01) { c3.x += (Math.random() - .5) * this.bump * .6; c3.y += (Math.random() - .5) * this.bump * .6; this.bump *= Math.max(0, 1 - dt * 5); } v.cam.position.set(c3.x, c3.y, c3.z); v.cam.lookAt(tgt.x, tgt.y, tgt.z); v.pos.set(c3.x, c3.y, c3.z); }
    this.missionTick(dt); if (this.mini) { this._mt = (this._mt || 0) - dt; if (this._mt <= 0) { this._mt = .05; this.mini.update(); } }
    /* hud */
    this.msgT -= dt; const pp = this.hud.querySelector('#pp'), pm = this.hud.querySelector('#pm'), pc = this.hud.querySelector('#pc'); const near = !this.veh && this.nearVeh();
    if (!this.veh && !near && !this.hj) { this._pn = (this._pn || 0) - dt; if (this._pn <= 0) { this._pn = .2; this._pk = this.parkedNear(); } } else this._pk = null;
    pp.textContent = this.veh ? '' : this.hj ? `Forzando la cerradura… ${Math.round(this.hj.t / this.hj.need * 100)} % (mantén E)` : near ? `E: subir al ${near.id}` : this._pk ? `Mantén E: forzar y puentear el coche · habilidad ${this.skill} (${Math.round(this.hijackChance() * 100)} % de éxito)` : ''; pm.textContent = this.msgT > 0 ? this.msg : ''; pc.textContent = this.veh ? 'V: vista cabina / tercera persona' : 'V: 1ª / 3ª persona · WASD mover · Mayús correr · Espacio saltar · ratón mirar (clic para capturar) · E subir/bajar · 1-5 armas · clic izq. disparar/golpear · clic der. apuntar · R recargar · Retroceso reaparecer · M misiones · N zoom del minimapa';
    this.spd.style.display = this.veh ? 'block' : 'none'; this.cross.style.display = this.veh && this.veh.kind === 'mech' ? 'block' : 'none'; this.tgtEl.style.display = this.veh && this.veh.kind === 'mech' ? 'block' : 'none'; if (this.veh) this.spd.textContent = this.veh.kind === 'mech' ? this.mechHud() : this.veh.kind === 'vtol' ? Math.round(this.veh.st.speed * 3.6) + ' km/h · ' + Math.round(this.veh.st.y - VTOL.clear - this.ground(this.veh.st.x, this.veh.st.z)) + ' m' : Math.round(Math.abs(this.veh.st.v) * 3.6) + ' km/h';
  }
  dispose() { this.cock?.remove(); if (this._near0 && this.v.cam) { this.v.cam.near = this._near0; this.v.cam.updateProjectionMatrix(); } removeEventListener('keydown', this._key); this.hud?.remove(); this.mhud?.remove(); this.mini?.dispose(); this.foot?.dispose(); this.spd?.remove(); this.cross?.remove(); this.tgtEl?.remove(); removeEventListener('mousedown', this._md); removeEventListener('mouseup', this._mu); removeEventListener('contextmenu', this._cm); this.grp?.removeFromParent(); this.destruct?.rubble?.removeFromParent(); this.fx?.dispose?.(); }
}
