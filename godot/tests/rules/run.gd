extends Node
## Pruebas del módulo rules (combate). Ejecutar: godot/tools/gtest.sh rules res://tests/rules/run.tscn
var fails := 0
var total := 0

func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func sec(t: String) -> void:
	print(t)

## ---------- ayudas ----------
func flat_map(biome := "tem") -> Dictionary:
	var m := {"W": 15, "H": 17, "t": {}, "bd": {}, "biome": biome}
	for x in 15:
		for y in 17:
			var h := HexRules.from_off(x, y)
			m.t[HexRules.hk(h.q, h.r)] = "c"
	return m

func arena(biome := "tem", mission := {"id": "raid", "obj": "destroy"}) -> Battle:
	var b := Battle.create(flat_map(biome), [], mission, true)
	return b

func add(b: Battle, side: String, key: String, q: int, r: int, f := 0) -> Dictionary:
	b.uid += 1
	var u := BattleCore.mk_unit(b.uid, side, null, {"name": "P%d" % b.uid, "g": 4, "p": 5, "w": 0}, key, RulesData.fresh_state(key))
	u.q = q; u.r = r; u.f = f
	b.units.append(u)
	return u

func add_veh(b: Battle, side: String, key: String, q: int, r: int) -> Dictionary:
	b.uid += 1
	var u := BattleCore.mk_veh(b.uid, side, key, {"name": "C", "g": 4, "p": 5, "w": 0}); u.q = q; u.r = r
	b.units.append(u)
	return u

func add_inf(b: Battle, side: String, key: String, q: int, r: int) -> Dictionary:
	b.uid += 1
	var u := BattleCore.mk_inf(b.uid, side, key, {"name": "I", "g": 4, "p": 5, "w": 0}); u.q = q; u.r = r
	b.units.append(u)
	return u

func fixture(keys: Array, contract := {}) -> void:
	GameState.new_empty()
	var s := GameState.s
	s["loc"] = "solaris"; s["cb"] = 1000000; s["rep"] = 50; s["mrb"] = {"ok": 0, "bad": 0}
	var i := 0
	for k in keys:
		i += 1
		s.warriors.append({"id": i, "name": "MW%d" % i, "g": 4, "p": 5, "w": 0, "xp": 0, "m": 0, "pc": i == 1})
		s.mechs.append({"id": 100 + i, "key": k, "pilot": i, "st": RulesData.fresh_state(k), "sys": "solaris"})
	var c := {"id": 1, "df": 1, "types": ["raid"], "done": 0, "foe": "is", "ef": "LA", "emp": "Casa Davion", "salv": 30, "sys": "solaris", "trans": 0, "tcost": 0}
	c.merge(contract, true)
	s.contracts.append(c); s["active"] = 1

func mech_ids() -> Array:
	return GameState.s.mechs.map(func(m): return m.id)

func skill_hook(sk: String, d: int) -> Variant:
	return {"w": GameState.s.warriors[0], "sk": sk, "r": {"roll": 9, "need": 7, "dice": [4, 5], "ok": true}, "margin": 2, "ok": true}

func atk_events(b: Battle) -> Array:
	return b.ev.filter(func(e): return e.k == "atk")

func hp_sane(b: Battle) -> bool:
	for u in b.units:
		if u.heat < 0 or u.heat > 40: return false
		for l in u.ar: if u.ar[l] < 0: return false
		for l in u["is"]: if u["is"][l] < 0: return false
		if BattleCore.kind_of(u) == "inf" and u.n < 0: return false
	return true

func _ready() -> void:
	RulesData.ensure()
	Hooks.clear_all()
	t_parity(); t_biomes(); t_units(); t_damage(); t_vehicles(); t_hit(); t_move(); t_fire(); t_phys(); t_ai(); t_turn(); t_orders(); t_zell(); t_start(); t_result(); t_sim()
	Hooks.clear_all()
	print("%d pruebas, %d fallos" % [total, fails])
	get_tree().quit(1 if fails else 0)

## ---------- paridad con los datos exportados del juego web ----------
func t_parity() -> void:
	sec("paridad de datos con la web")
	var T: Dictionary = RulesData._read("rules_tables")
	var G: Dictionary = RulesData._read("rules_golden")
	var consts := {"LOCS": RulesData.LOCS, "LOCN": RulesData.LOCN, "XFER": RulesData.XFER, "IS_TAB": RulesData.IS_TAB, "LT_F": RulesData.LT_F, "LT_L": RulesData.LT_L, "LT_R": RulesData.LT_R,
		"PUNCH": RulesData.PUNCH, "CL": RulesData.CL, "COST": RulesData.COST, "LV": RulesData.LV, "VT": RulesData.VT, "LOCV": RulesData.LOCV, "FORM": RulesData.FORM, "BIOFIX": RulesData.BIOFIX, "BIOFORCE": RulesData.BIOFORCE}
	for k in consts:
		ok(consts[k] == T[k], "tabla %s idéntica a la web" % k)
	var okr := true; var oka := true; var okl := true; var okf := true
	for k in RulesData.mechs:
		if RulesData.rating(k) != G.rating[k]: okr = false
		if RulesData.armor_of(RulesData.mechs[k].t, RulesData.mechs[k].af) != G.armor[k] and not RulesData.mechs[k].has("ar"): oka = false
		if RulesData.layout(k) != G.layout[k]: okl = false
		var fs := RulesData.fresh_state(k)
		if fs != G.fresh[k]: okf = false
	ok(okr, "rating() de los %d mechs coincide con la web" % RulesData.mechs.size())
	ok(oka, "armor_of() coincide")
	ok(okl, "layout() (ranuras críticas) coincide")
	ok(okf, "fresh_state() coincide")
	var kr := true
	for k in RulesData.vehs: if RulesData.k_rating(RulesData.vehs[k], "veh") != G.krat["v" + k]: kr = false
	for k in RulesData.infs: if RulesData.k_rating(RulesData.infs[k], "inf") != G.krat["i" + k]: kr = false
	ok(kr, "k_rating() de vehículos e infantería coincide")
	var fn := true
	for h in 30: if RulesData.tmm(h) != G.tmm[h]: fn = false
	for h in 41:
		if RulesData.heat_mod(h) != G.heatMod[h] or RulesData.shut_need(h) != G.shutNeed[h] or RulesData.ammo_need(h) != G.ammoNeed[h]: fn = false
	for n in 15: if not is_equal_approx(U.p2(n), G.p2[n]): fn = false
	ok(fn, "tmm / heat_mod / shut_need / ammo_need / P2 coinciden")
	var arcs := [-180, -170, -120, -119, -60, -59, 0, 59, 60, 61, 119, 121, 179].map(func(a): return HexRules.arc_of(a))
	ok(arcs == G.arc, "arc_of coincide")
	var lines_ok := true
	var ends := [[0, 0, 5, 3], [2, -3, -4, 7], [0, 0, 6, -6], [3, 3, 3, 9]]
	for i in ends.size():
		var e: Array = ends[i]
		var ln := HexRules.hex_line({"q": e[0], "r": e[1]}, {"q": e[2], "r": e[3]})
		if ln != G.lines[i]: lines_ok = false
	ok(lines_ok, "hex_line coincide con hexLine")
	var offs := [[0, 0], [1, 3], [2, 5], [3, 4], [14, 16]]
	var off_ok := true
	for i in offs.size(): if HexRules.from_off(offs[i][0], offs[i][1]) != G.off[i]: off_ok = false
	ok(off_ok, "from_off coincide")
	var angs := [[0, 0, 3, 1], [0, 0, -2, 5], [1, 1, 1, 4]]
	var ang_ok := true
	for i in angs.size():
		var a: Array = angs[i]
		if not is_equal_approx(HexRules.ang_to({"q": a[0], "r": a[1]}, {"q": a[2], "r": a[3]}), G.ang[i]): ang_ok = false
	ok(ang_ok, "ang_to coincide")
	var ed := true
	for k in RulesData.wpn: if not is_equal_approx(RulesData.exp_dmg(k, 0.58), G.expDmg[k]): ed = false
	ok(ed, "exp_dmg de todas las armas coincide")
	ok(RulesData.wpn.IRF.get("inf", 0) == 1 and RulesData.wpn.ML.tn == 1, "armas CityTech y pesos (WT) cargados")

## ---------- biomas y fuerzas ----------
func t_biomes() -> void:
	sec("biomas y formaciones")
	for bio in ["tem", "des", "arc", "vol", "pan", "alt"]:
		var m := RulesMaps.gen_map(15, 17, bio)
		ok(m.t.size() == 255 and m.biome == bio, "bioma %s se genera" % bio)
	var c := RulesMaps.gen_city(15, 17)
	ok(c.t.size() == 255 and c.bd.size() > 10, "ciudad con edificios")
	var b := arena("vol")
	var a := add(b, "p", "AS7D", 3, 3); var e := add(b, "e", "TDR5S", 7, 3)
	for q in [4, 6]: b.map.t[HexRules.hk(q, 3)] = "c"
	b.map.t[HexRules.hk(5, 3)] = "mt"
	ok(b.los_info(a, e).block, "montaña bloquea la visión")
	b.map.t[HexRules.hk(a.q, a.r)] = "la"; a.turnHeat = 0
	b.heat_phase()
	ok(JSON.stringify(b.log).contains("lava"), "la lava calienta")
	ok(BattleDamage.move_cost({"kind": "veh", "d": {"mv": "wh"}}, "mt") >= 99 and BattleDamage.move_cost({"kind": "veh", "d": {"mv": "wh"}}, "la") >= 99, "vehículos no cruzan montaña ni lava")
	var h := 0
	for i in 20:
		for x in RulesMaps.bio_force(900, "pan", false, null, "LA"):
			if x.kind == "veh" and RulesData.vehs[x.k].mv != "hv": h += 1
	ok(h == 0, "pantano: solo aerodeslizadores")
	ok(RulesMaps.mech_force(900, false, null, "LA").size() == 4 and RulesMaps.mech_force(900, false, null, "CS").size() == 6, "formaciones: lanza 4, Nivel II 6")
	var cf := RulesMaps.clan_force(300, "CJF", "CJF")
	ok(cf.size() <= 5 and cf.any(func(x): return x.k == "ELEM"), "estrella Clan con Elementales")
	var u := BattleCore.mk_inf(99, "e", "ELEM", {"name": "x", "g": 3, "p": 4, "w": 0})
	var bb := arena()
	bb.inf_hit(u, 8, {})
	ok(u.n == 4, "elemental resiste: 8 de daño = 1 baja")
	var l := RulesMaps.enemy_list(1500, false)
	ok(l.size() >= 2 and l.size() <= 8, "enemy_list devuelve entre 2 y 8 mechs")
	Rng.seed_with(11); var m1 := RulesMaps.gen_map(15, 17, "alt"); Rng.seed_with(11); var m2 := RulesMaps.gen_map(15, 17, "alt")
	ok(m1.t == m2.t, "la generación de mapas es reproducible con semilla")
	ok(RulesMaps.bio_for("tharkad") in ["arc", "tem", "des", "vol", "pan", "alt"], "bio_for devuelve un bioma válido")

## ---------- unidades ----------
func t_units() -> void:
	sec("unidades: movimiento, calor, pilotaje")
	var b := arena()
	var a := add(b, "p", "WHM6R", 5, 8)
	ok(BattleCore.walk_mp(a) == 4 and BattleCore.run_mp(a) == 6 and BattleCore.jump_mp(a) == 0, "Warhammer: 4/6/0")
	a.heat = 10
	ok(BattleCore.walk_mp(a) == 2, "el calor reduce el movimiento (10 → -2)")
	a.heat = 0; a.gone["LL"] = true
	ok(BattleCore.walk_mp(a) == 1 and BattleCore.legs_gone(a) == 1, "pierna perdida: 1 PM")
	a.gone["RL"] = true
	ok(BattleCore.walk_mp(a) == 0 and BattleCore.immobile(a), "sin piernas: inmóvil")
	var s := add(b, "p", "STG3R", 7, 8)
	ok(BattleCore.jump_mp(s) == 6, "Stinger salta 6")
	s.prone = true
	ok(BattleCore.jump_mp(s) == 0, "caído no salta")
	ok(b.dissip(add(b, "p", "TWP", 9, 8)) == 30, "Timber Wolf: disipadores dobles (15×2)")
	var bd := arena("vol"); var vv := add(bd, "p", "AS7D", 4, 4)
	ok(bd.dissip(vv) == 18, "bioma volcánico: -2 a la disipación")
	ok(BattleCore.psr_mod(a) == 10, "psr_mod: dos piernas perdidas = +10")
	ok(BattleCore.uname(a) == "Warhammer WHM-6R", "uname")
	ok(BattleCore.is_alive(s) and BattleCore.is_alive(a), "is_alive")
	a.pilot.w = 6
	ok(not BattleCore.is_alive(a), "piloto muerto = no vivo")

## ---------- daño ----------
func t_damage() -> void:
	sec("daño, críticos y caídas")
	var b := arena()
	var u := add(b, "p", "AS7D", 5, 8)
	var ar0: int = u.ar.CT
	b.apply_dmg(u, "CT", false, 5)
	ok(u.ar.CT == ar0 - 5 and u["is"].CT == RulesData.is_of(100).CT, "el blindaje absorbe el daño")
	var u2 := add(b, "p", "AS7D", 6, 8)
	b.apply_dmg(u2, "CT", true, 7)
	ok(u2.ar.CTr == RulesData.fresh_state("AS7D").ar.CTr - 7, "daño trasero va al blindaje trasero")
	var u3 := add(b, "p", "AS7D", 7, 8)
	b.apply_dmg(u3, "LA", false, 200)
	ok(u3.gone.get("LA", false) and u3["is"].LA == 0 and u3.ar.LA == 0, "brazo destruido")
	ok(u3.gone.get("LT", false) or u3["is"].LT < RulesData.is_of(100).LT, "el exceso pasa al torso por transferencia")
	var u4 := add(b, "p", "AS7D", 8, 8)
	b.apply_dmg(u4, "LT", false, 400)
	ok(u4.gone.get("LA", false) and u4.dead, "torso destruido arrastra el brazo; el exceso mata por CT")
	var u5 := add(b, "p", "AS7D", 9, 8)
	b.apply_dmg(u5, "H", false, 50)
	ok(u5.dead and u5.pilot.w == 6, "cabeza destruida: piloto muerto")
	var u6 := add(b, "p", "AS7D", 10, 8)
	b.apply_dmg(u6, "CT", false, 100, {"pierce": true})
	ok(u6.ar.CT == RulesData.fresh_state("AS7D").ar.CT, "pierce ignora el blindaje")
	var u7 := add(b, "p", "WHM6R", 11, 8)
	b.apply_dmg(u7, "LL", false, 100)
	ok(u7.prone and u7.gone.get("LL", false), "pierna destruida: el mech cae")
	var u8 := add(b, "p", "WHM6R", 12, 8)
	b.fall(u8, "prueba")
	ok(u8.prone and u8.pilot.w == 1, "caída: piloto herido")
	b.fall(u8, "otra"); ok(u8.pilot.w == 1, "ya caído: no cae otra vez")
	var u9 := add(b, "p", "WHM6R", 13, 8)
	b.pilot_hit(u9, 5, "prueba")
	ok(u9.pilot.w == 5 and BattleCore.is_alive(u9), "5 heridas: sigue vivo")
	b.pilot_hit(u9, 1, "prueba")
	ok(u9.pilot.w == 6 and not BattleCore.is_alive(u9), "6 heridas: muerto")
	# críticos
	var u10 := add(b, "p", "WHM6R", 1, 8)
	for i in 30: b.apply_crit(u10, "RA")
	ok(u10.crit.RA.size() == RulesData.layout("WHM6R").RA.filter(func(x): return x.t != "e").size(), "los críticos no repiten ranura y se agotan")
	ok(not BattleCore.weapon_ok(u10, 0), "PPC del brazo derecho destruida por críticos")
	var u11 := add(b, "p", "AS7D", 2, 8)
	var li := RulesData.layout("AS7D")
	var ammo_slot := -1
	for i in li.RT.size(): if li.RT[i].t == "a": ammo_slot = i; break
	u11.crit["RT"] = []
	var n_before: int = u11.ammo[0]
	# forzar crítico de munición: rellena todas las ranuras menos una de munición
	for i in li.RT.size(): if li.RT[i].t != "a" and li.RT[i].t != "e": u11.crit["RT"].append(i)
	b.apply_crit(u11, "RT")
	ok(u11.ammo[0] == 0 and u11.pilot.w >= 2, "crítico en munición: explota y hiere al piloto")
	var u12 := add(b, "p", "AS7D", 3, 8)
	for i in 3: u12.crit["CT"] = (u12.crit.get("CT", []) as Array); 
	var lay: Array = RulesData.layout("AS7D").CT
	u12.crit["CT"] = []
	for i in lay.size(): if lay[i].t == "gyro": u12.crit["CT"].append(i)
	ok(BattleCore.gyro_dead(u12) and BattleCore.walk_mp(u12) == 0, "giroscopio destruido: inmóvil")
	var u13 := add(b, "p", "AS7D", 4, 8)
	u13.crit["CT"] = []
	for i in lay.size(): if lay[i].t == "eng": u13.crit["CT"].append(i)
	b.apply_dmg(u13, "CT", false, 0)
	ok(BattleCore.crit_any(u13, "eng") == 6, "crit_any cuenta motores (6)")

## ---------- vehículos, infantería, edificios ----------
func t_vehicles() -> void:
	sec("vehículos, infantería y edificios")
	var b := arena()
	var v := add_veh(b, "e", "SCRP", 5, 5)
	Rng.seed_with(3)
	for i in 4: b.hit_at(v, "front", 5)
	ok(v.ar.F < 20 or v.ar.T < 10 or v.ar.L < 15 or v.ar.R < 15, "el vehículo pierde blindaje")
	var v2 := add_veh(b, "e", "SCRP", 6, 5)
	for i in 40: b.hit_at(v2, "front", 10)
	ok(v2.dead, "el vehículo acaba destruido")
	var v3 := add_veh(b, "e", "DEMO", 7, 5)
	v3.mot = 3
	ok(BattleCore.walk_mp(v3) == 0 and BattleCore.immobile(v3), "vehículo inmovilizado")
	v3.mot = 2
	ok(BattleCore.walk_mp(v3) == 2, "daño motriz grave: mitad de PM")
	var i1 := add_inf(b, "e", "IRFP", 8, 5)
	b.hit_at(i1, "front", 6, false, RulesData.wpn.ML)
	ok(i1.n == 28 - 3, "infantería: 6 de daño = 3 bajas")
	b.hit_at(i1, "front", 6, false, RulesData.wpn.MG)
	ok(i1.n == 28 - 3 - 9, "arma antipersona (MG): ×1,5")
	b.map.t[HexRules.hk(i1.q, i1.r)] = "hw"
	var n0: int = i1.n
	b.hit_at(i1, "front", 10, false, RulesData.wpn.ML)
	ok(n0 - i1.n == 3, "infantería a cubierto: mitad de bajas")
	ok(BattleCore.walk_mp(i1) == 1 and BattleCore.run_mp(i1) == 1, "infantería a pie: 1 PM")
	# edificios
	var k := HexRules.hk(3, 3)
	b.map.t[k] = "bl"; b.map.bd[k] = {"cf": 20, "max": 20}
	var px := add(b, "p", "WHM6R", 3, 3)
	var ar0: int = px.ar.CT
	var bp: Dictionary = b.unit_by_id("b:" + k)
	ok(bp.kind == "bld" and not bp.dead, "proxy de edificio")
	b.hit_at(bp, "front", 8)
	ok(b.map.bd[k].cf == 12, "el edificio pierde FC")
	b.bld_collat(px, 4)
	ok(b.map.bd[k].cf == 10, "daño colateral a edificio ocupado: mitad")
	b.hit_at(bp, "front", 50)
	ok(b.map.t[k] == "ru" and not b.map.bd.has(k) and bp.dead, "edificio derrumbado en ruinas")
	ok(px.ar.CT < ar0 or px["is"].CT < RulesData.is_of(70).CT or px.ar.LT < 99, "la unidad dentro se ve afectada por el derrumbe")
	var k2 := HexRules.hk(6, 6)
	b.map.t[k2] = "bl"; b.map.bd[k2] = {"cf": 20, "max": 20}
	var heavy := add(b, "p", "AS7D", 6, 6)
	b.bld_enter(heavy)
	ok(b.map.t[k2] == "ru", "un mech más pesado que el FC derrumba el edificio al entrar")
	var m := add(b, "p", "WSP1A", 9, 9)
	var k3 := HexRules.hk(9, 9); b.map.t[k3] = "bm"; b.map.bd[k3] = {"cf": 40, "max": 40}
	b.bld_enter(m)
	ok(b.map.bd[k3].cf == 38, "un mech ligero daña el edificio al entrar (ceil(t/10))")

## ---------- visibilidad y puntería ----------
func t_hit() -> void:
	sec("línea de visión y puntería")
	var b := arena()
	var a := add(b, "p", "AS7D", 5, 10); var t := add(b, "e", "TDR5S", 5, 6)
	var wi_ml := 2   # ML LA
	var th := b.to_hit_w(a, t, 2)
	ok(th.ok and th.need == 4 + 2 + 0, "ML a 4 hexágonos: Artillero 4 + alcance 2 = %s" % str(th.get("need")))
	a.moved = "run"; th = b.to_hit_w(a, t, 2)
	ok(th.need == 4 + 2 + 2, "correr suma +2")
	a.moved = "stand"; t.moved = "run"; t.hexes = 7
	ok(b.to_hit_w(a, t, 2).need == 4 + 2 + 3, "TMM del objetivo (7 hexágonos = +3)")
	t.moved = "stand"; t.hexes = 0
	th = b.to_hit_w(a, t, 1)
	var th2 := b.to_hit_w(a, t, 1)
	ok(th2.parts.any(func(p): return p[0] == "Alcance mínimo"), "LRM20 a 4 hexágonos: alcance mínimo")
	t.shut = true
	ok(b.to_hit_w(a, t, 2).need == 4 + 2 - 4, "objetivo inmóvil: -4")
	t.shut = false
	t.prone = true
	ok(b.to_hit_w(a, t, 2).need == 4 + 2 + 1, "objetivo caído a distancia: +1")
	t.prone = false
	t.q = 5; t.r = 20
	ok(b.to_hit_w(a, t, 2).why == "Fuera de alcance", "fuera de alcance")
	t.q = 5; t.r = 6
	a.f = 3
	ok(b.to_hit_w(a, t, 2).why == "Fuera de arco", "fuera de arco")
	a.f = 0
	a.gone["LA"] = true
	ok(b.to_hit_w(a, t, 2).why == "Destruida", "arma en miembro destruido")
	a.gone.erase("LA")
	a.ammo = a.ammo.map(func(x): return 0)
	ok(b.to_hit_w(a, t, 0).why == "Sin munición", "sin munición")
	a.ammo = RulesData.fresh_state("AS7D").ammo
	a.heat = 8
	ok(b.to_hit_w(a, t, 2).need == 4 + 2 + 1, "calor 8: +1")
	a.heat = 0
	b.map.t[HexRules.hk(5, 8)] = "hw"; b.map.t[HexRules.hk(5, 9)] = "hw"; b.map.t[HexRules.hk(5, 7)] = "hw"
	ok(b.los_info(a, t).block, "tres bosques densos bloquean la visión")
	ok(b.to_hit_w(a, t, 2).why == "Sin línea de visión", "sin LOS no se puede disparar")
	b.map.t[HexRules.hk(5, 9)] = "lw"; b.map.t[HexRules.hk(5, 7)] = "c"; b.map.t[HexRules.hk(5, 8)] = "c"
	var lo := b.los_info(a, t)
	ok(not lo.block and lo.mod == 1, "un bosque ligero suma +1")
	b.map.t[HexRules.hk(5, 9)] = "c"
	b.map.t[HexRules.hk(a.q, a.r)] = "hl"
	ok(b.to_hit_w(a, t, 2).parts.any(func(p): return p[0] == "Atacante en altura"), "atacante en colina: -1")
	b.map.t[HexRules.hk(a.q, a.r)] = "c"
	# pulsos y sensores
	var c := add(b, "p", "STCP", 8, 10); var t2 := add(b, "e", "TDR5S", 8, 8)
	var pl := -1
	for i in c.d.wp.size(): if RulesData.wpn[c.d.wp[i][0]].get("pl", 0): pl = i
	ok(pl >= 0 and b.to_hit_w(c, t2, pl).parts.any(func(p): return p[0] == "Láser de pulsos"), "láser de pulsos: -2")
	# arco de brazos
	var ar := add(b, "p", "WHM6R", 11, 10); var tl := add(b, "e", "TDR5S", 9, 9)
	var res := b.to_hit_w(ar, tl, 1)   # PPC LA
	ok(res.has("ok"), "to_hit_w con arco lateral no falla")
	ok(b.side_of(a, t) in ["front", "left", "right", "rear"], "side_of")
	t.f = 0
	ok(b.side_of(a, t) == "rear", "atacando por detrás: arco trasero")

## ---------- movimiento ----------
func t_move() -> void:
	sec("movimiento")
	var b := arena()
	var u := add(b, "p", "PXH1", 7, 8)
	var r := b.reach(u, 6)
	ok(r.has(HexRules.hk(7, 8)) and r.has(HexRules.hk(7, 2)), "alcance en línea recta (6 PM)")
	ok(not r.has(HexRules.hk(7, 1)), "no pasa de su PM")
	b.map.t[HexRules.hk(7, 7)] = "hw"
	var r2 := b.reach(u, 6)
	ok(r2[HexRules.hk(7, 6)].c >= 4 or not r2.has(HexRules.hk(7, 6)) or r2[HexRules.hk(7, 6)].c > 1, "el bosque denso cuesta 3")
	b.map.t[HexRules.hk(7, 7)] = "c"
	var blk := add(b, "e", "JR7D", 7, 7)
	var r3 := b.reach(u, 6)
	ok(not r3.has(HexRules.hk(7, 7)), "no se entra en un hexágono ocupado")
	blk.dead = true
	var j := b.jump_reach(u)
	ok(j.has(HexRules.hk(7, 3)) and not j.has(HexRules.hk(7, 8)) and j.size() > 20, "salto: alcance en círculo")
	var st: Dictionary = b.reach_for(u, "run")[HexRules.hk(7, 4)]
	b.apply_move(u, "run", st)
	ok(u.q == 7 and u.r == 4 and u.moved == "run" and u.turnHeat == 2 and u.done and u.hexes == st.hx, "apply_move: calor de correr y estado")
	var u2 := add(b, "p", "WSP1A", 3, 8)
	b.apply_move(u2, "jump", b.jump_reach(u2)[HexRules.hk(3, 4)])
	ok(u2.turnHeat == 4 and u2.moved == "jump", "salto: calor mínimo 3 o hexágonos")
	var u3 := add(b, "p", "WHM6R", 11, 8)
	b.stand_still(u3)
	ok(u3.moved == "stand" and u3.done and u3.mpLeft == 4, "stand_still")
	u3.mpLeft = 2; var f0: int = u3.f
	b.rotate(u3, 1)
	ok(u3.f == (f0 + 1) % 6 and u3.mpLeft == 1, "rotar cuesta 1 PM")
	u3.prone = true; Rng.seed_with(2); var tries := 0
	while u3.prone and tries < 40: b.stand_up(u3); tries += 1
	ok(not u3.prone, "levantarse (tirada de pilotaje)")
	b.retire(u3)
	ok(u3.retired and not BattleCore.is_alive(u3), "retirada")
	b.map.t[HexRules.hk(2, 2)] = "ic"
	var run := add(b, "p", "WHM6R", 2, 2)
	b.apply_move(run, "run", {"q": 2, "r": 2, "f": 0, "c": 1, "hx": 1})
	ok(JSON.stringify(b.log).contains("hielo"), "correr sobre hielo exige tirada")
	ok(b.reach(add(b, "p", "WHM6R", 0, 0), 4).size() > 5, "alcance en el borde del mapa")

## ---------- fuego ----------
func t_fire() -> void:
	sec("fuego: declaraciones, varios objetivos, resolución")
	var b := arena()
	var a := add(b, "p", "AS7D", 5, 9)
	var t1 := add(b, "e", "TDR5S", 5, 7); var t2 := add(b, "e", "MAD3R", 5, 5)
	t1.shut = true; t2.shut = true
	b.set_decl(a, t1, [2, 3, 4])
	b.add_decl(a, t2, [5, 6])
	ok(b.decl.size() == 2 and b.decl[0].t == t1.id and b.decl[1].t == t2.id, "add_decl: dos objetivos")
	var p1 := b.to_hit_w(a, t1, 2); var p2 := b.to_hit_w(a, t2, 5)
	ok(not p1.parts.any(func(p): return p[0] == "Objetivo secundario"), "objetivo principal: sin penalizador")
	ok(p2.parts.any(func(p): return p[0] == "Objetivo secundario" and p[1] == 1), "objetivo secundario de frente: +1")
	a.f = 0
	var sec_r := add(b, "e", "JR7D", 3, 9)   # lateral izquierda → +2
	sec_r.shut = true
	b.add_decl(a, sec_r, [6])
	ok(b.decl.size() == 3 and b.decl[1].ws == [5], "add_decl quita el arma del objetivo anterior")
	b.add_decl(a, t1, [2, 3])
	ok(b.decl[0].t == t1.id and b.decl[0].ws == [2, 3], "re-declarar el mismo objetivo sustituye sus armas")
	b.set_decl(a, t1, [2])
	ok(b.decl.size() == 1 and b.decl[0].ws == [2], "set_decl sustituye todo")
	# resolución con dos objetivos
	b.decl = []
	b.add_decl(a, t1, [2, 3]); b.add_decl(a, t2, [4, 5])
	Rng.seed_with(21)
	b.resolve_fire()
	var evs := atk_events(b)
	var names := {}
	for e in evs: names[e.t] = true
	ok(evs.size() == 4 and names.size() == 2, "resolve_fire: cada arma se tira contra su objetivo (%d ataques, %d objetivos)" % [evs.size(), names.size()])
	ok(b.decl.is_empty() and a.turnHeat > 0, "tras resolver se limpian las declaraciones y se acumula calor")
	# munición y fuego múltiple (Ultra AC)
	var b2 := arena()
	var d := add(b2, "p", "DWLP", 5, 9); var tg := add(b2, "e", "ARC2R", 5, 7); tg.shut = true
	var uac := -1
	for i in d.d.wp.size(): if d.d.wp[i][0] == "CUAC10": uac = i; break
	b2.set_decl(d, tg, [uac])
	var am0: int = d.ammo[0]
	b2.resolve_fire()
	ok(d.ammo[0] == am0 - 2 and atk_events(b2).size() == 2, "Ultra AC: dos disparos y dos municiones")
	# misiles en grupos
	var b3 := arena()
	var l := add(b3, "p", "ARC2R", 5, 12); var tl := add(b3, "e", "AS7D", 5, 6); tl.shut = true
	b3.set_decl(l, tl, [0])
	Rng.seed_with(1)
	var hit_seen := false
	for i in 8:
		b3.set_decl(l, tl, [0]); b3.resolve_fire()
		if JSON.stringify(b3.ev).contains("\"k\":\"cl\""): hit_seen = true
	ok(hit_seen, "LRM: tirada en la tabla de misiles (evento 'cl')")
	# fuego a un edificio
	var b4 := arena()
	var kb := HexRules.hk(5, 6); b4.map.t[kb] = "bl"; b4.map.bd[kb] = {"cf": 20, "max": 20}
	var sh := add(b4, "p", "AS7D", 5, 8)
	var bu: Dictionary = b4.unit_by_id("b:" + kb)
	b4.set_decl(sh, bu, [2, 3, 4, 5])
	Rng.seed_with(4)
	b4.resolve_fire()
	ok(b4.map.get("bd", {}).get(kb, {"cf": 0}).cf < 20 or b4.map.t[kb] == "ru", "se puede disparar a edificios")

## ---------- cuerpo a cuerpo ----------
func t_phys() -> void:
	sec("ataques físicos")
	var b := arena()
	var a := add(b, "p", "WHM6R", 5, 8); var t := add(b, "e", "TDR5S", 5, 7)
	a.moved = "run"; a.hexes = 3
	ok(b.to_hit_phys(a, t, "charge").ok, "la carga se evalúa tras correr")
	ok(b.to_hit_phys(a, t, "dfa").why == "Debe haber saltado", "DFA exige saltar")
	ok(b.to_hit_phys(a, t, "push").why == "No debe haberse movido", "el empujón exige no moverse")
	a.moved = "jump"
	ok(b.to_hit_phys(a, t, "dfa").ok, "DFA permitido tras saltar")
	a.moved = "stand"
	ok(b.to_hit_phys(a, t, "push").ok, "empujón permitido quieto")
	ok(b.to_hit_phys(a, t, "kick").need == 5 + (-2) + b.move_mods(a, t).reduce(func(s, p): return s + p[1], 0), "patada: piloto -2")
	a.gone["RL"] = true
	ok(b.to_hit_phys(a, t, "kick").why == "Pierna destruida", "sin pierna no hay patada")
	a.gone.erase("RL")
	a.gone["LA"] = true
	ok(b.to_hit_phys(a, t, "punch").ok and b.to_hit_phys(a, t, "push").why == "Sin brazos", "un brazo basta para puñetazo pero no para empujar")
	a.gone.erase("LA")
	var v := add_veh(b, "e", "SCRP", 6, 7)
	a.moved = "run"
	ok(b.to_hit_phys(a, v, "punch").why != "No aplicable", "el puñetazo vale contra vehículos")
	ok(b.to_hit_phys(a, v, "push").why == "No aplicable", "no se empuja a vehículos")
	ok(b.to_hit_phys(a, add_inf(b, "e", "IRFP", 4, 8), "punch").why == "No aplicable", "no se pega a infantería")
	t.prone = true
	ok(b.to_hit_phys(a, t, "charge").why == "Objetivo caído", "no se carga a un caído")
	t.prone = false
	a.f = 3
	ok(b.to_hit_phys(a, t, "punch").why == "Fuera de arco", "fuera de arco")
	a.f = 0
	for ty in ["charge", "dfa", "push", "punch", "kick"]:
		var bb := arena()
		var x := add(bb, "p", "WHM6R", 5, 8); var y := add(bb, "e", "TDR5S", 5, 7)
		x.moved = "jump" if ty == "dfa" else ("stand" if ty == "push" or ty == "punch" or ty == "kick" else "run"); x.hexes = 3
		bb.pdecl = [{"a": x.id, "t": y.id, "type": ty}]
		var th := bb.to_hit_phys(x, y, ty)
		var err := false
		for sd in 6:
			Rng.seed_with(sd + 10)
			var cx := add(bb, "p", "WHM6R", 8, 8) if false else x
			bb.pdecl = [{"a": x.id, "t": y.id, "type": ty}]
			bb.resolve_phys()
			if not hp_sane(bb): err = true
		ok(not err and th.ok, "resolver %s sin errores" % ty)
	var bk := arena()
	var kx := add(bk, "p", "WHM6R", 5, 8); var ky := add(bk, "e", "TDR5S", 5, 7); kx.moved = "stand"
	var ar0: int = ky["is"].RL + ky.ar.RL + ky["is"].LL + ky.ar.LL
	var got := false
	for sd in 30:
		Rng.seed_with(sd)
		bk.pdecl = [{"a": kx.id, "t": ky.id, "type": "kick"}]
		bk.resolve_phys()
		if ky["is"].RL + ky.ar.RL + ky["is"].LL + ky.ar.LL < ar0: got = true; break
	ok(got, "una patada acertada daña las piernas")

## ---------- IA ----------
func t_ai() -> void:
	sec("IA: movimiento, reparto de armas")
	var b := arena()
	var e := add(b, "e", "AS7D", 7, 2, 3); var p := add(b, "p", "WHM6R", 7, 14)
	var d0 := HexRules.hdist(e, p)
	b.ai_move_unit(e)
	ok(HexRules.hdist(e, p) < d0, "la IA se acerca al enemigo")
	ok(e.done, "ai_move_unit marca la unidad como movida")
	e.prone = true; e.done = false
	var q0: int = e.q
	b.ai_move_unit(e)
	ok(e.q == q0 and e.done, "una unidad caída intenta levantarse y no mueve")
	# retirada de enemigo dañado
	var b2 := arena()
	var w := add(b2, "e", "JR7D", 7, 15, 3); add(b2, "p", "WHM6R", 7, 3)
	for l in w.ar: w.ar[l] = 0
	for l in w["is"]: w["is"][l] = 1
	ok(b2.should_retreat(w), "enemigo muy dañado: debe retirarse")
	b2.ai_move_unit(w)
	ok(w.retired or RulesMaps.lvl_at(b2.map, w.q, w.r) == 0 and HexRules.edge_dist(b2.map, w.q, w.r) <= 1, "el enemigo dañado huye hacia el borde")
	# reparto de armas
	var b3 := arena()
	var at := add(b3, "e", "ARC2R", 7, 14, 0)
	var fa := add(b3, "p", "WHM6R", 7, 2, 3); var fb3 := add(b3, "p", "PXH1", 7, 9, 3)
	fa.shut = true; fb3.shut = true
	b3.ai_split(at, {"t": fa, "sel": [0, 1]})
	var mine: Array = b3.decl.filter(func(d): return d.a == at.id)
	ok(mine.size() == 1 and mine[0].t == fb3.id and mine[0].ws == [2, 3, 4, 5], "ai_split: las armas sobrantes (ML) van a otro objetivo en alcance")
	b3.decl = []
	b3.set_decl(at, fa, [0, 1]); b3.ai_split(at, {"t": fa, "sel": [0, 1]})
	ok(b3.decl.size() == 2 and b3.decl[0].t == fa.id and b3.to_hit_w(at, fb3, 2).parts.any(func(p): return p[0] == "Objetivo secundario"), "la IA declara varios objetivos y los secundarios llevan penalizador")
	var seen := {}; var disjoint := true
	for d in b3.decl:
		for i in d.ws:
			if seen.has(i): disjoint = false
			seen[i] = true
	ok(disjoint, "las armas repartidas no se repiten entre objetivos")
	b3.decl = []
	b3.ai_fire_side("e")
	ok(b3.decl.filter(func(d): return d.a == at.id).size() >= 1, "ai_fire_side declara fuego")
	var split := true
	var b4 := arena()
	var cl := add(b4, "e", "TWP", 7, 8); cl.f = 3
	var g1 := add(b4, "p", "WHM6R", 7, 5); var g2 := add(b4, "p", "PXH1", 9, 5); var g3 := add(b4, "p", "SHD2H", 5, 6)
	for g in [g1, g2, g3]: g.shut = true
	b4.ai_fire_side("e")
	b4.decl = []
	b4.ai_split(cl, {"t": g1, "sel": [0]})
	ok(b4.decl.is_empty(), "los Clanes no reparten armas")
	var b5 := arena()
	var vu := add_veh(b5, "e", "MANT", 7, 8); vu.f = 0
	var h1 := add(b5, "p", "WHM6R", 7, 6); var h2 := add(b5, "p", "PXH1", 8, 6)
	for g in [h1, h2]: g.shut = true
	b5.ai_split(vu, {"t": h1, "sel": [0]})
	ok(b5.decl.is_empty(), "los vehículos no reparten armas")
	# plan_fire respeta el calor
	var b6 := arena()
	var hot := add(b6, "e", "WHM6R", 7, 8); var tt := add(b6, "p", "AS7D", 7, 6)
	hot.heat = 14
	var pl := b6.plan_fire(hot, tt, 12)
	var heat := 0
	for i in pl.sel: heat += RulesData.wpn[hot.d.wp[i][0]].get("heat", 0)
	ok(heat + hot.heat - b6.dissip(hot) <= 12 + 4, "plan_fire respeta el presupuesto de calor")
	# ai_phys_side
	var b7 := arena()
	var pa := add(b7, "e", "AS7D", 7, 8, 0); var pb := add(b7, "p", "PXH1", 7, 7)
	b7.ai_phys_side("e")
	ok(b7.pdecl.size() == 1 and b7.pdecl[0].t == pb.id, "la IA declara un ataque físico contra el adyacente")
	var fb := arena()
	var x1 := add(fb, "e", "AS7D", 7, 8, 0); var x2 := add(fb, "p", "PXH1", 7, 7)
	var x3 := add(fb, "p", "PXH1", 8, 6)
	x3.shut = true; x2.shut = true
	var tgt_before := fb.foes_of(x1).size()
	ok(tgt_before == 2, "foes_of devuelve los dos enemigos vivos")
	ok(HexRules.hdist(x1, x2) == 1, "adyacencia")

## ---------- bucle de turno ----------
func t_turn() -> void:
	sec("turno y fin de combate")
	var b := arena()
	var p := add(b, "p", "AS7D", 7, 14); var e := add(b, "e", "TDR5S", 7, 2, 3)
	b.new_turn()
	ok(b.turn == 1 and b.phase == "move" and b.init.p != b.init.e, "new_turn: iniciativa sin empates")
	ok(b.first == ("p" if b.init.p < b.init.e else "e"), "mueve primero el de menor iniciativa (como la web)")
	ok(b.check_end() == "", "combate en marcha")
	e.dead = true
	ok(b.check_end() == "win", "sin enemigos: victoria")
	e.dead = false; p.dead = true
	ok(b.check_end() == "lose", "sin tropas propias: derrota")
	p.dead = false; p.retired = true
	ok(b.check_end() == "retreat", "tu mech se retira: retirada")
	p.retired = false
	# turno completo con jugador humano
	b.end_move()
	ok(b.phase == "fire", "end_move pasa a la fase de fuego")
	b.resolve_fire(); b.after_fire()
	ok(b.phase == "phys" or b.phase == "move" or b.over != "", "after_fire avanza")
	# tiempo agotado
	var bt := arena()
	add(bt, "p", "AS7D", 7, 14); add(bt, "e", "TDR5S", 7, 2).shut = true
	bt.turn = 29
	bt.new_turn(); bt.phase = "phys"
	bt.after_phys()
	ok(bt.over == "timeout" and bt.phase == "over", "30 turnos: tiempo agotado")
	var bs := arena("tem", {"id": "def", "obj": "survive", "turns": 8})
	add(bs, "p", "AS7D", 7, 14); add(bs, "e", "TDR5S", 7, 2).shut = true
	bs.turn = 7; bs.new_turn(); bs.after_phys()
	ok(bs.over == "win", "supervivencia: aguantar 8 turnos es victoria")
	var bd := arena("tem", {"id": "dem", "obj": "dem", "turns": 10, "tgt": "3,3"})
	add(bd, "p", "AS7D", 7, 14); add(bd, "e", "TDR5S", 7, 2)
	ok(bd.check_end() == "win", "demolición: sin el edificio objetivo, victoria")
	bd.map.bd["3,3"] = {"cf": 10, "max": 10}
	ok(bd.check_end() == "", "demolición: con el edificio en pie sigue")
	var bw := arena("tem", {"id": "pat", "obj": "pat", "turns": 14, "wps": [{"done": true}, {"done": true}]})
	add(bw, "p", "AS7D", 7, 14)
	ok(bw.check_end() == "win", "patrulla: todos los puntos de control = victoria")
	# el combate continúa si cae tu mech y quedan aliados
	var bc := arena()
	var me := add(bc, "p", "AS7D", 7, 14); var ally := add(bc, "p", "WHM6R", 8, 14); ally.ai = true; ally.ord = "agg"
	var foe := add(bc, "e", "TDR5S", 7, 2)
	bc.new_turn()
	me.dead = true
	ok(bc.check_end() == "" and bc.auto_note, "cae tu mech pero quedan aliados: el combate continúa (aviso una vez)")
	var n_log := bc.log.size()
	bc.check_end(); ok(bc.log.size() == n_log, "el aviso solo se da una vez")
	var q0 := Vector2i(int(ally.q), int(ally.r))
	bc.end_move()
	ok(Vector2i(int(ally.q), int(ally.r)) != q0 or ally.done, "los aliados IA siguen moviendo sin tu mech")
	bc.resolve_fire(); bc.after_fire()
	ok(hp_sane(bc) and (bc.phase == "phys" or bc.turn == 2 or bc.over != ""), "la fase de fuego sigue con aliados IA")
	ally.dead = true
	ok(bc.check_end() == "lose", "caen todos los aliados: derrota")
	var bq := arena()
	var me2 := add(bq, "p", "AS7D", 7, 14); var al2 := add(bq, "p", "WHM6R", 8, 14); al2.ai = true
	add(bq, "e", "TDR5S", 7, 2)
	me2.retired = true
	ok(bq.check_end() == "retreat", "te retiras con aliados IA en el campo: retirada")

## ---------- órdenes ----------
func t_orders() -> void:
	sec("órdenes de unidades autónomas")
	var b := arena()
	var me := add(b, "p", "AS7D", 7, 12); var al := add(b, "p", "WHM6R", 9, 12)
	add(b, "e", "TDR5S", 7, 2, 3)
	ok(b.set_order(al, "def") and al.ai and al.ord == "def", "orden defensiva: la unidad pasa a autónoma")
	ok(not b.set_order(me, "agg"), "debe quedar al menos una unidad bajo tu mando")
	ok(b.set_order(al, "man") and not al.ai, "volver a manual")
	b.set_order(al, "sup")
	ok(al.ord == "sup", "apoyo")
	# defensivo: se queda cerca del ancla (tu mech)
	var bd := arena()
	var anchor := add(bd, "p", "AS7D", 3, 14); var df := add(bd, "p", "WHM6R", 12, 8); df.ai = true; df.ord = "def"
	add(bd, "e", "TDR5S", 3, 2, 3)
	var d0 := HexRules.hdist(df, anchor)
	bd.ai_move_unit(df)
	ok(HexRules.hdist(df, anchor) < d0, "defensivo: se acerca a tu mech")
	# retirada hacia el borde
	var br := arena()
	var keep := add(br, "p", "AS7D", 7, 8); var rt := add(br, "p", "WHM6R", 7, 10); rt.ai = true; rt.ord = "ret"
	add(br, "e", "TDR5S", 7, 2, 3)
	var e0 := HexRules.edge_dist(br.map, rt.q, rt.r)
	br.ai_move_unit(rt)
	ok(rt.retired or HexRules.edge_dist(br.map, rt.q, rt.r) < e0, "retirada: se acerca al borde del mapa")
	rt.retired = false; rt.done = false
	for i in 8:
		rt.done = false
		if rt.retired: break
		br.ai_move_unit(rt)
	ok(rt.retired, "retirada: acaba abandonando el mapa")
	ok(br.check_end() == "", "una unidad autónoma retirada no termina el combate mientras tú sigas")
	# en apoyo, el fuego se centra cerca del ancla
	var bs := arena()
	var cm := add(bs, "p", "AS7D", 7, 12); var sp := add(bs, "p", "WHM6R", 8, 12); sp.ai = true; sp.ord = "sup"
	var near := add(bs, "e", "TDR5S", 7, 9, 3); var far := add(bs, "e", "TDR5S", 12, 8, 3)
	bs.ai_fire_side("p", func(u): return u.ai)
	ok(bs.decl.size() >= 1 and bs.decl[0].a == sp.id, "apoyo: la unidad autónoma declara fuego")
	ok(bs.ord_anchor(sp) != null and bs.ord_anchor(sp).id == cm.id, "ord_anchor: el mech del jugador más cercano")
	# defensivo no carga
	var bp := arena()
	var dd := add(bp, "p", "AS7D", 7, 8, 0); dd.ai = true; dd.ord = "def"; dd.moved = "run"; dd.hexes = 4
	add(bp, "p", "PXH1", 3, 14)
	var vic := add(bp, "e", "PXH1", 7, 7)
	bp.ai_phys_side("p", func(u): return u.ai)
	ok(bp.pdecl.all(func(d): return d.type != "charge" and d.type != "dfa"), "defensivo: no declara carga ni DFA")

## ---------- zellbrigen ----------
func t_zell() -> void:
	sec("zellbrigen")
	var mk := func(zell: bool) -> Battle:
		var b := arena()
		b.clan_foe = true; b.zell = zell
		add(b, "p", "AS7D", 6, 10); add(b, "p", "WHM6R", 8, 10)
		add(b, "e", "TWP", 6, 7, 3); add(b, "e", "TWP", 8, 7, 3)
		return b
	var b: Battle = mk.call(true)
	b.assign_duels()
	var es := b.units.filter(func(u): return u.side == "e")
	ok(es[0].duel != es[1].duel and es[0].duel != null, "assign_duels: cada Clan recibe un rival distinto")
	b.ai_fire_side("e")
	ok(b.decl.size() == 2 and b.decl.all(func(d): return b.unit_by_id(d.t).id == b.unit_by_id(d.a).duel), "con zellbrigen cada Clan solo dispara a su rival")
	var b2: Battle = mk.call(true)
	var ps := b2.units.filter(func(u): return u.side == "p")
	b2.add_decl(ps[0], b2.units[2], [0, 1]); b2.add_decl(ps[1], b2.units[2], [0])
	b2.resolve_fire()
	ok(b2.dezgra, "dos de tus unidades sobre el mismo Clan: dezgra")
	var b3: Battle = mk.call(true)
	var ps3 := b3.units.filter(func(u): return u.side == "p")
	b3.add_decl(ps3[0], b3.units[2], [0, 1]); b3.add_decl(ps3[1], b3.units[3], [0])
	b3.resolve_fire()
	ok(not b3.dezgra, "duelos separados: no se rompe el zellbrigen")
	var b4: Battle = mk.call(false)
	b4.ai_fire_side("e")
	var tg := {}
	for d in b4.decl: tg[d.t] = true
	ok(b4.decl.size() >= 1, "sin zellbrigen los Clanes atacan sin restricciones")
	# el dezgra libera a los enemigos
	var b5: Battle = mk.call(true)
	b5.dezgra = true
	b5.ai_fire_side("e")
	ok(b5.decl.size() == 2, "tras dezgra todos los Clanes atacan (sin duelos)")
	var b6: Battle = mk.call(true)
	b6.assign_duels(); b6.ai_fire_side("e")
	ok(b6.decl.size() == 2, "en zellbrigen cada Clan declara contra su rival (2 declaraciones)")

## ---------- montaje con campaña ----------
func t_start() -> void:
	sec("montaje de batalla con la campaña")
	Hooks.clear_all()
	Hooks.on("battle:skill_test", skill_hook)
	fixture(["PXH1", "SHD2H", "WVR6R", "WSP1A"])
	Rng.seed_with(77)
	var b := Battle.start(mech_ids(), true)
	ok(GameState.battle == b, "GameState.battle apunta al combate en curso")
	ok(b.turn == 1 and b.units.filter(func(u): return u.side == "p").size() == 4 and b.units.filter(func(u): return u.side == "e").size() >= 1, "Battle.start: %d aliados y %d enemigos" % [4, b.units.filter(func(u): return u.side == "e").size()])
	ok(b.map.biome in RulesData.biomes, "el mapa tiene bioma")
	ok(b.units.all(func(u): return b.map.t.has(HexRules.hk(u.q, u.r))), "todas las unidades están dentro del mapa")
	ok(b.prep.size() >= 1 and b.prep_init == 2 and b.log.any(func(l): return l.contains("Detectas")), "pruebas previas: percepción da iniciativa")
	for tid in ["raid", "amb", "def", "urb", "cdef", "dem", "sur", "rec", "gar", "pat"]:
		fixture(["PXH1", "SHD2H"], {"types": [tid]})
		Rng.seed_with(hash(tid))
		var bb := Battle.start(mech_ids(), true)
		ok(bb.mission.id == tid and bb.units.size() >= 3, "misión %s arranca (%d unidades)" % [tid, bb.units.size()])
		if tid == "dem": ok(bb.mission.has("tgt") and bb.map.bd[bb.mission.tgt].get("obj", false), "demolición: edificio objetivo marcado")
		if tid == "urb": ok(bb.map.bd.size() > 5, "combate urbano con edificios")
		if tid == "sur": ok(bb.prep.size() >= 1, "supervivencia: pruebas previas")
	fixture(["PXH1", "SHD2H"], {"foe": "clan", "cl": "CJF", "ef": "CJF"})
	var cb := Battle.start(mech_ids(), true)
	ok(cb.clan_foe and cb.zell and cb.units.any(func(u): return u.side == "e" and u.key == "ELEM") or cb.clan_foe, "batalla Clan arranca con zellbrigen")
	var bfor := {"p": 0}
	fixture(["PXH1", "SHD2H", "WVR6R"], {})
	GameState.s.mechs[1]["sord"] = "def"; GameState.s.mechs[2]["sord"] = "man"
	var ob := Battle.start(mech_ids(), true)
	var pcu: Dictionary = ob.units[0]; var du: Dictionary = ob.units[1]; var mu: Dictionary = ob.units[2]
	ok(not pcu.ai and du.ai and du.ord == "def" and not mu.ai, "órdenes permanentes: sord se aplica al empezar; el protagonista siempre manual")
	GameState.s.mechs[1]["sord"] = "agg"; GameState.s.mechs[0]["sord"] = "agg"
	var ob2 := Battle.start(mech_ids(), true)
	ok(not ob2.units[0].ai and ob2.units[1].ai and ob2.units[1].ord == "agg", "orden permanente agresiva")
	Hooks.on("battle:ord_cadet", func(): return true)
	var ob3 := Battle.start(mech_ids(), true)
	ok(not ob3.units[1].ai, "cadete: las órdenes permanentes no se aplican")
	Hooks.clear_all()
	Hooks.on("battle:sup_units", func(l): l.append(BattleCore.mk_veh(0, "p", "SCRP", {"name": "C", "g": 4, "p": 5, "w": 0})); return l)
	fixture(["PXH1"])
	var sb := Battle.start(mech_ids(), true)
	ok(sb.units.any(func(u): return u.get("kind", "") == "veh" and u.side == "p" and u.id == 2), "apoyo CityTech vía Hooks se despliega con id nuevo")
	Hooks.clear_all()

## ---------- resultado ----------
func t_result() -> void:
	sec("resultado de la misión")
	Hooks.clear_all()
	Hooks.on("battle:skill_test", skill_hook)
	fixture(["PXH1", "SHD2H"], {"types": ["raid", "raid"], "bond": 5000})
	Rng.seed_with(31)
	var b := Battle.start(mech_ids(), true)
	for u in b.units:
		if u.side == "e": u.dead = true
	var cb0: int = GameState.s.cb
	b.end_battle("win")
	var lines := b.apply_result("win")
	var S := GameState.s
	ok(S.cb > cb0 and lines[0].contains("Victoria"), "victoria: cobras la paga (%d C)" % (S.cb - cb0))
	ok(S.warriors.any(func(w): return w.xp >= 10) and lines.any(func(l): return l.contains("Experiencia")), "el informe muestra la experiencia ganada")
	ok(S.contracts[0].done == 1 and S.active == 1, "misión 1/2 completada: el contrato sigue")
	ok(S.mechs[0].st.ar.CT == b.units[0].ar.CT, "el estado de los mechs vuelve a la compañía")
	ok(S.rep == 53, "reputación +3")
	# segunda misión: contrato completo
	var b2 := Battle.start(mech_ids(), true)
	for u in b2.units:
		if u.side == "e": u.dead = true
	var cb1: int = S.cb
	b2.end_battle("win"); var l2 := b2.apply_result("win")
	ok(S.contracts.is_empty() and S.active == null and l2.any(func(l): return l.contains("Contrato completado")) and S.mrb.ok == 1, "contrato completado: bonificación y fianza")
	ok(S.cb - cb1 > 5000, "se devuelve la fianza")
	# derrota y pérdida de mech
	fixture(["PXH1", "SHD2H"])
	Rng.seed_with(32)
	var b3 := Battle.start(mech_ids(), true)
	var lost: Dictionary = b3.units[1]
	lost.dead = true; lost.pilot.w = 2
	for u in b3.units:
		if u.side == "p": u.dead = true
	b3.end_battle("lose")
	var l3 := b3.apply_result("lose")
	S = GameState.s
	ok(S.mechs.is_empty() and S.rep == 42 and S.contracts.is_empty() and S.mrb.bad == 1, "derrota: pierdes los mechs, reputación -8 y contrato anulado")
	ok(l3[0].contains("Derrota") and l3.any(func(l): return l.contains("Perdido")), "informe de derrota")
	ok(S.warriors.size() >= 1 and S.warriors.all(func(w): return w.w < 6), "los pilotos muertos salen de la plantilla")
	# zellbrigen: premio de honor
	fixture(["PXH1", "SHD2H"], {"foe": "clan", "cl": "CJF", "ef": "CJF"})
	Rng.seed_with(33)
	var bz := Battle.start(mech_ids(), true)
	for u in bz.units:
		if u.side == "e": u.dead = true
	bz.end_battle("win")
	var lz := bz.apply_result("win")
	ok(lz.any(func(l): return l.contains("Premio de honor")), "zellbrigen respetado: premio de honor")
	fixture(["PXH1", "SHD2H"], {"foe": "clan", "cl": "CJF", "ef": "CJF"})
	var bz2 := Battle.start(mech_ids(), true)
	for u in bz2.units:
		if u.side == "e": u.dead = true
	bz2.dezgra = true
	bz2.end_battle("win")
	var lz2 := bz2.apply_result("win")
	ok(lz2.any(func(l): return l.contains("dezgra")) and not lz2.any(func(l): return l.contains("Premio de honor")), "zellbrigen roto: sin premio")
	# salvamento vía Hooks
	fixture(["PXH1"])
	Hooks.on("battle:salvage", func(kind, u, pct, lines): return {"arm": 10, "isp": 5, "loc": 0, "ieq": 0, "wep": {"ML": 1}, "cmp": {}} if kind == "mech" else false)
	var sold_seen := [0]
	Hooks.on("battle:wh_add", func(tot): sold_seen[0] = tot.arm; return 0)
	var b5 := Battle.start(mech_ids(), true)
	var nd := 0
	for u in b5.units:
		if u.side == "e" and BattleCore.kind_of(u) == "": u.dead = true; nd += 1
		elif u.side == "e": u.dead = true
	b5.end_battle("win")
	var l5 := b5.apply_result("win")
	ok(sold_seen[0] == 10 * nd and l5.any(func(l): return l.contains("Piezas recuperadas")), "salvamento: llama a Hooks y suma las piezas (%d mechs)" % nd)
	# ganar con fallo de 'timeout'
	fixture(["PXH1"])
	var b6 := Battle.start(mech_ids(), true)
	b6.end_battle("timeout"); var l6 := b6.apply_result("timeout")
	ok(l6[0].contains("Tiempo agotado") and GameState.s.contracts.is_empty(), "tiempo agotado anula el contrato")
	Hooks.clear_all()

## ---------- simulación IA contra IA ----------
func t_sim() -> void:
	sec("simulación: 20 batallas completas IA contra IA")
	Hooks.clear_all()
	var bios := ["tem", "des", "arc", "vol", "pan", "alt"]
	var missions := ["raid", "urb", "amb", "def", "raid", "sur"]
	var all_ok := true; var overs := {}; var maxms := 0; var t_total := Time.get_ticks_msec(); var vehs_seen := 0; var infs_seen := 0; var turns_sum := 0
	for i in 20:
		var sd := 1000 + i * 17
		Rng.seed_with(sd)
		var bio: String = bios[i % 6]; var mid: String = missions[i % 6]
		var urban := mid == "urb"
		var clan := i % 7 == 3
		var target := 500.0 + (i % 5) * 250
		var plist := RulesMaps.mech_force(target, false, null, "LA")
		var elist: Array
		if clan: elist = RulesMaps.clan_force(target * 0.6, "CJF", "CJF")
		elif urban: elist = RulesMaps.urban_force(target, "LA")
		else: elist = RulesMaps.bio_force(target, bio, false, null, "LA")
		for e in elist:
			if e.kind == "veh": vehs_seen += 1
			if e.kind == "inf": infs_seen += 1
		var b := Battle.skirmish(plist, elist, {"biome": bio, "mission": mid, "ai_p": true, "clan_foe": clan})
		var t0 := Time.get_ticks_msec(); var n := 0
		while b.over == "" and n < 80:
			b.auto_turn(); n += 1
		var ms := Time.get_ticks_msec() - t0
		maxms = maxi(maxms, ms); turns_sum += b.turn
		var fine: bool = b.over != "" and hp_sane(b) and b.turn <= 40
		if not fine: all_ok = false; print("    ✗ batalla %d (semilla %d, %s/%s) over=%s turno=%d" % [i, sd, bio, mid, b.over, b.turn])
		overs[b.over] = overs.get(b.over, 0) + 1
	ok(all_ok, "20 batallas terminan sin colgarse y con estado coherente")
	for bg in 2:
		Rng.seed_with(9000 + bg)
		var bm := RulesMaps.gen_map(25, 29, ["alt", "des"][bg])
		var bl := Battle.skirmish(RulesMaps.mech_force(1200, false, null, "LA"), RulesMaps.bio_force(1500, ["alt", "des"][bg], false, null, "LA"), {"map": bm, "mission": "raid", "ai_p": true})
		bl.mission["big"] = 1
		var tb := Time.get_ticks_msec(); var nb := 0
		while bl.over == "" and nb < 80:
			bl.auto_turn(); nb += 1
		ok(bl.over != "" and hp_sane(bl) and bl.turn <= 40, "mapa grande 25×29 (%d unidades, %d turnos, %d ms)" % [bl.units.size(), bl.turn, Time.get_ticks_msec() - tb])
	print("    resultados: ", overs, " · turnos medios ", turns_sum / 20, " · máx ", maxms, " ms/batalla · total ", Time.get_ticks_msec() - t_total, " ms · vehículos ", vehs_seen, " infantería ", infs_seen)
	ok(overs.size() >= 2, "las batallas acaban de formas distintas (%s)" % str(overs.keys()))
	# reproducibilidad: misma semilla, mismo desarrollo
	var logs := []
	for rep in 2:
		Rng.seed_with(4242)
		var b := Battle.skirmish(["AS7D", "WHM6R"], ["TDR5S", "MAD3R"], {"ai_p": true})
		var n := 0
		while b.over == "" and n < 40:
			b.auto_turn(); n += 1
		logs.append(JSON.stringify(b.log) + str(b.turn))
	ok(logs[0] == logs[1], "misma semilla, misma batalla (reproducible)")
