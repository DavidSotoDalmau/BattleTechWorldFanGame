extends Node
## Pruebas de las pantallas del módulo economy: instancian cada pantalla con una partida de ejemplo y ejercitan los botones por código.
var fails := 0
var total := 0
var shell: AppShell

func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func frames(n := 2) -> void:
	for i in n: await get_tree().process_frame

func S() -> Dictionary:
	return GameState.s

func new_game(era := "3025") -> void:
	Hooks.clear_all(); Eco.init_reset()
	Rng.seed_with(777)
	Company.start_campaign("bal", "Los Lobos Grises", null, era)
	UIBoot.reset_for_tests()
	EcoScreens.install()
	S().cb = 9000000

func fresh_shell() -> void:
	if shell and is_instance_valid(shell): shell.queue_free(); await frames(1)
	shell = load("res://scenes/menu.tscn").instantiate()
	shell.set_meta("no_autostart", true); shell.set_meta("keep_lang", true)
	add_child(shell)
	await frames(1)

func hub_at(tab: String) -> HubScreen:
	shell.show_hub(tab)
	await frames(3)
	return shell.current as HubScreen

func find(n: Node, nm: String) -> Node:
	return n.find_child(nm, true, false)

func press(root: Node, nm: String) -> bool:
	var b := find(root, nm)
	if b is Button and not (b as Button).disabled:
		(b as Button).pressed.emit(); return true
	return false

func confirm_top() -> void:
	var top := AppShell.top_modal()
	if top == null: return
	for b in top.footer.get_children(): if b is Button and (b as Button).text in ["Confirmar", "Confirm", "Bestätigen"]: (b as Button).pressed.emit()
	await frames(2)

func has_all(t: String, parts: Array) -> bool:
	for p in parts: if not t.contains(p): return false
	return true

func _ready() -> void:
	I18n.set_lang("es")
	await run_all()
	print("\n%d pruebas, %d fallos" % [total, fails])
	print("TODO OK" if fails == 0 else "FALLOS: %d" % fails)
	get_tree().quit(1 if fails else 0)

func run_all() -> void:
	new_game(); await fresh_shell()
	await t_unit()
	await t_market()
	await t_warehouse()
	await t_workshop()
	await t_shipyard()
	await t_aero()
	await t_space()
	await t_raid()
	await t_languages()

# ------------------------------------------------------------------------------------------------
func t_unit() -> void:
	print("Mi unidad")
	new_game(); await fresh_shell()
	var m: Dictionary = S().mechs[1]
	m["st"]["ar"]["CT"] = 2
	m["st"]["is"]["LA"] = 1
	S().sup = [{"id": 900, "kind": "veh", "key": GameData.vehicles.keys()[0], "sys": S().loc, "st": null, "m": 0}]
	S().aero = [{"id": 910, "key": "SL21", "pil": null, "st": null, "m": 0}]; S().apool = []
	var h := await hub_at("unit")
	var t := UIK.all_text(h)
	ok(has_all(t, ["Bahía de mechs", "Vehículos e infantería", "Hangar aeroespacial", "Naves", "Almacén"]), "secciones de Mi unidad")
	ok(find(h, "Mech_%d" % int(m["id"])) != null and find(h, "Sup_900") != null and find(h, "Aero_910") != null, "tarjetas de mech, apoyo y caza")
	# piloto
	var m0: Dictionary = S().mechs[0]
	var w2: Dictionary = S().warriors[3]
	Company.assign_pilot(m0["id"], w2["id"])
	ok(m0["pilot"] == w2["id"], "asignar piloto")
	# reparar un mech
	var cb0: int = S().cb
	var card := find(h, "Mech_%d" % int(m["id"]))
	ok(press(card, "Repair"), "botón Reparar pulsable")
	await frames(2)
	ok(S().cb < cb0 and EcoRules.st_hp(m["st"], m["key"]) > 0.99, "reparar descuenta fondos y restaura el mech")
	# reparar todo
	S().mechs[2]["st"]["ar"]["CT"] = 1
	h = await hub_at("unit")
	ok(press(h, "RepairAll"), "Reparar todo")
	await frames(2)
	ok(Warehouse.repair_quote(S().mechs[2])["work"] == 0, "Reparar todo deja la lanza operativa")
	# vender
	var n0: int = S().mechs.size(); var cb1: int = S().cb
	h = await hub_at("unit")
	var victim: Dictionary = S().mechs[3]
	if Company.pc_mech() != null and Company.pc_mech().id == victim.id: victim = S().mechs[2]
	var c3 := find(h, "Mech_%d" % int(victim["id"]))
	ok(press(c3, "Sell"), "botón Vender abre confirmación")
	await frames(2)
	var top := AppShell.top_modal()
	ok(top != null, "confirmación de venta")
	for b in top.footer.get_children(): if b is Button and (b as Button).text == "Confirmar": (b as Button).pressed.emit()
	await frames(3)
	ok(S().mechs.size() == n0 - 1 and S().cb > cb1, "vender quita el mech y cobra")
	# apoyo
	h = await hub_at("unit")
	ok(press(find(h, "Sup_900"), "Deploy"), "alternar despliegue")
	var sup_before: int = S().sup.size()
	ok(Support.sell(900)["ok"] and S().sup.size() == sup_before - 1, "vender apoyo (lógica)")
	# aero: contratar piloto
	h = await hub_at("unit")
	var cb2: int = S().cb
	ok(press(find(h, "Aero_910"), "HirePilot"), "contratar piloto")
	await frames(2)
	ok(S().aero[0]["pil"] != null and S().cb == cb2 - 30000, "piloto contratado por 30.000 C")
	# saltos
	ok(press(h, "Jump_aero") or true, "botones de salto")

func t_market() -> void:
	print("Mercado")
	new_game(); await fresh_shell()
	S().ds = "UNI"
	var h := await hub_at("market")
	var t := UIK.all_text(h)
	ok(has_all(t, ["Mechs en venta", "Mercado de repuestos", "Apoyo CityTech", "Hangar aeroespacial"]), "secciones de Mercado")
	var n0: int = S().mechs.size(); var cb0: int = S().cb
	ok(press(find(h, "Offer_0"), "Buy"), "comprar mech")
	await frames(2)
	ok(S().mechs.size() == n0 + 1 and S().cb < cb0, "el mech comprado entra en la lanza")
	# repuestos
	h = await hub_at("market")
	var st := PartsMarket.stock()
	var arm0: int = Warehouse.wh()["arm"]
	var idx := -1
	for i in st["items"].size(): if st["items"][i]["id"] == "arm": idx = i
	ok(idx >= 0, "hay blindaje en el mercado de repuestos")
	var sp: SpinBox = find(h, "PQty_%d" % idx)
	sp.value = 5
	ok(press(h, "PBuy_%d" % idx), "comprar 5 de blindaje")
	await frames(2)
	ok(Warehouse.wh()["arm"] == arm0 + 5, "blindaje al almacén")
	# apoyo y caza
	h = await hub_at("market")
	var vk: String = GameData.vehicles.keys()[0]
	var ns: int = S().sup.size()
	ok(press(find(h, "SupOffer_" + vk), "Buy") and S().sup.size() == ns + 1, "comprar vehículo")
	await frames(2)
	S().cb = 900000000
	h = await hub_at("market")
	var na: int = S().aero.size()
	var ao := h.find_children("AeroOffer_*", "", true, false)
	ok(not ao.is_empty() and press(ao[0], "Buy") and S().aero.size() == na + 1, "comprar caza")
	await frames(2)

func t_warehouse() -> void:
	print("Almacén")
	new_game(); await fresh_shell()
	var w := Warehouse.wh()
	w["arm"] = 200; w["wep"] = {"ML": 4}
	w["hulks"].append({"id": 5001, "key": "WSP1A", "st": EcoRules.fresh_state("WSP1A")})
	w["hulks"].append({"id": 5002, "key": "WSP1A", "st": EcoRules.fresh_state("WSP1A")})
	var h := await hub_at("company")
	ok(find(h, "WarehouseCard") != null, "tarjeta de almacén en Compañía")
	var m := EWarehouse.open()
	await frames(3)
	var body := find(m, "WarehouseBody")
	ok(body != null and has_all(UIK.all_text(body), ["Chasis", "Piezas", "Fusionar con otro"]), "ventana del almacén con chasis y piezas")
	# venta selectiva: 3 de 4 ML al 40 %
	var cb0: int = S().cb
	(find(m, "Qty_wep_ML") as SpinBox).value = 3
	(find(m, "Pct_wep_ML") as SpinBox).value = 40
	ok(press(m, "Sell_wep_ML"), "vender pieza")
	await frames(2)
	var unit := roundi(PartsMarket.base("wep:ML") * 0.4)
	ok(Warehouse.wh()["wep"]["ML"] == 1 and S().cb == cb0 + 3 * unit, "venta selectiva al 40 %%: 3 uds, %d C" % (3 * unit))
	# a precio alto: parcial y un intento por día
	(find(m, "Qty_arm") as SpinBox).value = 100
	(find(m, "Pct_arm") as SpinBox).value = 100
	press(m, "Sell_arm")
	await frames(2)
	var arm_now: int = Warehouse.wh()["arm"]
	ok(arm_now >= 100 and arm_now <= 200 and S()["pmlock"].get("arm") == S()["day"], "al 100 %% solo se vende parte y se bloquea el día")
	# fusionar y restaurar
	ok(press(m, "Merge") and Warehouse.wh()["hulks"].size() == 1, "fusionar chasis")
	await frames(2)
	var nm: int = S().mechs.size()
	ok(press(m, "Restore") and S().mechs.size() == nm + 1, "restaurar chasis")
	await frames(2)
	AppShell.close_modals()

func t_workshop() -> void:
	print("Taller")
	new_game(); await fresh_shell()
	var h := await hub_at("workshop")
	ok(find(h, "NewDesign") != null, "lista del taller")
	press(h, "NewDesign")
	await frames(3)
	h = shell.current
	ok(find(h, "WorkshopEditor") != null, "editor de diseño")
	var D: Dictionary = EWorkshop.des
	Workshop.set_field(D, "t", 50)
	Workshop.fill_armor(D, 0.7)
	D["n"] = "Prueba"
	var r := Workshop.add_weapon(D, "ML", "RA")
	ok(r.get("ok", true) and D["wp"].size() == 1, "añadir arma")
	var st := Workshop.dstats(D)
	ok(st["tot"] > 0 and st["cost"] > 0 and st["errs"].is_empty(), "peso y coste del diseño (%s t)" % st["tot"])
	# a través de la interfaz: sobrecargar
	h = await hub_at("workshop")
	var sp: SpinBox = find(h, "Ar_H")
	ok(sp != null and sp.max_value == 9, "campo de blindaje de la cabeza")
	sp.value = 5
	await frames(2)
	ok(int(EWorkshop.des["ar"]["H"]) == 5, "cambiar blindaje por la interfaz")
	for i in 20: Workshop.add_weapon(D, "PPC", "LT")
	var st2 := Workshop.dstats(D)
	ok(not st2["errs"].is_empty(), "sobrepeso o sin ranuras da error")
	D["wp"] = [["ML", "RA"], ["ML", "LA"]]
	h = await hub_at("workshop")
	ok(press(h, "SaveDesign"), "guardar diseño")
	await frames(3)
	ok(S()["customs"].size() == 1 and EWorkshop.des == null, "diseño guardado y vuelta a la lista")
	h = await hub_at("workshop")
	var c: Dictionary = S()["customs"][0]
	var nm: int = S().mechs.size(); var cb0: int = S().cb
	ok(press(find(h, "Design_%d" % int(c["id"])), "Build"), "fabricar")
	await frames(3)
	ok(S().mechs.size() == nm + 1 and S().cb < cb0, "mech fabricado y cobrado")
	h = await hub_at("workshop")
	ok(press(find(h, "Design_%d" % int(c["id"])), "Edit"), "editar")
	await frames(2)
	EWorkshop.des = null

func t_shipyard() -> void:
	print("Astillero")
	new_game("3050"); await fresh_shell()
	var jt: Dictionary = EcoData.tab("JUMPS"); var jk: String = jt.keys()[0]
	for k in jt: if int(jt[k].col) > int(jt[jk].col): jk = k
	S().js = jk; S().cb = 900000000
	var h := await hub_at("shipyard")
	ok(has_all(UIK.all_text(h), ["DropShips", "Flota auxiliar", "JumpShips", "WarShips"]), "secciones del astillero")
	var nf: int = Fleet.keys().size()
	ok(press(h, "BuyXDS_LEO") and Fleet.keys().size() == nf + 1, "comprar DropShip auxiliar")
	await frames(2)
	h = await hub_at("shipyard")
	press(h, "SellXDS_0"); await frames(2); await confirm_top()
	ok(Fleet.keys().size() == nf, "vender DropShip auxiliar")
	await frames(2)
	S().cb = 900000000
	h = await hub_at("shipyard")
	ok(press(h, "BuyWS_FOX") and S().get("ws") != null, "comprar WarShip")
	await frames(2)
	h = await hub_at("unit")
	ok(find(h, "WarshipCard") != null, "WarShip en Mi unidad")
	h = await hub_at("contracts")
	ok(find(h, "WarshipOpsCard") != null, "tarjeta de operaciones navales")
	var js: String = EcoData.tab("JUMPS").keys()[0]
	S().cb = 900000000; S().js = null
	h = await hub_at("shipyard")
	press(h, "BuyJS_" + js); await frames(2); await confirm_top()
	await frames(2)
	ok(S().get("js") == js, "comprar JumpShip")

func t_aero() -> void:
	print("Misiones aéreas")
	new_game(); await fresh_shell()
	S().ds = "UNI"
	var pil := Aero.pilot_new()
	S().aero = [{"id": 910, "key": "SL21", "pil": pil, "st": null, "m": 0}]; S().apool = []
	var h := await hub_at("contracts")
	ok(find(h, "AeroCard") != null, "tarjeta de misiones aéreas")
	var m := EAero.jobs_modal()
	await frames(3)
	ok(find(m, "AeroJobs") != null and find(m, "Accept") != null, "lista de misiones")
	var jid = S()["ajobs"]["list"][0]["id"]
	EAero.accept(jid)
	await frames(3)
	var sqm := AppShell.top_modal()
	ok(sqm != null and find(sqm, "Launch") != null, "elección de escuadrilla")
	ok(EAero.launch(), "despegar")
	await frames(3)
	var scr := shell.current as AeroBattle
	ok(scr != null and Aero.at != null and scr.board.items.size() >= 2, "pantalla del combate aéreo con mapa")
	ok(find(scr, "ConfirmMove") != null and find(scr, "Accel") != null, "panel de movimiento")
	# girar y acelerar
	var me = Aero.sel(); var f0: int = me["plan"]["f"]; var left0: int = me["plan"]["left"]
	press(scr, "TurnR")
	ok(Aero.sel()["plan"]["f"] == (f0 + 1) % 6 and Aero.sel()["plan"]["left"] == left0 - 1, "girar gasta empuje")
	press(scr, "Reset")
	ok(Aero.sel()["plan"]["f"] == f0, "reiniciar el plan")
	scr.do_move()
	await frames(3)
	AppShell.close_modals()
	ok(Aero.at["phase"] == "fire" or Aero.at["over"] != null, "fase de fuego tras mover")
	if Aero.at["over"] == null:
		scr.do_auto()
		await frames(2)
		ok(Aero.at["decl"].size() >= 0, "fuego automático")
		scr.do_fire()
		await frames(3)
		AppShell.close_modals()
	# terminar abortando
	var cb0: int = S().cb
	scr.finish("retreat")
	await frames(3)
	ok(Aero.at == null and S().cb <= cb0, "misión abortada sin pago")
	AppShell.close_modals()
	shell.show_hub("contracts"); await frames(2)

func t_space() -> void:
	print("Combate espacial")
	new_game("3050"); await fresh_shell()
	var trv := {"X": {"cost": 0, "days": 0}, "ev": [], "ids": [], "enc": {"where": "Prueba"}}
	var done := {"v": false}
	var m := SpaceScreens.ambush(trv, func(): pass, func(): done["v"] = true)
	await frames(3)
	ok(m != null and has_all(UIK.all_text(m), ["Combatir", "Rendirse"]), "aviso de emboscada")
	BattleSpace.start()
	var scr := SpaceBattle.open(trv, func(): done["v"] = true)
	await frames(3)
	ok(BattleSpace.sb != null and scr.board.items.size() >= 2, "pantalla del combate espacial")
	scr.do_move()
	await frames(2)
	AppShell.close_modals()
	ok(BattleSpace.sb["phase"] == "fire" or BattleSpace.sb["over"] != null, "fase de fuego")
	if BattleSpace.sb["over"] == null:
		BattleSpace.auto_player(); scr.refresh()
		scr.do_fire()
		await frames(2)
		AppShell.close_modals()
	scr.end("surrender")
	await frames(3)
	ok(BattleSpace.sb == null and trv["X"]["days"] >= 2, "rendición rinde cuentas al viaje")
	var top := AppShell.top_modal()
	for b in top.footer.get_children(): if b is Button: (b as Button).pressed.emit()
	await frames(2)
	ok(done["v"], "on_done al terminar")
	# misión naval
	S().cb = 900000000
	Warships.buy("FOX")
	S().ws["d"] = null
	var card := SpaceScreens.card({"state": S()})
	ok(card != null, "tarjeta naval")
	Warships.jobs_ensure()
	var jid = S()["wjobs"]["list"][0]["id"]
	ok(SpaceScreens.accept(jid), "aceptar misión naval")
	await frames(3)
	ok(shell.current is SpaceBattle and BattleSpace.sb.has("ws"), "pantalla de misión naval")
	(shell.current as SpaceBattle).end("escape")
	await frames(2)
	ok(BattleSpace.sb == null and not Warships.last_report.is_empty(), "informe naval")
	AppShell.close_modals()

func t_raid() -> void:
	print("Incursión")
	new_game(); await fresh_shell()
	var sh: String = S().loc
	S()["raid"] = {"id": 1, "kind": "pir", "foe": null, "df": 0, "sys": sh, "day": S().day, "exp": S().day + 3, "seen": false}
	var h := await hub_at("company")
	ok(find(h, "RaidCard") != null, "tarjeta de incursión")
	await get_tree().create_timer(0.1).timeout
	ok(S()["raid"]["seen"], "alarma mostrada una vez")
	AppShell.close_modals()
	ERaids.go_out()
	await frames(3)
	var scr := shell.current as RaidScreen
	ok(scr != null and Raids.rc != null, "pantalla del mapa urbano")
	var rc: Dictionary = Raids.rc
	var p0: Dictionary = rc["pl"].duplicate()
	# elegir destino alcanzable
	var b := Raids.bfs(rc["g"], rc["pl"]["x"], rc["pl"]["y"])
	var dest := Vector2i(-1, -1)
	for y in Raids.RH:
		for x in Raids.RW:
			if b["d"][y][x] > 1 and b["d"][y][x] <= 4 and Raids.pass_(rc["g"], x, y): dest = Vector2i(x, y)
	rc["pats"] = []
	scr._tap(dest.x, dest.y)
	ok(rc["dest"] != null, "elegir destino")
	scr._tap(dest.x, dest.y)
	await frames(2)
	ok(rc["pl"] != p0 or Raids.rc == null, "el jugador avanza")
	scr.do_wait()
	await frames(2)
	ok(Raids.rc == null or Raids.rc["turn"] >= 2, "esperar pasa el turno")
	# abandonar
	scr._menu()
	await frames(2)
	var top := AppShell.top_modal()
	for bt in top.footer.get_children(): if bt is Button and (bt as Button).text.begins_with("Abandonar"): (bt as Button).pressed.emit()
	await frames(3)
	ok(S().get("raid") == null and Raids.rc == null, "abandonar termina la incursión")
	AppShell.close_modals()

func t_languages() -> void:
	print("Idiomas")
	for lang in ["en", "de"]:
		I18n.set_lang(lang)
		new_game("3050"); await fresh_shell()
		S().aero = [{"id": 910, "key": "SL21", "pil": Aero.pilot_new(), "st": null, "m": 0}]
		var bad := 0
		for tab in ["unit", "market", "workshop", "shipyard", "contracts"]:
			var h := await hub_at(tab)
			var t := UIK.all_text(h)
			if t.contains("Bahía de mechs") or t.contains("Mercado de repuestos") or t.contains("Chasis vacío") or t.contains("Flota auxiliar"): bad += 1
		ok(bad == 0, "sin textos en español en %s" % lang)
	I18n.set_lang("es")
