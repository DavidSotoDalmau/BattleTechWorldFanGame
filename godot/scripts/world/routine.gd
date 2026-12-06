class_name Routine
extends RefCounted
## Misiones de rutina (ui/46-misiones-rutina.js): guarnición (puede no pasar nada) y patrulla (puntos de control con posibles contactos).
## Las "órdenes en servicio" de la carrera se generan en Contracts._orders().

static func rt_base(c: Dictionary) -> int:
	var k = Contracts.cr()
	return Universe.jround(float(c["est"]) / (float(k["share"]) if k != null else 1.0) * .5 / 1000.0) * 1000

static func mission_type(c: Dictionary) -> Variant:
	var i := int(c.get("done", 0))
	var types: Array = c["types"]
	if i >= types.size(): return null
	return Contracts.mtype(str(types[i]))

## Despliegue de una guarnición (rama gar de ACT.deploy). Devuelve {gar:false} si no es guarnición; si lo es:
## {gar:true, alarm:bool, text:String}. Con alarm == true la UI debe lanzar el combate normal; si no, cobrar con quiet_result().
static func garrison(c: Dictionary) -> Dictionary:
	var mt = mission_type(c)
	if mt == null or not Universe.truthy(mt.get("gar")): return {"gar": false}
	if c.get("gk") != c.get("done"):
		c["gk"] = c.get("done")
		c["alarm"] = Rng.r.randf() < .35 + .1 * float(c.get("df", 0))
		Universe.save()
	var T: Dictionary = WorldData.C
	return {"gar": true, "alarm": bool(c["alarm"]), "text": Universe.lt(Rng.pick(T["GA"] if c["alarm"] else T["GQ"]))}

## garquiet: guarnición sin incidentes. Da 1 de xp a todos y devuelve el combate "vacío" ya ganado
## (el llamador lo asigna a GameState.battle y ejecuta su showResult("win")).
static func quiet_result(c: Dictionary) -> Dictionary:
	var s := GameState.s
	var mt: Dictionary = mission_type(c)
	for w in s["warriors"]: w["xp"] = int(w.get("xp", 0)) + 1
	var m := mt.duplicate()
	m["contract"] = c["id"]
	m["minPay"] = rt_base(c)
	m["note"] = Universe.tx("Guarnición sin incidentes.", "Uneventful garrison duty.", "Garnisonsdienst ohne Zwischenfälle.")
	return {"units": [], "map": {"W": 1, "H": 1, "t": {}}, "mission": m, "clanFoe": false, "zell": false, "dezgra": false, "over": "win", "phase": "over", "turn": 0, "log": [], "ev": [], "uid": 0}

# ---------------------------------------------------------------- patrulla
## patPlace: tres puntos de control. B.map = {W,H,t,biome}
static func pat_place(B: Dictionary) -> Array:
	var m: Dictionary = B["map"]
	var out: Array = []
	var rows := [maxi(2, int(m["H"]) - 6), floori(int(m["H"]) / 2.0), 3]
	var bld: Dictionary = GameData.buildings
	for y in rows:
		var x := 2 + Rng.rnd(maxi(1, int(m["W"]) - 4))
		var okk := false
		var t := 0
		while t < 40 and not okk:
			var h := BattleGlue.from_off(x, y)
			var ty: String = m["t"].get(BattleGlue.hk(h["q"], h["r"]), "c")
			var near := false
			for o in out:
				if BattleGlue.hdist(o, h) < 4: near = true
			if not bld.has(ty) and not (ty in ["wa", "dp", "la"]) and not near:
				out.append({"q": h["q"], "r": h["r"], "done": false, "n": out.size() + 1})
				okk = true
			else:
				x = 1 + (x + Rng.rnd(5)) % (int(m["W"]) - 2)
			t += 1
		if not okk:
			var h2 := BattleGlue.from_off(x, y)
			out.append({"q": h2["q"], "r": h2["r"], "done": false, "n": out.size() + 1})
	return out

## patSpawn: surge una fuerza enemiga cerca del punto w. Necesita las fábricas de unidades de rules (WorldDeps mk_unit/mk_veh/mk_inf, bio_force, urban_force).
static func pat_spawn(B: Dictionary, w: Dictionary) -> int:
	var s := GameState.s
	var mt: Dictionary = B["mission"]
	var c = Universe.find_by_id(s["contracts"], mt.get("contract"))
	if c == null: c = {"df": 1, "ef": "IS"}
	var df := clampi(int(c.get("df", 0)), 0, 3)
	var D: Array = Contracts.diff()
	var target := 0.0
	for u in B["units"]:
		if u["side"] == "p" and not Universe.truthy(u.get("kind")) and BattleGlue.is_alive(u): target += WorldDeps.rating(u["key"])
	target *= float(D[df]["f"]) * .6
	var SK := [[5, 6], [4, 5], [4, 5], [3, 4]]
	var sk: Array = SK[df]
	var crew := func() -> Dictionary:
		return {"name": "Enemigo", "g": clampi(sk[0] + Rng.rnd(2), 2, 6), "p": clampi(sk[1] + Rng.rnd(2), 3, 6), "w": 0}
	var ef: String = str(c["ef"]) if Universe.truthy(c.get("ef")) and not Universe.is_clan(str(c["ef"])) else "IS"
	var list: Array = WorldDeps.call_fn("urban_force", [target, ef], []) if Universe.truthy(mt.get("urban")) else WorldDeps.call_fn("bio_force", [target, B["map"].get("biome"), false, null, ef], [])
	var cells: Array = []
	var bld: Dictionary = GameData.buildings
	for x in int(B["map"]["W"]):
		for y in int(B["map"]["H"]):
			var h := BattleGlue.from_off(x, y)
			var d := BattleGlue.hdist(h, w)
			var ty: String = B["map"]["t"].get(BattleGlue.hk(h["q"], h["r"]), "c")
			if d >= 6 and d <= 8 and not bld.has(ty) and not (ty in ["wa", "dp", "la"]):
				var occ := false
				for u in B["units"]:
					if not Universe.truthy(u.get("dead")) and int(u["q"]) == h["q"] and int(u["r"]) == h["r"]: occ = true
				if not occ: cells.append(h)
	var n := 0
	for e in list:
		if cells.is_empty(): break
		var h: Dictionary = cells.pop_at(Rng.rnd(cells.size()))
		B["uid"] = int(B["uid"]) + 1
		var uid: int = B["uid"]
		var u: Variant
		if e["kind"] == "veh": u = BattleGlue.mk_veh(uid, "e", e["k"], crew.call())
		elif e["kind"] == "inf": u = WorldDeps.call_fn("mk_inf", [uid, "e", e["k"], crew.call()])
		else: u = WorldDeps.call_fn("mk_unit", [uid, "e", null, crew.call(), e["k"], WorldDeps.fresh_state(e["k"])])
		if u == null: continue
		u["q"] = h["q"]; u["r"] = h["r"]; u["f"] = Rng.rnd(6)
		(B["units"] as Array).append(u)
		n += 1
	BattleGlue.blog(Universe.bad(Universe.tx("¡Contacto! %d unidad(es) enemiga(s) surgen cerca del punto %d." % [n, w["n"]], "Contact! %d hostile unit(s) appear near checkpoint %d." % [n, w["n"]], "Kontakt! %d feindliche Einheit(en) tauchen in der Nähe von Kontrollpunkt %d auf." % [n, w["n"]])))
	return n

## patCheck: marca los puntos alcanzados (un mech vivo a ≤1 hex) y puede hacer surgir contactos. Llamar al terminar el movimiento.
static func pat_check(B: Dictionary) -> void:
	var mt: Dictionary = B["mission"]
	if not mt.has("wps") or mt["wps"] == null: return
	var wps: Array = mt["wps"]
	for w in wps:
		if Universe.truthy(w["done"]): continue
		var near := false
		for x in B["units"]:
			if x["side"] == "p" and not Universe.truthy(x.get("kind")) and BattleGlue.is_alive(x) and BattleGlue.hdist(x, w) <= 1: near = true; break
		if not near: continue
		w["done"] = true
		var nd := wps.filter(func(q): return q["done"]).size()
		BattleGlue.blog("⚑ " + Universe.tx("Punto de control %d alcanzado (%d/%d)." % [w["n"], nd, wps.size()], "Checkpoint %d reached (%d/%d)." % [w["n"], nd, wps.size()], "Kontrollpunkt %d erreicht (%d/%d)." % [w["n"], nd, wps.size()]))
		if wps.any(func(q): return not q["done"]):
			if Rng.r.randf() < (.25 if int(w["n"]) == 1 else .4): pat_spawn(B, w)
			else: BattleGlue.blog(Universe.tx("Todo en calma en este punto.", "All quiet at this point.", "An diesem Punkt ist alles ruhig."))

## startBattle (envoltorio): ajusta las misiones de guarnición y patrulla recién montadas.
static func on_battle_started(B: Dictionary) -> void:
	var s := GameState.s
	var c = Universe.find_by_id(s["contracts"], s.get("active"))
	if c == null or not B.has("mission") or not (Universe.truthy(B["mission"].get("gar")) or Universe.truthy(B["mission"].get("pat"))): return
	B["mission"]["minPay"] = rt_base(c)
	if Universe.truthy(B["mission"].get("pat")):
		B["units"] = (B["units"] as Array).filter(func(u): return u["side"] != "e")
		B["mission"]["wps"] = pat_place(B)
		B["log"] = []; B["ev"] = []
		var n: int = B["mission"]["wps"].size()
		BattleGlue.blog("[b]%s[/b] %s" % [Universe.tx("Patrulla:", "Patrol:", "Patrouille:"), Universe.tx("visita los %d puntos de control (⚑). No sabes si encontrarás oposición." % n, "visit the %d checkpoints (⚑). You do not know whether you will meet opposition." % n, "besuche die %d Kontrollpunkte (⚑). Du weißt nicht, ob du auf Widerstand triffst." % n)])

## Texto del HUD de patrulla (puntos alcanzados).
static func hud(B: Dictionary) -> String:
	var m: Dictionary = B["mission"]
	if not m.has("wps") or m["wps"] == null: return ""
	return " · ⚑ %d/%d" % [(m["wps"] as Array).filter(func(w): return w["done"]).size(), (m["wps"] as Array).size()]
