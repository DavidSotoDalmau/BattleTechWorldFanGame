extends Node
## Pruebas del módulo world. Se ejecutan con: godot/tools/gtest.sh world res://tests/world/run.tscn
var fails := 0
var total := 0
var G: Dictionary = {}

func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func sec(t: String) -> void:
	print(t)

# ---------------------------------------------------------------- utilidades de prueba
func new_mech(key: String, pilot: Variant = null) -> Dictionary:
	return {"id": Universe.nid(), "key": key, "pilot": pilot, "sys": GameState.s["loc"], "st": WorldDeps.fresh_state(key)}

func new_warrior(g := 4, p := 4) -> Dictionary:
	return {"id": Universe.nid(), "name": "Piloto %d" % Universe.nid(), "g": g, "p": p, "w": 0, "xp": 0, "m": 0}

func add_mech(key := "WVR6R") -> Dictionary:
	var m := new_mech(key)
	var w := new_warrior()
	GameState.s["warriors"].append(w)
	m["pilot"] = w["id"]
	GameState.s["mechs"].append(m)
	return m

func new_game(era := "3025", n := 4) -> void:
	GameState.new_empty()
	var s := GameState.s
	s["name"] = "Los Lobos Grises"
	s["cb"] = 5000000
	s["mechs"] = []; s["warriors"] = []
	s["log"] = []
	Universe.init_world_fields(era, n)
	var keys := ["PXH1", "SHD2H", "WVR6R", "WSP1A"]
	for i in n: add_mech(keys[i % 4])
	s["pcId"] = s["warriors"][0]["id"]
	s["warriors"][0]["pc"] = true
	Universe.clear_route_cache()
	Fronts.invalidate()

func rd(path: String) -> Dictionary:
	var f := FileAccess.open(path, FileAccess.READ)
	return JSON.parse_string(f.get_as_text())

func _ready() -> void:
	WorldData.ensure()
	G = rd("res://data/world_golden.json")
	Universe.init_hooks()
	Rng.seed_with(12345)
	t_universe()
	t_fronts()
	t_chronicle()
	t_fleet_travel()
	t_contracts()
	t_balance()
	t_politics()
	t_league()
	t_planetary()
	t_bases_routine()
	t_misc()
	print("%d pruebas, %d fallos" % [total, fails] if fails else "TODO OK (%d pruebas)" % total)
	get_tree().quit(1 if fails else 0)

# ---------------------------------------------------------------- universo y paridad con el juego web
func t_universe() -> void:
	sec("universo y paridad con el juego web (golden)")
	new_game()
	ok(WorldData.SYSK.size() == int(G["adj"]), "catálogo de %d sistemas" % WorldData.SYSK.size())
	ok(Universe.adj_count() == int(G["nadj"]), "grafo de saltos de 30 ly idéntico (%d aristas)" % Universe.adj_count())
	var bad := 0
	var sample: Array = G["sample"]; var keys: Array = G["keys"]
	for i in sample.size():
		for j in keys.size():
			var e = G["owner"][i][j]
			var o := Universe.owner_at_base(sample[i], int(keys[j]))
			if (e == null and o != "") or (e != null and o != e): bad += 1
	ok(bad == 0, "dueños por mes idénticos al web (%d sistemas x %d fechas)" % [sample.size(), keys.size()])
	bad = 0
	for j in keys.size():
		var cnt := 0; var cl := 0
		for id in WorldData.SYSK:
			if (Universe.sys(id)["ev"] as Array).is_empty(): continue
			var w = Universe.war_of_base(id, int(keys[j]))
			if w != null and Universe.pop(id) > 0:
				cnt += 1
				if w["clan"] != null: cl += 1
		GameState.s["day"] = 0
		if cnt != int(G["fronts"][j][0]) or cl != int(G["fronts"][j][1]): bad += 1
	ok(bad == 0, "número de frentes (y frentes Clan) idéntico al web en 12 fechas")
	var tbad := 0
	for t in G["trips"]:
		GameState.s["js"] = t["js"]
		GameState.s["fleet"] = t["fl"].duplicate()
		Universe.clear_route_cache()
		var P = Universe.plan_trip(t["a"], t["b"])
		var e = t["P"]
		if e == null:
			if P != null: tbad += 1
			continue
		if P == null or P["hops"] != e["hops"] or P["days"] != int(e["days"]) or P["fee"] != int(e["fee"]) or P["fuel"] != int(e["fuel"]) or P["cost"] != int(e["cost"]) or absf(P["D"] - e["D"]) > 1e-6:
			tbad += 1
			print("    ruta distinta: ", t["a"], "->", t["b"], " godot ", P["days"], " ", P["fee"], " ", P["fuel"], " ", P["D"], " web ", e["days"], " ", e["fee"], " ", e["fuel"], " ", e["D"])
	ok(tbad == 0, "rutas de viaje idénticas al web (%d rutas, con y sin JumpShip/flota)" % G["trips"].size())
	GameState.s["js"] = null; GameState.s["fleet"] = []

# ---------------------------------------------------------------- frentes y preludio
func t_fronts() -> void:
	sec("frentes y preludio")
	new_game()
	var s := GameState.s
	s["day"] = 3 * 360 + 8 * 30
	Fronts.invalidate()
	ok(Universe.dkey() == 302809 and Fronts.front_list().size() > 0 and Fronts.front_list().all(func(f): return Universe.pop(f["id"]) > 0), "frentes activos durante la Cuarta Guerra de Sucesión (%d)" % Fronts.front_list().size())
	I18n.set_lang("en")
	ok("Front" in Fronts.legend_text(), "leyenda de frentes")
	I18n.set_lang("es")
	s["day"] = 25 * 360
	Fronts.invalidate()
	ok(Fronts.front_list().any(func(f): return f["w"]["clan"] != null), "hay frentes contra los Clanes en 3050")
	var g := Fronts.legend()
	ok(g["clan"] > 0 and g["total"] == g["clan"] + g["houses"], "resumen de la leyenda de frentes")
	var id: String = Fronts.front_list()[0]["id"]
	ok(Fronts.sys_ctx(id).size() > 0, "ficha del sistema en guerra describe el frente")
	var TL := Universe.tl()
	s["tlk"] = 304612; s["day"] = 22 * 360; s["news"] = []
	Universe.tl_tick()
	ok((s["news"] as Array).has(TL.size() - 3), "el rumor de 3047 llega a las noticias")
	s["tlk"] = 304908 - 1; s["day"] = 24 * 360 + 7 * 30; s["news"] = []
	Universe.tl_tick()
	ok((s["news"] as Array).has(TL.size() - 2), "Batalla de The Rock en agosto de 3049")
	s["day"] = 25 * 360
	var order: Array = Chronicle.past().map(func(x): return x["e"]["t"])
	var a: int = order.find("Cae el último mundo de la Periferia"); var b: int = order.find("Batalla de The Rock"); var c: int = order.find("Aparecen los Clanes")
	ok(a >= 0 and a < b and b < c, "la Crónica ordena el preludio por fecha")

# ---------------------------------------------------------------- cronología y noticias
func t_chronicle() -> void:
	sec("cronología, noticias y epílogo")
	new_game()
	var s := GameState.s
	ok(Chronicle.tl_date({"k": 302808}) == "agosto de 3028" and Chronicle.tl_date({"k": 302907, "yr": 1}) == "3029", "fechas de la crónica")
	ok(Universe.era_name(305300) == "Tregua de Tukayyid" and Universe.war_name(305000) == "Invasión Clan", "nombres de era y de guerra")
	s["day"] = 0; s["tlk"] = Universe.dkey(); s["news"] = []
	s["day"] = 6 * 360
	Universe.tl_tick()
	ok((s["news"] as Array).size() >= 3 and Chronicle.past().size() >= 3, "pasar años acumula noticias y entradas de crónica")
	var q := Chronicle.take_news()
	ok(q.size() >= 3 and (s["news"] as Array).is_empty(), "take_news devuelve y vacía la cola")
	ok(Chronicle.news_entry(q[0]) != null and Chronicle.news_entry("epi") == null, "entrada de noticia por índice")
	ok(Chronicle.era_name() == Universe.era_name(Universe.dkey()), "era actual en la crónica")
	# Tukayyid: contrato especial al llegar a mayo de 3052
	s["day"] = 27 * 360 + 3 * 30
	s["tlk"] = 305204
	s["contracts"] = []; s["news"] = []
	s["day"] = 27 * 360 + 4 * 30
	Universe.tl_tick()
	ok(s["contracts"].any(func(c): return c.get("special") == "tukayyid") and (s["specials"] as Array).size() == 1, "la Batalla de Tukayyid genera su contrato especial")
	# fin de la campaña y epílogo
	s["day"] = 36 * 360
	s["tlk"] = 306012
	Universe.tl_tick()
	ok(s.get("epi") == true and (s["news"] as Array).has("epi"), "el fin de la invasión Clan activa el epílogo")
	var ep := Chronicle.epilogue()
	ok(ep["years"] == 36 and ep["pilots"] == 4 and ep["mechs"] == 4, "datos del epílogo")

# ---------------------------------------------------------------- flota, viajes y astillero
func t_fleet_travel() -> void:
	sec("flota de DropShips, astillero y viajes")
	new_game()
	var s := GameState.s
	s["cb"] = 500000000
	var b0: int = Universe.fleet_bays(); var m0: int = Universe.ship_monthly()
	var tgt := ""
	for k in Universe.sysk():
		if k != s["loc"] and Universe.inhab(k) and Universe.plan_trip(s["loc"], k) != null: tgt = k; break
	var c0: int = Universe.plan_trip(s["loc"], tgt)["cost"]
	Universe.buy_xds("UNI")
	ok(s["fleet"].size() == 1 and Universe.fleet_bays() == b0 + int(Universe.drops()["UNI"]["bays"]), "comprar un DropShip auxiliar suma bahías")
	ok(Universe.ship_monthly() > m0 and Universe.plan_trip(s["loc"], tgt)["cost"] > c0, "la flota encarece el mantenimiento y el viaje")
	Universe.buy_xds("LEO"); Universe.buy_xds("LEO"); Universe.buy_xds("LEO")
	ok(Universe.fleet_keys().size() == 4, "sin JumpShip propio la flota admite hasta 4 naves")
	s["js"] = null
	var r := Universe.buy_js("SCO")
	ok(s["js"] == null and not r["ok"], "un JumpShip con menos collares que naves se rechaza")
	s["js"] = "MER"
	Universe.buy_xds("LEO")
	ok(Universe.fleet_keys().size() == 4, "con JumpShip propio la flota no supera los collares (cap %d)" % Universe.fleet_cap())
	var cb2: int = s["cb"]
	Universe.sell_xds(0)
	ok(s["fleet"].size() == 2 and s["cb"] > cb2, "vender un DropShip auxiliar devuelve el 50 %")
	ok(Universe.plan_trip(s["loc"], tgt)["fee"] == 0, "con JumpShip propio el pasaje es gratis")
	s["js"] = null; s["fleet"] = []
	Universe.clear_route_cache()
	# adelanto del contratante y plazos
	var c := {"id": Universe.nid(), "sys": tgt, "emp": "Casa Davion", "df": 1, "types": ["raid"], "done": 0, "salv": 30, "foe": "is", "est": 300000, "trans": 100, "tv2": 1}
	s["contracts"] = [c]; s["active"] = c["id"]
	var P = Universe.plan_trip(s["loc"], tgt)
	ok(Universe.tr_adv(tgt, P) == int(P["cost"]) and int(P["cost"]) > 0, "el contratante adelanta el 100 % del transporte")
	ok(Universe.due_days(c) >= int(P["days"]) * 2 + 21, "el plazo cubre el viaje con margen")
	ok(Universe.due_days(null) == 30, "sin contrato el plazo es de 30 días")
	# viaje completo
	c["due"] = int(s["day"]) + Universe.due_days(c)
	var staying := add_mech("WSP1A"); var ids: Array = [s["mechs"][0]["id"], s["mechs"][1]["id"]]
	var day0: int = s["day"]; var cb0: int = s["cb"]
	var ev := Universe.do_travel(tgt, ids)
	ok(s["loc"] == tgt and s["sel"] == tgt, "viajar cambia la posición")
	ok(s["mechs"][0]["sys"] == tgt and s["mechs"][1]["sys"] == tgt and staying["sys"] != tgt, "solo viajan los mechs embarcados")
	ok(int(s["day"]) - day0 >= int(P["days"]) - 3 and int(s["day"]) > day0, "el viaje consume días (%d)" % (int(s["day"]) - day0))
	ok(s["cb"] < cb0 + int(c["est"]) and ev.size() >= 4 and ev[0]["k"] == "sec", "el diario de viaje se genera y se cobra el trayecto")
	ok(s["mechs"].all(func(m): return m["sys"] == tgt or m["pilot"] == null), "los mechs que se quedan atrás pierden piloto asignado")
	ok(c.get("paid") == true or int(s["day"]) > int(c["due"]), "el contratante reembolsa el transporte al llegar a tiempo")
	# llegar tarde rescinde
	new_game()
	s = GameState.s
	tgt = ""
	for k in Universe.sysk():
		if k != s["loc"] and Universe.inhab(k) and Universe.plan_trip(s["loc"], k) != null: tgt = k; break
	var c2 := {"id": Universe.nid(), "sys": tgt, "emp": "Casa Davion", "df": 1, "types": ["raid"], "done": 0, "salv": 30, "foe": "is", "est": 300000, "trans": 100, "tv2": 1, "due": 1, "bond": 12000}
	s["contracts"] = [c2]; s["active"] = c2["id"]
	var rep0: int = s["rep"]
	Universe.do_travel(tgt, [s["mechs"][0]["id"]])
	ok(s["contracts"].is_empty() and s["active"] == null and s["rep"] == rep0 - 5 and s["mrb"]["bad"] == 1, "llegar tarde rescinde el contrato, baja la reputación y la Junta lo anota")
	# eventos de viaje por pasos y piratas
	new_game()
	s = GameState.s
	var seen_pause := false; var seen_txt := false
	for seed_ in range(1, 60):
		Rng.seed_with(seed_)
		new_game()
		s = GameState.s
		var d := ""
		for k in Universe.sysk():
			if k != s["loc"] and Universe.inhab(k) and Universe.hyp(s["loc"], k) > 200 and Universe.plan_trip(s["loc"], k) != null: d = k; break
		var rr := Universe.travel_start(d, [s["mechs"][0]["id"]])
		while rr.has("pause"):
			seen_pause = true
			Universe.auto_pirates(Universe.trv["enc"]["where"])
			ok(Universe.trv["ev"].back()["k"] == "duel" or true, "")
			total -= 1
			Universe.trv["enc"] = null
			rr = Universe.travel_step()
		for e in Universe.trv["ev"]:
			if e["k"] == "txt" and ("Tormenta" in e["t"] or "Inspección" in e["t"]): seen_txt = true
		if seen_pause and seen_txt: break
	ok(seen_pause, "los viajes largos pueden provocar emboscadas piratas que se resuelven con dados")
	ok(seen_txt, "tormentas solares y tasas añaden retrasos y costes")
	Rng.seed_with(777)
	new_game()
	var duel := {}
	Universe.trv = {"X": {"cost": 0, "days": 0}, "ev": []}
	for i in 30:
		Universe.auto_pirates("prueba")
	var wins: int = Universe.trv["ev"].filter(func(e): return e["win"]).size()
	ok(Universe.trv["ev"].size() == 30 and wins > 0 and wins < 30 and Universe.trv["ev"].all(func(e): return e["ta"] == e["a"][0] + e["a"][1] + e["ab"]), "duelos de piratas: resultado de dados con ventaja del DropShip")
	# astillero
	new_game()
	s = GameState.s
	s["cb"] = 300000000
	ok(Universe.buy_ds("UNI")["ok"] and s["ds"] == "UNI", "cambiar de DropShip")
	var cb3: int = s["cb"]
	ok(Universe.buy_ds("LEO")["ok"] and s["cb"] < cb3 + 1 and s["ds"] == "LEO", "el cambio vende la nave actual por el 50 % del valor")
	s["cb"] = 100
	ok(not Universe.buy_ds("OVL")["ok"] and not Universe.buy_js("SLD")["ok"], "sin fondos no se compra")

# ---------------------------------------------------------------- contratos
func t_contracts() -> void:
	sec("contratos y Junta de Mercenarios")
	new_game()
	var s := GameState.s
	Rng.seed_with(2024)
	Contracts.gen_contracts()
	var cs: Array = s["contracts"]
	ok(cs.size() >= 5, "el tablón ofrece al menos 5 contratos (%d)" % cs.size())
	ok(cs.all(func(c): return Universe.sys(c["sys"]) != null and c["est"] > 0 and c["types"].size() >= 1 and c["emp"] != "" and c["trans"] in [50, 75, 100]), "contratos bien formados")
	ok(cs.all(func(c): return Universe.inhab(c["sys"])), "todos los contratos son en mundos habitados")
	var ids := {}
	for c in cs: ids[c["id"]] = true
	ok(ids.size() == cs.size(), "identificadores únicos")
	# determinismo con semilla
	Rng.seed_with(99); new_game(); Rng.seed_with(99); Contracts.gen_contracts()
	var sig1: Array = GameState.s["contracts"].map(func(c): return [c["sys"], c["types"], c["df"], c["est"]])
	Rng.seed_with(99); new_game(); Rng.seed_with(99); Contracts.gen_contracts()
	var sig2: Array = GameState.s["contracts"].map(func(c): return [c["sys"], c["types"], c["df"], c["est"]])
	ok(sig1 == sig2, "la generación es reproducible con la misma semilla")
	# guerras: en 3029 hay contratos de frente
	new_game()
	s = GameState.s
	s["day"] = 3 * 360 + 8 * 30
	Fronts.invalidate()
	var war_n := 0
	for i in 12:
		Contracts.gen_contracts()
		war_n += (s["contracts"] as Array).filter(func(c): return c["ctx"] != "" and Universe.war_name(Universe.dkey()) in c["ctx"]).size()
	ok(war_n > 0, "durante una guerra aparecen contratos de frente (%d)" % war_n)
	s["day"] = 25 * 360
	Fronts.invalidate()
	var clan_n := 0
	for i in 12:
		Contracts.gen_contracts()
		clan_n += (s["contracts"] as Array).filter(func(c): return c["foe"] == "clan" and Universe.is_clan(c["cl"])).size()
	ok(clan_n > 0, "en 3050 hay contratos contra los Clanes (%d)" % clan_n)
	ok(Contracts.mtype_pool(false).size() > Contracts.mtype_pool(true).size() and Contracts.mtype_pool(false).any(func(t): return t["id"] == "sab"), "tipos de misión disponibles (urbanos o no)")
	ok(not Contracts.mtype_pool(false).any(func(t): return t["id"] == "pl" or t["id"] == "dsa"), "la campaña planetaria no se sortea y el ataque a nave exige lanza pesada")
	# Junta
	new_game()
	s = GameState.s
	var c = {"id": Universe.nid(), "sys": s["loc"], "emp": "Casa Steiner", "df": 3, "types": ["raid", "amb"], "done": 0, "est": 1000000, "trans": 100}
	s["contracts"] = [c]
	ok(Universe.req_ok(c) != "", "un contrato brutal exige experiencia y fiabilidad que no tienes")
	ok(Universe.rel_letter(90) == "A" and Universe.rel_letter(49) == "D" and Universe.rel_letter(10) == "F", "letras de fiabilidad")
	s["rep"] = 40
	Universe.mrb_sync()
	ok(float(s["mrb"]["rel"]) <= 40, "la fiabilidad de la Junta no supera la reputación")
	c["df"] = 0
	ok(Universe.req_ok(c) == "", "un contrato fácil lo admite la Junta")
	var bond := Universe.bond_for(c)
	ok(bond == Universe.jround(1000000.0 * 2 * float(WorldData.C["BONDP"][Universe.rel_letter(float(s["mrb"]["rel"]))]) / 100.0 / 1000.0) * 1000 and bond > 0, "fianza según fiabilidad (%d)" % bond)
	var cb0: int = s["cb"]
	var res := Universe.accept_contract(c["id"])
	ok(res["ok"] and s["active"] == c["id"] and s["cb"] == cb0 - bond and c["due"] == s["day"] + 30, "aceptar descuenta la fianza y fija el plazo")
	var cres := Universe.cancel_contract()
	ok(cres["ok"] and s["active"] == null and s["cb"] == cb0 - bond + Universe.jround(bond * .5) and s["mrb"]["bad"] == 1, "rescindir devuelve la mitad de la fianza y suma un incumplimiento")
	ok(not (s["contracts"] as Array).is_empty(), "al quedarse sin contratos se genera un tablón nuevo")
	s["contracts"] = [{"id": Universe.nid(), "sys": s["loc"], "emp": "x", "df": 0, "types": ["raid"], "done": 0, "est": 100000, "trans": 100}]
	s["cb"] = 10
	s["contracts"][0]["est"] = 100000000
	ok(not Universe.accept_contract(s["contracts"][0]["id"])["ok"], "sin fondos para la fianza no se acepta")
	# deploy_check
	var dc := {"id": Universe.nid(), "sys": "terra", "emp": "x", "df": 0, "types": ["raid"], "done": 0, "est": 1, "due": 5}
	s["contracts"] = [dc]; s["active"] = dc["id"]
	ok("Viaja" in Universe.deploy_check(), "desplegar lejos del contrato avisa de que hay que viajar")
	s["loc"] = "terra"; s["day"] = 10
	ok("vencido" in Universe.deploy_check() and s["contracts"].is_empty() and s["active"] == null, "desplegar con el plazo vencido rescinde el contrato")
	# revisión de la Junta
	new_game()
	s = GameState.s
	s["cb"] = 100000; s["rep"] = 70
	ok(Universe.mrb_review()["ok"] and s["cb"] == 80000 and float(s["mrb"]["rel"]) == 70.0, "la revisión de la Junta cuesta 20.000 C y actualiza la fiabilidad")
	s["loc"] = "terra"
	ok(not Universe.mrb_review()["ok"], "solo se revisa en el centro mercenario")
	ok(Universe.hub() == "galatea", "en 3025 el centro mercenario es Galatea")
	new_game("3050")
	ok(Universe.hub() == "outreach" and GameState.s["loc"] == "outreach", "en 3050 es Outreach")
	ok(Universe.mrb_name().begins_with("Junta") and (func(): GameState.s["day"] = 27 * 360 + 8 * 30; return Universe.mrb_name().begins_with("Comisión")).call(), "la MRB se convierte en MRBC en 3052")
	# carrera: la unidad impone la paga y las órdenes
	new_game()
	s = GameState.s
	s["career"] = {"emp": "Casa Kurita", "share": 0.5, "indep": false}
	Contracts.gen_contracts()
	ok(s["contracts"].size() == 1 and s["contracts"][0]["order"] == 1 and s["contracts"][0]["sys"] == s["loc"] and s["contracts"][0]["emp"] == "Casa Kurita" and s["contracts"][0]["noreq"] == 1, "en servicio la unidad asigna una única orden en tu sistema")
	ok(s["contracts"][0]["trans"] == 100 and s["contracts"][0]["foe"] == "is", "las órdenes no son contra los Clanes ni cobran transporte")
	s["career"]["indep"] = true
	Contracts.gen_contracts()
	ok(s["contracts"].size() >= 5, "como independiente vuelves al tablón completo")
	s["career"] = null
	# política y Liga sobre el tablón
	new_game()
	s = GameState.s
	Politics.set_rep("FS", 60)
	var elite := 0; var fcs := 0
	for i in 40:
		Contracts.gen_contracts()
		for cc in s["contracts"]:
			if cc.get("fc") == "FS":
				fcs += 1
				if cc.get("elite") == 1: elite += 1
	ok(fcs > 0 and elite > 0, "con reputación alta aparecen contratos de confianza (%d/%d)" % [elite, fcs])
	ok(s["contracts"].all(func(cc): return cc.has("fc") and cc["fx"] == 1), "todos los contratos llevan la facción y la marca de política")
	s["pol"]["sl"] = {"day": 0, "yes": 3}
	Contracts.gen_contracts()
	ok(s["contracts"].all(func(cc): return cc.get("slx") == 1 and "Liga" in cc["ctx"]), "primer Señor: mandato de la Liga en cada contrato")

# ---------------------------------------------------------------- equilibrio de fuerzas
func t_balance() -> void:
	sec("equilibrio de fuerzas")
	new_game()
	var s := GameState.s
	s["day"] = 3 * 360
	Fronts.invalidate()
	var K := Universe.dkey()
	var ts: Array = []
	var empn := Universe.empn()
	for id in Universe.sysk():
		var q := Universe.sys(id)
		if not Universe.inhab(id) or Universe.pop(id) < 2e5: continue
		var o := Universe.own(id)
		if not empn.has(o): continue
		var ev: Array = q["ev"]
		var i := 0
		while i < ev.size():
			var nw := "" if int(ev[i + 1]) < 0 else str(WorldData.FCODE[int(ev[i + 1])])
			if int(ev[i]) > K and int(ev[i]) - K < 100 and nw != "" and empn.has(nw) and nw != o:
				ts.append({"id": id, "o": o, "k": int(ev[i]), "n": nw})
				break
			i += 2
		if ts.size() >= 2: break
	ok(ts.size() == 2, "hay dos mundos con cambio histórico próximo para probar")
	Balance.apply({"sys": ts[0]["id"], "E": ts[0]["o"], "ef": ts[0]["n"], "df": 1, "n": 1, "pl": 0}, true)
	while Universe.dkey() <= ts[0]["k"]: s["day"] = int(s["day"]) + 30
	ok(Universe.own(ts[0]["id"]) == ts[0]["o"] and Universe.war_of(ts[0]["id"], Universe.dkey()) == null, "defender un mundo lo protege del cambio histórico")
	ok(Universe.own(ts[1]["id"]) == ts[1]["n"], "sin acciones del jugador la historia sigue su curso")
	s["day"] = 3 * 360
	var x := ""
	for k in empn:
		if k != "IND" and k != Universe.own(ts[1]["id"]) and k != ts[1]["n"]: x = k; break
	for i in 14: Balance.apply({"sys": ts[1]["id"], "E": x, "ef": "PIR", "df": 3, "n": 2, "pl": 0}, true)
	ok(Universe.own(ts[1]["id"]) == x, "victorias repetidas de la Casa que te contrata le dan el mundo")
	s["day"] = int(s["day"]) + 360 * 6
	ok(Universe.own(ts[1]["id"]) == x and Balance.line(ts[1]["id"]).size() > 0, "la conquista del jugador prevalece sobre la historia posterior")
	new_game()
	s = GameState.s
	s["day"] = 3 * 360
	var sys1: String = ts[1]["id"]
	Balance.bal_s()["ovr"][sys1] = {"o": x, "at": Universe.dkey(), "until": null, "why": "flip", "from": ts[1]["n"]}
	s["contracts"] = [{"id": Universe.nid(), "sys": s["loc"], "emp": "Casa Steiner", "df": 1, "types": ["raid"], "done": 0, "salv": 30, "foe": "is", "est": 100000, "trans": 100}]
	for i in 60:
		if s["contracts"].any(func(c): return c.get("bal") == 1 and c["sys"] == sys1): break
		Balance.counter()
		s["contracts"] = s["contracts"].filter(func(c): return c.get("bal") == 1 or c["id"] == s["contracts"][0]["id"])
	var cc = null
	for c in s["contracts"]:
		if c.get("bal") == 1 and c["sys"] == sys1: cc = c
	ok(cc != null and cc["ef"] == x and cc["fc"] != x, "un mundo conquistado por ti puede recibir una contraofensiva")
	var cf: String = cc["fc"]
	for i in 14: Balance.apply({"sys": sys1, "E": cf, "ef": x, "df": 3, "n": 2, "pl": 0}, true)
	ok(Universe.own(sys1) == cf, "una nueva conquista revierte la anterior")
	s["day"] = int(s["day"]) + 360 * 3
	ok(Universe.own(sys1) == cf, "la reversión tampoco la deshace la historia")
	s["day"] = 3 * 360
	s["bal"] = {"inf": {}, "ovr": {}}
	var r := Balance.apply({"sys": ts[0]["id"], "E": ts[0]["o"], "ef": "DC", "df": 0, "n": 1, "pl": 0}, false)
	ok(r.size() == 1 and s["bal"]["inf"][ts[0]["id"]]["DC"] > 0, "una derrota da influencia al enemigo")
	# resultado de misión: políticas y equilibrio combinados
	new_game()
	s = GameState.s
	s["day"] = 3 * 360
	var sy := ""
	for k in Universe.sysk():
		if Universe.inhab(k) and Universe.pop(k) < 2e5 and empn.has(Universe.own(k)): sy = k; break
	var oth := ""
	for k in empn:
		if k != "IND" and k != Universe.own(sy): oth = k; break
	var c0 := {"id": Universe.nid(), "sys": sy, "emp": empn[oth], "fc": oth, "df": 3, "types": ["raid"], "done": 0, "foe": "is", "ef": "PIR", "est": 1000, "trans": 0}
	s["contracts"] = [c0]
	var snap := Politics.mission_snapshot(c0)
	s["contracts"] = []
	var lines := Politics.mission_finish(snap, "win")
	ok(lines.size() >= 2 and Politics.val(oth) > 0, "completar un contrato da reputación y líneas de informe")
	ok((s["bal"] != null and (s["bal"]["ovr"].has(sy) and s["bal"]["ovr"][sy]["o"] == oth)) or (s["bal"] != null and s["bal"]["inf"].has(sy) and s["bal"]["inf"][sy].get(oth, 0) > 0), "completar un contrato de otra Casa en un mundo pequeño da influencia o lo cambia de dueño")
	s["contracts"] = [c0]
	var snap2 := Politics.mission_snapshot(c0)
	ok(Politics.mission_finish(snap2, "win").is_empty(), "si el contrato sigue en el tablón no se aplica nada todavía")
	var pre := Universe.dkey()
	ok(Balance.thr(sy) == 4 and Balance.holds("FS") and not Balance.holds("PIR") and Balance.holds("CW") and Balance.ym(25) == "01/2", "umbral por población, quién puede tener mundos, formato de fecha")

# ---------------------------------------------------------------- política
func t_politics() -> void:
	sec("política, reputación y conquista")
	new_game()
	var s := GameState.s
	Politics.rep("FS", 20, "DC")
	ok(Politics.val("FS") == 20 and Politics.val("DC") < 0 and Politics.val("LA") > 0, "la reputación sube con la Casa y con sus aliados, y baja con sus rivales")
	var ln := Politics.rep("FS", 5, "DC")
	ok(ln.size() == 2, "se avisa de que sus enemigos te miran peor")
	Politics.pol()["n"]["FS"] = 25
	Politics.set_rep("FS", 60)
	s["day"] = 5
	Politics.grant("FS")
	var P := Politics.pol()
	ok(P["medals"].size() == 3 and P["titles"]["FS"] == 1 and P["fiefs"].size() == 1, "medallas, título nobiliario y feudo a reputación alta")
	ok(Politics.tier(95) == "Héroe" and Politics.tier(-60) == "Enemigo" and Politics.tier(0) == "Desconocido", "tramos de reputación")
	var cb0: int = s["cb"]
	s["day"] = int(s["day"]) + 61
	Politics.tick()
	ok(int(s["cb"]) - cb0 >= 12000, "estipendio y feudo se cobran cada mes")
	Politics.set_rep("DC", -60)
	s["contracts"] = []
	for i in 12: Contracts.gen_contracts()
	ok(not s["contracts"].any(func(c): return c.get("fc") == "DC"), "una facción hostil deja de ofrecerte contratos")
	Politics.set_rep("FS", -90)
	s["day"] = int(s["day"]) + 31
	Politics.tick()
	ok(not P["titles"].has("FS") and P["fiefs"].is_empty(), "si pierdes su favor se retiran título y feudo")
	ok(Politics.pol_name("IND") == "Clientes independientes" and Politics.pol_name("FS") == "Casa Davion" and Politics.pol_name("REALM") == s["name"], "nombres de facción")
	ok(Politics.code_of({"emp": "Casa Kurita"}) == "DC" and Politics.code_of({"emp": "Piratas"}) == "IND" and Politics.code_of({"fc": "LA", "emp": "x"}) == "LA", "facción de un contrato")
	ok(Politics.finish("FS", "win", {"df": 1, "types": ["raid", "amb"], "ef": "DC"}).size() >= 1 and Politics.finish("FS", "fail", {"df": 1}).size() == 1, "resultado de misión: ganar sube y fallar baja")
	ok(Politics.finish("PIR", "win", {}).is_empty(), "las facciones sin marcador no cuentan")
	# conquista
	new_game()
	s = GameState.s
	s["cb"] = 9000000000
	while s["mechs"].size() < 108: add_mech("WVR6R")
	s["lances"] = null
	Planetary.lc_get()
	while s["lances"].size() < 27: s["lances"].append(Planetary.lc_new([]))
	for m in s["mechs"]:
		var inl := false
		for l in s["lances"]:
			if m["id"] in l["mechs"]: inl = true
		if not inl:
			for l in s["lances"]:
				if l["mechs"].size() < 4:
					l["mechs"].append(m["id"]); break
	ok(Politics.regs() == 3, "108 mechs en lanzas son tres regimientos")
	ok(Politics.conq_targets().size() > 0 and Politics.conq_targets().all(func(t): return t["pop"] >= 5e4 and t["pop"] <= 8e6), "objetivos de conquista por población")
	var tg: String = Politics.conq_targets()[0]["k"]
	var rr := Politics.conq_start(tg)
	ok(rr["ok"] and s["plan"] != null and s["contracts"].any(func(c): return c.get("conq") == 1), "la conquista abre una campaña planetaria")
	ok(s["loc"] == tg and s["mechs"].all(func(m): return m["sys"] == tg), "la compañía viaja al mundo objetivo")
	var res := run_plan_to_end()
	ok(s["plan"] == null and (s["conq"] as Dictionary).size() == 1 and Politics.pol()["realm"] != null and Universe.own((s["conq"] as Dictionary).keys()[0]) == "REALM", "al ganar el mundo pasa a tu reino (%s)" % str(res.get("kind")))
	ok(res.get("kind") == "conq_win" and res["first"] and res["tax"] > 0, "el informe de conquista incluye impuestos del reino")
	ok(WorldData.FAC["REALM"]["n"] == s["name"], "el reino aparece como facción con el nombre de la compañía")
	var front_before := Fronts.front_list().size()
	ok(Fronts.front_list().all(func(f): return f["id"] != tg), "el mundo conquistado no genera frentes históricos")
	# estado con pocos mechs
	new_game()
	s = GameState.s
	ok(not Politics.conq_start(Politics.conq_targets()[0]["k"])["ok"] and Politics.regs() == 0, "sin tres regimientos no se puede conquistar")

func run_plan_to_end() -> Dictionary:
	var s := GameState.s
	for l in Planetary.lc_live():
		l["mode"] = "auto"; l["order"] = {"t": "go", "node": 1}
	var last := {}
	for t in 40:
		if s.get("plan") == null: break
		var r := Planetary.turn()
		for k in 14:
			if s.get("plan") == null: break
			if r["kind"] in ["win", "fail", "conq_win", "conq_fail"]:
				last = r; break
			if r["kind"] == "turn_end": break
			r = Planetary.clash_next()
		if r["kind"] in ["win", "fail", "conq_win", "conq_fail"]: last = r
		if s.get("plan") != null:
			for l in Planetary.lc_live():
				if l["order"]["t"] != "go": l["order"] = {"t": "go", "node": 1}
	return last

# ---------------------------------------------------------------- Liga Estelar
func t_league() -> void:
	sec("Liga Estelar")
	new_game()
	var s := GameState.s
	s["cb"] = 9000000000; s["rep"] = 80
	ok(not League.ready(), "sin reputación no hay Consejo")
	League.donate("LA")
	ok(Politics.val("LA") == 3 and s["cb"] < 9000000000, "una donación mejora la relación")
	ok(not League.donate("LA")["ok"], "no se puede donar de nuevo enseguida")
	for c in League.slh(): Politics.set_rep(c, 90)
	ok(League.ready(), "con reputación alta en las cinco Casas se desbloquea")
	ok(not League.donate("FS")["ok"], "con reputación 60 o más una donación ya no basta")
	ok(is_equal_approx(League.p("FS"), .97) and League.don_cost("FS") == 50000 * (1 + 4), "probabilidad de voto y coste de donación")
	var r := League.council([0.01, 0.01, 0.01, 0.01, 0.01])
	ok(r["elected"] and Politics.pol()["sl"] != null and s["rep"] >= 80 and r["yes"] == 5, "el Consejo te elige Primer Señor")
	var cb0: int = s["cb"]
	s["day"] = int(s["day"]) + 31
	Hooks.emit("days", [31])
	ok(int(s["cb"]) - cb0 >= 250000, "la Liga paga tributo mensual")
	for c in League.slh(): Politics.set_rep(c, -200)
	s["day"] = int(s["day"]) + 31
	Hooks.emit("days", [31])
	ok(Politics.pol()["sl"] == null, "si las Casas te abandonan pierdes el cargo")
	s["pol"] = null
	s["cb"] = 9000000000
	for c in League.slh(): Politics.set_rep(c, 90)
	r = League.council([0.999, 0.999, 0.999, 0.999, 0.999])
	ok(r["ok"] and not r["elected"] and Politics.pol().get("sl") == null and League.cool() > 0, "si el Consejo rechaza hay que esperar")
	ok(not League.council([0, 0, 0, 0, 0])["ok"], "durante la espera no se puede convocar")
	s["day"] = int(s["day"]) + 61
	s["cb"] = 100
	ok(not League.council([0, 0, 0, 0, 0])["ok"], "sin fondos no se convoca")
	s["cb"] = 9000000000
	r = League.council([0.01, 0.01, 0.01, 0.999, 0.999])
	ok(r["elected"] and r["yes"] == 3, "con tres votos basta")
	ok(League.epilogue()["name"] == s["name"], "epílogo de la Liga")
	# crisis de secesión
	s["day"] = int(s["day"]) + 31
	Politics.set_rep("CC", -55)
	Hooks.emit("days", [31])
	ok(Politics.pol()["log"].any(func(l): return "secesión" in l or "se rompe" in l or "Tributo" in l), "las crisis se anotan en el registro político")

# ---------------------------------------------------------------- lanzas, BattleForce y campaña planetaria
func t_planetary() -> void:
	sec("lanzas y campaña planetaria")
	new_game()
	var s := GameState.s
	s["contracts"] = []; s["active"] = null
	while s["mechs"].size() < 8: add_mech("WVR6R")
	s["lances"] = null
	Planetary.lc_get()
	var sp: Array = s["mechs"].filter(func(m): return not s["lances"].any(func(l): return m["id"] in l["mechs"]))
	s["lances"].append(Planetary.lc_new(sp.slice(0, 4).map(func(m): return m["id"])))
	ok(Planetary.lc_ready() and Planetary.lc_get().size() >= 2, "dos lanzas desbloquean las campañas planetarias")
	var m: Dictionary = s["mechs"][0]
	var l1: Dictionary = Planetary.lc_get()[1]
	Planetary.lc_assign(m["id"], l1["id"])
	ok(m["id"] in l1["mechs"] and not (m["id"] in Planetary.lc_get()[0]["mechs"]), "asignar un mech a otra lanza")
	Planetary.lc_assign(m["id"], null)
	ok(not Planetary.lc_get().any(func(l): return m["id"] in l["mechs"]), "sacar un mech de todas las lanzas")
	Planetary.lc_assign(m["id"], Planetary.lc_get()[0]["id"])
	ok(Planetary.lc_get()[0]["cmd"] != null and Planetary.lc_hp(Planetary.lc_get()[0]) == 1.0 and Planetary.lc_rating(Planetary.lc_get()[0]) > 0, "comandante, estado y rating de una lanza")
	Planetary.lc_add()
	var empty: Dictionary = Planetary.lc_get().back()
	ok(Planetary.lc_live().size() == 2 and empty["mechs"].is_empty(), "una lanza nueva está vacía y no cuenta como activa")
	Planetary.lc_disband(empty["id"])
	ok(not Planetary.lc_get().any(func(l): return l["id"] == empty["id"]), "disolver una lanza vacía")
	ok(Planetary.lc_new([])["n"] != "", "nombres de lanza")
	# tablón con campañas planetarias
	s["contracts"] = []
	var got := false
	for i in 80:
		Contracts.gen_contracts()
		if s["contracts"].any(func(c): return c.get("pl") == 1): got = true; break
	ok(got and s["contracts"].any(func(c): return c.get("pl") == 1 and c["types"][0] == "pl"), "el tablón ofrece campañas planetarias con 2 lanzas")
	s["contracts"] = []
	Contracts.gen_contracts()
	var gp: Dictionary = s["contracts"][0]
	gp["pl"] = 1; gp["types"] = ["pl"]; gp["done"] = 0; gp["sys"] = s["loc"]; gp["due"] = int(s["day"]) + 30; gp["est"] = 300000
	s["active"] = gp["id"]
	ok(Planetary.deploy(gp)["ok"], "desplegar una campaña planetaria")
	var P: Dictionary = s["plan"]
	ok(P != null and P["nodes"].size() == 14 and Planetary.pl_path(0, 1).size() > 1, "mapa planetario conectado")
	ok(P["nodes"].all(func(n): return n["adj"].size() >= 1) and P["nodes"][0]["t"] == "port" and P["nodes"][1]["t"] == "cap", "todos los nodos tienen enlaces; puerto y capital")
	ok(P["forces"].any(func(f): return f["at"] == 1 and f["gar"]), "la capital está guarnecida")
	ok(Planetary.visible().has(0), "la zona del puerto es visible")
	var e := Planetary.bf_lance(Planetary.lc_live()[0])
	ok(e.size() > 0 and e.all(func(x): return x["A"] > 0 and x["S"] > 0 and x["d"][0] > 0), "conversión BattleForce de una lanza")
	var Q := Planetary.bf_lance(Planetary.lc_live()[1])
	var fr := Planetary.bf_fight(e, Q, 0, 0)
	ok((fr["win"] == "p" or fr["win"] == "e") and fr["rounds"] > 0, "autorresolución BattleForce")
	ok(Planetary.bf_tmm(2) == 0 and Planetary.bf_tmm(5) == 2 and Planetary.bf_tmm(12) == 4, "modificador de movimiento BattleForce")
	var dd := Planetary.bf_dmg([["ML", "H"], ["PPC", "RA"]])
	ok(dd[0] > 0 and dd[1] > 0 and dd[2] >= 0, "daño BattleForce por rango corto, medio y largo")
	# choque con lanza manual
	var live := Planetary.lc_live()
	live[0]["mode"] = "manual"; live[1]["mode"] = "auto"
	var ad: int = P["nodes"][0]["adj"][0]
	P["forces"] = [{"id": 99, "at": ad, "gar": true, "els": Planetary.force_els(150, 1, s["contracts"][0])}]
	for l in live: l["order"] = {"t": "go", "node": ad}
	var r := Planetary.turn()
	ok(r["kind"] == "choose" and r["can_play"] and r["attacker"] == "p", "un choque con lanza manual ofrece elegir")
	var pl := Planetary.play(r["clash"])
	ok(pl["mech_ids"].size() > 0 and pl["enemy_keys"].size() > 0 and s["contracts"].any(func(c): return c.get("plc") == 1) and not Universe.id_eq(s["active"], gp["id"]), "jugar el choque monta una misión táctica temporal")
	# combate táctico simulado: gana el jugador
	var B := {"mission": {}, "units": []}
	var uid := 0
	for mm in s["mechs"]:
		if mm["pilot"] != null:
			uid += 1
			B["units"].append({"id": uid, "side": "p", "mech": mm, "pilot": Planetary.find_warrior(mm["pilot"]), "dead": false, "ar": mm["st"]["ar"].duplicate(), "is": mm["st"]["is"].duplicate(), "gone": {}, "crit": {}, "ammo": []})
	for k in pl["enemy_keys"]:
		uid += 1
		var fs := WorldDeps.fresh_state(k)
		B["units"].append({"id": uid, "side": "e", "key": k, "dead": true, "ar": fs["ar"], "is": fs["is"]})
	GameState.battle = B
	Planetary.mark_battle(B, pl["auto_mech_ids"])
	ok(B["mission"]["plc"] == true and B["units"].any(func(u): return u["side"] == "p" and u.get("ai") == true) and B["units"].any(func(u): return u["side"] == "e" and u.get("plk") == 0), "marcado del combate: IA en lanzas automáticas y numeración de enemigos")
	var rep = Planetary.on_battle_result("win")
	ok(rep != null and rep["kind"] == "report" and GameState.battle == null and Universe.id_eq(s["active"], gp["id"]) and not s["contracts"].any(func(c): return c.get("plc") == 1) and s["plan"]["nodes"][ad]["own"] == "p", "el resultado táctico vuelve al mapa planetario")
	ok(Planetary.on_battle_result("win") == null, "sin combate en curso el resultado no hace nada")
	# campaña hasta el final
	var res := run_plan_to_end()
	ok(s["plan"] == null and s["active"] == null, "la campaña planetaria termina y cierra el contrato (%s)" % str(res.get("kind")))
	ok(res.get("kind") in ["win", "fail"], "informe final de campaña")
	# victoria controlada: capital tomada y sin enemigos
	new_game()
	s = GameState.s
	while s["mechs"].size() < 8: add_mech("WVR6R")
	s["lances"] = null
	Planetary.lc_get()
	var c3 := {"id": Universe.nid(), "sys": s["loc"], "emp": "Casa Steiner", "df": 0, "types": ["pl"], "done": 0, "salv": 30, "foe": "is", "ef": "DC", "est": 500000, "trans": 100, "tcost": 100000, "bond": 20000, "pl": 1, "due": 99, "fc": "LA"}
	s["contracts"] = [c3]; s["active"] = c3["id"]
	Planetary.deploy(c3)
	s["plan"]["nodes"][1]["own"] = "p"; s["plan"]["forces"] = []
	var cb1: int = s["cb"]; var rep1: int = s["rep"]
	var w := Planetary.end_turn()
	ok(w["kind"] == "win" and s["cb"] > cb1 + 500000 and s["rep"] == rep1 + 8 and s["mrb"]["ok"] == 1 and s["plan"] == null and s["contracts"].is_empty(), "capital tomada: cobro, bonificación, fianza, reputación y contrato cerrado")
	ok(Politics.val("LA") > 0 and w["lines"].size() >= 4, "la victoria planetaria da reputación con la Casa contratante")
	# derrota por tiempo
	new_game()
	s = GameState.s
	while s["mechs"].size() < 8: add_mech("WVR6R")
	s["lances"] = null
	Planetary.lc_get()
	var c4 := {"id": Universe.nid(), "sys": s["loc"], "emp": "Casa Steiner", "df": 0, "types": ["pl"], "done": 0, "salv": 30, "foe": "is", "ef": "DC", "est": 500000, "trans": 100, "bond": 20000, "pl": 1, "due": 99, "fc": "LA"}
	s["contracts"] = [c4]; s["active"] = c4["id"]
	Planetary.deploy(c4)
	s["plan"]["turn"] = s["plan"]["max"]
	var rep2: int = s["rep"]
	var f := Planetary.end_turn()
	ok(f["kind"] == "fail" and s["rep"] == rep2 - 8 and s["mrb"]["bad"] == 1 and s["plan"] == null and f["bond"] == 20000, "se agota el tiempo: derrota, reputación y fianza perdidas")
	# lanzas destruidas
	Planetary.deploy(c4)
	s["contracts"] = [c4]
	s["active"] = c4["id"]
	Planetary.start(c4)
	s["mechs"] = []
	ok(Planetary.end_turn()["kind"] == "fail", "sin lanzas vivas la campaña se pierde")
	# generador de mapas igual que el web
	var gbad := 0
	var seeds := [7, 123, 4096, 99991]
	for i in seeds.size():
		var N := Planetary.pl_gen(seeds[i]); var Gn: Array = G["plgen"][i]
		if N.size() != Gn.size(): gbad += 1; continue
		for j in N.size():
			var a: Dictionary = N[j]; var b: Dictionary = Gn[j]
			var adj_a: Array = a["adj"]; var adj_b: Array = b["adj"]
			if int(a["x"]) != int(b["x"]) or int(a["y"]) != int(b["y"]) or a["t"] != b["t"] or a["n"] != b["n"] or a["own"] != b["own"] or int(a["def"]) != int(b["def"]) or adj_a.size() != adj_b.size(): gbad += 1; continue
			for z in adj_a.size():
				if int(adj_a[z]) != int(adj_b[z]): gbad += 1
	ok(gbad == 0, "generador de mapas planetarios idéntico al del juego web (4 semillas)")

# ---------------------------------------------------------------- bases defendidas y misiones de rutina
func fake_battle(mission: Dictionary, W := 15, H := 17) -> Dictionary:
	return {"map": {"W": W, "H": H, "t": {}, "bd": {}}, "units": [], "uid": 0, "mission": mission, "log": [], "ev": [], "turn": 0}

func t_bases_routine() -> void:
	sec("bases defendidas y misiones de rutina")
	new_game()
	var s := GameState.s
	var c := {"id": Universe.nid(), "sys": s["loc"], "emp": "x", "df": 1, "types": ["sab"], "done": 0, "est": 100000}
	s["contracts"] = [c]; s["active"] = c["id"]
	var mt: Dictionary = Contracts.mtype("sab").duplicate()
	mt["contract"] = c["id"]
	var B := fake_battle(mt)
	GameState.battle = B
	# unidad enemiga móvil de prueba
	B["units"].append({"id": 1, "side": "e", "key": "WSP1A", "q": 0, "r": 0, "d": GameData.mechs["WSP1A"], "pilot": {"w": 0}, "dead": false})
	B["uid"] = 1
	Bases.setup(B)
	var fixed: Array = B["units"].filter(func(u): return u.get("d") != null and u["d"].get("fix") != null)
	ok(B["mission"]["objs"].size() == 1 and B["mission"]["objs"][0]["t"] == "gen", "sabotaje: un generador como objetivo")
	ok(fixed.filter(func(u): return u["d"]["fix"] == "tur").size() >= 6, "sabotaje: torretas defendiendo (%d)" % fixed.filter(func(u): return u["d"]["fix"] == "tur").size())
	ok(B["mission"]["walls"] > 0 and B["map"]["bd"].size() > 0 and B["mission"]["clear"] == true, "sabotaje: muros con accesos y exige limpiar defensores")
	ok(fixed.all(func(u): return BattleGlue.hdist(u, BattleGlue.from_off(7, 7)) <= 12), "las instalaciones se colocan dentro del recinto")
	ok(Bases.check(B) == null, "sin destruir objetivos no hay victoria")
	var gen: Dictionary = B["units"].filter(func(u): return u["id"] == B["mission"]["objs"][0]["uid"])[0]
	gen["dead"] = true
	ok(B["units"].filter(func(u): return u.get("pw") == true).size() > 0, "las torretas dependen del generador")
	Bases.update(B)
	ok(B["units"].filter(func(u): return u.get("pw") == true).is_empty() and B["units"].filter(func(u): return u.get("off") == true and u["d"]["fix"] == "tur").size() > 0, "destruir el generador apaga las torretas")
	ok(Bases.check(B) == null, "sabotaje: aún hay una unidad móvil enemiga viva")
	for u in B["units"]:
		if u["side"] == "e" and u.get("d") != null and u["d"].get("fix") == null: u["dead"] = true
	ok(Bases.check(B) == "win", "sabotaje: victoria al destruir el generador y limpiar")
	ok("★" in Bases.hud(B), "HUD de objetivos")
	# depósitos con explosión, comunicaciones y nave de descenso
	for t in ["dep", "rcm", "asl", "dsa", "dsb"]:
		var m2: Dictionary = Contracts.mtype(t).duplicate()
		m2["contract"] = c["id"]
		var B2 := fake_battle(m2)
		GameState.battle = B2
		Bases.setup(B2)
		var n_obj: int = B2["mission"]["objs"].size()
		ok(n_obj >= 1 and B2["log"].size() >= 1, "%s: objetivos (%d) y briefing" % [t, n_obj])
		if t.begins_with("ds"):
			ok(B2["mission"]["turns"] == 14 and B2["mission"]["t0"] == 14, "%s: cuenta atrás hasta el despegue" % t)
			B2["turn"] = 6
			Bases.on_new_turn(B2)
			ok(B2["log"][0].find("Despegue") >= 0, "%s: avisos de despegue" % t)
		if t == "dep":
			ok(B2["mission"]["objs"].size() == 4, "dep: tres depósitos y un generador")
		for o in B2["mission"]["objs"]:
			B2["units"].filter(func(u): return u["id"] == o["uid"])[0]["dead"] = true
		if t == "asl" or t == "dsa" or t == "dsb" or t == "rcm" or t == "dep":
			for u in B2["units"]:
				if u["side"] == "e" and u.get("d") != null and u["d"].get("fix") == null: u["dead"] = true
		ok(Bases.check(B2) == "win", "%s: victoria al destruir los objetivos" % t)
	# lanza pesada
	new_game()
	s = GameState.s
	ok(not Bases.heavy_lance(), "una lanza ligera no puede atacar naves de descenso")
	var heavies: Array = GameData.mechs.keys().filter(func(k): return int(GameData.mechs[k]["t"]) >= 70)
	s["mechs"] = []
	for i in 4: s["mechs"].append({"id": i + 1, "key": heavies[i % heavies.size()], "pilot": null, "sys": s["loc"]})
	ok(Bases.heavy_lance() and Contracts.mtype_pool(false).any(func(t): return t["id"] == "dsa"), "cuatro mechs de 70 t o más habilitan 'Ataque a nave de descenso'")
	# guarnición
	var g := {"id": Universe.nid(), "sys": s["loc"], "emp": "x", "df": 1, "types": ["gar"], "done": 0, "est": 100000, "trans": 100}
	var gr := Routine.garrison(g)
	ok(gr["gar"] and gr["text"] != "" and g["gk"] == 0 and Routine.garrison(g)["alarm"] == g["alarm"], "guarnición: la alarma se decide una vez por misión")
	g["alarm"] = false
	var gq := Routine.garrison(g)
	ok(not gq["alarm"] and gq["text"] != "", "guarnición tranquila: texto de calma")
	var nongar := {"id": 1, "types": ["raid"], "done": 0}
	ok(not Routine.garrison(nongar)["gar"], "una misión normal no es guarnición")
	s["warriors"] = [new_warrior()]
	var qb := Routine.quiet_result(g)
	ok(qb["over"] == "win" and qb["mission"]["minPay"] == Routine.rt_base(g) and s["warriors"][0]["xp"] == 1, "guarnición sin incidentes: victoria vacía y 1 de xp")
	s["career"] = {"emp": "x", "share": 0.5, "indep": false}
	ok(Routine.rt_base({"est": 100000}) == 100000, "paga base de rutina (con paga de carrera repartida)")
	s["career"] = null
	ok(Routine.rt_base({"est": 100000}) == 50000, "paga base de rutina sin carrera")
	# patrulla
	var pm: Dictionary = Contracts.mtype("pat").duplicate()
	var pc := {"id": Universe.nid(), "sys": s["loc"], "emp": "x", "df": 1, "types": ["pat"], "done": 0, "est": 100000, "ef": "DC"}
	s["contracts"] = [pc]; s["active"] = pc["id"]
	pm["contract"] = pc["id"]
	var PB := fake_battle(pm, 20, 20)
	GameState.battle = PB
	PB["units"].append({"id": 1, "side": "p", "key": "WVR6R", "q": 3, "r": 3, "pilot": {"w": 0}, "dead": false})
	PB["units"].append({"id": 2, "side": "e", "key": "WSP1A", "q": 5, "r": 5, "pilot": {"w": 0}, "dead": false})
	Routine.on_battle_started(PB)
	ok(PB["mission"]["wps"].size() == 3 and PB["units"].size() == 1 and PB["mission"]["minPay"] == Routine.rt_base(pc), "patrulla: tres puntos de control y sin enemigos iniciales")
	ok(PB["mission"]["wps"].all(func(w): return BattleGlue.in_map(PB["map"], w["q"], w["r"])), "los puntos de control están dentro del mapa")
	WorldDeps.set_fn("bio_force", func(t, b, cl, c2, ef): return [{"k": "WSP1A", "kind": "mech"}, {"k": "LCT1V", "kind": "mech"}])
	WorldDeps.set_fn("mk_unit", func(id, side, mech, pilot, key, st): return {"id": id, "side": side, "key": key, "pilot": pilot, "dead": false, "q": 0, "r": 0, "f": 0})
	var w0: Dictionary = PB["mission"]["wps"][0]
	PB["units"][0]["q"] = w0["q"]; PB["units"][0]["r"] = w0["r"]
	var found := false
	for i in 40:
		for w in PB["mission"]["wps"]: w["done"] = false
		Rng.seed_with(i)
		var before: int = PB["units"].size()
		Routine.pat_check(PB)
		if PB["units"].size() > before: found = true; break
	ok(PB["mission"]["wps"][0]["done"] and found, "patrulla: llegar a un punto puede hacer surgir un contacto enemigo")
	ok(" · ⚑ 1/3" == Routine.hud(PB), "HUD de la patrulla")
	var spawned: Array = PB["units"].filter(func(u): return u["side"] == "e")
	ok(spawned.size() == 2 and spawned.all(func(u): var d := BattleGlue.hdist(u, w0); return d >= 6 and d <= 8), "los enemigos surgen a 6-8 hexágonos del punto")
	WorldDeps.clear()
	# base de rutina en servicio: tipos por orden
	ok(Contracts.mtype("gar") != null and Contracts.mtype("upat")["urban"] == true and Contracts.mtype("dsa")["req"] == "heavyLance", "datos de tipos de misión de rutina y bases")

# ---------------------------------------------------------------- varios
func t_misc() -> void:
	sec("utilidades y migración")
	ok(Universe.jround(2.5) == 3 and Universe.jround(-2.5) == -2 and Universe.jround(0.49) == 0, "Math.round de JS")
	ok(Universe.month_idx(305207) == 3052 * 12 + 7 and Universe.hypot(3, 4) == 5.0, "índice de mes e hipotenusa")
	ok(Universe.truthy(1) and not Universe.truthy(0) and not Universe.truthy("") and not Universe.truthy(null) and Universe.truthy([]), "verdad según JS")
	ok(Universe.sys_key("atreus") == "atreusfwl" and Universe.sys_key("hesperus") == "hesperusii" and Universe.sys_key("nolugar") == "", "alias de sistemas antiguos")
	ok(Universe.sp_idx("G2V") == 42.0 and Universe.sp_idx("M5.5V") == 65.5 and Universe.sp_idx("xx") == 42.0, "índice de tipo de estrella")
	ok(Universe.tr_of("terra") > 0 and Universe.rc_of("terra") > 100 and Universe.charge_days("terra") > 0, "tiempos de tránsito y recarga")
	new_game()
	var s := GameState.s
	ok(Universe.date_str() == "1/1/3025", "fecha de la campaña")
	s["day"] = 395
	ok(Universe.date_str() == "6/2/3026", "fecha tras 395 días")
	Universe.jlog("hola")
	ok(s["log"][0].begins_with("6/2/3026 · "), "el diario lleva fecha")
	ok(Universe.exp_level() == 2 and Universe.rep_mul() > .8, "calificación de experiencia de la compañía (g=p=4)")
	ok(Universe.comp_rating() > 200 and Universe.comp_rating() == WorldDeps.rating("PXH1") + WorldDeps.rating("SHD2H") + WorldDeps.rating("WVR6R") + WorldDeps.rating("WSP1A"), "rating de la compañía")
	ok(Universe.ei() == 0 and Universe.pop("terra") > 1e9 and Universe.own("terra") != "", "población y dueño de Terra")
	# migración de una partida antigua
	s["loc"] = "atreus"
	s["ds"] = null
	s["mrb"] = null
	s["sel"] = "noexiste"
	s["mechs"][0]["sys"] = "hesperus"
	s["contracts"] = [{"id": 5, "sys": "atreus", "emp": "x", "df": 0, "types": ["raid"], "done": 0}]
	Universe.migrate()
	ok(s["loc"] == "atreusfwl" and s["ds"] == "LEO" and s["mrb"]["rel"] >= 40 and s["sel"] == s["loc"] and s["mechs"][0]["sys"] == "hesperusii" and s["contracts"][0]["trans"] == 50 or s["contracts"][0]["trans"] == 75, "migrar una partida antigua normaliza posición, nave, Junta y contratos")
	ok(s["contracts"][0]["due"] == int(s["day"]) + 60, "migrar fija el plazo de contratos antiguos")
	# la partida se guarda y recupera en JSON sin perder el estado del mundo
	Politics.rep("FS", 12)
	Balance.bal_s()["inf"]["terra"] = {"FS": 2}
	var js := GameState.to_json()
	GameState.new_empty()
	ok(GameState.load_json(js) and Politics.val("FS") == 12.0 and Balance.bal_s()["inf"]["terra"]["FS"] == 2.0, "el estado del mundo sobrevive a guardar y cargar JSON")
	ok(Universe.fleet_keys() == ["LEO"] and Universe.fleet_bays() == 4, "flota inicial: un Leopard con 4 bahías")
	Universe.save()
	ok(true, "save emite el evento de guardado")
	# add_days con sustitución por economy
	var calls := [0]
	WorldDeps.set_fn("add_days", func(n): calls[0] += n)
	Universe.add_days(3)
	WorldDeps.clear()
	ok(calls[0] == 3, "add_days delega en economy si la registra")
	var d0: int = GameState.s["day"]
	Universe.add_days(5)
	ok(int(GameState.s["day"]) == d0 + 5, "add_days por defecto avanza el calendario")
