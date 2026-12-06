class_name GameFlow
extends RefCounted
## Flujo de campaña de punta a punta (lógica sin interfaz): nueva partida -> contrato -> viaje -> despliegue -> combate -> informe/pago -> noticias.
## Equivale a los ACT.* de la web que atan los módulos (22-eventos.js, 26-mapa-estelar.js, 15/16, envoltorios de startBattle de 40/43/46/47/48).
## La interfaz (hub, HUD de combate) llama a estas mismas funciones; las pruebas y el bot de pruebas las usan en modo headless.

# ---------------------------------------------------------------- nueva partida / carga
## startCampaign: pack = clave de PACKS o null con custom {mechs:[claves], cb}. era "3025" | "3050". Devuelve GameState.s.
static func new_campaign(pack: Variant, cname := "", custom: Variant = null, era := "3025", cmdr: Variant = null) -> Dictionary:
	GameBoot.boot()
	Company.start_campaign(pack, cname, custom, era, cmdr)
	GameMigrate.migrate()
	Hooks.emit("save", [])
	return GameState.s

## Carrera: firma con una unidad (Career.cc_*); delegado en city. Devuelve {ok,...}.
static func new_career(era := "3025", cname := "Cadete") -> Dictionary:
	GameBoot.boot()
	var ccp: Dictionary = Fichas.cc_new("career", cname, null, era, true)
	return ccp

static func load_text(text: String) -> Dictionary:
	return GameMigrate.load_text(text)

static func save_text() -> String:
	return GameState.to_json()

## Guarda y vuelve a cargar a través de JSON (como el guardado de disco). Devuelve el estado recargado.
static func roundtrip() -> Dictionary:
	var txt := save_text()
	var r := load_text(txt)
	return GameState.s if r.ok else {}

# ---------------------------------------------------------------- contratos
static func active_contract() -> Variant:
	var S: Dictionary = GameState.s
	return Universe.find_by_id(S.get("contracts", []), S.get("active"))

## acceptc: fianza, plazo y contrato activo. {ok,msg}
static func accept(id: Variant) -> Dictionary:
	return Universe.accept_contract(id)

## cancelc: rescinde el contrato activo (la carrera pierde 3 puntos, 46-misiones-rutina.js)
static func cancel() -> Dictionary:
	var k: Variant = Career.cr()
	if k != null: k["pts"] = maxi(0, int(k.get("pts", 0)) - 3)
	return Universe.cancel_contract()

## Nuevas ofertas (newc)
static func new_offers() -> void:
	Universe.new_offers()

## Viaja al sistema del contrato activo con toda la compañía. Devuelve el diario del viaje ([] si no hace falta o no hay ruta).
static func travel_to_contract() -> Array:
	var c: Variant = active_contract()
	var S: Dictionary = GameState.s
	if c == null or c["sys"] == S["loc"]: return []
	var ids: Array = []
	for m in S["mechs"]: ids.append(m["id"])
	return Universe.do_travel(c["sys"], ids)

# ---------------------------------------------------------------- despliegue
## ACT.deploy: comprobaciones previas y selección por defecto. Devuelve {ok, msg, ids, kind} con kind:
##  "battle" (montar con start_battle), "garrison_quiet" (sin alarma: quiet_garrison), "planetary" (campaña planetaria abierta)
static func deploy_prepare() -> Dictionary:
	var S: Dictionary = GameState.s
	var c: Variant = active_contract()
	if c == null: return {"ok": false, "msg": "Sin contrato activo."}
	var why := Universe.deploy_check()
	if why != "": return {"ok": false, "msg": why}
	var ready: Array = S["mechs"].filter(func(m): return Universe.truthy(m.get("pilot")) and m.get("sys") == S["loc"])
	if ready.is_empty(): return {"ok": false, "msg": "Necesitas mechs con piloto en este sistema."}
	var pm: Variant = Company.pc_mech()
	if pm == null or not ready.any(func(m): return is_same(m, pm)):
		return {"ok": false, "msg": "Tu mech de comandante debe estar en este sistema y listo para combatir."}
	var o: Array = [pm]
	for m in ready:
		if not is_same(m, pm): o.append(m)
	var ids: Array = []
	for m in o.slice(0, 4): ids.append(m["id"])
	Battle.zell_enabled = true
	Support.init_deploy()
	# campaña planetaria (48-planetaria.js)
	if Universe.truthy(c.get("pl")):
		if not Planetary.lc_ready(): return {"ok": false, "msg": "Necesitas dos lanzas de al menos dos mechs (Compañía > Gestionar lanzas)."}
		var r: Dictionary = Planetary.deploy(c)
		return {"ok": r.get("ok", true), "msg": r.get("msg", ""), "ids": ids, "kind": "planetary"}
	# guarnición (46-misiones-rutina.js)
	var g: Dictionary = Routine.garrison(c)
	if g.get("gar", false) and not g.get("alarm", false):
		return {"ok": true, "msg": g.get("text", ""), "ids": ids, "kind": "garrison_quiet"}
	return {"ok": true, "msg": g.get("text", ""), "ids": ids, "kind": "battle", "alarm": g.get("alarm", false)}

## startBattle(ids, quick) con todos los envoltorios de la web: arena de Solaris, lanza de carrera, bases, patrulla/guarnición.
static func start_battle(ids: Array, quick := false) -> Variant:
	GameBoot.boot()
	var c: Variant = active_contract()
	if c != null and Universe.truthy(c.get("arena")): return start_arena(c, quick, ids)
	GameHooks.lance_plan = {}
	if c != null:
		var plan: Dictionary = Career.lance_plan(ids, c)
		if not plan.is_empty():
			ids = plan["list"]
			GameHooks.lance_plan = plan
	var b: Variant = Battle.start(ids, quick)
	return b

## startArena (43-solaris.js): duelo 13x13.
static func start_arena(c: Dictionary, quick: bool, ids: Array) -> Variant:
	var S: Dictionary = GameState.s
	var spec: Dictionary = Solaris.arena_battle_spec(c, ids)
	var mech: Dictionary = spec["mech"]; var pil: Dictionary = spec["pilot"]; var opp: Dictionary = spec["opp"]
	var map: Dictionary = RulesMaps.gen_map(13, 13, "tem")
	var units: Array = []
	units.append(BattleCore.mk_unit(1, "p", mech, pil, mech["key"], mech["st"]))
	units.append(BattleCore.mk_unit(2, "e", null, {"name": opp["name"], "g": opp["g"], "p": opp["p"], "w": 0}, opp["key"], RulesData.fresh_state(opp["key"])))
	var pp := HexRules.from_off(6, int(map["H"]) - 1); var ee := HexRules.from_off(6, 0)
	units[0].q = pp.q; units[0].r = pp.r; units[0].f = 0
	units[1].q = ee.q; units[1].r = ee.r; units[1].f = 3
	for h in [pp, ee]: map["t"][HexRules.hk(h.q, h.r)] = "c"
	var b := Battle.create(map, units, spec["mission"], quick)
	b.uid = 2
	b.clan_foe = false; b.zell = false; b.dezgra = false
	b.blog("%s: %s (%s) %s %s (%s)." % [I18n.tx("Arena de Solaris", "Solaris arena", "Solaris-Arena"), pil["name"], RulesData.mechs[mech["key"]]["n"], I18n.tx("contra", "versus", "gegen"), opp["name"], RulesData.mechs[opp["key"]]["n"]])
	b.new_turn()
	GameState.battle = b
	Hooks.emit("battle:started", [b])
	return b

## Guarnición sin incidentes (garquiet): el combate "vacío" ya ganado; devuelve las líneas del informe.
static func quiet_garrison() -> Array:
	var c: Variant = active_contract()
	if c == null: return []
	var q: Dictionary = Routine.quiet_result(c)
	var b := Battle.create(q["map"], [], q["mission"], true)
	b.over = "win"; b.phase = "over"
	GameState.battle = b
	return finish_battle(b)

## Campaña planetaria: monta el choque táctico que devuelve Planetary.clash_next()/play(). Devuelve el Battle.
static func start_planetary_clash(clash: Dictionary = {}, quick := false) -> Variant:
	var p: Dictionary = Planetary.play(clash)
	GameHooks.plan_auto = p.get("auto_mech_ids", [])
	GameHooks.lance_plan = {}
	return Battle.start(p["mech_ids"], quick)

# ---------------------------------------------------------------- combate -> resultado
## Juega un combate completo con la IA en todas las unidades del jugador (modo simulación). Devuelve el resultado ('win'|'lose'|'retreat'|'timeout').
static func play_auto(b, max_turns := 60) -> String:
	b.all_ai()
	var n := 0
	while b.over == "" and n < max_turns:
		b.auto_turn()
		n += 1
	if b.over == "":
		for u in b.units:
			if u.side == "p" and BattleCore.is_alive(u): u.retired = true
		b.end_battle("timeout")
	return b.over

## showResult: aplica pagos, bajas, salvamento, política, equilibrio, carrera y noticias; cierra el combate. Devuelve las líneas del informe (BBCode).
static func report_battle(b) -> Array:
	## apply_result + informe de los casos que consume un gancho (arena de Solaris, choque planetario, incursión). No cierra el combate.
	var res: String = b.over if b.over != "" else "retreat"
	GameHooks.last_lines = []
	var lines: Array = b.apply_result(res)
	if lines.is_empty() and ["arena", "plc"].has(GameHooks.last_kind): lines = GameHooks.last_lines
	elif lines.is_empty() and GameHooks.last_kind == "raid": lines = Raids.last_end.get("lines", [])
	b.reported = true
	if not GameHooks.lance_plan.is_empty():
		Career.lance_cleanup(); GameHooks.lance_plan = {}
	return lines

static func finish_battle(b) -> Array:
	var lines := report_battle(b)
	b.close()
	return lines

## ACT.home: tras el informe. Historias (stAfter) y fin de campaña. Devuelve {gameover, story_node}.
static func after_mission() -> Dictionary:
	var S: Dictionary = GameState.s
	var out := {"gameover": false, "story_node": ""}
	var cheapest := 99999999.0
	if GameData.mechs.has("LCT1V"): cheapest = float(GameData.mechs["LCT1V"]["c"])
	if S["mechs"].is_empty() and float(S["cb"]) < cheapest: out["gameover"] = true
	var id: String = Stories.st_after()
	if id != "":
		Stories.st_go(id)
		out["story_node"] = id
	return out

## Misión completa automática: despliega, combate IA contra IA, informe. Devuelve {ok, msg, res, lines, kind}.
static func run_mission(ids: Variant = null) -> Dictionary:
	var d := deploy_prepare()
	if not d.ok: return d
	match d.kind:
		"garrison_quiet":
			var l := quiet_garrison()
			return {"ok": true, "res": "win", "lines": l, "kind": "garrison_quiet", "msg": ""}
		"planetary":
			return {"ok": true, "res": "", "lines": [], "kind": "planetary", "msg": d.msg}
	var b = start_battle(ids if ids != null else d.ids, true)
	if b == null: return {"ok": false, "msg": "No se pudo montar el combate."}
	var res := play_auto(b)
	var lines := finish_battle(b)
	var a := after_mission()
	return {"ok": true, "res": res, "lines": lines, "kind": "battle", "msg": "", "after": a}

# ---------------------------------------------------------------- noticias
## Noticias pendientes (S.news: índices de la cronología o "epi"); las consume la interfaz (Chronicle.take_news). Devuelve los textos.
static func news_texts() -> Array:
	var S: Dictionary = GameState.s
	var out: Array = []
	for n in S.get("news", []):
		if n is String or typeof(n) == TYPE_STRING: out.append(str(n))
		else:
			var e: Variant = Chronicle.news_entry(int(n))
			if e is Dictionary: out.append(str(e.get("t", "")))
	return out
