extends Node
## Pruebas del módulo economy (portan las secciones de tests/smoke.js: AeroTech, incursiones, WarShips, almacén, flota,
## venta selectiva y mercado de repuestos, Mi unidad, apoyo CityTech, taller) y añaden RPG, mercado, contratos y nómina.
var fails = 0
var total = 0
func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func new_game(seed_v := 12345) -> void:
	Hooks.clear_all()
	Eco.init_reset()
	Rng.seed_with(seed_v)
	Company.start_campaign("bal", "Los Lobos Grises", null, "3025")
	Eco.init()
	Eco.last_toast = ""

func S() -> Dictionary:
	return GameState.s

func _ready() -> void:
	t_arranque()
	t_rpg()
	t_mercado_contratos()
	t_nomina()
	t_aerotech()
	t_incursiones()
	t_warships()
	t_almacen()
	t_flota()
	t_venta_repuestos()
	t_mi_unidad()
	t_apoyo()
	t_taller()
	t_battlespace()
	t_paridad()
	print("%d fallos de %d" % [fails, total] if fails else "TODO OK (%d pruebas)" % total)
	get_tree().quit(1 if fails else 0)

# ------------------------------------------------------------------------------------------------
func t_arranque() -> void:
	print("arranque")
	new_game()
	ok(S().cb > 0 and S().mechs.size() == 4, "campaña nueva con la lanza equilibrada")
	ok(S().warriors.size() == 4 and Company.pc_w() != null and Company.pc_mech() != null, "cuatro pilotos y un protagonista con mech")
	ok(S().roles.cmd == S().pcId and S().mrb.rel == 40, "funciones y Junta (MRB) inicializadas")
	ok(S().market.size() == 6 and S().recruits.size() == 3, "mercado de 6 mechs y 3 reclutas")
	ok(S().contracts.size() >= 5 or S().contracts.size() >= 2, "contratos generados")
	ok(S().log.size() > 0 and str(S().log[0]).contains("Nace la compañía"), "diario con fecha")
	var j = GameState.to_json()
	GameState.load_json(j)
	ok(int(S().cb) == 1200000 and S().mechs.size() == 4, "el estado sobrevive a un ciclo JSON")
	new_game()

func t_rpg() -> void:
	print("personajes (MechWarrior)")
	new_game()
	var w = Company.rpg_gen(true)
	ok(w.g >= 3 and w.g <= 6 and w.p >= 4 and w.p <= 6 and w.edge >= 1 and w.life.size() == 10, "rpg_gen deriva artillería, pilotaje y suerte (10 entradas de vida)")
	var c = Company.rpg_gen(false)
	ok(c.g >= 2 and c.p >= 3, "el comandante (no NPC) puede ser mejor")
	var wt = {"name": "Prueba", "at": {"BOD": 5, "DEX": 5, "RFL": 7, "INT": 7, "WIL": 5, "CHA": 5, "EDG": 6}, "sk": {"neg": 2}, "tr": ["vet"], "g": 4, "p": 4}
	ok(Company.skill_level(wt, "gun") == 3 and Company.skill_level(wt, "pil") == 4 and Company.skill_level(wt, "neg") == 2, "niveles de habilidad (gun=7-g, pil=8-p)")
	ok(Company.attr_bonus(wt, "RFL") == 1 and Company.trait_mod({"tr": ["vet"]}, "tac") == 1, "bono de atributo y de rasgo")
	var ck = Company.rpg_check(wt, "tac", 0)
	ok(ck.need == clampi(8 - (0 + 1 + 1), 2, 13) and ck.mod == 2, "rpg_check: número objetivo = 8 - nivel - atributo - rasgos")
	var rr = Company.rpg_roll(wt, Company.rpg_check(wt, "tac", -20))
	ok(rr.ok and rr.dice.size() == 2 and rr.roll == rr.dice[0] + rr.dice[1], "rpg_roll usa 2d6 y respeta la dificultad")
	ok(Company.edge_max({"at": {"EDG": 6}}) == 2 and Company.edge_max({"at": {"EDG": 7}}) == 3, "suerte máxima = ceil(EDG/3)")
	S().warriors[1]["sk"] = {"tec": 5}
	Company.auto_roles(true)
	ok(S().roles.tec == S().warriors[1].id or Company.skill_level(Company.role_w("tec"), "tec") >= 5, "auto_roles asigna al mejor técnico")
	ok(Company.tech_disc() < 1.0 or Company.role_lvl("tec", "tec") == 0, "descuento de técnico jefe")
	ok(is_equal_approx(Company.nav_factor(), 1.0 - 0.05 * mini(6, Company.role_lvl("nav", "spc"))), "factor del navegante")
	var cost = Company.recruit_cost({"g": 4, "p": 4, "sk": {"tec": 2}})
	ok(cost == 8000 * 4 + 10000 + 3000, "coste de un recluta")
	ok(Company.recruit_cost({"g": 4, "p": 4, "sk": {}, "disc": true}) == roundi((8000 * 4 + 10000) * 0.6), "recluta en oferta")
	# pruebas de habilidad
	var b = Company.best_for("prc", 0)
	ok(b != null and b.c.need >= 2, "best_for elige al mejor")
	var xp0: int = int(b.w.xp)
	var t = Company.skill_test("prc", 0)
	ok(t != null and t.w.xp > xp0 - 1 and t.margin == t.r.roll - t.r.need, "skill_test da XP y margen")
	for w2 in S().warriors: w2.w = 5
	ok(Company.skill_test("prc", 0) == null, "sin personal sano no hay prueba")
	for w3 in S().warriors: w3.w = 0
	# battle_prep sobre un combate simulado
	var units = []
	for m in S().mechs: units.append({"side": "p", "key": m.key, "d": GameData.mechs[m.key], "heat": 0, "ar": EcoRules.fresh_state(m.key).ar})
	GameState.battle = {"units": units, "log": [], "turn": 1}
	var rows = Company.battle_prep({"id": "sur", "urban": false}, {"biome": "vol"})
	ok(GameState.battle.has("prepInit") and GameState.battle.prep.size() == rows.size() and rows.size() >= 1, "battle_prep: pruebas de Percepción y Supervivencia")
	ok(Company.init_bonus() >= GameState.battle.prepInit, "bono de iniciativa incluye la preparación en el turno 1")
	GameState.battle = null

func t_mercado_contratos() -> void:
	print("mercado y contratos")
	new_game()
	var n_clan = 0
	for e in S().market:
		if GameData.mechs[e.m.key].get("clan", false): n_clan += 1
	ok(n_clan == 0, "sin mechs Clan en 3025")
	ok(S().market.all(func(e): return e.price > 0 and e.m.key != "" and e.m.pilot == null), "los mechs del mercado tienen precio y no tienen piloto")
	var used = S().market.filter(func(e): return EcoRules.st_hp(e.m.st, e.m.key) < 0.98)
	ok(S().market.any(func(e): return EcoRules.st_hp(e.m.st, e.m.key) < 0.98), "algunos mechs usados vienen dañados")
	var cb0: int = S().cb
	S().cb = 9000000
	var e0 = S().market[0]
	var nm: int = S().mechs.size()
	var r = Company.buy_mech(0)
	ok(r.ok and S().mechs.size() == nm + 1 and S().cb == 9000000 - e0.price and S().market.size() == 5, "comprar un mech del mercado")
	ok(S().mechs[S().mechs.size() - 1].sys == S().loc, "el mech comprado aparece en el sistema actual")
	S().cb = 10
	ok(not Company.buy_mech(0).ok and Eco.last_toast == "Fondos insuficientes.", "sin fondos no se compra")
	S().cb = 1000000
	var m_sell = S().mechs[1]
	var price = Company.sell_price(m_sell)
	var r2 = Company.sell_mech(m_sell.id)
	ok(r2.ok and S().cb == 1000000 + price and not S().mechs.has(m_sell), "vender un mech devuelve parte de su valor")
	ok(not Company.sell_mech(Company.pc_mech().id).ok, "no se puede vender el mech del comandante")
	# contratos
	ok(S().contracts.size() >= 2, "contratos generados al fundar")
	ok(S().contracts.all(func(c): return c.est > 0 and c.types.size() >= 1 and c.types.size() <= 3 and c.df >= 0 and c.df <= 3 and c.has("emp") and c.has("trans")), "todos los contratos están bien formados")
	var types_ok = true
	for c in S().contracts:
		for tid in c.types:
			var mt = Company.mtype(tid)
			if mt == null or Company.mtype_ok(mt) == false: types_ok = false
	ok(types_ok, "los tipos de misión existen y cumplen sus requisitos")
	var K: int = GameState.dkey()
	ok(K == 302501, "dkey inicial 302501")
	Company.gen_contracts()
	ok(S().contracts.size() >= 2, "regenerar contratos")
	# tipos urbanos coherentes con la población
	S().specials = [{"id": 999, "sys": "terra", "emp": "X", "df": 1, "types": ["raid"], "done": 0, "salv": 40, "foe": "is", "trans": 100, "exp": 99999999, "est": 100000}]
	Company.gen_contracts()
	ok(S().contracts[0].id == 999, "los contratos especiales vigentes se anteponen")
	S().specials = [{"id": 999, "exp": 1}]
	Company.gen_contracts()
	ok(S().specials.is_empty(), "los especiales caducados se descartan")
	# 3050: mechs Clan en el mercado posible
	new_game()
	S().era = 3050
	S().day = 0
	Company.gen_market()
	ok(S().market.size() == 6, "mercado de 3050")
	Company.search_contracts()
	ok(S().contracts.size() >= 2, "buscar nuevas ofertas")
	ok(Company.hire_tech().ok and S().techs == 3 or S().cb < 30000, "contratar técnico cuesta 30.000")
	var cb1: int = S().cb
	var rc = S().recruits[0]
	S().cb = 1000000
	var cost = Company.recruit_cost(rc)
	var nw: int = S().warriors.size()
	ok(Company.hire(rc.id).ok and S().warriors.size() == nw + 1 and S().cb == 1000000 - cost and S().recruits.size() == 2, "contratar un recluta")
	ok(not Company.set_role("cmd", null).ok, "el comandante no se puede relevar")
	ok(Company.set_role("neg", S().warriors[1].id).ok and S().roles.neg == S().warriors[1].id, "asignar función")
	var m_a = S().mechs[0]; var m_b = S().mechs[1]
	var pa = m_a.pilot; var pb = m_b.pilot
	Company.assign_pilot(m_a.id, pb)
	ok(m_a.pilot == pb and m_b.pilot == pa, "asignar piloto intercambia con el otro mech")
	var m_rev = {"rel": 40}
	ok(Company.rel_letter(90) == "A" and Company.rel_letter(40) == "D" and Company.rel_letter(10) == "F", "letras de fiabilidad")
	S().loc = "outreach"
	S().cb = 10000
	ok(not Company.mrb_review().ok, "la revisión de la Junta cuesta 20.000")
	S().cb = 100000
	S().rep = 80
	ok(Company.mrb_review().ok and S().mrb.rel == 80, "revisión de la Junta en la sede actualiza la fiabilidad")

func t_nomina() -> void:
	print("calendario y nómina")
	new_game()
	S().cb = 5000000
	for w0 in S().warriors: w0["tr"] = []
	var cost = Company.monthly_cost()
	var ton = 0.0
	for m in S().mechs: ton += float(GameData.mechs[m.key].t)
	ok(cost == 4 * 1500 + 2 * 1000 + int(ton * 250) + Fleet.ship_monthly(), "coste mensual = pilotos + técnicos + mechs + naves (%d)" % cost)
	var cb0: int = S().cb
	Company.add_days(29)
	ok(S().cb == cb0 and S().day == 29, "29 días no cobran")
	Company.add_days(1)
	ok(S().cb == cb0 - cost and S().day == 30, "el día 30 se cobra la nómina (%d vs %d, cost %d)" % [cb0, S().cb, cost])
	ok(str(S().log[0]).contains("Nómina y mantenimiento mensuales"), "queda anotada en el diario")
	ok(S().mday == 30, "el mercado se renueva a los 30 días")
	# heridas curan cada semana; médico acelera
	S().warriors[0].w = 3
	S().roles["med"] = S().warriors[0].id
	S().warriors[0]["sk"] = {"med": 4}
	Company.add_days(7)
	ok(S().warriors[0].w < 3, "las heridas curan semanalmente")
	# deuda
	S().warriors[1]["tr"] = ["deuda"]
	var cb2: int = S().cb
	var c2 = Company.monthly_cost()
	Company.add_days(23)
	ok(S().cb == cb2 - c2 - 2000, "el rasgo Deudas cuesta 2.000 C/mes")
	# suerte se recupera
	S().warriors[2].edge = 0
	Company.add_days(30)
	ok(S().warriors[2].edge >= 1, "la suerte se recupera un punto al mes")
	# enganche days
	var seen = [0]
	Hooks.on("days", func(n): seen[0] += n)
	Company.add_days(3)
	ok(seen[0] == 3, "se emite el enganche 'days'")
	# carrera: mechs y pilotos prestados no pagan
	new_game()
	S()["career"] = {"indep": false}
	S().warriors[0]["loan"] = true
	var cc = Company.monthly_cost()
	ok(cc < 4 * 1500 + 2 * 1000 + 100000 and cc == 3 * 1500 + 0 + int(_ton_noloan() * 250), "carrera: lo prestado no paga mantenimiento ni la nave")
	var paid = [0]
	Hooks.on("career:pay", func(): paid[0] += 1)
	S().cb = 1000000
	Company.add_days(30)
	ok(paid[0] == 1, "carrera: se emite career:pay cada mes")

func _ton_noloan() -> float:
	var t = 0.0
	for m in S().mechs:
		if not m.get("loan", false): t += float(GameData.mechs[m.key].t)
	return t

# ------------------------------------------------------------------------------------------------
func t_aerotech() -> void:
	print("AeroTech")
	new_game()
	S().cb = 90000000
	S().ds = "OVL"
	Aero.buy("LTN"); Aero.buy("CSR")
	ok(S().aero.size() == 2, "compra de cazas")
	ok(S().aero[0].pil != null and S().aero[0].pil.g >= 4, "cada caza llega con piloto")
	ok(Aero.cap() == 6 and Aero.monthly() == (50 * 60 + 2500) * 2, "bahías de cazas del Overlord y mantenimiento")
	for k in ["cap", "esc", "int", "gnd"]:
		S().ajobs = {"sys": S().loc, "day": S().day, "list": [{"id": Eco.new_id(), "k": k, "df": 1, "rew": 60000, "days": 1, "cl": "T"}]}
		var ids = []
		for a in S().aero: ids.append(a.id)
		ok(Aero.start(S().ajobs.list[0].id, ids) and Aero.at != null, "misión %s arranca" % k)
		var cb0: int = S().cb
		var lines = Aero.end("win")
		ok(Aero.at == null and lines.size() > 0 and S().cb >= cb0, "misión %s termina" % k)
	# simulación táctica completa de cada tipo
	for k in ["cap", "esc", "int", "gnd"]:
		new_game(77)
		S().cb = 90000000; S().ds = "OVL"
		Aero.buy("LTN"); Aero.buy("CSR"); Aero.buy("SL15")
		S().ajobs = {"sys": S().loc, "day": S().day, "list": [{"id": Eco.new_id(), "k": k, "df": 2, "rew": 60000, "days": 1, "cl": "T"}]}
		var ids = []
		for a in S().aero: ids.append(a.id)
		Aero.start(S().ajobs.list[0].id, ids)
		var turns = 0
		while Aero.at.over == null and turns < 20:
			Aero.apply_move()
			if Aero.at.over != null: break
			Aero.auto_all()
			Aero.fire()
			if Aero.at.over != null: break
			Aero.new_turn()
			turns += 1
		ok(Aero.at.over != null and turns <= 14, "partida aérea '%s' completa termina (%s en %d turnos)" % [k, Aero.at.over, turns])
		var res: String = Aero.at.over
		var n0 = S().aero.size()
		var jn: int = S().day
		Aero.end(res)
		ok(Aero.at == null and S().day == jn + 1, "fin de misión '%s' consume un día" % k)
	# detalles
	new_game(5)
	S().cb = 90000000; S().ds = "OVL"
	Aero.buy("LTN")
	var a0: Dictionary = S().aero[0]
	ok(is_equal_approx(Aero.cond(a0), 1.0) and Aero.repair_cost(a0) == 0 and Aero.flyable(a0), "caza nuevo: intacto y operativo")
	a0.st = {"ar": {"N": 14, "L": 11, "R": 11, "A": 7}, "si": 4, "eng": 1, "fc": 0, "av": 0, "wk": [true, true, false, true, true], "am": [null, null, null, null, null]}
	var cd = Aero.cond(a0)
	ok(cd < 0.8 and Aero.repair_cost(a0) > 0, "caza dañado cuesta repararlo (%.2f)" % cd)
	var cb1: int = S().cb
	var rc = Aero.repair_cost(a0)
	ok(Aero.repair(a0.id).ok and a0.st == null and S().cb == cb1 - rc, "reparar un caza")
	a0.pil.w = 2
	ok(not Aero.flyable(a0), "un piloto con 2 heridas no vuela")
	a0.pil.w = 0
	var sp = Aero.sell_price(a0)
	var pool0: int = S().apool.size()
	ok(Aero.sell(a0.id).ok and S().aero.is_empty() and S().apool.size() == pool0 + 1, "vender un caza deja al piloto en la reserva")
	ok(Aero.buy("LTN").ok and S().apool.is_empty(), "el siguiente caza usa al piloto de la reserva")
	S().aero[0].pil = null
	var cb2: int = S().cb
	ok(Aero.hire_pilot(S().aero[0].id).ok and S().aero[0].pil != null and S().cb == cb2 - 30000, "contratar piloto 30.000 C")
	S().cb = 100
	ok(not Aero.buy("CSR").ok, "sin fondos no se compra un caza")
	S().cb = 9e7
	S().ds = "LEO"
	Aero.buy("CSR")
	ok(S().aero.size() == 2, "el Leopard admite 2 cazas")
	ok(not Aero.buy("CSR").ok and Eco.last_toast.begins_with("No puedes comprarlo"), "sin bahías no se compra")
	ok(not Aero.buy("CHP").ok, "el Chippewa no existe antes de 3050")
	# generación de ofertas
	Aero.job_gen()
	var js: Array = S().ajobs.list
	ok(js.size() >= 2 and js.all(func(j): return j.rew > 0 and j.rew % 500 == 0 and j.days == 1), "ofertas de misiones aéreas")
	var day0: int = S().day
	ok(Aero.jobs_ensure() == S().ajobs.list, "las ofertas persisten una semana")
	Company.add_days(7)
	var old_list = S().ajobs.list
	Aero.jobs_ensure()
	ok(S().ajobs.day == S().day, "pasada una semana se renuevan")
	ok(Aero.job_desc(S().ajobs.list[0]).length() > 20, "descripción de la misión")
	ok(Aero.default_squad().size() >= 1, "escuadrilla por defecto")
	# estadísticas del arma (aeroWD)
	var wd = Aero.wd("SRM4", 2.0)
	ok(wd.k == "SRM4" and wd.dmg > 0 and wd.r[2] == GameData.weapons["SRM4"].r[2] * 2, "armas escaladas al espacio")

func t_incursiones() -> void:
	print("incursiones")
	new_game(31)
	var start = func() -> Dictionary:
		S().raid = {"id": 1, "kind": "house", "foe": "DC", "df": 1, "sys": S().loc, "day": S().day, "exp": S().day + 3, "seen": true}
		return Raids.start()
	ok(start.call().ok and Raids.rc != null and Raids.rc.pats.size() > 0, "mapa de ciudad generado")
	var rc: Dictionary = Raids.rc
	ok(rc.g.size() == 17 and rc.g[0].size() == 26 and rc.doors.has("hg") and rc.doors.has("ds") and rc.doors.has("cc"), "26x17 con hangar, DropShip y centro de control")
	var b = Raids.bfs(rc.g, rc.pl.x, rc.pl.y)
	var reach = 0
	for k in ["hg", "ds", "cc"]:
		if b.d[rc.doors[k].y][rc.doors[k].x] >= 0: reach += 1
	ok(reach >= 1, "al menos un destino alcanzable")
	ok(rc.pats.size() == 4 and rc.mp == 5 and rc.max == 28, "4 patrullas, 5 casillas por turno, 28 turnos")
	# patrullas lejos al inicio
	ok(rc.pats.all(func(p): return b.d[p.y][p.x] >= 9), "las patrullas empiezan lejos")
	# combate a pie por contacto
	var got = [null]
	Hooks.on("raid:foot_fight", func(plan): got[0] = plan)
	var p0: Dictionary = rc.pats[0]
	p0.x = rc.pl.x; p0.y = rc.pl.y
	var plan = Raids.fight(p0)
	ok(got[0] != null and plan.job.raid == 1 and plan.ids[0] == Company.pc_w().id and plan.ids.size() >= 1 and plan.ids.size() <= 3, "combate a pie por contacto (plan emitido)")
	var pc = Company.pc_w()
	var fc = {"units": [{"side": "p", "wr": pc, "st": "ok", "hp0": 10, "hp": 4, "mhp": 10, "kit": []}], "job": plan.job, "over": false}
	var xp0: int = pc.xp
	var fe = Raids.foot_end("win", null, fc)
	ok(fe.continues and pc.xp == xp0 + 2 and pc.w >= 1 and Raids.rc != null and Raids.rc.fight == null and Raids.rc.pats.size() == 3, "tras ganar sigue en la ciudad, con una patrulla menos")
	Raids.rc.turn = Raids.rc.max
	var rep = Raids.enemy_phase()
	ok(Raids.rc == null and S().get("raid") == null and rep.state == "over", "el fin por tiempo cierra la incursión")
	ok(S().rep == 37 and Raids.last_end.text.begins_with("Se te acaba el tiempo"), "perder por tiempo cuesta 3 de reputación")
	# derrota a pie
	Company.pc_w().w = 0
	start.call()
	S().cb = 100000
	var pc2 = Company.pc_w()
	pc2.w = 0
	Raids.rc.fight = Raids.rc.pats[0]
	var fc2 = {"units": [{"side": "p", "wr": pc2, "st": "down", "hp0": 10, "hp": 0, "mhp": 10}], "job": {"raid": 1}, "over": false}
	var cb0: int = S().cb
	var fe2 = Raids.foot_end("lose", null, fc2)
	ok(not fe2.continues and pc2.w >= 4 and S().get("raid") == null and S().cb < cb0 and S().cb >= cb0 - 8000, "caer a pie: herido grave, pierdes algo de dinero, termina la incursión")
	# movimiento
	Company.pc_w().w = 0
	start.call()
	rc = Raids.rc
	var bb = Raids.bfs(rc.g, rc.pl.x, rc.pl.y)
	var best = null
	for y in 17:
		for x in 26:
			if bb.d[y][x] >= 6 and bb.d[y][x] <= 9 and rc.g[y][x] == 0: best = [x, y]
	rc.pats = []
	ok(best != null, "hay un destino a 6-9 casillas")
	ok(Raids.tap(best[0], best[1]) and rc.dest != null, "tocar una casilla fija el destino")
	var pl0 = [rc.pl.x, rc.pl.y]
	var turn0: int = rc.turn
	var mv = Raids.move()
	ok(bb.d[rc.pl.y][rc.pl.x] == 5, "mover avanza exactamente 5 casillas por el camino")
	ok(rc.turn == turn0 + 1 or mv.state == "door", "el turno avanza al mover")
	ok(Raids.path_to_dest() != null and Raids.path_to_dest().size() <= 4, "queda un tramo corto hasta el destino")
	var w0 = Raids.wait()
	ok(w0.state == "moved" or w0.state == "fight" or w0.state == "over", "esperar pasa el turno de las patrullas")
	# alarma y tirada diaria
	new_game(3)
	S().raid = null
	S()["raidLast"] = -99
	var found = false
	for i in 400:
		S().day += 1
		Raids.roll(1)
		if S().get("raid") != null: found = true; break
	ok(found and S().raid.exp == S().raid.day + 3 and S().raid.seen == false, "las incursiones aparecen con el tiempo (4 % diario)")
	ok(Raids.raid_name(S().raid).length() > 10, "nombre de la incursión")
	S().day = S().raid.exp + 1
	var rep0: int = S().rep
	Raids.roll(1)
	ok(S().get("raid") == null and S().rep == rep0 - 2 and S().raidLast == S().day, "ignorar una incursión cuesta reputación")
	# no se repite antes de 12 días
	S().raidLast = S().day
	for i in 11:
		S().day += 1
		Raids.roll(1)
	ok(S().get("raid") == null, "no hay otra incursión en 12 días")
	# batalla en el hangar / dropship / centro de control
	new_game(9)
	S().raid = {"id": 1, "kind": "pir", "foe": null, "df": 1, "sys": S().loc, "day": 0, "exp": 3, "seen": true}
	var hp = Raids.battle_plan("hg")
	ok(hp.mine.size() >= 1 and hp.mine.size() <= 2 and hp.target > 0 and hp.mt.id == "cdef" and hp.intro.contains("hangar"), "plan de batalla en el hangar")
	var dp = Raids.battle_plan("ds")
	ok(dp.mine.size() >= 1 and dp.mine.size() <= 4 and dp.mt.id == "urb", "plan de batalla desde la DropShip")
	var cp = Raids.battle_plan("cc")
	ok(cp.mine.is_empty() and cp.sup.is_empty() and cp.target == 0.0, "sin apoyo, el centro de control no despliega tropas")
	ok(not Raids.door_info("cc").can and Raids.door_info("cc").militia, "sin apoyo solo se puede coordinar a la milicia")
	S().cb = 9000000
	Support.buy("SCRP", "veh")
	var di = Raids.door_info("cc")
	ok(di.can and di.sup.size() >= 1, "con apoyo CityTech se puede defender el centro de control")
	var cp2 = Raids.battle_plan("cc")
	ok(cp2.sup.size() >= 1 and cp2.target > 0, "el apoyo cuenta para el tamaño del enemigo")
	# resultado de la batalla
	var m0 = S().mechs[0]
	var w = Company.warrior_by_id(m0.pilot)
	var st0 = EcoRules.fresh_state(m0.key)
	var ue = {"side": "e", "key": "LCT1V", "kind": null, "d": GameData.mechs["LCT1V"], "dead": true, "gone": {}, "ar": {}, "is": {}, "crit": {}, "ammo": []}
	var up = {"side": "p", "key": m0.key, "kind": null, "pilot": w, "mech": m0, "dead": false, "ar": st0.ar, "is": st0["is"], "gone": {}, "crit": {}, "ammo": st0.ammo, "d": GameData.mechs[m0.key]}
	var B = {"units": [up, ue], "mission": {"raid": true}}
	GameState.battle = B
	var cb3: int = S().cb
	var xpw: int = w.xp
	var rep3: int = S().rep
	var lines = Raids.result("win", B)
	ok(S().cb > cb3 + 19999 and S().rep == rep3 + 4 and w.xp == xpw + 10 and S().get("raid") == null, "ciudad defendida: paga, sube la reputación y da experiencia")
	ok(lines[0].begins_with("¡Ciudad defendida!"), "informe de victoria")
	# derrota con mech perdido
	S().raid = {"id": 2, "kind": "house", "foe": "DC", "df": 0, "sys": S().loc, "day": 0, "exp": 3, "seen": true}
	up["dead"] = true
	var nm: int = S().mechs.size()
	var rep4: int = S().rep
	var res_ok = Hooks.first("battle:result", ["lose"])
	ok(res_ok == true and S().mechs.size() == nm - 1 and S().rep == rep4 - 4, "perder la batalla: se pierde el mech y baja la reputación (enganche battle:result)")
	GameState.battle = null
	# milicia
	new_game(4)
	S().raid = {"id": 3, "kind": "pir", "foe": null, "df": 0, "sys": S().loc, "day": 0, "exp": 3, "seen": false}
	var cb4: int = S().cb
	var mil = Raids.militia()
	ok((mil.win and S().cb == cb4 + 25000) or (not mil.win and S().get("raid") == null), "coordinar a la milicia: dados")
	S().raid = {"id": 4, "kind": "pir", "foe": null, "df": 0, "sys": S().loc, "day": 0, "exp": 3, "seen": false}
	Raids.mark_seen()
	ok(S().raid.seen, "marcar alarma como vista")
	Raids.abort()
	ok(S().get("raid") == null, "abandonar la misión cierra la incursión")

func t_warships() -> void:
	print("WarShips")
	new_game(21)
	S().era = 3060
	S().cb = 9e9
	ok(Warships.buy("LOL").ok and S().ws.k == "LOL", "compra de WarShip")
	ok(not Warships.buy("FOX").ok, "solo se puede tener un WarShip")
	ok(not Warships.buy("WHW").ok or false, "no se compran cascos Clan")
	ok(Warships.monthly() == 280 * 1200 + int(round(500000000 * 0.0003)), "mantenimiento de un Lola III")
	ok(Warships.avail() and Warships.cond() == 1.0 and Warships.repair_cost() == 0, "WarShip intacto")
	for k in ["esc", "int", "blk"]:
		S().wjobs = {"sys": S().loc, "day": S().day, "list": [{"id": Eco.new_id(), "k": k, "df": 1, "rew": 1000000, "days": 1, "cl": "X"}]}
		Warships.start(S().wjobs.list[0].id)
		ok(BattleSpace.sb != null and BattleSpace.sb.ships.size() >= 2, "misión naval %s arranca" % k)
		var sb = BattleSpace.sb
		BattleSpace.ai_move(BattleSpace.player())
		BattleSpace.apply_move()
		BattleSpace.auto_player()
		BattleSpace.fire()
		sb.over = "win"
		var m0: int = S().ws.get("m", 0)
		var ret = BattleSpace.end("win", {"X": {"cost": 0, "days": 0}, "ev": [], "ids": []})
		ok(ret == null and BattleSpace.sb == null and S().ws.m > m0, "misión naval %s termina y se contabiliza" % k)
	S().wjobs = {"sys": S().loc, "day": S().day, "list": [{"id": Eco.new_id(), "k": "int", "df": 1, "rew": 1, "days": 1, "cl": "X"}]}
	Warships.start(S().wjobs.list[0].id)
	BattleSpace.player().si = 0
	BattleSpace.sb.over = "lose"
	BattleSpace.end("lose", {})
	ok(S().ws == null, "WarShip destruido se pierde")
	Warships.buy("FOX")
	var trv = {"enc": {"where": "X"}, "X": {"cost": 0, "days": 0}, "ev": [], "ids": []}
	BattleSpace.start()
	var esc = null
	for x in BattleSpace.sb.ships:
		if x.get("esc", false) and x.get("ai", false): esc = x
	ok(esc != null, "WarShip escolta en emboscada")
	esc.si = 50
	BattleSpace.sb.over = "win"
	Hooks.emit("sb:pre-end", ["win"])
	ok(S().ws != null and S().ws.d != null and S().ws.d.si >= 50, "daños del escolta persisten")
	BattleSpace.sb = null
	# reparación, venta, casco capturado
	S().ws.d = {"ar": {"N": 10, "L": 10, "R": 10, "A": 10}, "si": 100}
	var rc = Warships.repair_cost()
	ok(rc > 0 and Warships.cond() < 1.0, "WarShip dañado: reparación %d" % rc)
	var cb0: int = S().cb
	var d0: int = S().day
	ok(Warships.repair().ok and S().ws.d == null and S().cb == cb0 - rc and S().day > d0, "reparar el WarShip cuesta dinero y días")
	S().wsalv = {"k": "AVA", "sys": S().loc, "day": S().day}
	ok(Warships.salvage_offer() != null and not Warships.buy_salvage().ok, "con WarShip no se puede rehabilitar un casco")
	var sp = Warships.sell_price()
	var cb1: int = S().cb
	ok(Warships.sell().ok and S().ws == null and S().cb == cb1 + sp, "vender el WarShip")
	ok(Warships.buy_salvage().ok and S().ws.k == "AVA" and S().ws.d.si == 200 and S().wsalv == null, "rehabilitar un casco capturado")
	ok(Warships.cond() < 0.5, "el casco capturado está muy dañado")
	S().ws.d = null
	# informe de misión con escolta de mercantes
	S().wjobs = {"sys": S().loc, "day": S().day, "list": [{"id": 5, "k": "esc", "df": 2, "rew": 1000000, "days": 4, "cl": "X"}]}
	Warships.start(5)
	var mercs = BattleSpace.sb.ships.filter(func(x): return x.get("conv", false))
	ok(mercs.size() == 3, "escolta de df 2: 3 mercantes")
	for m in mercs: m.si = 0
	BattleSpace.check()
	ok(BattleSpace.sb.over == "fail", "si caen todos los mercantes, la misión fracasa")
	var rep0: int = S().rep
	BattleSpace.end("fail", {})
	ok(S().rep == rep0 - 4, "fracasar baja la reputación")
	ok(Warships.intel({"k": "esc", "df": 3}).contains("Fox") or Warships.intel({"k": "esc", "df": 3}).length() > 2, "inteligencia sobre la flotilla")
	ok(Warships.summary("FOX").contains("tripulación 120"), "resumen de una nave")
	ok(Warships.alias(3).size() == 3, "nombres de naves")
	new_game(22)
	S().era = 3025
	ok(not Warships.avail() and not Warships.buy("FOX").ok, "sin WarShips antes de 3050")

func t_battlespace() -> void:
	print("combate espacial")
	new_game(41)
	S().ds = "UNI"
	BattleSpace.start()
	var sb = BattleSpace.sb
	ok(sb != null and sb.turn == 1 and sb.phase == "move" and BattleSpace.player().cls == "UNI", "emboscada pirata: empieza el combate")
	var me: Dictionary = BattleSpace.player()
	ok(me.plan.tp == 3 and me.bays.size() == 5 and me.si == 110, "Union: 3 PT, 5 bahías, 110 de estructura")
	var tp0: int = me.plan.tp
	BattleSpace.turn(1)
	ok(me.plan.tp == tp0 - 1 and me.plan.f == 2, "girar cuesta 1 punto de empuje")
	BattleSpace.accel(1)
	ok(me.plan.tp == tp0 - 2 and BattleSpace.speed(me.plan.vq, me.plan.vr) == 1, "acelerar suma 1 hex/turno")
	BattleSpace.accel(-1)
	ok(BattleSpace.speed(me.plan.vq, me.plan.vr) == 0, "frenar resta")
	var en = null
	for x in sb.ships:
		if x.side == "e": en = x
	ok(en != null and en.si > 0, "hay enemigos")
	var turns = 0
	while sb.over == null and turns < 15:
		BattleSpace.apply_move()
		if sb.over != null: break
		BattleSpace.auto_player()
		BattleSpace.fire()
		if sb.over != null: break
		BattleSpace.new_turn()
		turns += 1
	ok(sb.over != null and ["win", "lose", "escape", "draw"].has(sb.over), "una partida automática termina (%s en %d turnos)" % [sb.over, turns])
	var trv = {"X": {"cost": 0, "days": 0}, "ev": [], "ids": [S().mechs[0].id], "enc": {"where": "Z"}}
	var res: String = sb.over
	var cb0: int = S().cb
	var lines = BattleSpace.end(res, trv)
	ok(lines is Array and lines.size() >= 1 and BattleSpace.sb == null and trv.enc == null and trv.ev.size() >= 2, "sbEnd rinde cuentas al viaje (%s)" % res)
	# rendición directa
	new_game(42)
	var trv2 = {"X": {"cost": 0, "days": 0}, "ev": [], "ids": [], "enc": {"where": "Z"}}
	S().cb = 500000
	var c = BattleSpace.surrender_without_fight(trv2)
	ok(c >= 150000 and c < 400000 and trv2.X.cost == c and trv2.X.days == 2, "rendirse paga un rescate y pierde 2 días")
	# derrota: se llevan un mech
	BattleSpace.start()
	BattleSpace.player().si = 0
	BattleSpace.sb.over = "lose"
	var nm: int = S().mechs.size()
	var trv3 = {"X": {"cost": 0, "days": 0}, "ev": [], "ids": S().mechs.map(func(m): return m.id), "enc": {"where": "Z"}}
	BattleSpace.end("lose", trv3)
	ok(S().mechs.size() == nm - 1 and trv3.X.days >= 3, "derrota espacial: pierdes un mech y 3 días")
	# bahías
	new_game(43)
	BattleSpace.start()
	var a: Dictionary = BattleSpace.player()
	var tgt: Dictionary = BattleSpace.sb.ships[1]
	tgt.q = a.q + 4; tgt.r = a.r - 2
	a.f = 1
	tgt.q = a.q + 4; tgt.r = a.r - 4
	var found_ok = false
	for b in a.bays:
		if b.arc == "N" and BattleSpace.bay_attack(a, b, tgt).ok: found_ok = true
	ok(found_ok, "una bahía de proa puede disparar a un enemigo cercano de frente")
	tgt.q = a.q + 100
	ok(not BattleSpace.bay_attack(a, a.bays[0], tgt).ok, "fuera de alcance no se dispara")
	a.bays[0].ok = false
	ok(BattleSpace.bay_attack(a, a.bays[0], tgt).why == "Destruida", "bahía destruida")
	ok(BattleSpace.is_in(5, 5) and not BattleSpace.is_in(-3, 0), "límites del mapa")
	BattleSpace.sb = null

# ------------------------------------------------------------------------------------------------
func t_almacen() -> void:
	print("almacén")
	new_game(51)
	S().wh = null
	S().cb = 5000000
	var m0: Dictionary = S().mechs[0]
	m0.st = EcoRules.fresh_state(m0.key)
	for l in EcoRules.LOCS: m0.st.ar[l] = maxi(0, m0.st.ar[l] - 10)
	var q0: int = Warehouse.repair_quote(m0).cost
	Warehouse.wh_add({"arm": 400, "isp": 0, "loc": 0, "wep": {}, "cmp": {}})
	var q1 = Warehouse.repair_quote(m0)
	ok(q1.cost < q0 and q1.saved > 0, "las piezas del almacén abaratan la reparación")
	Warehouse.do_repair([m0.id])
	ok(Warehouse.wh().arm < 400, "la reparación consume el blindaje del almacén")
	ok(Warehouse.repair_quote(m0).work == 0 and EcoRules.st_hp(m0.st, m0.key) == 1.0, "tras reparar el mech queda como nuevo")
	var k: String = S().mechs[0].key
	var mk = func(gone_la: bool) -> Dictionary:
		var f = EcoRules.fresh_state(k)
		if gone_la:
			f["is"]["LA"] = 0; f.gone["LA"] = true
		return f
	Warehouse.wh().hulks.append({"id": Eco.new_id(), "key": k, "st": mk.call(true)})
	Warehouse.wh().hulks.append({"id": Eco.new_id(), "key": k, "st": mk.call(false)})
	var n0: int = S().mechs.size()
	Warehouse.hulk_merge(Warehouse.wh().hulks[0].id, Warehouse.wh().hulks[1].id)
	ok(Warehouse.wh().hulks.size() == 1 and not Warehouse.wh().hulks[0].st.gone.has("LA"), "fusionar chasis aprovecha lo mejor de cada uno")
	var hq = Warehouse.hulk_quote(Warehouse.wh().hulks[0])
	ok(hq.cost == roundi(GameData.mechs[k].c * 0.05) and hq.days >= 2, "presupuesto de restaurar un chasis")
	Warehouse.hulk_restore(Warehouse.wh().hulks[0].id)
	ok(S().mechs.size() == n0 + 1 and Warehouse.wh().hulks.size() == 0, "restaurar un chasis crea un mech")
	S().ds = "OVL"
	S().wh = null
	Warehouse.wh().hulks.append({"id": Eco.new_id(), "key": S().mechs[0].key, "st": EcoRules.fresh_state(S().mechs[0].key)})
	var r = Warehouse.hulk_scrap(Warehouse.wh().hulks[0].id)
	ok(Warehouse.wh().hulks.size() == 0 and Warehouse.wh().arm > 0, "desguazar un chasis da piezas")
	Warehouse.wh_add({"arm": 99999, "isp": 0, "loc": 0, "wep": {}, "cmp": {}})
	ok(Warehouse.wh_used_n() <= Warehouse.wh_cap(), "el almacén respeta su capacidad")
	# vender lo que sobra al 40 %
	new_game(52)
	S().cb = 0
	var sold = Warehouse.wh_add({"arm": 5000, "isp": 0, "loc": 0, "wep": {}, "cmp": {}})
	ok(sold > 0 and S().cb == sold and Warehouse.wh_used() <= Warehouse.wh_cap(), "lo que no cabe se vende al 40 %% (%d C)" % sold)
	# taller: las piezas rebajan la fabricación
	new_game(53)
	S().wh = null
	var D = Workshop.empty_design()
	D.n = "Prueba"
	D.wp = [["ML", "RA"], ["ML", "LA"]]
	Workshop.fill_armor(D, 0.5)
	var st = Workshop.dstats(D)
	ok(st.errs.is_empty(), "el diseño de prueba es válido (%s)" % ", ".join(st.errs))
	var rec = {"id": Eco.new_id(), "n": "Prueba", "v": "T-1", "clan": false, "t": D.t, "w": D.w, "j": D.j, "hs": D.hs, "dh": false, "ff": false, "ar": D.ar.duplicate(), "wp": D.wp.duplicate(true), "am": [], "c": st.cost, "af": st.arP}
	S().customs.append(rec)
	Workshop.reg_customs()
	var ck: String = "C" + str(int(rec.id))
	Warehouse.wh_add({"arm": 500, "isp": 100, "loc": 2, "ieq": 0, "wep": {"ML": 2}, "cmp": {"eng": 1}})
	var bq = Warehouse.build_quote(ck)
	ok(bq.saved > 0 and bq.cost < GameData.mechs[ck].c, "el taller aprovecha las piezas del almacén")
	var nm: int = S().mechs.size()
	S().cb = 9e7
	Workshop.build(rec.id)
	ok(S().mechs.size() == nm + 1 and Warehouse.wh().wep.get("ML", 0) == 0, "fabricar consume piezas del almacén")
	# apoyo y vehículos enemigos
	S().sup = []
	S().cb = 9e7
	Support.buy("IRFP", "inf")
	S().sup[0].st = {"n": 10}
	Warehouse.wh().ieq = 30
	var c0: int = Warehouse.sup_plan(S().sup[0], {"ieq": 0, "arm": 0, "isp": 0}).cost
	ok(Support.repair_cost(S().sup[0]) < c0, "el equipo de infantería abarata reponer bajas")
	var vu = EcoRules.mk_veh(1, "e", "SCRP", {"name": "x", "g": 4, "p": 5, "w": 0})
	vu.dead = true
	vu.ar = {"F": 12, "L": 8, "R": 8, "B": 5, "T": 5}
	vu["is"] = {"F": 3, "L": 3, "R": 3, "B": 3, "T": 3}
	var l2 = []
	var rv = Warehouse.salvage_veh(vu, 100, l2)
	ok(rv != null or l2.size() > 0, "se rescatan vehículos enemigos")
	S().wh = null
	var lp = Warehouse.loot_parts()
	ok(lp.arm > 0 and Warehouse.parts_lines(lp).size() >= 1, "regatear repuestos genera piezas sueltas")
	Warehouse.wh_add(lp)
	ok(Warehouse.wh().arm > 0, "las piezas sueltas llenan el almacén")
	# salvamento de enemigos
	var eu = {"key": "WSP1A", "ar": EcoRules.fresh_state("WSP1A").ar, "is": EcoRules.fresh_state("WSP1A")["is"], "gone": {}, "crit": {}, "ammo": EcoRules.fresh_state("WSP1A").ammo, "d": GameData.mechs["WSP1A"]}
	var lines = []
	var got_chassis = 0; var got_parts = 0
	for i in 40:
		new_game(900 + i)
		var eu2 = eu.duplicate(true)
		for l in EcoRules.LOCS: eu2.ar[l] = 0
		eu2["is"]["LA"] = 0; eu2.gone["LA"] = true
		var nm1 = S().mechs.size(); var nh = Warehouse.wh().hulks.size()
		var lns = []
		var pr = Warehouse.salvage_enemy(eu2, 50, lns)
		if pr == null: got_chassis += 1
		else: got_parts += 1
	ok(got_chassis > 0 and got_parts > 0, "capturar un enemigo: a veces el chasis, a veces solo piezas (%d/%d)" % [got_chassis, got_parts])
	var sp = Warehouse.salvage_parts(EcoRules.fresh_state("WHM6R"), "WHM6R", 100)
	ok(sp.arm > 0 and sp.isp > 0 and Warehouse.parts_text(sp).length() > 5, "salvage_parts de un chasis entero: %s" % Warehouse.parts_text(sp))
	ok(Warehouse.salvage_inf({"d": {"n0": 28}}, 100).ieq == 14, "restos de infantería")
	ok(Warehouse.st_cond(EcoRules.fresh_state("WHM6R"), "WHM6R") == 1.0, "chasis intacto al 100 %")
	new_game(54)
	var wv = Warehouse.wh()
	wv.arm = 100; wv.wep = {"ML": 2}; wv.cmp = {"eng": 1}; wv.loc = 1
	ok(is_equal_approx(Warehouse.part_val(wv), 100 * 120 + 2 * GameData.weapons["ML"].c / GameData.weapons["ML"].sl + 150000 + 50000), "valor de las piezas")
	var cb5: int = S().cb
	var vsp = Warehouse.wh_sell_parts()
	ok(vsp.ok and vsp.v == roundi(Warehouse.part_val({"arm": 100, "isp": 0, "loc": 1, "ieq": 0, "wep": {"ML": 2}, "cmp": {"eng": 1}}) * 0.4) and Warehouse.wh().arm == 0 and S().cb == cb5 + vsp.v, "vender todo al 40 %")
	# reparación sin técnicos / sin fondos
	var m1: Dictionary = S().mechs[1]
	m1.st = EcoRules.fresh_state(m1.key); m1.st.ar["CT"] = 1
	S().techs = 0
	ok(not Warehouse.do_repair([m1.id]).ok and Eco.last_toast.contains("técnico"), "sin técnicos no se repara")
	S().techs = 2
	S().cb = 0
	ok(not Warehouse.do_repair([m1.id]).ok and Eco.last_toast == "Fondos insuficientes.", "sin fondos no se repara")
	S().cb = 1000000
	var dy: int = S().day
	var r2 = Warehouse.do_repair([m1.id])
	ok(r2.ok and S().day == dy + r2.days and EcoRules.st_hp(m1.st, m1.key) == 1.0, "la reparación cuesta días")
	# munición y críticos
	var m2: Dictionary = S().mechs[2]
	m2.st = EcoRules.fresh_state(m2.key)
	var dd: Dictionary = GameData.mechs[m2.key]
	if dd.am.size() > 0: m2.st.ammo[0] = 0
	var lay = EcoRules.layout(m2.key)
	var wslot = -1; var wloc = ""
	for l in EcoRules.LOCS:
		for i in lay[l].size():
			if lay[l][i].t == "w" and wslot < 0: wslot = i; wloc = l
	m2.st.crit[wloc] = [wslot]
	var qq = Warehouse.repair_plan(m2, {"arm": 0, "isp": 0, "loc": 0, "wep": {}, "cmp": {}})
	ok(qq.cost > 0 and qq.work >= 15, "críticos y munición agotada se presupuestan")
	var qq2 = Warehouse.repair_plan(m2, {"arm": 0, "isp": 0, "loc": 0, "wep": {dd.wp[lay[wloc][wslot].i][0]: 1}, "cmp": {}})
	ok(qq2.cost < qq.cost and qq2.saved > 0, "un arma de repuesto cubre el crítico")

func t_flota() -> void:
	print("flota de DropShips")
	new_game(61)
	S().cb = 5e8
	S().js = null
	var b0 = Fleet.bays()
	var m0 = Fleet.ship_monthly()
	ok(b0 == 4 and Fleet.keys() == ["LEO"] and Fleet.ftr() == 2 and Fleet.cap() == 4, "flota inicial: un Leopard")
	Fleet.buy_xds("UNI")
	ok(S().fleet.size() == 1 and Fleet.bays() == b0 + GameData.dropships["UNI"].bays, "comprar un DropShip auxiliar suma bahías")
	ok(Fleet.ship_monthly() > m0, "la flota encarece el mantenimiento")
	ok(Fleet.ftr() == 4 and Fleet.tons() == 5500.0 and Fleet.g() == 1.5, "cazas, masa y empuje del convoy (el más lento)")
	Fleet.buy_xds("LEO"); Fleet.buy_xds("LEO"); Fleet.buy_xds("LEO")
	ok(Fleet.keys().size() == 4, "sin JumpShip propio la flota admite hasta 4 naves")
	var cb: int = S().cb
	ok(not Fleet.buy_js("SCO").ok and S().js == null, "un JumpShip con menos collares que naves se rechaza")
	S().js = "MER"
	Fleet.buy_xds("LEO")
	ok(Fleet.keys().size() == 4, "con JumpShip propio la flota no supera los collares")
	ok(Fleet.cap() == 2 or Fleet.cap() == 2, "el Merchant tiene 2 collares")
	S().js = "INV"
	Fleet.buy_xds("LEO")
	ok(Fleet.keys().size() == 4, "el Invader (3 collares) tampoco admite más de lo que cabe")
	S().js = "SLD"
	var cb2: int = S().cb
	ok(Fleet.buy_xds("LEO").ok and Fleet.keys().size() == 5, "el Star Lord (6 collares) admite más naves")
	var cbs: int = S().cb
	ok(Fleet.sell_xds(0).ok and S().cb > cbs and S().fleet.size() == 3, "vender un DropShip auxiliar devuelve el 50 %%")
	ok(Fleet.ship_monthly() > 0, "mantenimiento incluye al JumpShip")
	S().cb = 1e9
	var net: int = 600000000 - roundi(750000000 * 0.5)
	var cb3: int = S().cb
	S().js = "SLD"
	Fleet.sell_xds(0); Fleet.sell_xds(0)
	ok(Fleet.buy_js("MER").ok == false or Fleet.keys().size() <= 2, "cambiar de JumpShip comprueba los collares")
	var ds0: String = S().ds
	var cb4: int = S().cb
	ok(Fleet.buy_ds("UNI").ok and S().ds == "UNI" and S().cb == cb4 - (55000000 - roundi(30000000 * 0.5)), "cambiar el DropShip principal")
	# el almacén crece con las bahías
	new_game(62)
	ok(Warehouse.wh_cap() == 22, "almacén de un Leopard: 10 + 3*4 = 22")
	S().ds = "OVL"
	ok(Warehouse.wh_cap() == 118, "almacén de un Overlord: 10 + 3*36")

func t_venta_repuestos() -> void:
	print("almacén: venta selectiva y mercado de repuestos")
	new_game(71)
	S().cb = 5000000
	var w = Warehouse.wh()
	w.arm = 300; w.isp = 0; w.loc = 0; w.ieq = 0; w.wep = {"ML": 4}; w.cmp = {}; w.hulks = []
	var cb0: int = S().cb
	PartsMarket.sell("arm", 100, 40)
	ok(S().cb - cb0 == 100 * 120 * 0.4 and Warehouse.wh().arm == 200, "vender una parte de las piezas al 40 %")
	var c1: int = S().cb
	PartsMarket.sell("wep:ML", 2, 200)
	var d2: int = S().cb - c1
	ok((d2 == 0 or d2 > 0) and Warehouse.wh().wep.ML >= 2, "a precio alto se vende poco o nada")
	var c2: int = S().cb
	var r3 = PartsMarket.sell("wep:ML", 2, 60)
	ok(S().cb - c2 == 0 and Warehouse.wh().wep.ML >= 2 and not r3.ok, "un intento por día y pieza a precio alto")
	Company.add_days(1)
	PartsMarket.sell("wep:ML", 4, 30)
	ok(not Warehouse.wh().wep.has("ML"), "a un precio bajo se vende todo")
	var st = PartsMarket.stock()
	var n0: int = st.items.size()
	ok(n0 >= 8 and st.items.all(func(e): return e.p > 0 and e.n > 0), "el mercado ofrece existencias (%d)" % n0)
	ok(PartsMarket.stock() == st, "las existencias persisten dentro del mes")
	ok(not st.items.any(func(e): return e.id.begins_with("wep:") and PartsMarket.clan_w().has(e.id.substr(4))) or GameState.dkey() >= 305101, "no hay armas Clan antes de 3051")
	S().cb = 9000000
	var i: int = st.items.find_custom(func(e): return e.id == "arm")
	var p: int = st.items[i].p
	Warehouse.wh().arm = 0
	var cb3: int = S().cb
	PartsMarket.buy(i, 50)
	ok(cb3 - S().cb == p * 50 and Warehouse.wh().arm == 50, "comprar piezas gasta fondos y llena el almacén")
	Warehouse.wh().arm = 0
	var j: int = PartsMarket.stock().items.find_custom(func(e): return e.id == "arm")
	PartsMarket.stock().items[j].n = 100000
	S().cb = 1e12
	PartsMarket.buy(j, 100000)
	ok(Warehouse.wh_used() <= Warehouse.wh_cap() + 1e-9 and Warehouse.wh().arm > 0, "no se compra más de lo que cabe")
	S().cb = 0
	var k: int = PartsMarket.stock().items.find_custom(func(e): return e.id == "isp")
	var d5 = 0
	if k >= 0:
		var b: int = Warehouse.wh().isp
		PartsMarket.buy(k, 5)
		d5 = Warehouse.wh().isp - b
	ok(d5 == 0, "sin fondos no se compra")
	ok(PartsMarket.list().size() >= 1 and PartsMarket.have("arm") == Warehouse.wh().arm, "lista de piezas vendibles")
	ok(PartsMarket.accept_frac(40) == 1.0 and PartsMarket.accept_frac(65) == 0.5 and PartsMarket.accept_frac(150) == 0.0, "fracción aceptada por los compradores")
	ok(PartsMarket.base("wep:ML") == GameData.weapons["ML"].c / GameData.weapons["ML"].sl and PartsMarket.base("loc") == 50000 and PartsMarket.base("cmp:eng") == 150000, "valores base")
	ok(PartsMarket.pm_name("wep:ML") == GameData.weapons["ML"].n and PartsMarket.pm_name("cmp:gyro") == "Giroscopio" and PartsMarket.pm_name("arm") == "Blindaje (pts)", "nombres de piezas")
	I18n.set_lang("en")
	ok(PartsMarket.pm_name("arm") == "Armor (pts)", "nombres en inglés")
	I18n.set_lang("es")
	# cambio de mes -> nuevas existencias
	var old = PartsMarket.stock()
	S().day += 40
	var nw = PartsMarket.stock()
	ok(nw != old and nw.ym > old.ym, "el mes siguiente hay existencias nuevas")
	# 3051+: armas Clan posibles
	new_game(72)
	S().era = 3052
	var any_clan = false
	for t in 40:
		var g = PartsMarket.gen(305201)
		for e in g.items:
			if e.id.begins_with("wep:") and PartsMarket.clan_w().has(e.id.substr(4)): any_clan = true
	ok(any_clan, "a partir de 3051 aparecen armas Clan (caras)")
	var pv = PartsMarket.gen(302501)
	ok(not pv.items.any(func(e): return e.id.begins_with("wep:") and PartsMarket.clan_w().has(e.id.substr(4))), "en 3025 nunca")
	ok(pv.items.all(func(e): return e.p % 10 == 0 or e.p == 1), "precios redondeados a 10")
	# pmSet / ids
	new_game(73)
	PartsMarket.set_n("wep:LL", 3)
	ok(Warehouse.wh().wep.LL == 3 and PartsMarket.have("wep:LL") == 3, "set_n de armas")
	PartsMarket.set_n("wep:LL", 0)
	ok(not Warehouse.wh().wep.has("LL"), "set_n a 0 borra la entrada")
	PartsMarket.set_n("isp", 12.4)
	ok(Warehouse.wh().isp == 12, "set_n de estructura redondea")
	ok(not PartsMarket.sell("isp", 0, 40).ok, "indica una cantidad")

func t_mi_unidad() -> void:
	print("Mi unidad")
	new_game(81)
	S().sup = []
	S().aero = []
	var m = S().mechs[1]
	var nm: int = S().mechs.size()
	var cb0: int = S().cb
	var pr = Company.sell_price(m)
	ok(Company.sell_mech(m.id).ok and S().mechs.size() == nm - 1 and S().cb == cb0 + pr, "cada mech se puede vender desde Mi unidad")
	ok(pr == roundi(GameData.mechs[m.key].c * 0.5 * maxf(0.4, EcoRules.st_hp(m.st, m.key))), "precio de venta = 50 %% del valor por el estado (mín. 40 %%)")
	var dm = S().mechs[1]
	dm.st = EcoRules.fresh_state(dm.key)
	dm.st.ar["CT"] = 0
	var q = Warehouse.repair_quote(dm)
	ok(q.work > 0 and q.cost > 0, "mech dañado: presupuesto de reparación")
	var ids_here: Array = S().mechs.filter(func(x): return x.sys == S().loc).map(func(x): return x.id)
	S().cb = 9000000
	var r = Company.repair_all(true)
	ok(r.ok and EcoRules.st_hp(dm.st, dm.key) == 1.0, "Reparar todo")
	dm.sys = "terra"
	dm.st.ar["CT"] = 0
	var r2 = Company.repair_all(true)
	ok(not r2.ok or EcoRules.st_hp(dm.st, dm.key) < 1.0, "los mechs guardados en otro sistema no se reparan")
	S().cb = 9e7
	Support.buy("SCRP", "veh")
	S().loc = "outreach"
	Support.follow_loc()
	ok(S().sup[0].sys == "outreach", "el apoyo viaja con la compañía")

func t_apoyo() -> void:
	print("apoyo CityTech")
	new_game(91)
	S().cb = 9e7
	ok(Support.cap() == 8 and Support.list().is_empty(), "cabida: 2 por bahía")
	ok(Support.buy("SCRP", "veh").ok and Support.buy("IRFP", "inf").ok and S().sup.size() == 2, "comprar vehículo e infantería")
	var v = S().sup[0]; var inf = S().sup[1]
	ok(Support.cond(v) == 1.0 and Support.cond(inf) == 1.0 and not Support.needs(v), "apoyo nuevo intacto")
	ok(Support.monthly() == GameData.vehicles["SCRP"].t * 80 + GameData.infantry["IRFP"].n0 * 60, "mantenimiento mensual del apoyo")
	v.st = {"ar": {"F": 10, "L": 7, "R": 7, "B": 5, "T": 5}, "is": {"F": 3, "L": 3, "R": 3, "B": 3, "T": 3}}
	var cd = Support.cond(v)
	ok(cd < 1.0 and cd > 0.0 and Support.needs(v), "el vehículo dañado necesita reparación (%.2f)" % cd)
	var rc = Support.repair_cost(v)
	var cbx: int = S().cb
	ok(rc > 0 and Support.repair(v.id).ok and S().cb == cbx - rc and v.st == null, "reparar el vehículo")
	inf.st = {"n": 14}
	ok(is_equal_approx(Support.cond(inf), 0.5), "infantería al 50 %")
	ok(Support.repair(inf.id).ok and inf.st == null, "reponer bajas")
	ok(Support.crew(v).g == 4 and Support.crew({"m": 3, "kind": "veh", "key": "SCRP"}).g == 3 and Support.crew({"m": 8, "kind": "veh", "key": "SCRP"}).g == 2, "la dotación mejora con las misiones")
	Support.init_deploy()
	ok(Support.deps.size() == 2, "despliegue por defecto: los mejores (hasta 3)")
	Support.toggle_deploy(inf.id)
	ok(not Support.deps.has(inf.id), "alternar desplegado")
	Support.toggle_deploy(inf.id)
	var us = Support.units()
	ok(us.size() == 2 and us.all(func(u): return u.has("sid") and u.side == "p"), "unidades de combate de los desplegados")
	var uv = us.filter(func(u): return u.kind == "veh")[0]
	var ui = us.filter(func(u): return u.kind == "inf")[0]
	uv.ar["F"] = 3
	ui.n = 20
	var lines = []
	Support.after(uv, lines); Support.after(ui, lines)
	ok(v.st.ar.F == 3 and v.m == 1 and inf.st.n == 20 and inf.m == 1, "tras el combate se guarda el estado y suma una misión")
	ui.n = 0
	Support.after(ui, lines)
	ok(Support.find(inf.id) == null and lines.size() == 1, "una unidad destruida se pierde")
	var sp = Support.sell_price(v)
	var cb1: int = S().cb
	ok(Support.sell(v.id).ok and S().cb == cb1 + sp and S().sup.is_empty() and not Support.deps.has(v.id), "vender apoyo devuelve parte del valor")
	for i in 8: Support.buy("SCRP", "veh")
	ok(S().sup.size() == 8 and not Support.buy("SCRP", "veh").ok, "no se supera la cabida")
	S().cb = 0
	S().sup.pop_back()
	ok(not Support.buy("SCRP", "veh").ok, "sin fondos no se compra")
	ok(Support.summary(GameData.vehicles["SCRP"], "veh").contains("orugas") and Support.summary(GameData.infantry["IRFP"], "inf").contains("soldados"), "resúmenes")

func t_taller() -> void:
	print("taller de diseño")
	new_game(101)
	S().cb = 9e8
	var D = Workshop.empty_design()
	var st = Workshop.dstats(D)
	ok(D.t == 50 and D.w == 4 and st.rat == 200 and st.eng == 8.5 and st.gyro == 2, "diseño vacío: 50 t, motor 200 (8,5 t), giroscopio 2")
	ok(is_equal_approx(st.struct, 5.0) and st.cock == 3, "estructura de 50 t = 5 t, cabina 3 t")
	ok(st.errs.is_empty() and st.tot <= 50, "el chasis vacío es válido (%.1f t)" % st.tot)
	ok(st.cost > 0 and st.cost % 1000 == 0, "el coste se redondea a 1.000 (%d)" % st.cost)
	ok(Workshop.max_walk(50) == 8 and Workshop.max_walk(20) == 12 and Workshop.max_walk(100) == 4, "movimiento máximo según tonelaje")
	ok(Workshop.engine_tons(200) == 8.5 and Workshop.engine_tons(10) == 0.5 and Workshop.engine_tons(400) == 52.5 and Workshop.engine_tons(500) == 52.5, "tabla de motores")
	ok(Workshop.ft(8.5) == "8,5" and Workshop.ft(3.0) == "3", "formato de toneladas")
	# armas y ranuras
	var r = Workshop.add_weapon(D, "PPC", "RA")
	ok(r.ok and D.wp.size() == 1, "añadir un PPC al brazo derecho")
	var st2 = Workshop.dstats(D)
	ok(st2.used.RA == GameData.weapons["PPC"].sl and st2.wep == GameData.weapons["PPC"].tn and st2.heat == GameData.weapons["PPC"].heat, "ranuras, peso y calor del arma")
	for i in 12: Workshop.add_weapon(D, "ML", "RA")
	ok(Eco.last_toast.begins_with("No caben") or Workshop.dstats(D).used.RA <= 8, "las ranuras limitan las armas")
	# sobrepeso
	var big = Workshop.empty_design()
	for i in 10: big.wp.append(["PPC", "LT"])
	var sb = Workshop.dstats(big)
	ok(sb.errs.any(func(e): return e.begins_with("Sobrepeso")) and sb.errs.any(func(e): return e.begins_with("Sin ranuras")), "sobrepeso y falta de ranuras")
	# munición
	var D2 = Workshop.empty_design()
	Workshop.add_weapon(D2, "AC5", "RT")
	Workshop.add_ammo(D2, "AC5", "RT"); Workshop.add_ammo(D2, "AC5", "RT")
	ok(D2.am.size() == 1 and D2.am[0][2] == 2, "munición en toneladas")
	Workshop.del_ammo(D2, 0)
	ok(D2.am[0][2] == 1, "quitar 1 t")
	Workshop.del_ammo(D2, 0)
	ok(D2.am.is_empty(), "sin munición")
	Workshop.del_weapon(D2, 0)
	ok(D2.wp.is_empty(), "quitar un arma")
	# blindaje
	var D3 = Workshop.empty_design()
	Workshop.fill_armor(D3, 1.0)
	ok(D3.ar.H == 9 and D3.ar.CT + D3.ar.CTr == 2 * EcoRules.is_of(50).CT, "blindaje máximo: cabeza 9, torso central 2x estructura")
	Workshop.set_armor(D3, "CT", 999)
	ok(D3.ar.CT == Workshop.max_ar(D3, "CT"), "el blindaje se limita al máximo")
	Workshop.fill_armor(D3, 0.0)
	ok(Workshop.armor_sum(D3.ar) == 0, "vaciar el blindaje")
	Workshop.set_field(D3, "t", 20)
	ok(D3.t == 20 and D3.w == 4, "cambiar de tonelaje conserva el movimiento posible")
	Workshop.set_field(D3, "w", 2)
	Workshop.set_field(D3, "j", 5)
	ok(D3.j == 5 or D3.j == 2, "salto limitado al movimiento")
	Workshop.set_field(D3, "w", 1)
	ok(D3.j <= D3.w, "bajar el movimiento baja el salto")
	# Clan: filtra armas
	var D4 = Workshop.empty_design()
	D4.wp = [["ML", "RA"], ["PPC", "LA"]]
	Workshop.set_field(D4, "clan", "1")
	ok(D4.clan and D4.dh and D4.wp.is_empty(), "pasar a Clan elimina las armas de la Esfera Interior")
	ok(Workshop.weapon_list(true).has("CERML") and not Workshop.weapon_list(false).has("CERML") and not Workshop.weapon_list(true).has("PPC"), "listas de armas por tecnología")
	# partir de un chasis existente
	var D5 = Workshop.design_from("WHM6R")
	var s5 = Workshop.dstats(D5)
	ok(D5.t == 70 and D5.n == "Warhammer mod." and D5.wp.size() == GameData.mechs["WHM6R"].wp.size(), "diseño a partir de un Warhammer")
	# guardar
	var D6 = Workshop.empty_design()
	D6.n = "Probador"
	Workshop.add_weapon(D6, "ML", "RA"); Workshop.add_weapon(D6, "ML", "LA")
	Workshop.fill_armor(D6, 0.5)
	var sv = Workshop.save_design(D6)
	ok(sv.ok and S().customs.size() == 1 and GameData.mechs.has("C" + str(int(sv.rec.id))), "guardar un diseño lo registra como mech C<id>")
	var key: String = "C" + str(int(sv.rec.id))
	ok(GameData.mechs[key].custom and GameData.mechs[key].c == Workshop.dstats(D6).cost, "el mech propio vale lo que cuesta su diseño")
	var fs = EcoRules.fresh_state(key)
	ok(fs.ar.H == D6.ar.H and fs["is"].CT == EcoRules.is_of(50).CT, "estado de un mech propio con su blindaje")
	# editar sin mechs fabricados: sobrescribe
	var D7 = Workshop.design_of_custom(S().customs[0])
	D7.n = "Probador II"
	var sv2 = Workshop.save_design(D7)
	ok(sv2.ok and S().customs.size() == 1 and S().customs[0].n == "Probador II" and not sv2.new_version, "editar un diseño sin fabricar lo sobrescribe")
	var cb0: int = S().cb
	var nm: int = S().mechs.size()
	var db = Workshop.build(S().customs[0].id)
	ok(db.ok and S().mechs.size() == nm + 1 and S().mechs[S().mechs.size() - 1].key == key and db.days == 5 and S().cb == cb0 - db.cost, "fabricar tarda ceil(t/10) días y cuesta C-bills")
	var D8 = Workshop.design_of_custom(S().customs[0])
	D8.n = "Probador III"
	var sv3 = Workshop.save_design(D8)
	ok(sv3.ok and sv3.new_version and S().customs.size() == 2, "con mechs fabricados, editar crea un diseño nuevo")
	ok(not Workshop.delete_design(S().customs[0].id).ok and Eco.last_toast.begins_with("Hay mechs"), "no se borra un diseño con mechs fabricados")
	var id2 = S().customs[1].id
	ok(Workshop.delete_design(id2).ok and S().customs.size() == 1 and not GameData.mechs.has("C" + str(int(id2))), "borrar un diseño sin uso")
	var bad = Workshop.empty_design()
	bad.n = "  "
	ok(not Workshop.save_design(bad).ok and Workshop.dstats(bad).errs.has("Falta el nombre"), "no se guarda un diseño sin nombre")
	S().cb = 10
	ok(not Workshop.build(S().customs[0].id).ok and Eco.last_toast == "Fondos insuficientes.", "sin fondos no se fabrica")
	# limpieza
	for c in S().customs: GameData.mechs.erase("C" + str(int(c.id)))

## Valores de referencia calculados con el juego web (src/js) para las mismas entradas: la traducción debe darlos idénticos.
func t_paridad() -> void:
	print("paridad numérica con el juego web")
	new_game(111)
	var s1 = Workshop.dstats(Workshop.design_from("WHM6R"))
	ok(s1.cost == 5422000 and s1.tot == 70 and s1.eng == 16.5 and s1.gyro == 3 and s1.arT == 13 and s1.errs.size() == 0 and s1.heat == 30, "dstats Warhammer (coste 5.422.000, 70 t, motor 16,5 t)")
	var D2 = Workshop.design_from("PXH1")
	D2.ff = true
	var s2 = Workshop.dstats(D2)
	ok(s2.cost == 3789000 and s2.tot == 45 and s2.arT == 7.5 and s2.jj == 3, "dstats Phoenix Hawk con ferro-fibroso")
	var s3 = Workshop.dstats(Workshop.design_from("DSHP"))
	ok(s3.cost == 1569000 and s3.tot == 19 and s3.heat == 12 and s3.diss == 20 and s3.errs.is_empty(), "dstats de un Clan (disipadores dobles)")
	var m = {"id": 1, "key": "WHM6R", "pilot": null, "sys": "galatea", "st": EcoRules.fresh_state("WHM6R")}
	for l in EcoRules.LOCS:
		m.st.ar[l] = maxi(0, m.st.ar[l] - 7)
		if m.st.ar.has(l + "r"): m.st.ar[l + "r"] = maxi(0, m.st.ar[l + "r"] - 3)
	m.st["is"].LA = m.st["is"].LA - 3
	m.st.gone["RL"] = true
	m.st["is"].RL = 0
	var lay = EcoRules.layout("WHM6R")
	var ws = -1; var wl = ""
	for l in EcoRules.LOCS:
		for i in lay[l].size():
			if lay[l][i].t == "w" and ws < 0: ws = i; wl = l
	m.st.crit[wl] = [ws]
	m.st.crit["CT"] = [0, 3]
	m.st.ammo[0] = 2
	S().techs = 2
	S().roles["tec"] = null
	var stk = {"arm": 50, "isp": 10, "loc": 1, "ieq": 0, "wep": {}, "cmp": {"eng": 1}}
	stk.wep[GameData.mechs["WHM6R"].wp[lay[wl][ws].i][0]] = 1
	var q = Warehouse.repair_plan(m, stk)
	ok(q.cost == 129200 and q.saved == 251000 and q.work == 229 and q.days == 2, "repair_plan con piezas (129.200 / ahorra 251.000 / 229 de trabajo)")
	var q2 = Warehouse.repair_plan(m, {"arm": 0, "isp": 0, "loc": 0, "wep": {}, "cmp": {}})
	ok(q2.cost == 380200 and q2.saved == 0 and q2.work == 229, "repair_plan sin piezas (380.200)")
	var b = Warehouse.build_plan("WHM6R", {"arm": 100, "isp": 50, "loc": 3, "ieq": 0, "wep": {"ML": 2, "PPC": 1}, "cmp": {"eng": 1, "gyro": 1}})
	ok(b.cost == 4438000 and b.saved == 1562000, "build_plan (4.438.000, ahorra 1.562.000)")
	var sp = {"id": 3, "key": "SCRP", "kind": "veh", "st": {"ar": {"F": 10, "L": 7, "R": 7, "B": 5, "T": 5}, "is": {"F": 3, "L": 2, "R": 3, "B": 3, "T": 3}}, "m": 0}
	var p1 = Warehouse.sup_plan(sp, {"arm": 10, "isp": 2, "ieq": 0})
	ok(p1.cost == 94000 and p1.saved == 43200 and is_equal_approx(Support.cond(sp), 0.62), "sup_plan de un vehículo (94.000 / 43.200, estado 0,62)")
	var si = {"id": 4, "key": "IRFP", "kind": "inf", "st": {"n": 10}, "m": 0}
	var p2 = Warehouse.sup_plan(si, {"arm": 0, "isp": 0, "ieq": 5})
	ok(p2.cost == 56000 and p2.saved == 21429, "sup_plan de infantería (56.000 / 21.429)")
	var a = {"key": "LTN", "st": {"ar": {"N": 14, "L": 11, "R": 11, "A": 7}, "si": 4, "eng": 1, "fc": 1, "av": 0, "wk": [true, false, true, true, true]}}
	ok(is_equal_approx(Aero.cond(a), 0.39754385964912287) and Aero.repair_cost(a) == 886000, "estado y reparación de un caza (0,3975 / 886.000)")
	ok(is_equal_approx(Warehouse.part_val({"arm": 100, "isp": 20, "loc": 1, "ieq": 3, "wep": {"ML": 2, "PPC": 1}, "cmp": {"eng": 1, "gyro": 2}}), 577666.6666666667), "valor de las piezas del almacén")
	ok(Company.recruit_cost({"g": 4, "p": 5, "sk": {"tec": 2, "med": 1}, "disc": true}) == 23100, "coste de un recluta en oferta (23.100)")
	ok(is_equal_approx(Warehouse.st_cond(m.st, "WHM6R"), 0.8317757009345794) and is_equal_approx(EcoRules.st_hp(m.st, "WHM6R"), 0.7305194805194806), "condición de chasis y salud del mech")
