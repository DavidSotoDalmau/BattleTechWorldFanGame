class_name Raids
extends RefCounted
## Incursiones en la ciudad (juego a pie): alarma, mapa urbano aleatorio, patrullas, puntos de destino y resultado.
## Traducción de ui/33-incursiones.js. Estado del mapa a pie: Raids.rc (equivale a RC); la incursión activa es S.raid.
## La batalla de mechs/CityTech y el combate a pie los montan los módulos battle/city: aquí se calculan los planes y los resultados
## (ver Hooks "raid:foot_fight" y "raid:build_battle" en godot/docs/economy-api.md).
const RW := 26
const RH := 17
const RDIRS := [[1, 0], [-1, 0], [0, 1], [0, -1]]
static var rc = null
static var last_end: Dictionary = {}  ## último informe de raid_end (title, text, lines)
static var _reg := false

static func register() -> void:
	if _reg: return
	_reg = true
	Hooks.on("days", Callable(Raids, "_on_days"))
	Hooks.on("battle:result", Callable(Raids, "_on_battle_result"))
	Hooks.on("fc:finish", Callable(Raids, "_on_fc_finish"))

static func _on_days(n = 1) -> void:
	roll(int(n))

static func _on_battle_result(res = null) -> bool:
	var B = GameState.battle
	if B != null and B.get("mission") != null and Eco.b(B.mission.get("raid")):
		result(str(res), B)
		return true
	return false

static func _on_fc_finish(res = null, why = null, fc = null) -> bool:
	if fc != null and not Eco.b(fc.get("over")) and fc.get("job") != null and Eco.b(fc.job.get("raid")):
		foot_end(str(res), why, fc)
		return true
	return false

# ---------------------------------------------------------------- mapa urbano
static func pass_(g: Array, x: int, y: int) -> bool:
	return x >= 0 and y >= 0 and x < RW and y < RH and (g[y][x] == 0 or g[y][x] == 2 or g[y][x] == 4)

static func bfs(g: Array, sx: int, sy: int) -> Dictionary:
	var d := []; var pv := []
	for y in RH:
		d.append([]); pv.append([])
		for x in RW:
			d[y].append(-1); pv[y].append(null)
	var q := [[sx, sy]]
	d[sy][sx] = 0
	var i := 0
	while i < q.size():
		var c: Array = q[i]
		i += 1
		for dd in RDIRS:
			var a: int = c[0] + dd[0]; var b: int = c[1] + dd[1]
			if pass_(g, a, b) and d[b][a] < 0:
				d[b][a] = d[c[1]][c[0]] + 1
				pv[b][a] = [c[0], c[1]]
				q.append([a, b])
	return {"d": d, "pv": pv}

static func gen(df: int, kind: String):
	var kinds := ["hg", "ds", "cc"]
	for att in 80:
		var g := []; var bk := []
		for y in RH:
			g.append([]); bk.append([])
			for x in RW:
				g[y].append(1); bk[y].append(0)
		var vx := []; var hy := []
		var x: int = 1 + Rng.rnd(2)
		while x < RW - 1:
			vx.append(x); x += 4 + Rng.rnd(3)
		var y: int = 1 + Rng.rnd(2)
		while y < RH - 1:
			hy.append(y); y += 4 + Rng.rnd(2)
		for xx in vx:
			for yy in RH: g[yy][xx] = 0
		for yy in hy:
			for xx in RW: g[yy][xx] = 0
		var xs := [-1]; xs.append_array(vx); xs.append(RW)
		var ys := [-1]; ys.append_array(hy); ys.append(RH)
		var blocks := []
		for i in xs.size() - 1:
			for j in ys.size() - 1:
				var x0: int = xs[i] + 1; var x1: int = xs[i + 1] - 1; var y0: int = ys[j] + 1; var y1: int = ys[j + 1] - 1
				if x1 < x0 or y1 < y0: continue
				blocks.append({"x0": x0, "x1": x1, "y0": y0, "y1": y1, "w": x1 - x0 + 1, "h": y1 - y0 + 1, "park": false})
		for b in blocks:
			var r := Eco.rf(); var st: int = Rng.rnd(4)
			if r < 0.14:
				b.park = true
				for yy in range(b.y0, b.y1 + 1):
					for xx in range(b.x0, b.x1 + 1): g[yy][xx] = 2
			elif r < 0.2:
				b.park = true
				for yy in range(b.y0, b.y1 + 1):
					for xx in range(b.x0, b.x1 + 1): g[yy][xx] = 4
			else:
				for yy in range(b.y0, b.y1 + 1):
					for xx in range(b.x0, b.x1 + 1): bk[yy][xx] = st
		var cand := blocks.filter(func(b): return not b.park and b.w >= 3 and b.h >= 3)
		if cand.size() < 3: continue
		var pick3 = null
		var t := 0
		while t < 40 and pick3 == null:
			t += 1
			var s: Array = Eco.shuffled(cand).slice(0, 3)
			var c := []
			for b in s: c.append([(b.x0 + b.x1) / 2.0, (b.y0 + b.y1) / 2.0])
			var ok := true
			for i in 3:
				for j in range(i + 1, 3):
					if absf(c[i][0] - c[j][0]) + absf(c[i][1] - c[j][1]) < 9: ok = false
			if ok: pick3 = s
		if pick3 == null: continue
		var doors := {}
		var bad := false
		for i in 3:
			var b: Dictionary = pick3[i]
			var k: String = kinds[i]; var val: int = 5 + i
			for yy in range(b.y0, b.y1 + 1):
				for xx in range(b.x0, b.x1 + 1): g[yy][xx] = val
			var adj := []
			for yy in range(b.y0 - 1, b.y1 + 2):
				for xx in range(b.x0 - 1, b.x1 + 2):
					if xx >= b.x0 and xx <= b.x1 and yy >= b.y0 and yy <= b.y1: continue
					if xx != b.x0 - 1 and xx != b.x1 + 1 and yy != b.y0 - 1 and yy != b.y1 + 1: continue
					if (xx < b.x0 or xx > b.x1) and (yy < b.y0 or yy > b.y1): continue
					if xx >= 0 and yy >= 0 and xx < RW and yy < RH and g[yy][xx] == 0: adj.append([xx, yy])
			if adj.is_empty():
				bad = true
				continue
			var dd: Array = Rng.pick(adj)
			doors[k] = {"x": dd[0], "y": dd[1], "b": b}
		if bad: continue
		var is_door := func(a: int, b2: int) -> bool:
			for k in kinds:
				if doors[k].x == a and doors[k].y == b2: return true
			return false
		var streets := []
		for yy in RH:
			for xx in RW:
				if g[yy][xx] == 0 and not is_door.call(xx, yy): streets.append([xx, yy])
		var far := streets.filter(func(p):
			for k in kinds:
				if absi(doors[k].x - p[0]) + absi(doors[k].y - p[1]) < 7: return false
			return true)
		if far.is_empty(): continue
		var st: Array = Rng.pick(far)
		var nb: int = 8 + Rng.rnd(5)
		for _n in nb:
			var c2: Array = Rng.pick(streets)
			if is_door.call(c2[0], c2[1]) or (c2[0] == st[0] and c2[1] == st[1]): continue
			if absi(c2[0] - st[0]) + absi(c2[1] - st[1]) < 2: continue
			g[c2[1]][c2[0]] = 3
		var bf := bfs(g, st[0], st[1])
		var reach := []
		for k in kinds:
			if bf.d[doors[k].y][doors[k].x] >= 0: reach.append(k)
		if reach.size() < 1 or (reach.size() < 2 and Eco.rf() < 0.85): continue
		var cells := []
		for yy in RH:
			for xx in RW:
				if bf.d[yy][xx] >= 9 and g[yy][xx] == 0 and not is_door.call(xx, yy): cells.append([xx, yy])
		var n: int = (4 if kind == "house" else 3) + (1 if df >= 2 else 0)
		if cells.size() < n: continue
		var pats := []; var used := {}
		while pats.size() < n:
			var c3: Array = Rng.pick(cells)
			var key := "%d,%d" % [c3[0], c3[1]]
			if used.has(key): continue
			used[key] = true
			pats.append({"id": pats.size() + 1, "x": c3[0], "y": c3[1]})
		return {"g": g, "bk": bk, "doors": doors, "pl": {"x": st[0], "y": st[1]}, "st": {"x": st[0], "y": st[1]}, "pats": pats, "turn": 1, "max": 28, "mp": 5, "dest": null, "df": df, "kind": kind, "over": false, "fight": null}
	return null

static func door_at(x: int, y: int):
	for k in ["hg", "ds", "cc"]:
		if rc.doors[k].x == x and rc.doors[k].y == y: return k
	return null

static func contact():
	for p in rc.pats:
		if absi(p.x - rc.pl.x) + absi(p.y - rc.pl.y) <= 1: return p
	return null

static func path_to_dest():
	if rc.dest == null: return null
	var b := bfs(rc.g, rc.pl.x, rc.pl.y)
	var t: Dictionary = rc.dest
	if b.d[t.y][t.x] <= 0: return null
	var path := []
	var c = [t.x, t.y]
	while c != null and not (c[0] == rc.pl.x and c[1] == rc.pl.y):
		path.push_front(c)
		c = b.pv[c[1]][c[0]]
	return path

# ---------------------------------------------------------------- alarma y estado
static func raid_name(R: Dictionary) -> String:
	if R.kind == "pir": return "Incursión pirata en %s" % EcoWorld.sys_name(R.sys)
	return "Ofensiva de %s en %s" % [EcoWorld.fac_name(R.foe), EcoWorld.sys_name(R.sys)]

static func roll(days: int) -> void:
	var S := GameState.s
	if S.is_empty() or not Eco.b(S.get("loc")): return
	if Eco.b(Hooks.first("world:traveling", [])): return
	if Eco.b(S.get("raid")):
		if S.day > S.raid.exp or S.raid.sys != S.loc: end("ignored")
		return
	var last: int = int(S.raidLast) if S.get("raidLast") != null else -99
	if not EcoWorld.inhab(S.loc) or S.day - last < 12: return
	for i in days:
		if Eco.rf() < 0.04:
			var own = EcoWorld.own(S.loc)
			var rivals := []
			for c in ["DC", "LC", "FWL", "CC", "FS"]:
				if c != own and EcoWorld.FCODE.has(c): rivals.append(c)
			var pir: bool = Eco.rf() < 0.6 or rivals.is_empty()
			var r := Eco.rf()
			var id: int = Eco.new_id()
			S.raid = {"id": id, "kind": "pir" if pir else "house", "foe": null if pir else Rng.pick(rivals), "df": 0 if r < 0.5 else (1 if r < 0.85 else 2), "sys": S.loc, "day": S.day, "exp": S.day + 3, "seen": false}
			Company.jlog("Alarma: %s." % raid_name(S.raid))
			return

## raidStart: sale a la calle. Devuelve {ok,msg}; crea Raids.rc
static func start() -> Dictionary:
	var S := GameState.s
	var R = S.get("raid")
	var pc = Company.pc_w()
	if R == null or pc == null: return {"ok": false, "msg": ""}
	if pc.w > 3: return Eco.toast("Estás demasiado herido para salir a la calle.")
	var m = gen(R.df, R.kind)
	if m == null: return Eco.toast("No se pudo generar el mapa. Inténtalo de nuevo.")
	rc = m
	return Eco.ok()

# ---------------------------------------------------------------- turnos
## rcTap: elige destino (o mueve si se toca de nuevo el destino). Devuelve false si no hay ruta.
static func tap(x: int, y: int) -> bool:
	if rc == null or rc.over: return false
	if x < 0 or y < 0 or x >= RW or y >= RH: return false
	if not pass_(rc.g, x, y):
		rc.dest = null
		return true
	var b := bfs(rc.g, rc.pl.x, rc.pl.y)
	if b.d[y][x] < 0:
		Eco.toast("No hay ruta hasta ahí.")
		return false
	if rc.dest != null and rc.dest.x == x and rc.dest.y == y:
		move()
		return true
	rc.dest = {"x": x, "y": y}
	return true

## rcMove: avanza hasta mp casillas por el camino al destino. Devuelve {state:'fight'|'door'|'moved'|'over', k?, patrol?}
static func move() -> Dictionary:
	var path = path_to_dest()
	if path == null or rc.over: return {"state": "none"}
	var steps := 0
	for c in path:
		if steps >= rc.mp: break
		rc.pl = {"x": c[0], "y": c[1]}
		steps += 1
		var p = contact()
		if p != null:
			rc.dest = null
			return {"state": "fight", "plan": fight(p)}
	if rc.dest != null and rc.pl.x == rc.dest.x and rc.pl.y == rc.dest.y: rc.dest = null
	var k = door_at(rc.pl.x, rc.pl.y)
	if k != null:
		var ph := enemy_phase(true)
		if rc != null and not rc.over and rc.fight == null: return {"state": "door", "k": k}
		return ph
	return enemy_phase()

static func enemy_phase(skip_ui := false) -> Dictionary:
	var b := bfs(rc.g, rc.pl.x, rc.pl.y)
	for p in rc.pats:
		var dm: int = b.d[p.y][p.x]
		if dm >= 0 and dm <= 10:
			for s in 2:
				if b.d[p.y][p.x] <= 1: break
				var n = b.pv[p.y][p.x]
				if n == null: break
				p.x = n[0]; p.y = n[1]
		elif Eco.rf() < 0.5:
			var opts := []
			for dd in RDIRS:
				var a: int = p.x + dd[0]; var bb: int = p.y + dd[1]
				if pass_(rc.g, a, bb): opts.append([a, bb])
			if not opts.is_empty():
				var o: Array = Rng.pick(opts)
				p.x = o[0]; p.y = o[1]
	var c = contact()
	if c != null: return {"state": "fight", "plan": fight(c)}
	rc.turn += 1
	if rc.turn > rc.max:
		return {"state": "over", "report": end("time")}
	return {"state": "moved"}

static func wait() -> Dictionary:
	if rc == null or rc.over: return {"state": "none"}
	rc.dest = null
	return enemy_phase()

## rcFight: elige a quién lleva a pie y define el trabajo. Emite Hooks "raid:foot_fight" con el plan para que city arranque el combate (fcStart).
static func fight(p: Dictionary) -> Dictionary:
	var S := GameState.s
	rc.fight = p
	var pc = Company.pc_w()
	var others := []
	for w in S.warriors:
		if not Eco.b(w.get("pc")) and w.w <= 2: others.append(w)
	others.sort_custom(func(a, b): return (a.g + a.p) > (b.g + b.p))
	others = others.slice(0, 2)
	var ids := [pc.id]
	for w in others: ids.append(w.id)
	if not S.has("jobs") or S.jobs == null: S["jobs"] = {"sys": S.loc, "day": S.day, "list": []}
	var cl: String = "Incursores piratas" if S.raid.kind == "pir" else "Tropas de " + EcoWorld.fac_name(S.raid.foe)
	var job := {"id": Eco.new_id(), "k": "ban", "df": rc.df, "rew": 0, "days": 0, "cl": cl, "raid": 1}
	var plan := {"job": job, "ids": ids}
	Hooks.emit("raid:foot_fight", [plan])
	return plan

## raidFootEnd: resultado del combate a pie. fc = estado del combate a pie de city (units con st,hp,hp0,mhp,wr,kit). Devuelve {lines, continues}
static func foot_end(res: String, why, fc: Dictionary) -> Dictionary:
	var S := GameState.s
	fc["over"] = true
	var lines := []
	var dead := []
	for u in fc.units:
		if u.side != "p": continue
		var w = u.get("wr")
		if w == null: continue
		var e = Hooks.first("city:eq_of", [w])
		if e is Dictionary: e["kit"] = u.get("kit")
		if u.st == "down":
			if Eco.b(w.get("pc")):
				w.w = mini(5, maxi(w.w + 2, 4)); lines.append("%s queda gravemente herido pero sobrevive." % w.name)
			elif Rng.r2() <= 4:
				w.w = 6; dead.append(w); lines.append("%s ha muerto." % w.name)
			else:
				w.w = mini(5, maxi(w.w + 2, 4)); lines.append("%s queda gravemente herido." % w.name)
		else:
			var add: int = mini(2, int(floor((float(u.hp0) - float(u.hp)) * 3 / maxf(1, float(u.mhp)))))
			if add > 0:
				w.w = mini(5, w.w + add); lines.append("%s: +%d herida(s)." % [w.name, add])
		if res == "win" and u.st == "ok": w.xp = int(w.get("xp", 0)) + 2
	if not dead.is_empty():
		for w in dead:
			for mm in S.mechs:
				if mm.get("pilot") == w.id: mm.pilot = null
		S.warriors = S.warriors.filter(func(w): return w.w < 6)
		Company.auto_roles(false)
	Eco.save()
	var pc = Company.pc_w()
	if res == "win" and pc != null and pc.w <= 3:
		var f = rc.fight
		rc.pats = rc.pats.filter(func(p): return p != f)
		rc.fight = null
		return {"lines": lines, "continues": true}
	var why2: String = "hurt" if res == "win" else ("down" if res == "lose" else "flee")
	end(why2, lines)
	return {"lines": lines, "continues": false}

# ---------------------------------------------------------------- puntos de destino
static func raid_mechs(n: int) -> Array:
	var S := GameState.s
	var pm = Company.pc_mech()
	var all := []
	for m in S.mechs:
		if Eco.b(m.get("pilot")) and m.get("sys") == S.loc and EcoRules.st_hp(m.st, m.key) > 0.15:
			var w = Company.warrior_by_id(m.pilot)
			if (w.w if w != null else 9) <= 3: all.append(m)
	var o: Array = all
	if pm != null and all.has(pm):
		o = [pm]
		for m in all:
			if m != pm: o.append(m)
	return o.slice(0, n)

static func raid_sup() -> Array:
	var out := []
	for s in Support.list():
		if Support.cond(s) > 0.1: out.append(s)
	return out.slice(0, 4)

## rcDoor: qué se puede desplegar en el punto k ('hg' | 'ds' | 'cc')
static func door_info(k: String) -> Dictionary:
	if k == "cc":
		var sp := raid_sup()
		return {"k": k, "can": not sp.is_empty(), "sup": sp, "mechs": [], "militia": sp.is_empty()}
	var ms := raid_mechs(2 if k == "hg" else mini(4, Fleet.bays()))
	return {"k": k, "can": not ms.is_empty(), "sup": [], "mechs": ms, "militia": false}

## raidBattle: plan para montar la batalla urbana (lo monta battle/rules con Hooks "raid:build_battle"; devuelve lo que ese enganche devuelva)
static func battle_plan(rk: String) -> Dictionary:
	var S := GameState.s
	var R: Dictionary = S.raid
	var df: int = R.df
	var mt = Company.mtype("cdef" if rk == "hg" else "urb")
	var mine: Array = [] if rk == "cc" else raid_mechs(2 if rk == "hg" else mini(4, Fleet.bays()))
	var sup := []
	if rk == "cc":
		var old: Array = Support.deps
		Support.deps = []
		for s in raid_sup(): Support.deps.append(s.id)
		sup = Support.units()
		Support.deps = old
	var f: float = [0.7, 0.95, 1.2][df] * (1.1 if R.kind == "house" else 1.0)
	var tr := 0.0
	for m in mine: tr += EcoRules.rating(m.key)
	for u in sup: tr += EcoRules.k_rating(u.d, u.kind)
	var target: float = tr * f
	var sk: Array = [[5, 6], [4, 5], [4, 5], [3, 4]][mini(3, df + Rng.rnd(2) + (1 if R.kind == "house" else 0))]
	return {"rk": rk, "raid": R, "df": df, "mt": mt, "mine": mine, "sup": sup, "target": target, "skill": sk, "kind": R.kind, "map_w": 15, "map_h": 17,
		"intro": raid_intro(rk, R)}

static func raid_intro(rk: String, R: Dictionary) -> String:
	var n := raid_name(R)
	if rk == "hg": return "%s: defiendes el hangar." % n
	if rk == "ds": return "%s: despliegas tu lanza desde la DropShip." % n
	return "%s: defiendes el centro de control con tu apoyo CityTech." % n

static func raid_battle(rk: String) -> Variant:
	var plan := battle_plan(rk)
	rc = null
	return Hooks.first("raid:build_battle", [plan])

# ---------------------------------------------------------------- resultados
static func u_rating(u: Dictionary) -> int:
	return EcoRules.k_rating(u.d, u.kind) if Eco.b(u.get("kind")) else EcoRules.rating(u.key)

## raidResult: resultado de la batalla urbana. B = GameState.battle (units con pilot, mech, dead, ar, is, gone, crit, ammo...). Devuelve las líneas.
static func result(res: String, B = null) -> Array:
	var S := GameState.s
	if B == null: B = GameState.battle
	var R: Dictionary = S.raid
	var lines := []
	var ps := []; var es := []
	for u in B.units:
		if u.side == "p": ps.append(u)
		elif u.side == "e": es.append(u)
	var e_rating := 0
	for u in es: e_rating += u_rating(u)
	var pay := 0
	for u in ps:
		if Eco.b(u.get("kind")):
			Support.after(u, lines)
			continue
		var w: Dictionary = u.pilot
		var mech: Dictionary = u.mech
		if Eco.b(u.get("dead")):
			S.mechs.erase(mech)
			lines.append("Perdido: %s." % EcoRules.uname(u))
			if Eco.b(w.get("pc")):
				w.w = 5; lines.append("%s sobrevive al derribo, gravemente herido." % w.name)
			elif w.w < 6:
				if Rng.r2() >= 7:
					w.w = mini(5, w.w + 1); lines.append("%s logró eyectarse." % w.name)
				else:
					w.w = 6; lines.append("%s murió con su mech." % w.name)
		else:
			mech.st = {"ar": u.ar, "is": u["is"], "gone": u.gone, "crit": u.crit, "ammo": u.ammo}
		w.m = int(w.get("m", 0)) + 1
		w.xp = int(w.get("xp", 0)) + (10 if res == "win" else 3)
	var pcw = Company.pc_w()
	if pcw != null and pcw.w >= 6:
		pcw.w = 5
		lines.append("%s es evacuado con vida in extremis." % pcw.name)
	for w in S.warriors:
		if w.w >= 6:
			Company.jlog("%s ha muerto en combate." % w.name)
			for mm in S.mechs:
				if mm.get("pilot") == w.id: mm.pilot = null
	S.warriors = S.warriors.filter(func(w): return w.w < 6)
	if res == "win":
		pay = maxi(20000, Eco.jround(e_rating * 600.0 * EcoWorld.rep_mul() * (1 + 0.15 * R.df) / 1000.0) * 1000)
		S.cb += pay
		S.rep = mini(100, int(S.rep) + 4)
		lines.push_front("¡Ciudad defendida! El consejo municipal te paga %s C y tu reputación sube." % U.fmt(pay))
		for u in es:
			if Eco.b(u.get("dead")) and not Eco.b(u.get("kind")) and not Eco.b(u.gone.get("CT")) and not Eco.b(u.gone.get("H")):
				if Eco.rf() < 0.35:
					S.mechs.append({"id": Eco.new_id(), "key": u.key, "pilot": null, "sys": S.loc, "st": {"ar": u.ar, "is": u["is"], "gone": u.gone, "crit": u.crit, "ammo": u.ammo}})
					lines.append("Recuperado: %s (dañado)." % EcoRules.uname(u))
		var sc := 0.0
		for u in es:
			if Eco.b(u.get("dead")):
				sc += (float(u.d.get("c", 0)) if Eco.b(u.get("kind")) else float(GameData.mechs[u.key].c)) * 0.05
		var scv: int = Eco.jround(sc * 0.5)
		if scv != 0:
			S.cb += scv
			lines.append("Chatarra vendida: %s C." % U.fmt(scv))
	else:
		S.rep = maxi(0, int(S.rep) - 4)
		lines.push_front("%s Los atacantes se hacen con parte de la ciudad y tu reputación baja." % ("Retirada." if res == "retreat" else ("Derrota." if res == "lose" else "Tiempo agotado.")))
	Company.jlog(("%s: defendida (+%s C)." % [raid_name(R), U.fmt(pay)]) if res == "win" else ("%s: perdida." % raid_name(R)))
	S.raid = null
	S.raidLast = S.day
	rc = null
	Company.add_days(1)
	Eco.save()
	last_end = {"title": "Informe de la incursión", "text": "", "lines": lines}
	return lines

## raidEnd: fin de la incursión sin victoria. why: ignored | time | down | hurt | abort | flee. Devuelve el informe {title,text,lines}.
static func end(why: String, lines: Array = []) -> Dictionary:
	var S := GameState.s
	var R = S.get("raid")
	if R == null: return {}
	var t := ""
	if why == "ignored":
		S.rep = maxi(0, int(S.rep) - 2)
		Company.jlog("%s: no acudes a tiempo y la ciudad sufre pérdidas." % raid_name(R))
		S.raid = null
		S.raidLast = S.day
		Eco.save()
		return {}
	if why == "time":
		S.rep = maxi(0, int(S.rep) - 3)
		t = "Se te acaba el tiempo. Los atacantes toman la zona antes de que llegues."
	elif why == "down":
		var lost: int = mini(int(S.cb), (3 + Rng.rnd(6)) * 1000)
		S.cb -= lost
		S.rep = maxi(0, int(S.rep) - 3)
		t = "Tu equipo cae en la calle. Os despojan de %s C y la ciudad sufre." % U.fmt(lost)
	elif why == "hurt":
		S.rep = maxi(0, int(S.rep) - 2)
		t = "Sales demasiado herido para continuar. Te evacúan y la ciudad se defiende como puede."
	elif why == "abort":
		S.rep = maxi(0, int(S.rep) - 2)
		t = "Abandonas la misión y te retiras a un lugar seguro."
	else:
		S.rep = maxi(0, int(S.rep) - 2)
		t = "Abandonas el combate. La ciudad sufre pérdidas."
	Company.jlog("%s: no se frena el ataque." % raid_name(R))
	S.raid = null
	S.raidLast = S.day
	var was: bool = rc != null
	rc = null
	if was: Company.add_days(1)
	Eco.save()
	last_end = {"title": raid_name(R), "text": t, "lines": lines}
	return last_end

## ACT.rcmil: coordinar a la milicia local (resultado por dados, pago reducido). Devuelve {win, pay}
static func militia() -> Dictionary:
	var S := GameState.s
	var R: Dictionary = S.raid
	var p: float = Eco.cl(0.62 - 0.12 * R.df + (float(S.rep) - 50) / 400.0, 0.2, 0.85)
	var win: bool = Eco.rf() < p
	if win:
		var pay: int = Eco.jround(25000 * (1 + R.df * 0.5) / 1000.0) * 1000
		S.cb += pay
		S.rep = mini(100, int(S.rep) + 1)
		Company.jlog("%s: la milicia rechaza el ataque (+%s C)." % [raid_name(R), U.fmt(pay)])
		S.raid = null
		S.raidLast = S.day
		rc = null
		Company.add_days(1)
		Eco.save()
		return {"win": true, "pay": pay}
	end("flee", ["La milicia, mal armada, no logra contener a los atacantes."])
	return {"win": false, "pay": 0}

static func abort() -> Dictionary:
	return end("abort")

static func ignore() -> void:
	end("ignored")

static func mark_seen() -> void:
	var R = GameState.s.get("raid")
	if R != null and not Eco.b(R.get("seen")):
		R.seen = true
		Eco.save()
