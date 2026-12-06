class_name GameBot
extends RefCounted
## Jugador automático (headless): decide y ejecuta acciones de campaña con las mismas funciones que usa la interfaz.
## Sirve para las pruebas de extremo a extremo y las pruebas de humo (godot/tests/game, godot/tools). Todo el azar pasa por Rng.
static var stats: Dictionary = {}
static var errors: Array = []

static func reset_stats() -> void:
	stats = {"missions": 0, "wins": 0, "losses": 0, "travels": 0, "repairs": 0, "buys": 0, "hires": 0, "city": 0, "scenes": 0, "politics": 0, "waits": 0, "offers": 0,
		"parts": 0, "support": 0, "skipped": 0, "stuck": 0, "planetary": 0, "jobs": 0}
	errors = []

static func S() -> Dictionary:
	return GameState.s

static func _count(k: String, n := 1) -> void:
	stats[k] = int(stats.get(k, 0)) + n

## Un «turno» del jugador. Devuelve una etiqueta de lo que hizo (para el registro de la prueba).
static func step() -> String:
	var s := S()
	if stats.is_empty(): reset_stats()
	_maintain()
	var c: Variant = GameFlow.active_contract()
	if c != null and (Universe.truthy(c.get("pl")) or Universe.truthy(c.get("conq"))):
		# la campaña planetaria no se juega aquí: se rescinde
		GameFlow.cancel(); _count("skipped"); return "skip"
	if c == null: return _choose_contract()
	if s["loc"] != c["sys"]:
		var j := GameFlow.travel_to_contract()
		_count("travels")
		if s["loc"] != c["sys"]:
			# sin fondos / ruta: abandona
			GameFlow.cancel(); _count("skipped"); return "cancel"
		return "travel"
	var r := GameFlow.run_mission()
	if not r.get("ok", false):
		_count("stuck")
		errors.append(str(r.get("msg", "")))
		GameFlow.cancel()
		return "deploy-fail: " + str(r.get("msg", ""))
	_count("missions")
	if r.get("res") == "win": _count("wins")
	else: _count("losses")
	return "mission " + str(r.get("res", ""))

## reparar, contratar, comprar...
static func _maintain() -> void:
	var s := S()
	# el comandante necesita un mech: toma uno libre o compra el más barato del mercado
	Company.ensure_pc()
	if Company.pc_mech() == null and not s["market"].is_empty():
		var bi := -1
		for i in s["market"].size():
			if int(s["market"][i]["price"]) <= int(s["cb"]) and (bi < 0 or int(s["market"][i]["price"]) < int(s["market"][bi]["price"])): bi = i
		if bi >= 0 and Company.buy_mech(bi).get("ok", false):
			_count("buys"); Company.ensure_pc()
	# reparar lo que esté dañado (si hay dinero)
	var dmg := false
	for m in s["mechs"]:
		if m.get("sys") == s["loc"] and EcoRules.st_hp(m["st"], m["key"]) < 0.95: dmg = true
	if dmg and int(s["cb"]) > 150000:
		var r := Company.repair_all(true)
		if r.get("ok", false): _count("repairs")
	# más técnicos y pilotos
	if int(s["cb"]) > 1500000 and int(s["techs"]) < 4:
		if Company.hire_tech().get("ok", false): _count("hires")
	if int(s["cb"]) > 2500000 and not s["recruits"].is_empty() and s["warriors"].size() < s["mechs"].size() + 1:
		var w: Dictionary = s["recruits"][0]
		if Company.hire(w["id"]).get("ok", false): _count("hires")
	# asignar pilotos libres a mechs sin piloto
	for m in s["mechs"]:
		if not Universe.truthy(m.get("pilot")):
			for w in s["warriors"]:
				var used := false
				for x in s["mechs"]:
					if x.get("pilot") == w["id"]: used = true
				if not used and int(w.get("w", 0)) < 3:
					Company.assign_pilot(m["id"], w["id"]); break
	# comprar un mech si sobra mucho dinero
	if int(s["cb"]) > 6000000 and s["mechs"].size() < 6 and not s["market"].is_empty():
		var i := Rng.rnd(s["market"].size())
		if int(s["market"][i]["price"]) < int(s["cb"]) - 3000000 and Company.buy_mech(i).get("ok", false): _count("buys")
	# mercado de repuestos
	if int(s["cb"]) > 3000000 and Rng.rnd(6) == 0:
		var lst: Array = PartsMarket.stock().get("items", [])
		if not lst.is_empty() and PartsMarket.buy(Rng.rnd(lst.size()), 1).get("ok", false): _count("parts")
	# apoyo CityTech
	if int(s["cb"]) > 4000000 and s.get("sup", []).size() < 2 and Rng.rnd(5) == 0:
		var r2: Dictionary = Support.buy("SCRP", "veh") if GameData.vehicles.has("SCRP") else {}
		if r2.get("ok", false): _count("support")
	# Junta de Mercenarios: revisión cuando conviene
	if s["loc"] == Universe.hub() and int(s["cb"]) > 1500000 and int(s["mrb"]["rel"]) < int(s["rep"]) and Rng.rnd(4) == 0:
		if Universe.mrb_review().get("ok", false): _count("politics")
	# política: donaciones a la Liga
	if League.ready() == false and int(s["cb"]) > 2500000 and Rng.rnd(10) == 0:
		var hs: Array = League.slh()
		if not hs.is_empty():
			if League.donate(hs[Rng.rnd(hs.size())]).get("ok", false): _count("politics")
	# ciudad: una salida con escenas
	if Rng.rnd(8) == 0: _city_outing()
	# trabajos locales: nuevas ofertas (sin combatir)
	if Rng.rnd(10) == 0:
		LocalJobs.jobs_ensure(); _count("jobs")

static func _city_outing() -> void:
	var s := S()
	var r: Dictionary = CityLogic.city_start()
	if not r.get("ok", false): return
	_count("city")
	var ps: Array = CityLogic.pois_here()
	var n := 0
	while CityLogic.out_live() and n < 3 and not ps.is_empty():
		n += 1
		var p: Dictionary = ps[Rng.rnd(ps.size())]
		var v := CityLogic.poi_visit(p["id"])
		if not v.get("ok", false): continue
		_play_scene()
	CityLogic.city_exit()
	var st := Scenes.take_pending_story()
	if st != "": Stories.begin(st)

static func _play_scene() -> void:
	var v: Dictionary = Scenes.view()
	if v.is_empty() or not v.has("options"): return
	var opts: Array = v["options"]
	var best := -1
	for o in opts:
		if not o.get("none", false) and (best < 0 or float(o["p"]) > float(opts[best].get("p", 0))): best = int(o["i"])
	if best < 0: best = int(opts[0]["i"])
	var c := Scenes.choose(best)
	if c.get("done", false): _count("scenes"); return
	Scenes.finish()
	_count("scenes")

static func _choose_contract() -> String:
	var s := S()
	var best: Variant = null
	var best_score := -1.0
	for c in s["contracts"]:
		if Universe.truthy(c.get("pl")) or Universe.truthy(c.get("conq")) or Universe.truthy(c.get("plc")): continue
		if Universe.req_ok(c) != "": continue
		var bond := Universe.bond_for(c)
		if bond > int(s["cb"]) - 100000: continue
		var P: Variant = null if c["sys"] == s["loc"] else Universe.plan_trip(s["loc"], c["sys"])
		if c["sys"] != s["loc"] and P == null: continue
		var cost := 0 if P == null else int(P["cost"])
		if cost > int(s["cb"]) / 2: continue
		var days := 0 if P == null else int(P["days"])
		if days > 70: continue
		var score := float(c.get("est", 0)) / (1.0 + float(days)) - 40000.0 * float(c.get("df", 0))
		if best == null or score > best_score:
			best = c; best_score = score
	if best != null:
		var a := GameFlow.accept(best["id"])
		if a.get("ok", false):
			return "accept"
	# sin contrato elegible: nuevas ofertas o esperar
	if Rng.rnd(2) == 0:
		GameFlow.new_offers(); _count("offers"); return "offers"
	Company.wait_days(5); _count("waits")
	return "wait"

## Juega hasta que pasen `days` días de calendario o la campaña termine. Devuelve {steps, days, over}.
static func run(days: int, max_steps := 4000) -> Dictionary:
	reset_stats()
	var s := S()
	var d0: int = int(s["day"])
	var n := 0
	var over := ""
	while int(s["day"]) - d0 < days and n < max_steps:
		n += 1
		s = S()
		var cheapest := float(GameData.mechs["LCT1V"]["c"]) if GameData.mechs.has("LCT1V") else 1e9
		if s["mechs"].is_empty() and float(s["cb"]) < cheapest: over = "bankrupt"; break
		var before := int(s["day"])
		step()
		# garantía de avance: si la acción no gastó días, pasa uno
		if int(S()["day"]) == before and n % 3 == 0: Company.add_days(1)
	return {"steps": n, "days": int(S()["day"]) - d0, "over": over}
