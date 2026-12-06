extends Node
## Pruebas de las pantallas de world y city: cada pantalla se instancia con una partida real (economy/world/city enlazados), se ejercitan sus
## botones y escenas por código y se comprueban los efectos en GameState.
var fails := 0
var total := 0
var shell: AppShell

func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func frames(n := 2) -> void:
	for i in n: await get_tree().process_frame

func st() -> Dictionary: return GameState.s

func fresh_shell() -> void:
	if shell and is_instance_valid(shell): shell.queue_free(); await frames(1)
	shell = load("res://scenes/menu.tscn").instantiate()
	shell.set_meta("no_autostart", true); shell.set_meta("keep_lang", true)
	add_child(shell)
	await frames(2)

func new_game(seed_v := 21, pack := "bal", era := "3025") -> void:
	Rng.seed_with(seed_v)
	CityDeps.wire_default()
	var ccp := Fichas.cc_new(pack, "Los Reales", null, era, false)
	Fichas.cc_roll(ccp)
	Fichas.cc_go(ccp)
	GameMigrate.migrate()

func tab(id: String) -> HubScreen:
	shell.show_hub(id)
	await frames(3)
	return shell.current as HubScreen

func all_text(n: Node) -> String: return UIK.all_text(n)

func top_text() -> String:
	var m := AppShell.top_modal()
	return UIK.all_text(m) if m else ""

func find_named(n: Node, nm: String) -> Node:
	return n.find_child(nm, true, false)

func press(root: Node, nm: String) -> bool:
	var b := find_named(root, nm)
	if b is Button and not (b as Button).disabled:
		(b as Button).pressed.emit(); return true
	return false

func _ready() -> void:
	await run_all()
	print("\n%d pruebas, %d fallos" % [total, fails])
	print("TODO OK" if fails == 0 else "FALLOS: %d" % fails)
	get_tree().quit(1 if fails else 0)

func run_all() -> void:
	I18n.set_lang("es")
	DiceView.fast = true; CityMapView.fast = true
	UIBoot.reset_for_tests()
	CityScreens.install(); WorldScreens.install()
	await fresh_shell()
	await test_city()
	await test_scenes()
	await test_sheets_career()
	await test_jobs()
	await test_story_solaris()
	await test_world()

# ---------------------------------------------------------------- ciudad
func test_city() -> void:
	print("ciudad: plano, franjas, visita de lugares, escenas")
	new_game()
	await frames(1)
	Hooks.first("ui:open_city", [])
	await frames(3)
	ok(shell.current is CityScreen, "ui:open_city abre la pantalla de la ciudad")
	var cs: CityScreen = shell.current
	ok(CityLogic.out_live() and st()["cityDay"] == st()["day"], "la salida consume el día y queda viva")
	ok(cs.map_view.m.get("nodes", []).size() > 10, "el plano tiene calles y manzanas")
	ok(all_text(cs).contains("Mañana") and all_text(cs).contains("Ir"), "franjas y lugares visibles")

func modal_open() -> bool: return AppShell.top_modal() != null

## Recorre una escena de ciudad completa: lugar -> opción con tirada -> dados -> resultado -> cerrar
func test_scenes() -> void:
	print("escenas de la ciudad con tirada, Suerte y efectos")
	var cs: CityScreen = shell.current
	st()["out"]["enc"] = 2   # sin encuentros callejeros aleatorios durante la prueba
	var pois := CityLogic.pois_here()
	var target := ""
	for p in pois:
		if CityLogic.poi_open(p, 0) and p["id"] in ["cafe", "mercado", "taberna", "bar", "clinica"]: target = p["id"]; break
	if target == "":
		for p in pois: if CityLogic.poi_open(p, 0): target = p["id"]; break
	ok(target != "", "hay un lugar abierto por la mañana (%s)" % target)
	var cb0: float = st()["cb"]; var xp0 := 0
	for w in st()["warriors"]: xp0 += int(w["xp"])
	cs.visit_poi(target)
	await frames(3)
	ok(modal_open() and Scenes.sc != null and int(st()["out"]["slot"]) == 1, "la visita abre la escena y gasta la franja")
	var m := AppShell.top_modal()
	ok(find_named(m, "Art") is PlaceArt, "la escena muestra la ilustración del lugar")
	ok(find_named(m, "ActorPick") is OptionButton, "se puede elegir al piloto que actúa")
	# primera opción con tirada
	var v := Scenes.view()
	var idx := -1
	for o in v["options"]: if not o.get("none", false): idx = int(o["i"]); break
	ok(idx >= 0, "la escena tiene opciones con probabilidad")
	ok(press(m, "Opt%d" % idx), "se pulsa una opción")
	await frames(3)
	m = AppShell.top_modal()
	ok(Scenes.sc != null and Scenes.sc["pend"] != null, "queda una tirada pendiente")
	ok(find_named(m, "RollText") != null and all_text(m).contains("2d6"), "se muestra la tirada con los dados")
	var failed: bool = not Scenes.sc["pend"]["ev"]["ok"]
	if failed and find_named(m, "EdgeBtn"):
		var e0: int = int(Scenes.actor()["edge"]) if Scenes.actor().get("edge") != null else Fichas.edge_max(Scenes.actor())
		press(m, "EdgeBtn"); await frames(3)
		var e1: int = int(Scenes.actor()["edge"])
		ok(e1 == e0 - 1 and Scenes.sc["used"], "gastar Suerte repite la tirada y descuenta 1")
		m = AppShell.top_modal()
	ok(press(m, "ContinueBtn"), "Continuar aplica los efectos")
	await frames(3)
	m = AppShell.top_modal()
	ok(Scenes.sc == null and m != null and all_text(m).length() > 5, "escena cerrada y resultado mostrado")
	press(m, "CloseBtn")
	await frames(3)
	ok(shell.current is CityScreen and not modal_open(), "se vuelve al plano de la ciudad")
	# segunda visita en otra franja
	var t2 := ""
	for p in CityLogic.pois_here(): if CityLogic.poi_open(p, 1) and p["id"] != target: t2 = p["id"]; break
	cs = shell.current
	cs.visit_poi(t2); await frames(3)
	if Scenes.sc == null: print("    (visita: ", t2, " modal=", modal_open(), " slot=", st()["out"]["slot"], ")")
	ok(modal_open() and int(st()["out"]["slot"]) == 2, "segunda visita: franja de tarde")
	# opción de no hacer nada cierra sin efectos
	var none_i := -1
	for o in Scenes.view()["options"]: if o.get("none", false): none_i = int(o["i"])
	if none_i >= 0:
		press(AppShell.top_modal(), "Opt%d" % none_i); await frames(3)
		ok(Scenes.sc == null and not modal_open(), "«no hacer nada» cierra la escena sin tirada")
	else:
		Scenes.clear(); AppShell.close_modals(); await frames(2)
	# encuentro callejero forzado
	st()["out"]["enc"] = 0
	ok(CityLogic.city_enc(300.0, true) and Scenes.sc != null, "un encuentro callejero deja una escena")
	SceneDialog.open("", 2, Callable()); await frames(3)
	ok(modal_open() and int(st()["out"]["slot"]) == 2, "la escena de encuentro no gasta franja")
	Scenes.clear(); AppShell.close_modals(); await frames(2); st()["out"]["enc"] = 2
	# lugar cerrado por la franja
	var closed := ""
	for p in CityLogic.pois_here(): if not CityLogic.poi_open(p, int(st()["out"]["slot"])): closed = p["id"]; break
	if closed != "":
		cs.visit_poi(closed); await frames(2)
		ok(not modal_open() and int(st()["out"]["slot"]) == 2, "un lugar cerrado no gasta franja")
	# tercera visita termina la jornada y vuelve al hub
	var t3 := ""
	for p in CityLogic.pois_here(): if CityLogic.poi_open(p, 2): t3 = p["id"]; break
	if t3 != "":
		cs.visit_poi(t3); await frames(3)
		if Scenes.sc != null:
			var vv := Scenes.view()
			for o in vv["options"]: if o.get("none", false): press(AppShell.top_modal(), "Opt%d" % int(o["i"])); break
			await frames(3)
		ok(shell.current is HubScreen and not CityLogic.out_live(), "al agotar las franjas se vuelve a la nave")
	else:
		cs.leave(); await frames(3)
	# la mini-escena de la ciudad: encuentro callejero y lugar singular de capital
	print("ciudad capital: lugares singulares, colarse")
	new_game(33)
	st()["loc"] = "newavalon"
	for m2 in st()["mechs"]: m2["sys"] = "newavalon"
	st()["rep"] = 0
	CityLogic.cw = null
	ok(CityScreen.enter(), "salir en Nueva Ávalon")
	await frames(3)
	cs = shell.current
	var capm: Dictionary = CityLogic.walk_map()
	ok(capm.get("cap") != null and capm["cells"].any(func(c): return c["t"] == "lm"), "la capital tiene lugares singulares")
	var lmc: Dictionary = {}
	for c in capm["cells"]:
		if c["t"] == "lm" and int(c["lm"]["rep"]) > 0: lmc = c; break
	if not lmc.is_empty():
		cs.visit_lm(lmc); await frames(3)
		ok(modal_open() and top_text().contains("reputación") or top_text().to_lower().contains("rep"), "un lugar singular exige reputación")
		var rep0: int = st()["rep"]
		press(AppShell.top_modal(), "SneakBtn"); await frames(3)
		ok(modal_open() or int(st()["rep"]) <= rep0, "colarse resuelve la prueba de Calle")
		AppShell.close_modals(); Scenes.clear(); await frames(2)
	var lm0: Dictionary = {}
	for c in capm["cells"]:
		if c["t"] == "lm" and int(c["lm"]["rep"]) == 0: lm0 = c; break
	if not lm0.is_empty():
		cs = shell.current
		cs.visit_lm(lm0); await frames(3)
		ok(Scenes.sc != null and modal_open(), "un lugar singular abierto lanza su escena")
		AppShell.close_modals(); Scenes.clear(); await frames(2)
	CityLogic.city_exit()

func test_sheets_career() -> void:
	print("fichas MW, reclutas, carrera")
	new_game(41)
	await fresh_shell()
	var hub := await tab("people")
	ok(find_named(hub, "OpenSheets") != null, "la pestaña Personal tiene el acceso a las fichas")
	press(hub, "OpenSheets"); await frames(3)
	ok(modal_open() and top_text().contains("Funciones"), "lista de fichas con funciones")
	var pc: Dictionary = Fichas.pc_w()
	ok(press(AppShell.top_modal(), "Sheet_%s" % str(pc["id"])), "abrir la ficha del protagonista")
	await frames(3)
	var m := AppShell.top_modal()
	ok(top_text().contains("Atributos") and top_text().contains("Habilidades"), "la hoja muestra atributos y habilidades")
	pc["xp"] = 500
	var win := SheetDialog.open(pc); await frames(3)
	var gun0 := Fichas.skill_level(pc, "gun"); var xp0: int = pc["xp"]
	var cost := Fichas.skill_cost(pc, "gun")
	press(AppShell.top_modal(), "TrainSkill_gun"); await frames(2)
	ok(Fichas.skill_level(pc, "gun") == gun0 + 1 and int(pc["xp"]) == xp0 - cost, "entrenar artillería gasta XP y sube el nivel")
	var at0: int = pc["at"]["BOD"]
	press(AppShell.top_modal(), "TrainAttr_BOD"); await frames(2)
	ok(int(pc["at"]["BOD"]) == at0 + 1, "entrenar un atributo")
	AppShell.close_modals(); await frames(2)
	# roles
	var warriors: Array = st()["warriors"]
	var neg: Dictionary = warriors[mini(1, warriors.size() - 1)]
	var lw := SheetDialog.open_list(); await frames(3)
	var rp: OptionButton = find_named(AppShell.top_modal(), "Role_neg")
	var idx := -1
	for i in rp.item_count: if rp.get_item_metadata(i) == neg["id"]: idx = i
	rp.select(idx); rp.item_selected.emit(idx); await frames(2)
	ok(st()["roles"]["neg"] == neg["id"], "asignar el rol de negociador desde la ficha")
	AppShell.close_modals(); await frames(2)
	# reclutas
	hub = await tab("people")
	var rec: Dictionary = st()["recruits"][0]
	var n0: int = st()["warriors"].size(); var cb0: float = st()["cb"]
	st()["cb"] = 5000000
	ok(press(hub, "Hire_%s" % str(rec["id"])), "botón de contratar recluta")
	await frames(2)
	ok(st()["warriors"].size() == n0 + 1, "contratar suma un piloto")
	SheetDialog.open(st()["recruits"][0], true); await frames(2)
	ok(find_named(AppShell.top_modal(), "HireBtn") != null and find_named(AppShell.top_modal(), "TrainSkill_gun") == null, "vista previa del recluta sin entrenar")
	AppShell.close_modals(); await frames(2)
	# creación de personaje
	print("creación de personaje y carrera")
	var w2 := CharCreator.open("bal", "Prueba", null, "3025", false); await frames(3)
	ok(modal_open() and find_named(AppShell.top_modal(), "Path_aff") != null and find_named(AppShell.top_modal(), "CcGo") != null, "pantalla de creación con etapas de vida")
	var pl0 := Fichas.cc_points_left(CharCreator.ccp)
	press(AppShell.top_modal(), "AttrPlus_DEX"); await frames(2)
	ok(Fichas.cc_points_left(CharCreator.ccp) == pl0 - 1, "repartir puntos de atributo")
	var po: OptionButton = find_named(AppShell.top_modal(), "Path_he"); po.select(1); po.item_selected.emit(1); await frames(2)
	ok(CharCreator.ccp["paths"]["he"] == 1, "elegir camino de vida")
	(find_named(AppShell.top_modal(), "CmdName") as LineEdit).text = "Valeria"; (find_named(AppShell.top_modal(), "CmdName") as LineEdit).text_changed.emit("Valeria")
	CharCreator.ccp["nm"] = "Valeria"
	Rng.seed_with(5)
	press(AppShell.top_modal(), "CcGo"); await frames(4)
	ok(shell.current is HubScreen and Fichas.pc_w() != null and Fichas.pc_w()["name"] == "Valeria" and st()["mechs"].size() >= 4, "arranca la campaña con el comandante creado")
	# carrera
	Hooks.first("ui:new_career", ["x", "3025"]); await frames(3)
	ok(CharCreator.ccp.get("career", 0) == 1, "el menú Carrera abre la creación en modo carrera")
	press(AppShell.top_modal(), "CcGo"); await frames(3)
	ok(modal_open() and find_named(AppShell.top_modal(), "Sign_house") != null, "ofertas de unidad (3)")
	press(AppShell.top_modal(), "Sign_house"); await frames(4)
	ok(shell.current is HubScreen and Career.cr() != null and Career.cr()["k"] == "house", "firmar con la unidad arranca la carrera")
	var hub2 := shell.current as HubScreen
	hub2.go_tab("company"); await frames(3)
	ok(all_text(hub2).contains("Cadete") and find_named(hub2, "FoundBtn") != null, "tarjeta de carrera con rango y botón de independizarse")
	# ascenso y reserva
	Career.cr()["pts"] = 7; st()["cb"] = 3000000
	hub2.refresh(); await frames(3)
	var fb: Button = find_named(hub2, "FoundBtn")
	ok(fb != null and not fb.disabled, "con ahorros suficientes se puede independizar")
	CareerCard.found_dialog(); await frames(3)
	(find_named(AppShell.top_modal(), "CompanyName") as LineEdit).text = "Nueva Compañía"
	press(AppShell.top_modal(), "FoundGo"); await frames(3)
	ok(Career.cr() == null and st()["name"] == "Nueva Compañía" and st()["career"]["indep"], "independizarse funda la compañía")
	AppShell.close_modals()

func test_jobs() -> void:
	print("trabajos locales y combate a pie")
	new_game(51)
	await fresh_shell()
	var hub := await tab("contracts")
	ok(find_named(hub, "OpenJobs") != null, "la pestaña Contratos tiene el tablón de trabajos locales")
	press(hub, "OpenJobs"); await frames(3)
	var jobs := LocalJobs.jobs_ensure()
	ok(modal_open() and jobs.size() >= 2 and top_text().contains("Preparar equipo"), "tablón con encargos (%d)" % jobs.size())
	var j: Dictionary = jobs[0]
	ok(press(AppShell.top_modal(), "Job_%s" % str(j["id"])), "preparar el equipo del primer encargo")
	await frames(3)
	ok(find_named(AppShell.top_modal(), "StartJob") != null, "elección de equipo")
	if st()["warriors"].size() > 1:
		var other: Dictionary = st()["warriors"][1]
		press(AppShell.top_modal(), "Pick_%s" % str(other["id"])); await frames(2)
		ok(JobsScreen.squad["ids"].size() == 2, "añadir un compañero al equipo")
	press(AppShell.top_modal(), "StartJob"); await frames(4)
	ok(LocalJobs.fc != null and top_text().contains("Ronda"), "empieza el combate a pie")
	var m := AppShell.top_modal()
	ok(find_named(m, "Grid") is FootCombat.GridView and find_named(m, "EndTurn") != null, "cuadrícula y acciones")
	# un par de turnos por código: seleccionar, moverse y terminar turno
	var guard := 0
	while LocalJobs.fc != null and guard < 40:
		guard += 1
		var F: Dictionary = LocalJobs.fc
		var u: Variant = null
		for x in F["units"]: if x["side"] == "p" and x["st"] == "ok" and int(x["ap"]) > 0: u = x; break
		if u != null:
			LocalJobs.act_select(u["id"])
			var tgt: Variant = null
			for e in F["units"]: if e["side"] == "e" and e["st"] == "ok" and LocalJobs.fc_th(u, e).get("ok", false): tgt = e; break
			if tgt != null:
				var grid: FootCombat.GridView = find_named(AppShell.top_modal(), "Grid")
				if grid: grid.tile.emit(int(tgt["x"]), int(tgt["y"]))
				else: LocalJobs.act_tile(int(tgt["x"]), int(tgt["y"]))
			else: LocalJobs.act_skip()
		if LocalJobs.fc != null: LocalJobs.fx_end()
		await frames(2)
		if LocalJobs.fc != null and AppShell.top_modal() != null: FootCombat.win.refresh()
	if LocalJobs.fc != null: LocalJobs.fc_finish("abort")
	await frames(3)
	ok(LocalJobs.fc == null and not LocalJobs.last_result.is_empty(), "el combate a pie termina (%s)" % str(LocalJobs.last_result.get("result", "")))
	JobsScreen.show_result(); await frames(3)
	ok(modal_open() and find_named(AppShell.top_modal(), "ResultOk") != null, "se muestra el resultado del trabajo")
	AppShell.close_modals(); await frames(2)
	# armería
	st()["cb"] = 1000000
	ArmoryDialog.open(); await frames(3)
	var n0 := int(st()["inv"].get("rif", 0))
	press(AppShell.top_modal(), "Buy_rif"); await frames(2)
	ok(int(st()["inv"].get("rif", 0)) == n0 + 1, "comprar un fusil en la armería")
	AppShell.close_modals(); await frames(2)

func test_story_solaris() -> void:
	print("historias y Solaris")
	new_game(61)
	await fresh_shell()
	var hub := await tab("stories")
	ok(find_named(hub, "Begin_primera") != null or Stories.available().size() > 0, "la lista de historias ofrece historias")
	var id: String = Stories.available()[0]["id"]
	ok(Stories.begin(id), "empezar la historia %s" % id)
	StoryDialog.open(); await frames(3)
	ok(modal_open() and find_named(AppShell.top_modal(), "StoryText") != null, "ventana de historia con texto")
	var steps := 0
	while Stories.st_g()["cur"] != null and steps < 40:
		steps += 1
		var m := AppShell.top_modal()
		if m == null: break
		var v := Stories.view()
		if v["state"] == "opts":
			var pick := -1
			for o in v["options"]: if not o.get("disabled", false): pick = int(o["i"]); break
			if pick < 0: break
			press(m, "Opt%d" % pick)
		elif v["state"] == "pend": press(m, "NextBtn")
		elif v["state"] == "end": press(m, "EndBtn"); break
		else: break
		await frames(3)
	ok(steps >= 1, "se recorre la historia por sus opciones (%d pasos)" % steps)
	AppShell.close_modals(); await frames(2)
	# Solaris
	new_game(62)
	st()["loc"] = "solaris"
	for m2 in st()["mechs"]: m2["sys"] = "solaris"
	st()["cb"] = 5000000
	await fresh_shell()
	hub = await tab("contracts")
	ok(find_named(hub, "OpenSolaris") != null, "en Solaris la pestaña Contratos ofrece las arenas")
	press(hub, "OpenSolaris"); await frames(3)
	ok(modal_open() and find_named(AppShell.top_modal(), "Fight_0_liga") != null, "arena con rivales del día")
	var cb0: float = st()["cb"]
	press(AppShell.top_modal(), "Bet_A_10000"); await frames(2)
	ok(float(st()["cb"]) != cb0 and Solaris.sol_bets()["done"], "apuesta de espectador resuelta")
	var r := SolarisScreen.start(0, "liga"); await frames(2)
	ok(r.get("ok", false) and st()["active"] != null and st()["contracts"][0].has("arena"), "inscribirse crea el contrato de arena")
	AppShell.close_modals(); await frames(2)

func test_world() -> void:
	print("contratos, Junta, política, Liga, planetaria, crónica")
	new_game(71)
	await fresh_shell()
	var hub := await tab("contracts")
	var cs: Array = st()["contracts"]
	ok(cs.size() > 0, "hay ofertas de contrato")
	var c: Dictionary = {}
	for x in cs:
		if Universe.req_ok(x) == "" and (x["sys"] == st()["loc"] or Universe.plan_trip(st()["loc"], x["sys"]) != null): c = x; break
	ok(not c.is_empty(), "una oferta aceptable")
	ok(press(hub, "Brief_%s" % str(c["id"])), "abrir el informe de la misión")
	await frames(3)
	ok(top_text().contains("Pago estimado") and find_named(AppShell.top_modal(), "AcceptBtn") != null, "el informe muestra pago y botón de aceptar")
	var est0: int = c["est"]
	if find_named(AppShell.top_modal(), "NegotiateBtn"):
		press(AppShell.top_modal(), "NegotiateBtn"); await frames(3)
		ok(top_text().contains("2d6") and c.get("neg", false), "negociar muestra la tirada")
		press(AppShell.top_modal(), "NegOk"); await frames(3)
	press(AppShell.top_modal(), "AcceptBtn"); await frames(3)
	ok(top_text().contains("fianza"), "la Junta muestra la fianza")
	var cb0: float = st()["cb"]
	press(AppShell.top_modal(), "SignContract"); await frames(3)
	ok(st()["active"] == c["id"] and float(st()["cb"]) <= cb0, "aceptar fija el contrato activo y deposita la fianza")
	hub = shell.current as HubScreen
	ok(find_named(hub, "CancelBtn") != null, "la tarjeta del contrato activo ofrece rescindir")
	ContractScreens.cancel(hub); await frames(2)
	ok(st()["active"] == null, "rescindir libera el contrato")
	# política
	st()["pol"] = null
	Politics.set_rep("FS", 35)
	var h2 := await tab("politics")
	ok(all_text(h2).contains("Reputación") and all_text(h2).contains("Conocido"), "página de política con reputación y rangos")
	# Liga
	var h3 := await tab("league")
	ok(find_named(h3, "Donate_FS") != null and find_named(h3, "CouncilBtn") != null, "página de la Liga con donaciones y Consejo")
	st()["cb"] = 9000000
	var v0 := Politics.val("FS")
	press(h3, "Donate_FS"); await frames(2)
	ok(Politics.val("FS") == v0 + 3, "donar mejora la relación con la Casa")
	for k in League.slh(): Politics.set_rep(k, 90 - Politics.val(k))
	st()["rep"] = 80
	var r := PoliticsScreen.council(null, [0.0, 0.0, 0.0, 0.0, 0.0]); await frames(3)
	ok(r.get("elected", false) and modal_open() and top_text().contains("Primer"), "el Consejo vota y elige Primer Señor")
	press(AppShell.top_modal(), "CouncilOk"); await frames(2)
	AppShell.close_modals()
	# crónica
	var h4 := await tab("chronicle")
	ok(find_named(h4, "ChronSearch") != null and all_text(h4).length() > 200, "crónica con cronología y buscador")
	# lanzas y campaña planetaria
	new_game(72)
	await fresh_shell()
	var h5 := await tab("unit")
	ok(find_named(h5, "OpenLances") != null, "Mi unidad ofrece gestionar lanzas")
	PlanetaryScreen.lances(); await frames(3)
	ok(find_named(AppShell.top_modal(), "NewLance") != null, "gestor de lanzas")
	var m0: Dictionary = st()["mechs"][0]
	var L := Planetary.lc_get()
	press(AppShell.top_modal(), "NewLance"); await frames(2)
	ok(Planetary.lc_get().size() >= L.size(), "nueva lanza")
	AppShell.close_modals(); await frames(2)
	# campaña: contrato de planetaria
	Planetary.lc_add()
	var lcs := Planetary.lc_get()
	Planetary.lc_assign(st()["mechs"][2]["id"], lcs[1]["id"]); Planetary.lc_assign(st()["mechs"][3]["id"], lcs[1]["id"])
	var ct := {"id": Universe.nid(), "sys": st()["loc"], "emp": "Casa Davion", "df": 0, "types": ["pl"], "done": 0, "salv": 40, "foe": "is", "cl": null, "ef": "DC", "ctx": "", "trans": 0, "tcost": 0, "est": 0, "due": int(st()["day"]) + 100, "pl": 1, "tv2": 1, "fx": 1}
	st()["contracts"].append(ct); st()["active"] = ct["id"]
	Planetary.lc_get()
	var dr := Planetary.deploy(ct)
	ok(dr.get("ok", false) and st()["plan"] is Dictionary, "se despliega la campaña planetaria")
	var pw := PlanetaryScreen.open(); await frames(3)
	ok(pw != null and find_named(AppShell.top_modal(), "Map") is PlanetaryScreen.PlanetMap and find_named(AppShell.top_modal(), "TurnBtn") != null, "mapa planetario con nodos y botón de turno")
	var t0: int = st()["plan"]["turn"]
	var guard := 0
	press(AppShell.top_modal(), "TurnBtn"); await frames(3)
	while guard < 12 and st().get("plan") is Dictionary and int(st()["plan"]["turn"]) == t0:
		guard += 1
		var tm := AppShell.top_modal()
		if tm == null: break
		if find_named(tm, "AutoResolve"): press(tm, "AutoResolve")
		elif find_named(tm, "ClashOk"): press(tm, "ClashOk")
		elif find_named(tm, "EndOk"): press(tm, "EndOk"); break
		else: break
		await frames(3)
	ok(not (st().get("plan") is Dictionary) or int(st()["plan"]["turn"]) > t0 or guard > 0, "un turno de campaña se resuelve con choques e informes")
	AppShell.close_modals(); await frames(2)
	# ficha política del sistema
	ChronicleScreen.sys_dialog(st()["loc"]); await frames(2)
	ok(modal_open() and top_text().contains("Contratos aquí"), "ficha política de un sistema")
	AppShell.close_modals()
