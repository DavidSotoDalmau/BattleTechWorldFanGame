class_name Bases
extends RefCounted
## Misiones de bases defendidas (ui/47-bases.js): torretas, generadores, torres y depósitos. Lógica sobre el combate GameState.battle (B).
## Tipos de misión: sab, rcm, dep, dsa, dsb, asl (WorldData.C["MTYPES"], obj == "base"). Los vehículos fijos (TMG, TAC5, GEN, TWR...) están en GameData.vehicles.

static func heavy_lance() -> bool:
	## heavyLance: cuatro mechs y el cuarto pesa 70 t o más
	var t: Array = []
	for m in GameState.s.get("mechs", []):
		var d = GameData.mechs.get(m["key"])
		t.append(int(d["t"]) if d != null else 0)
	t.sort(); t.reverse()
	return t.size() >= 4 and int(t[3]) >= 70

static func _L3(o: Variant) -> String:
	return Universe.lt(o)

static func base_hexes(B: Dictionary, c: Dictionary, rmin: int, rmax: int) -> Array:
	var out: Array = []
	var M: Dictionary = B["map"]
	var bld: Dictionary = GameData.buildings
	for x in int(M["W"]):
		for y in int(M["H"]):
			var h := BattleGlue.from_off(x, y)
			var d := BattleGlue.hdist(h, c)
			var ty: String = M["t"].get(BattleGlue.hk(h["q"], h["r"]), "c")
			if d >= rmin and d <= rmax and not bld.has(ty) and not (ty in ["wa", "dp", "la"]):
				var occ := false
				for u in B["units"]:
					if not Universe.truthy(u.get("dead")) and int(u["q"]) == h["q"] and int(u["r"]) == h["r"]: occ = true; break
				if not occ: out.append(h)
	return out

static func base_walls(B: Dictionary, ctr: Dictionary, R: int, df: int, nowall: bool) -> void:
	var M: Dictionary = B["map"]
	if not M.has("bd"): M["bd"] = {}
	for k in M["t"].keys():
		var p: PackedStringArray = k.split(",")
		if BattleGlue.hdist({"q": int(p[0]), "r": int(p[1])}, ctr) <= R + 3:
			M["t"][k] = "c"
			(M["bd"] as Dictionary).erase(k)
	if nowall: return
	var ring: Array = []
	for q in range(-R, R + 1):
		for r in range(-R, R + 1):
			var h := {"q": int(ctr["q"]) + q, "r": int(ctr["r"]) + r}
			if BattleGlue.hdist(h, ctr) == R and BattleGlue.in_map(M, h["q"], h["r"]): ring.append(h)
	var ang := func(h: Dictionary) -> float:
		return atan2(float(h["r"] - ctr["r"]) + float(h["q"] - ctr["q"]) / 2.0, float(h["q"] - ctr["q"]) * .87)
	var idx: Array = range(ring.size())
	idx.sort_custom(func(a, b):
		var x: float = ang.call(ring[a]); var y: float = ang.call(ring[b])
		return x < y if x != y else a < b)
	var sorted: Array = idx.map(func(i): return ring[i])
	ring = sorted
	var WT := [["bl", "bl", "bm"], ["bl", "bm", "bm", "bh"], ["bm", "bh", "bh", "bx"], ["bh", "bx", "bx", "bh"]]
	var wt: Array = WT[df]
	var gates := [floori(ring.size() * .5), 0, floori(ring.size() * .25)]
	var gset := {}
	for g in gates.slice(0, 2 if df >= 2 else 3):
		for d in range(-1, 1): gset[(g + d + ring.size()) % ring.size()] = true
	var cur := "bm"
	for i in ring.size():
		if gset.has(i): continue
		if i % 4 == 0: cur = Rng.pick(wt)
		var k := BattleGlue.hk(ring[i]["q"], ring[i]["r"])
		M["t"][k] = cur
		var cf = GameData.buildings[cur]["cf"]
		M["bd"][k] = {"cf": cf, "max": cf}
	B["mission"]["walls"] = ring.size() - gset.size()

## baseSetup: coloca el recinto, objetivos, torretas y guarnición. Llamar justo después de montar el combate de una misión obj == "base".
static func setup(B: Dictionary) -> void:
	var s := GameState.s
	var mt: Dictionary = B["mission"]
	var c = Universe.find_by_id(s["contracts"], mt.get("contract"))
	if c == null: c = {"df": 1}
	var df := mini(3, maxi(0, int(c.get("df", 0))))
	var k: String = mt["base"]
	var ctr := BattleGlue.from_off(floori(int(B["map"]["W"]) / 2.0) + Rng.rnd(7) - 3, 7)
	var is_ds := k == "dsa" or k == "dsb"
	var WR := 5 if k == "rcm" else (3 if is_ds else 4)
	base_walls(B, ctr, WR, df, is_ds)
	var uid := [int(B.get("uid", 0))]
	var crew := func() -> Dictionary:
		return {"name": "Sistema", "g": clampi(4 - df / 2 + Rng.rnd(2), 2, 6), "p": 5, "w": 0}
	var VEHS: Dictionary = GameData.vehicles
	var mk := func(key: String, rmin: int, rmax: int, obj: bool) -> Variant:
		var cells := base_hexes(B, ctr, rmin, rmax)
		if cells.is_empty(): return null
		var h: Dictionary = cells.pop_at(Rng.rnd(cells.size()))
		uid[0] += 1
		var u := BattleGlue.mk_veh(uid[0], "e", key, crew.call())
		u["q"] = h["q"]; u["r"] = h["r"]; u["f"] = 3
		u["off"] = VEHS[key]["fix"] != "tur"
		if obj: u["obj"] = true
		(B["units"] as Array).append(u)
		return u
	var mk_out := func(key: String, a: int, b: int) -> Variant:
		var cells := base_hexes(B, ctr, a, b)
		if cells.is_empty(): return null
		var h: Dictionary = cells.pop_at(Rng.rnd(cells.size()))
		uid[0] += 1
		var u := BattleGlue.mk_veh(uid[0], "e", key, crew.call())
		u["q"] = h["q"]; u["r"] = h["r"]; u["f"] = 3
		(B["units"] as Array).append(u)
		return u
	var objs: Array = []
	var place := func(key: String, n: int, rmin: int, rmax: int) -> void:
		for i in n:
			var u = mk.call(key, rmin, rmax, true)
			if u != null: objs.append({"uid": u["id"], "t": VEHS[key]["fix"]})
	if k == "sab": place.call("GEN", 1, 0, 1)
	elif k == "rcm": place.call("COM", 2 + (1 if df >= 2 else 0), 1, WR - 1)
	elif k == "dep":
		place.call("DEP", 3, 1, WR - 1)
		place.call("GEN", 1, 0, 2)
	elif is_ds:
		var u = mk.call("DSH", 0, 0, k == "dsa")
		if u != null:
			u["off"] = false
			var A := (260 + 40 * df) if k == "dsa" else 600
			var I := (110 + 15 * df) if k == "dsa" else 300
			u["ar"] = {"F": A, "L": A, "R": A, "B": A, "T": 0}
			u["is"] = {"F": I, "L": I, "R": I, "B": I, "T": 0}
			u["fresh"] = {"ar": (u["ar"] as Dictionary).duplicate(), "is": (u["is"] as Dictionary).duplicate()}
			if k == "dsa": objs.append({"uid": u["id"], "t": "ds"})
		if k == "dsb": place.call("CRG", 3 + (1 if df >= 2 else 0) + (1 if df >= 3 else 0), 1, WR)
		mt["turns"] = [16, 14, 13, 12][df]
	else: place.call("TWR", 1, 0, 1)
	var pool: Array = ["TMG", "TAC5", "TSRM"]
	if df >= 1: pool.append_array(["TLL", "TLRM"])
	if df >= 2: pool.append("TPPC")
	var nt: int = [2, 3, 4, 6][df] if is_ds else [4, 6, 8, 10][df]
	for i in nt:
		var out := i % 3 == 2
		var key: String = Rng.pick(pool)
		var u = mk_out.call(key, WR + 1, WR + 3) if out else mk.call(key, 1, WR - 1, false)
		if u != null: u["pw"] = k != "rcm" and not is_ds
	# la guarnición móvil se reduce y se coloca junto a la base
	var mob: Array = (B["units"] as Array).filter(func(u): return u["side"] == "e" and not Universe.truthy(u["d"].get("fix")))
	var idx: Array = range(mob.size())
	idx.sort_custom(func(a, b):
		var ra := BattleGlue.u_rating(mob[a]); var rb := BattleGlue.u_rating(mob[b])
		return ra > rb if ra != rb else a < b)
	var tot := 0
	for u in mob: tot += BattleGlue.u_rating(u)
	var keep := tot * (.85 if is_ds else .6)
	var acc := 0.0
	for i in idx:
		var u: Dictionary = mob[i]
		if acc >= keep:
			B["units"] = (B["units"] as Array).filter(func(x): return not is_same(x, u))
			continue
		acc += BattleGlue.u_rating(u)
		var cells := base_hexes(B, ctr, 1, WR + 4)
		if not cells.is_empty():
			var h: Dictionary = cells.pop_at(Rng.rnd(cells.size()))
			u["q"] = h["q"]; u["r"] = h["r"]; u["f"] = 3
	B["uid"] = uid[0]
	mt["objs"] = objs
	mt["clear"] = k == "sab" or k == "asl"
	if is_ds: mt["t0"] = mt["turns"]
	mt["fired"] = {}
	var nT := 0; var nM := 0
	for u in B["units"]:
		if u.get("d") != null and u["d"].get("fix") == "tur": nT += 1
		if u["side"] == "e" and not Universe.truthy(u["d"].get("fix") if u.get("d") != null else null): nM += 1
	B["log"] = []; B["ev"] = []
	var brief: Array = WorldData.C["BRIEF"][k]
	BattleGlue.blog("[b]%s:[/b] %s" % [mt["n"], _L3(Rng.pick(brief))])
	if is_ds:
		BattleGlue.blog(Universe.tx("Cuenta atrás: %d turnos hasta el despegue. %d torretas y %d unidades protegen la nave (★). %s" % [mt["turns"], nT, nM, "Destrúyela antes de que se vaya." if k == "dsa" else "Destruye los contenedores antes de que despegue."],
			"Countdown: %d turns to liftoff. %d turrets and %d units guard the ship (★). Destroy it before it leaves." % [mt["turns"], nT, nM],
			"Countdown: %d Runden bis zum Start. %d Türme und %d Einheiten schützen das Schiff (★). Zerstöre es vor dem Abflug." % [mt["turns"], nT, nM]))
		return
	BattleGlue.blog(Universe.tx("Defensas: %d torretas%s y %d unidades móviles. Hay muros de distinta resistencia con accesos y los objetivos están marcados con ★." % [nT, " autónomas" if k == "rcm" else " alimentadas por la instalación", nM],
		"Defences: %d turrets%s and %d mobile units. Walls of varying strength surround the compound, with gaps; objectives are marked ★." % [nT, " (autonomous)" if k == "rcm" else " powered by the facility", nM],
		"Verteidigung: %d Türme%s und %d mobile Einheiten. Mauern unterschiedlicher Stärke umgeben die Anlage, mit Durchlässen; Ziele sind mit ★ markiert." % [nT, " (autonom)" if k == "rcm" else " vom Werk gespeist", nM]))

static func shut(B: Dictionary, why: String) -> void:
	var ts: Array = (B["units"] as Array).filter(func(u): return Universe.truthy(u.get("pw")) and not Universe.truthy(u.get("dead")))
	for u in ts:
		u["off"] = true; u["pw"] = false
	if not ts.is_empty():
		BattleGlue.blog(Universe.ok_(Universe.tx("%s %d torreta(s) quedan fuera de servicio." % [why, ts.size()], "%s %d turret(s) go offline." % [why, ts.size()], "%s %d Turm/Türme fallen aus." % [why, ts.size()])))

static func blast(B: Dictionary, u: Dictionary) -> void:
	var hit: Array = (B["units"] as Array).filter(func(x): return not is_same(x, u) and not Universe.truthy(x.get("dead")) and BattleGlue.hdist(x, u) <= 1)
	for x in hit: BattleGlue.hit_at(x, "F", 12, true)
	BattleGlue.blog(Universe.bad(Universe.tx("¡Explosión del depósito! %d unidad(es) alcanzadas por la onda expansiva." % hit.size(), "Depot explosion! %d unit(s) caught in the blast." % hit.size(), "Depot-Explosion! %d Einheit(en) von der Druckwelle erfasst." % hit.size())))

static func _unit(B: Dictionary, id: Variant) -> Variant:
	for x in B["units"]:
		if x["id"] == id: return x
	return null

static func update(B: Dictionary) -> void:
	var mt: Dictionary = B["mission"]
	if not mt.has("objs"): return
	for o in mt["objs"]:
		var u = _unit(B, o["uid"])
		if u == null or not Universe.truthy(u.get("dead")) or mt["fired"].has(o["uid"]) or mt["fired"].has(str(o["uid"])): continue
		mt["fired"][o["uid"]] = 1
		var left := 0
		for q in mt["objs"]:
			if not mt["fired"].has(q["uid"]): left += 1
		match o["t"]:
			"gen": shut(B, Universe.tx("Generador destruido.", "Generator destroyed.", "Generator zerstört."))
			"twr": shut(B, Universe.tx("Torre de mando destruida.", "Command tower destroyed.", "Kommandoturm zerstört."))
			"com": BattleGlue.blog(Universe.ok_(Universe.tx("Torre de comunicaciones destruida (%d restante(s))." % left, "Comms tower destroyed (%d left)." % left, "Funkturm zerstört (%d übrig)." % left)))
			"crg": BattleGlue.blog(Universe.ok_(Universe.tx("Contenedores destruidos (%d restante(s))." % left, "Cargo containers destroyed (%d left)." % left, "Frachtcontainer zerstört (%d übrig)." % left)))
			"dep": blast(B, u)
			"ds": BattleGlue.blog(Universe.ok_(Universe.tx("¡La nave de descenso queda destruida antes de despegar!", "The DropShip is destroyed before liftoff!", "Das Landungsschiff wird vor dem Start zerstört!")))

## baseCheck: "win" si todos los objetivos han caído (y, si procede, la guarnición móvil), o null.
static func check(B: Dictionary) -> Variant:
	update(B)
	var mt: Dictionary = B["mission"]
	for o in mt["objs"]:
		var u = _unit(B, o["uid"])
		if u != null and not Universe.truthy(u.get("dead")): return null
	if Universe.truthy(mt.get("clear")):
		for u in B["units"]:
			if u["side"] == "e" and BattleGlue.is_alive(u) and not (u.get("d") != null and Universe.truthy(u["d"].get("fix"))): return null
	return "win"

## Cuenta atrás de los DropShip al empezar cada turno (newTurn).
static func on_new_turn(B: Dictionary) -> void:
	var m: Dictionary = B["mission"]
	if not m.has("base") or not str(m["base"]).begins_with("ds"): return
	var left := int(m["turns"]) - int(B["turn"])
	if left == 0: BattleGlue.blog(Universe.bad(Universe.tx("¡La nave de descenso despega! Se ha perdido la oportunidad.", "The DropShip lifts off! The chance is lost.", "Das Landungsschiff hebt ab! Die Chance ist vertan.")))
	elif left in [8, 5, 3, 2, 1]: BattleGlue.blog(Universe.bad(Universe.tx("⏱ Despegue en %d turno(s)." % left, "⏱ Liftoff in %d turn(s)." % left, "⏱ Start in %d Runde(n)." % left)))

## Texto del HUD: objetivos pendientes y cuenta atrás.
static func hud(B: Dictionary) -> String:
	var m: Dictionary = B["mission"]
	if not m.has("objs"): return ""
	var n := 0
	for o in m["objs"]:
		var u = _unit(B, o["uid"])
		if u != null and not Universe.truthy(u.get("dead")): n += 1
	var t := " · ★ %d" % n
	if str(m.get("base", "")).begins_with("ds") and not Universe.truthy(B.get("over")): t += " · ⏱ %d" % maxi(0, int(m["turns"]) - int(B["turn"]))
	return t
