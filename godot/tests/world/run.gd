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
