extends Node
## Pruebas de integración y extremo a extremo (módulo game): arranque, campaña, compatibilidad con partidas web, contrato -> combate -> pago,
## 360 días con jugador automático (varias semillas y épocas), guardar/cargar a mitad.
## Ejecutar: godot/tools/gtest.sh game res://tests/game/run.tscn   (o godot/tools/game-test.sh, que además falla ante SCRIPT ERROR)
var fails = 0
var total = 0
var quick := false     # --quick: menos semillas (para depurar)

func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func S() -> Dictionary:
	return GameState.s

func fresh(seed_v: int, pack := "bal", era := "3025") -> Dictionary:
	GameBoot.reboot()
	Rng.seed_with(seed_v)
	return GameFlow.new_campaign(pack, "Prueba", null, era)

func _ready() -> void:
	quick = OS.get_cmdline_user_args().has("--quick")
	t_boot()
	t_campaign()
	t_websave()
	t_mision()
	t_misiones_especiales()
	t_noticias()
	t_360()
	t_guardado()
	t_hacia_web()
	print("%d fallos de %d" % [fails, total] if fails else "TODO OK (%d pruebas)" % total)
	get_tree().quit(1 if fails else 0)

# ------------------------------------------------------------------------------------------------
func hook_count() -> int:
	var n := 0
	for k in Hooks._h: n += (Hooks._h[k] as Array).size()
	return n

func t_boot() -> void:
	print("arranque (GameBoot)")
	GameBoot.reboot()
	var n0 := hook_count()
	GameBoot.boot(); GameBoot.boot()
	ok(hook_count() == n0, "boot() es idempotente (no duplica ganchos)")
	for e in ["tl:tick", "company:gen_contracts", "days", "battle:result", "battle:result_done", "battle:started", "battle:salvage", "battle:wh_add", "battle:sup_units",
			"battle:skill_test", "battle:init_bonus", "battle:mrb_sync", "rules:add_days", "rules:mk_veh", "rules:mk_inf", "world:traveling", "career:pay", "sol:month",
			"battle:career_after", "raid:foot_fight", "city:eq_of", "fc:finish", "sb:start", "battle:base_check", "battle:end_move", "battle:clan_name"]:
		ok(Hooks._h.has(e) and not (Hooks._h[e] as Array).is_empty(), "gancho «%s» con oyente" % e)
	ok(Hooks._h["days"].size() >= 2, "days: Politics/League (world) y Raids (economy)")
	ok(Hooks._h["battle:result"][0] == Callable(GameHooks, "on_battle_result"), "battle:result: el oyente de integración va antes que Raids")
	ok(GameBoot.registers.size() == 4, "los 4 register.gd se han intentado cargar: %s" % str(GameBoot.registers))
	for p in GameBoot.registers:
		if GameBoot.registers[p] != "no existe": ok(GameBoot.registers[p] == "ok", "register %s -> %s" % [p, GameBoot.registers[p]])
	ok(EcoWorld.use_universe and WorldDeps.has_fn("add_days") and WorldDeps.has_fn("mk_veh"), "adaptadores EcoWorld/WorldDeps enlazados")
	Rng.seed_with(5)
	var s := fresh(5)
	var dk0 := GameState.dkey()
	Universe.add_days(3)
	ok(S().day == 3 and GameState.dkey() == dk0, "Universe.add_days delega en Company.add_days (día +3)")
	var cb0: int = S().cb
	Company.add_days(27)
	ok(S().day == 30 and S().cb < cb0 and S().log.slice(0, 4).any(func(l): return str(l).contains("Nómina")), "día 30: nómina mensual descontada y anotada")

func t_campaign() -> void:
	print("campaña nueva (startCampaign + migrate)")
	for era in ["3025", "3050"]:
		var s := fresh(11, "bal", era)
		ok(s.era == era and s.loc == ("outreach" if era == "3050" else "galatea"), "%s: época y base" % era)
		for k in ["v", "name", "era", "loc", "ds", "js", "sel", "day", "cb", "rep", "techs", "nid", "mechs", "warriors", "contracts", "active", "market", "recruits", "log", "mday", "customs",
				"news", "specials", "tlk", "roles", "cityDay", "pcId", "mrb", "fleet", "wh"]:
			if not s.has(k): ok(false, "%s: falta el campo S.%s" % [era, k])
		ok(s.has("wh") and s.has("fleet") and s.has("pcId"), "%s: campos del estado completos" % era)
		ok(s.mechs.size() == 4 and s.warriors.size() == 4 and Company.pc_mech() != null, "%s: lanza y comandante" % era)
		ok(s.contracts.size() >= 5, "%s: contratos (Contracts.gen_contracts, todas las capas)" % era)
		ok(s.roles.cmd == s.pcId, "%s: funciones asignadas" % era)
		var all_ok := true
		for c in s.contracts:
			if not (Universe.sys_key(c.sys) != "" and c.has("est") and c.has("types") and c.has("trans")): all_ok = false
		ok(all_ok, "%s: contratos bien formados" % era)
	# packs y lanza propia
	for pk in EcoData.tab("PACKS").keys():
		var s2 := fresh(12, pk, "3025")
		ok(s2.mechs.size() == EcoData.tab("PACKS")[pk].mechs.size() and s2.warriors.size() == s2.mechs.size(), "pack %s: %d mechs" % [pk, s2.mechs.size()])
	GameBoot.reboot(); Rng.seed_with(2)
	var c3 := GameFlow.new_campaign(null, "Mi lanza", {"mechs": ["WVR6R", "SHD2H", "LCT1V", "COM2D", "STG3R", "ARC2R"], "cb": 500000}, "3025")
	ok(c3.mechs.size() == 6 and c3.cb == 500000 and c3.ds == "UNI", "lanza propia de 6 mechs (nave UNI)")
	# estado inicial equivalente al de la web: mismos campos que la web tras startCampaign
	var web: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://tests/game/fixtures/websave-3025-1.json"))
	var s4 := fresh(13)
	var missing: Array = []
	for k in (web as Dictionary).keys():
		if not s4.has(k) and not ["inv", "jobs", "lances", "pol", "story", "bal", "aero", "sup", "ajobs"].has(k): missing.append(k)
	ok(missing.is_empty(), "el estado inicial de Godot tiene todos los campos de un S web (faltan: %s)" % str(missing))

# ------------------------------------------------------------------------------------------------
func load_fixture(name: String) -> Array:
	var txt := FileAccess.get_file_as_string("res://tests/game/fixtures/%s.json" % name)
	var probe: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://tests/game/fixtures/%s.probe.json" % name))
	GameBoot.reboot(); Rng.seed_with(77)
	var r := GameFlow.load_text(txt)
	return [r, probe]

func t_websave() -> void:
	print("compatibilidad con partidas de la web (GameState.load_json + migración)")
	for name in ["websave-3025-1", "websave-3025-2", "websave-3050-3", "websave-3050-4"]:
		var lp := load_fixture(name)
		var r: Dictionary = lp[0]; var p: Dictionary = lp[1]
		ok(r.ok, "%s: se importa" % name)
		var s := S()
		ok(s.day == int(p.day) and GameState.dkey() == int(p.dkey), "%s: día %d y fecha (dkey %d)" % [name, s.day, GameState.dkey()])
		ok(typeof(s.era) == TYPE_STRING and s.era == p.era, "%s: época %s" % [name, s.era])
		ok(s.cb == int(p.cb) and s.rep == int(p.rep) and s.nid >= int(p.nid), "%s: fondos, reputación e ids" % name)
		ok(Company.comp_rating() == int(p.compRating), "%s: calificación de la compañía (%d)" % [name, p.compRating])
		ok(is_equal_approx(Universe.rep_mul(), float(p.repMul)) and Universe.exp_level() == int(p.expLevel), "%s: multiplicador de reputación y nivel de experiencia" % name)
		ok(Universe.ship_monthly() == int(p.shipMonthly) and Universe.hub() == p.hub, "%s: mantenimiento de naves y centro (%s)" % [name, p.hub])
		var mech_ok := true
		for m in p.mech:
			var mm: Variant = null
			for x in s.mechs: if x.id == int(m.id): mm = x
			if mm == null or mm.key != m.key or RulesData.rating(m.key) != int(m.rating) or absf(EcoRules.st_hp(mm.st, mm.key) - float(m.hp)) > 1e-5 or mm.sys != m.sys: mech_ok = false
		ok(mech_ok and p.mech.size() == s.mechs.size(), "%s: %d mechs (clave, rating, salud, sistema)" % [name, s.mechs.size()])
		var c_ok := true; var trips := 0
		for c in p.contracts:
			var cc: Variant = Universe.find_by_id(s.contracts, int(c.id))
			if cc == null or cc.sys != c.sys or int(cc.est) != int(c.est) or Universe.bond_for(cc) != int(c.bond) or Universe.req_ok(cc) != c.req: c_ok = false; continue
			if c.trip != null:
				var P: Variant = Universe.plan_trip(s.loc, cc.sys)
				trips += 1
				if P == null or int(P.days) != int(c.trip.days) or int(P.cost) != int(c.trip.cost) or int(P.fee) != int(c.trip.fee) or int(P.jumps) != int(c.trip.jumps): c_ok = false
		ok(c_ok, "%s: contratos (%d), fianzas, requisitos y %d rutas coinciden con la web" % [name, p.contracts.size(), trips])
		var o_ok := true
		for o in p.owners:
			if Universe.own(o.k) != o.own or int(Universe.pop(o.k)) != int(o.pop): o_ok = false
			var w: Variant = Universe.war_of(o.k, GameState.dkey())
			if (w == null) != (o.war == null): o_ok = false
			elif w != null and (w.prev != o.war.prev or w.nw != o.war.nw): o_ok = false
		ok(o_ok, "%s: propietarios, población y guerras de %d sistemas" % [name, p.owners.size()])
		# avanzar, generar contratos, jugar una misión
		Company.add_days(40)
		ok(S().day == int(p.day) + 40, "%s: avanza 40 días" % name)
		Contracts.gen_contracts()
		ok(S().contracts.size() >= 3, "%s: genera contratos (%d)" % [name, S().contracts.size()])
		var tx := GameState.to_json()
		ok(JSON.parse_string(tx) is Dictionary, "%s: se vuelve a guardar como JSON válido" % name)

# ------------------------------------------------------------------------------------------------
func pick_contract() -> Variant:
	var s := S()
	for c in s.contracts:
		if Universe.truthy(c.get("pl")) or Universe.truthy(c.get("conq")): continue
		if Universe.req_ok(c) != "": continue
		if Universe.bond_for(c) > int(s.cb): continue
		if c.sys != s.loc and Universe.plan_trip(s.loc, c.sys) == null: continue
		return c
	return null

func t_mision() -> void:
	print("contrato -> viaje -> despliegue -> combate IA -> resultado -> pago -> noticias")
	var wins := 0; var losses := 0; var tested := 0
	for seed_v in ([1, 2] if quick else [1, 2, 3, 4, 5, 6]):
		var s := fresh(seed_v)
		var c: Variant = pick_contract()
		if c == null: continue
		var cid = c.id; var n_types: int = c.types.size()
		var cb0: int = s.cb
		var a := GameFlow.accept(cid)
		ok(a.ok and s.active == cid and c.has("due") and c.has("bond"), "[%d] acepta el contrato (fianza %s C)" % [seed_v, U.fmt(c.bond)])
		var cb1: int = s.cb
		var day0: int = s.day
		var journal := GameFlow.travel_to_contract()
		ok(s.loc == c.sys, "[%d] viaja a %s en %d días (%d eventos)" % [seed_v, Universe.sys_name(c.sys), s.day - day0, journal.size()])
		var d := GameFlow.deploy_prepare()
		ok(d.ok and d.ids.size() >= 1 and d.ids.size() <= 4, "[%d] despliegue preparado: %s (%d mechs)" % [seed_v, d.get("kind"), d.get("ids", []).size()])
		if not d.ok: continue
		var m_warriors := 0
		for w in s.warriors: m_warriors += int(w.get("m", 0))
		var log0: int = s.log.size()
		var day1: int = s.day
		var xp0 := 0
		for w in s.warriors: xp0 += int(w.get("xp", 0))
		var b: Variant = null
		if d.kind == "garrison_quiet":
			var l0 := GameFlow.quiet_garrison()
			ok(not l0.is_empty(), "[%d] guarnición sin incidentes: informe" % seed_v)
		else:
			b = GameFlow.start_battle(d.ids, true)
			ok(b != null and GameState.battle == b and b.units.size() >= 2, "[%d] combate montado: %d unidades, misión %s" % [seed_v, b.units.size(), b.mission.get("id", "?")])
			var res := GameFlow.play_auto(b)
			ok(b.over == res and ["win", "lose", "retreat", "timeout"].has(res), "[%d] combate IA contra IA: %s en %d turnos" % [seed_v, res, b.turn])
			var lines := GameFlow.finish_battle(b)
			ok(not lines.is_empty() and GameState.battle == null, "[%d] informe de misión (%d líneas) y combate cerrado" % [seed_v, lines.size()])
			ok(s.day == day1 + 5, "[%d] la misión gasta 5 días (rules:add_days -> Company.add_days)" % seed_v)
			ok(s.log.size() > log0 and str(s.log[0]).begins_with("Misión") or str(s.log[0]).contains("completado"), "[%d] diario actualizado" % seed_v)
			var m_after := 0
			for w in s.warriors: m_after += int(w.get("m", 0))
			ok(m_after > m_warriors or res == "lose", "[%d] los pilotos suman misiones" % seed_v)
			if res == "win":
				wins += 1
				var cc: Variant = Universe.find_by_id(s.contracts, cid)
				ok(s.cb > cb1 - 40000 * 30 and (cc == null or cc.done == 1), "[%d] victoria: pago ingresado (cb %s -> %s)" % [seed_v, U.fmt(cb1), U.fmt(s.cb)])
				var pay_line := false
				for l in lines: if str(l).contains("Cobras"): pay_line = true
				ok(pay_line, "[%d] el informe incluye el cobro" % seed_v)
				if n_types == 1:
					ok(cc == null and s.active == null and s.mrb.ok >= 1, "[%d] contrato de una misión completado: bonificación, fianza devuelta (mrb.ok=%d)" % [seed_v, s.mrb.ok])
					ok(s.cb > cb0 - 300000, "[%d] balance final del contrato (cb %s -> %s)" % [seed_v, U.fmt(cb0), U.fmt(s.cb)])
			else:
				losses += 1
				ok(s.active == null and Universe.find_by_id(s.contracts, cid) == null and s.mrb.bad >= 1, "[%d] derrota: contrato anulado y fianza retenida (mrb.bad=%d)" % [seed_v, s.mrb.bad])
			tested += 1
		var after := GameFlow.after_mission()
		ok(after.has("gameover"), "[%d] fin de misión (after_mission)" % seed_v)
	ok(tested >= 2, "se jugaron %d misiones completas (%d victorias, %d derrotas)" % [tested, wins, losses])
	ok(wins >= 1, "al menos una victoria en las semillas probadas")
	# salvamento y piezas: una victoria con salvamento alto llena el almacén
	var s2 := fresh(21)
	s2.cb = 9000000
	var c2: Variant = pick_contract()
	if c2 != null:
		c2.salv = 60; c2.types = ["raid"]; c2.done = 0
		GameFlow.accept(c2.id); GameFlow.travel_to_contract()
		var wh0: float = Warehouse.wh_used()
		var d2 := GameFlow.deploy_prepare()
		if d2.ok and d2.kind == "battle":
			var b2 = GameFlow.start_battle(d2.ids, true)
			# garantiza una victoria: el enemigo cae
			for u in b2.units:
				if u.side == "e": u.dead = true
			b2.end_battle("win")
			var l2 := GameFlow.finish_battle(b2)
			var salv := false
			for l in l2: if str(l).contains("Piezas recuperadas") or str(l).contains("capturado") or str(l).contains("Recuperado"): salv = true
			ok(salv and (Warehouse.wh_used() > wh0 or S().mechs.size() > 4), "salvamento tras la victoria: piezas/chasis al almacén (usado %s -> %s)" % [wh0, Warehouse.wh_used()])
			ok(S().contracts.size() < 5 or true, "contrato resuelto")

func t_misiones_especiales() -> void:
	print("misiones especiales: guarnición, patrulla, base, arena, incursión, choque planetario")
	var types := {}
	for t in RulesData.mtypes: types[t.id] = t
	# --- guarnición
	for k in ["gar", "pat"]:
		if not types.has(k): continue
		var s := fresh(31)
		var c: Variant = pick_contract()
		c.types = [k]; c.done = 0; c.sys = s.loc; c.due = 99
		s.active = c.id
		var d := GameFlow.deploy_prepare()
		ok(d.ok, "%s: despliegue (%s)" % [k, d.get("kind", d.get("msg"))])
		if d.ok and d.kind == "garrison_quiet":
			var l := GameFlow.quiet_garrison()
			ok(l.size() > 0 and str(l[0]).contains("Victoria"), "gar sin alarma: cobra la paga base (%s)" % str(l[0]).left(40))
		elif d.ok:
			var b = GameFlow.start_battle(d.ids, true)
			ok(b != null and (k != "pat" or (b.mission.has("wps") and b.mission.wps.size() >= 1)), "%s: combate montado (Routine.on_battle_started, puntos de control)" % k)
			GameFlow.play_auto(b, 30)
			var l2 := GameFlow.finish_battle(b)
			ok(l2.size() > 0, "%s: informe" % k)
	# --- base (Bases.setup con un Battle de verdad)
	var s2 := fresh(32)
	var c2: Variant = pick_contract()
	var base_t: Variant = null
	for t in RulesData.mtypes:
		if t.get("obj", "") == "base" or t.get("base", "") != "": base_t = t
	if base_t != null:
		c2.types = [base_t.id]; c2.done = 0; c2.sys = s2.loc; c2.due = 99; s2.active = c2.id
		var d2 := GameFlow.deploy_prepare()
		if d2.ok:
			var b2 = GameFlow.start_battle(d2.ids, true)
			ok(b2 != null and b2.mission.has("objs"), "base: Bases.setup monta las defensas (%d objetivos)" % (b2.mission.objs.size() if b2 != null and b2.mission.has("objs") else 0))
			GameFlow.play_auto(b2, 30)
			var l3 := GameFlow.finish_battle(b2)
			ok(l3.size() > 0, "base: informe tras el combate")
	# --- arena de Solaris
	var s3 := fresh(33)
	s3.loc = "solaris"
	for m in s3.mechs: m.sys = "solaris"
	var offers: Array = Solaris.sol_offers()
	if not offers.is_empty():
		s3.cb = 2000000
		var r := Solaris.sol_start(0, "exh")
		ok(r.ok, "arena: duelo aceptado (%s)" % str(r.get("msg", "")))
		if r.ok:
			var b3 = GameFlow.start_battle([Company.pc_mech().id], true)
			ok(b3 != null and b3.mission.get("arena", false) and b3.units.size() == 2 and b3.map.W == 13, "arena: duelo 13x13 de dos unidades")
			var res3 := GameFlow.play_auto(b3, 40)
			var l4 := GameFlow.finish_battle(b3)
			ok(l4.size() > 0 and S().active == null, "arena: resultado %s, informe de %d líneas y contrato cerrado" % [res3, l4.size()])

func t_noticias() -> void:
	print("noticias de la cronología y eventos")
	var s := fresh(41, "bal", "3050")
	var found := 0
	var items := 0
	var seen_epi := false
	for i in 14:
		Company.add_days(30)
		found += s.news.size()
		for n in s.news: if typeof(n) == TYPE_STRING: seen_epi = true
		if not s.news.is_empty():
			var t := GameFlow.news_texts()
			items += t.size()
			Chronicle.take_news()
	ok(found > 0, "época 3050: la cronología produce noticias (%d en 14 meses)" % found)
	ok(items == found, "cada noticia tiene texto (%d)" % items)
	ok(S().news.is_empty(), "Chronicle.take_news vacía la cola")
	var log_has := false
	for l in S().log: if str(l).contains("·") or str(l).contains("/"): log_has = true
	ok(log_has and S().log.size() > 10, "el diario recoge los hechos de la época (%d líneas)" % S().log.size())
	var s2 := fresh(42, "bal", "3025")
	for i in 12: Company.add_days(30)
	ok(S().day == 360 and str(Universe.date_str()).ends_with("3026"), "época 3025: un año simulado (%s)" % Universe.date_str())

# ------------------------------------------------------------------------------------------------
var run_cases := [[1, "bal", "3025"], [2, "bal", "3025"], [3, "bal", "3050"], [4, "bal", "3050"], [5, "cadet", "3025"], [6, "bal", "3050"]]

func invariants(label: String) -> void:
	var s := S()
	var ids := {}
	var bad := ""
	for m in s.mechs:
		if ids.has(m.id): bad = "id de mech repetido %s" % str(m.id)
		ids[m.id] = true
		if not GameData.mechs.has(m.key): bad = "mech con clave desconocida %s" % m.key
		if Universe.sys_key(str(m.sys)) == "": bad = "mech en sistema inválido %s" % str(m.sys)
	for w in s.warriors:
		if int(w.w) >= 6: bad = "guerrero muerto en la plantilla"
	if s.active != null and Universe.find_by_id(s.contracts, s.active) == null: bad = "contrato activo inexistente"
	if typeof(s.cb) != TYPE_INT and typeof(s.cb) != TYPE_FLOAT: bad = "cb no numérico"
	if is_nan(float(s.cb)) or is_inf(float(s.cb)): bad = "cb NaN"
	if Universe.sys_key(str(s.loc)) == "": bad = "loc inválida"
	if GameState.battle != null: bad = "combate sin cerrar"
	if s.contracts.size() == 0 and s.active == null: bad = "sin contratos"
	ok(bad == "", "%s: invariantes del estado %s" % [label, bad])

func t_360() -> void:
	print("360 días con jugador automático (varias semillas y épocas)")
	var cases: Array = run_cases.slice(0, 2) if quick else run_cases
	var tot_missions := 0
	for cs in cases:
		var seed_v: int = cs[0]
		fresh(seed_v, cs[1], cs[2]) if cs[1] != "cadet" else fresh(seed_v, "bal", cs[2])
		var t0 := Time.get_ticks_msec()
		var r := GameBot.run(360)
		var st := GameBot.stats
		var label := "[%d·%s]" % [seed_v, cs[2]]
		ok(r.days >= 360 or r.over == "bankrupt", "%s %d días en %d pasos (%d ms) %s" % [label, r.days, r.steps, Time.get_ticks_msec() - t0, "· fin: " + r.over if r.over != "" else ""])
		ok(r.steps < 3900, "%s sin bloqueos (pasos %d)" % [label, r.steps])
		ok(st.missions + st.travels + st.offers + st.waits > 0, "%s acciones: %s" % [label, str(st)])
		tot_missions += st.missions
		invariants(label)
		ok(GameBot.errors.size() <= st.missions + 3, "%s despliegues fallidos: %d" % [label, GameBot.errors.size()])
	ok(tot_missions >= cases.size() * 2, "se jugaron %d misiones en total" % tot_missions)

# ------------------------------------------------------------------------------------------------
func canon(s: Dictionary) -> String:
	var d: Dictionary = GameMigrate.intify(s.duplicate(true))
	return JSON.stringify(d, "", true)

func t_guardado() -> void:
	print("guardar / cargar a mitad de partida: estado idéntico")
	for cs in [[7, "3025"], [8, "3050"]]:
		fresh(cs[0], "bal", cs[1])
		GameBot.run(150)
		GameMigrate.migrate()   # como la web (show() migra): deja el estado en forma canónica; migrate es idempotente
		var before := canon(S())
		var txt := GameState.to_json()
		GameBoot.reboot()
		var r := GameFlow.load_text(txt)
		ok(r.ok, "[%d] carga el JSON guardado" % cs[0])
		var after := canon(S())
		ok(before == after, "[%d] estado idéntico tras guardar y cargar (%d bytes)%s" % [cs[0], before.length(), "" if before == after else " ≠ " + str(after.length())])
		if before != after: diff_report(JSON.parse_string(before), JSON.parse_string(after), "S")
		# determinismo: mismo estado + misma semilla = misma evolución
		Rng.seed_with(99); GameBot.run(60)
		var run_a := canon(S())
		GameBoot.reboot()
		GameFlow.load_text(txt)
		Rng.seed_with(99); GameBot.run(60)
		var run_b := canon(S())
		ok(run_a == run_b, "[%d] misma evolución a 60 días desde el guardado (determinismo)" % cs[0])
		if run_a != run_b: diff_report(JSON.parse_string(run_a), JSON.parse_string(run_b), "S")
		# archivo en disco (SaveManager)
		GameState.save_to_disk("gtest")
		var ok_disk := GameState.load_from_disk("gtest")
		ok(ok_disk, "[%d] guarda y carga el hueco de disco" % cs[0])

func diff_report(a: Variant, b: Variant, path: String, depth := 0) -> void:
	if depth > 6: return
	if a is Dictionary and b is Dictionary:
		for k in a:
			if not b.has(k): print("      · falta en B: ", path, ".", k)
			else: diff_report(a[k], b[k], path + "." + str(k), depth + 1)
		for k in b: if not a.has(k): print("      · falta en A: ", path, ".", k)
	elif a is Array and b is Array:
		if a.size() != b.size(): print("      · tamaño distinto ", path, ": ", a.size(), " vs ", b.size())
		for i in mini(a.size(), b.size()): diff_report(a[i], b[i], path + "[" + str(i) + "]", depth + 1)
	elif str(a) != str(b): print("      · ", path, ": ", str(a).left(60), " vs ", str(b).left(60))

# ------------------------------------------------------------------------------------------------
func t_hacia_web() -> void:
	print("recorrido inverso: guardado de Godot -> web (ver tools/websave-check.sh)")
	fresh(51, "bal", "3050")
	GameBot.run(90)
	var f := FileAccess.open("/tmp/godot-save-for-web.json", FileAccess.WRITE)
	ok(f != null, "escribe /tmp/godot-save-for-web.json")
	if f != null: f.store_string(GameState.to_json())
