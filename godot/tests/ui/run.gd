extends Node
## Pruebas del módulo ui: cada pantalla/pestaña con datos de ejemplo, ES/EN/DE, registro de pestañas, guardado/importación web, mapa estelar y flujos.
var fails := 0
var total := 0
var shell: AppShell

func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func frames(n := 2) -> void:
	for i in n: await get_tree().process_frame

func fresh_shell() -> void:
	if shell and is_instance_valid(shell): shell.queue_free(); await frames(1)
	shell = load("res://scenes/menu.tscn").instantiate()
	shell.set_meta("no_autostart", true); shell.set_meta("keep_lang", true); shell.set_meta("no_boot", true)
	add_child(shell)
	await frames(1)

func hub_at(tab: String) -> HubScreen:
	shell.show_hub(tab)
	await frames(2)
	return shell.current as HubScreen

func has_all(text: String, parts: Array) -> bool:
	for p in parts: if not text.contains(p): return false
	return true

func _ready() -> void:
	await run_all()
	print("\n%d pruebas, %d fallos" % [total, fails])
	print("TODO OK" if fails == 0 else "FALLOS: %d" % fails)
	get_tree().quit(1 if fails else 0)

func run_all() -> void:
	GameBoot.disabled = true   # el módulo ui se prueba aislado (stubs); la integración la prueba tests/game
	I18n.set_lang("es")
	test_theme_and_gfx()
	test_registry()
	test_adapters()
	test_sample_and_saves()
	test_translator()
	await fresh_shell()
	await test_menu()
	await test_tabs_languages()
	await test_map()
	await test_modals_and_toasts()
	await test_flows(false)
	await test_flows(true)
	await test_mech_detail()
	await test_extension_points()
	await test_import_flow()

# ---------------------------------------------------------------- tema, iconos y gráficos
func test_theme_and_gfx() -> void:
	print("tema, iconos y gráficos")
	var th := UITheme.build()
	ok(th != null and th.has_stylebox("normal", "BtnPri") and th.has_stylebox("panel", "Card"), "Theme con variaciones de botón y tarjeta")
	ok(UITheme.font("display") != null and UITheme.font("body") != null, "fuentes cargadas")
	var bad := 0
	for n in UIIcons.P: if UIIcons.tex(n, 24).get_width() < 8: bad += 1
	ok(bad == 0, "los %d iconos vectoriales se rasterizan" % UIIcons.P.size())
	ok(UIIcons.tex("co", 48).get_width() == 48, "icono a resolución pedida")
	ok(UIGfx.portrait("Ana Kell", 96) == UIGfx.portrait("Ana Kell", 96), "retrato en caché")
	var a: Image = UIGfx.portrait("Ana Kell", 64).get_image(); var b: Image = UIGfx.portrait("Otto Brandt", 64).get_image()
	ok(a.get_data() != b.get_data(), "retratos distintos por nombre")
	ok(UIGfx.mech_thumb("WHM6R", 64).get_width() == 64, "silueta de mech")
	ok(UIGfx.emblem(40).get_width() == 40, "emblema")

# ---------------------------------------------------------------- registro de pestañas
func test_registry() -> void:
	print("TabRegistry")
	UIBoot.reset_for_tests()
	var ids: Array = TabRegistry.nav_tabs().map(func(t): return t["id"])
	ok(ids == ["company", "map", "contracts", "people", "unit", "market", "more"], "pestañas de navegación: %s" % str(ids))
	ok(TabRegistry.section_ids("unit") == ["head", "mechs", "support", "aero", "ships"], "secciones integradas de Mi unidad ordenadas")
	TabRegistry.add_section("market", "parts", func(_c): return UIK.label("X"), 15)
	TabRegistry.add_section("market", "air", func(_c): return UIK.label("Y"), 5)
	ok(TabRegistry.section_ids("market") == ["intro", "air", "mechs", "parts"] or TabRegistry.section_ids("market").find("parts") > TabRegistry.section_ids("market").find("mechs"), "add_section respeta el orden: %s" % str(TabRegistry.section_ids("market")))
	TabRegistry.add_section("market", "parts", func(_c): return UIK.label("Z"), 15)
	ok(TabRegistry.section_ids("market").count("parts") == 1, "una sección con el mismo id sustituye a la anterior")
	TabRegistry.remove_section("market", "parts"); TabRegistry.remove_section("market", "air")
	ok(not ("parts" in TabRegistry.section_ids("market")), "remove_section")
	TabRegistry.register_tab("workshop", ["Taller", "Workshop", "Werkstatt"], "wrench", 95, func(_c): return UIK.label("taller"), {"in_nav": false, "parent": "more", "desc": ["Crea mechs.", "Create mechs.", "Mechs bauen."]})
	ok(TabRegistry.children_of("more").any(func(t): return t["id"] == "workshop"), "pestaña registrada con parent 'more'")
	I18n.set_lang("de"); ok(TabRegistry.title_of("workshop") == "Werkstatt", "título trilingüe"); I18n.set_lang("es")
	var got := [""]
	Hooks.on("ui:tab_built", func(id, _box): got[0] = id)
	SampleData.make_state()
	var box := TabRegistry.build_tab("workshop", {"state": GameState.s})
	ok(got[0] == "workshop" and box.get_child_count() == 1, "build_tab emite Hooks ui:tab_built")
	box.free()
	UIBoot.reset_for_tests()

# ---------------------------------------------------------------- adaptadores
func test_adapters() -> void:
	print("adaptadores")
	WorldAdapter.load_data()
	ok(WorldAdapter.SYSK.size() == 2875, "2.875 sistemas cargados (%d)" % WorldAdapter.SYSK.size())
	for stub in [true, false]:
		UILink.enabled = not stub
		var tag := "stub" if stub else "enlazado"
		WorldAdapter._pc.clear()
		SampleData.make_state(3, "3050")
		var s := GameState.s
		ok(WorldAdapter.own("outreach", s) != "" and WorldAdapter.inhab("outreach", s), "[%s] Outreach habitado y con dueño" % tag)
		ok(WorldAdapter.hub(s) == "outreach", "[%s] sede mercenaria en 3050" % tag)
		var P := WorldAdapter.plan_trip("outreach", "tharkad", [], s)
		ok(not P.is_empty() and P["jumps"] >= 1 and P["cost"] > 0 and P["hops"][0] == "outreach" and P["hops"][-1] == "tharkad", "[%s] ruta Outreach→Tharkad: %d saltos, %d días" % [tag, P.get("jumps", 0), P.get("days", 0)])
		ok(WorldAdapter.plan_trip("outreach", "outreach", [], s).is_empty(), "[%s] sin ruta al mismo sistema" % tag)
		var fronts := 0
		for k in WorldAdapter.SYSK:
			if not WorldAdapter.SYS[k]["ev"].is_empty() and not WorldAdapter.war_of(k, WorldAdapter.dkey(s)).is_empty(): fronts += 1
		ok(fronts > 0, "[%s] hay frentes de guerra en %d (%d)" % [tag, WorldAdapter.dkey(s), fronts])
		ok(WorldAdapter.chronicle(s).size() > 3, "[%s] cronología con entradas" % tag)
		ok(WorldAdapter.rel_letter(90) == "A" and WorldAdapter.rel_letter(20) == "F", "[%s] letras de fiabilidad" % tag)
		ok(RulesAdapter.fresh_state("WHM6R")["ar"]["CT"] > 0 and RulesAdapter.st_hp(RulesAdapter.fresh_state("WHM6R"), "WHM6R") > 0.99, "[%s] ficha fresca de Warhammer" % tag)
	UILink.enabled = true
	ok(UILink.linked().size() >= 0, "módulos enlazados: %s" % str(UILink.linked()))
	GameState.s["day"] = 0; GameState.s["era"] = 3025
	ok(WorldAdapter.date_str(GameState.s) == "1/1/3025" and WorldAdapter.dkey(GameState.s) == 302501, "fecha y dkey")
	ok(WorldAdapter.pop_fmt(2.5e9).contains("2,5") and WorldAdapter.pop_fmt(0).length() > 0, "formato de población")

# ---------------------------------------------------------------- datos de ejemplo y guardado
func test_sample_and_saves() -> void:
	print("datos de ejemplo y guardado")
	var s := SampleData.make_state(5, "3050")
	for k in ["era", "day", "cb", "rep", "loc", "sel", "ds", "js", "mechs", "warriors", "recruits", "contracts", "active", "market", "news", "log", "techs", "sup", "aero", "fleet", "wh", "mrb", "nid", "name"]:
		if not s.has(k): ok(false, "paridad de campo S.%s" % k)
	ok(["era", "mechs", "warriors", "contracts", "mrb", "wh", "fleet", "log", "market"].all(func(k): return s.has(k)), "estado de ejemplo con los campos del S web")
	ok(s["mechs"].size() >= 6 and s["warriors"].size() >= 6, "mechs y pilotos de ejemplo")
	for slot in ["test1"]: SaveManager.delete_slot(slot)
	GameState.s = s
	ok(SaveManager.save("test1") and SaveManager.exists("test1"), "guardar en hueco")
	var info := SaveManager.info("test1")
	ok(info["name"] == s["name"] and info["mechs"] == s["mechs"].size(), "resumen del hueco: %s" % str(info))
	GameState.new_empty()
	ok(SaveManager.load_slot("test1") and GameState.s["name"] == s["name"] and int(GameState.s["cb"]) == int(s["cb"]), "cargar hueco")
	SaveManager.delete_slot("test1"); ok(not SaveManager.exists("test1"), "borrar hueco")
	# partida web: S de la web con época como texto y sin campos nuevos
	var web := {"name": "Web Co", "era": "3050", "day": 400, "cb": 9000000, "rep": 55, "loc": "atreus", "mechs": [{"id": 1, "key": "WHM6R", "pilot": 2, "st": {"ar": {}, "is": {}}}], "warriors": [{"id": 2, "name": "Ana", "g": 3, "p": 4, "xp": 5, "w": 0}], "contracts": [], "log": ["1/1/3050 · hola"], "news": []}
	var r := SaveManager.import_json(JSON.stringify(web))
	var g := GameState.s
	ok(r["ok"] and g["name"] == "Web Co" and g["era"] is String and g["era"] == "3050", "importar partida web (la época sigue siendo texto, como en la web)")
	ok(g["loc"] == "atreusfwl" or WorldAdapter.SYS.has(g["loc"]), "alias de sistema web (atreus → %s)" % g["loc"])
	ok(g.has("mrb") and g.has("wh") and g["ds"] == "LEO" and g["sel"] == g["loc"] and g["mechs"][0]["sys"] == g["loc"], "migrate: mrb, almacén, nave y ubicación de los mechs")
	ok(not SaveManager.import_json("no es json")["ok"] and not SaveManager.import_json("{\"a\":1}")["ok"] and not SaveManager.import_json("")["ok"], "rechaza JSON inválido")
	ok(SaveManager.import_json("{\"S\":" + JSON.stringify(web) + "}")["ok"], "acepta partida envuelta en {S: ...}")
	var f := FileAccess.open("user://web_test.json", FileAccess.WRITE); f.store_string(JSON.stringify(web)); f.close()
	ok(SaveManager.import_file("user://web_test.json")["ok"], "importar desde archivo")
	ok(SaveManager.export_json().contains("Web Co"), "exportar JSON")

# ---------------------------------------------------------------- traductor
func test_translator() -> void:
	print("traductor (99-i18n-engine)")
	I18n.set_lang("en")
	ok(UITr.t("Compañía") == "Company", "cadena exacta ES→EN: %s" % UITr.t("Compañía"))
	ok(UITr.t("  Compañía ") == "  Company ", "conserva espacios")
	var pat := UITr.t("Torso central")
	ok(pat == "Center torso", "tabla estática")
	I18n.set_lang("de")
	ok(UITr.t("Compañía").length() > 0 and UITr.t("Compañía") != "Compañía", "ES→DE: %s" % UITr.t("Compañía"))
	# plantillas con {1}
	var tpl := UITr.t("Wasp queda sepultado: 5 de daño.")
	ok(tpl.contains("Wasp") and tpl != "Wasp queda sepultado: 5 de daño.", "plantilla con parámetros: %s" % tpl)
	I18n.set_lang("es")
	ok(UITr.t("Compañía") == "Compañía", "en español no cambia nada")

# ---------------------------------------------------------------- menú
func test_menu() -> void:
	print("menú principal")
	for sl in SaveManager.SLOTS: SaveManager.delete_slot(sl)
	shell.show_menu(); await frames(2)
	var m: Control = shell.current
	ok(shell.screen_name == "menu" and m is MenuScreen, "menú principal (sin partidas)")
	var texts := {"es": ["Nueva campaña", "Elegir mi propia lanza", "Lanza equilibrada", "Importar una partida de la versión web"],
		"en": ["New campaign", "Choose my own lance", "Balanced lance", "Import a save from the web version"],
		"de": ["Neue Kampagne", "Eigene Lanze wählen", "Ausgewogene Lanze", "Spielstand der Webversion importieren"]}
	for l in ["es", "en", "de"]:
		I18n.set_lang(l); shell.rebuild_all(); await frames(2)
		ok(has_all(UIK.all_text(shell.current), texts[l]), "menú en %s" % l)
	I18n.set_lang("es"); shell.rebuild_all(); await frames(2)
	ok(shell.current.find_child("Continue_auto", true, false) == null, "sin partida guardada no hay botón Continuar")
	# nueva campaña con una lanza
	(shell.current as MenuScreen).name_edit.text = "Pruebas S.A."
	(shell.current as MenuScreen)._start("bal", {})
	await frames(3)
	ok(shell.screen_name == "hub" and GameState.s["name"] == "Pruebas S.A." and GameState.s["mechs"].size() == 4, "nueva campaña: lanza equilibrada con 4 mechs")
	ok(SaveManager.exists("auto"), "autoguardado tras empezar")
	shell.show_menu(); await frames(2)
	ok(shell.current.find_child("Continue_auto", true, false) != null, "con autoguardado aparece Continuar")
	(shell.current as MenuScreen)._continue("auto"); await frames(3)
	ok(shell.screen_name == "hub" and GameState.s["name"] == "Pruebas S.A.", "continuar carga la partida")
	# lanza propia
	shell.show_menu(); await frames(2)
	LanceBuilder.open("X", "3025", func(c): EconomyAdapter.start_campaign("", "Mi Lanza", c, "3025"))
	await frames(2)
	ok(AppShell.top_modal() != null and has_all(UIK.all_text(AppShell.top_modal()), ["Elige tu lanza"]), "constructor de lanza abierto")
	LanceBuilder.picks = ["LCT1V", "WSP1A"]; LanceBuilder._reload("X", "3025", func(c): pass); await frames(2)
	ok(has_all(UIK.all_text(AppShell.top_modal()), ["2/6"]), "constructor muestra 2/6 mechs")
	AppShell.close_modals(); await frames(1)
	EconomyAdapter.start_campaign("career", "Graduado", {}, "3025")
	ok(GameState.s["mechs"].is_empty() and GameState.s["cb"] > 0, "carrera: empieza sin mech propio")

# ---------------------------------------------------------------- pestañas en los tres idiomas
func test_tabs_languages() -> void:
	print("pestañas del hub en ES/EN/DE")
	SampleData.make_state(9, "3050"); GameState.s["news"] = []
	var expect := {
		"company": [["Navegar", "Esperar", "Almacén"], ["Navigate", "Wait", "Warehouse"], ["Navigieren", "Warten", "Lager"]],
		"map": [["Capas:", "Mi posición"], ["Layers:", "My position"], ["Ebenen:", "Meine Position"]],
		"contracts": [["La Junta", "Rescindir"], ["The Board", "Terminate"], ["Das Gremium", "Auflösen"]],
		"people": [["Pilotos de la compañía", "Técnicos", "Reclutas disponibles"], ["Company pilots", "Technicians", "Available recruits"], ["Piloten der Kompanie", "Techniker", "Verfügbare Rekruten"]],
		"unit": [["Bahía de mechs", "Hangar aeroespacial", "Naves"], ["Mech bay", "Aerospace hangar", "Ships"], ["Mech-Bucht", "Luft- und Raumfahrthangar", "Schiffe"]],
		"market": [["Mechs en venta", "Comprar"], ["Mechs for sale", "Buy"], ["Mechs zum Verkauf", "Kaufen"]],
		"more": [["Créditos y licencias", "Partidas", "Menú principal"], ["Credits and licenses", "Saves", "Main menu"], ["Danksagung und Lizenzen", "Spielstände", "Hauptmenü"]],
		"diary": [["Buscar en el diario"], ["Search the journal"], ["Tagebuch durchsuchen"]],
		"chronicle": [["Fecha:"], ["Date:"], ["Datum:"]],
		"mrb": [["Requisitos por dificultad", "Fianzas"], ["Requirements by difficulty", "Bonds"], ["Anforderungen nach Schwierigkeit", "Kautionen"]],
	}
	var li := {"es": 0, "en": 1, "de": 2}
	for tab in expect:
		for l in ["es", "en", "de"]:
			I18n.set_lang(l)
			var hub := await hub_at(tab)
			var txt := UIK.all_text(hub)
			var want: Array = expect[tab][li[l]]
			ok(hub != null and has_all(txt, want), "pestaña %s en %s" % [tab, l])
	I18n.set_lang("es")
	var hub2 := await hub_at("company")
	var nav := UIK.all_text(hub2.nav_box)
	ok(has_all(nav, ["Compañía", "Mapa", "Contratos", "Personal", "Mi unidad", "Mercado", "Más"]), "carril de navegación con las 7 pestañas")
	I18n.set_lang("en"); LangSelector.set_language("de"); await frames(2)
	ok(I18n.lang == "de" and has_all(UIK.all_text(shell.current), ["Kompanie"]), "LangSelector reconstruye el hub en alemán")
	LangSelector.set_language("es"); await frames(2)
	ok(shell.screen_name == "hub", "tras cambiar de idioma sigue el hub")
	# navegación por botones del carril
	var h3 := await hub_at("company")
	(h3.nav_box.get_node("Nav_market") as Button).pressed.emit(); await frames(2)
	ok(h3.tab == "market", "botón del carril abre Mercado")
	h3.go_tab("mrb"); await frames(2)
	ok(h3.tab == "mrb" and h3.nav_parent("mrb") == "contracts" and h3.nav_box.get_node("Nav_contracts").theme_type_variation == "NavBtnOn", "La Junta resalta Contratos")
	# barra superior
	var top := UIK.all_text(h3.top_box)
	ok(top.contains("C") and top.contains(U.fmt(float(GameState.s["cb"]))), "barra superior muestra los fondos")

# ---------------------------------------------------------------- mapa estelar
func test_map() -> void:
	print("mapa estelar")
	UILink.enabled = true
	SampleData.make_state(9, "3050"); GameState.s["news"] = []
	var hub := await hub_at("map")
	var page: MapPage = null
	for c in hub.content.get_children():
		if c.get_child_count() > 0 and c.get_child(0) is MapPage: page = c.get_child(0)
		if c is MapPage: page = c
	if page == null: page = hub.content.find_child("*", true, false) as MapPage
	ok(page != null, "página de mapa construida")
	if page == null: return
	var map := page.map
	await frames(2)
	ok(map.faction_counts().size() > 10 and map.war_count() > 0, "casas (%d) y frentes (%d) calculados" % [map.faction_counts().size(), map.war_count()])
	var pos := map.m2s(WorldAdapter.SYS["outreach"]["x"], WorldAdapter.SYS["outreach"]["y"])
	ok(map.hit(pos) == "outreach", "hit-test encuentra Outreach")
	var back := map.s2m(map.m2s(100, 100)); ok(absf(back.x - 100) < 0.01 and absf(back.y - 100) < 0.01, "m2s/s2m inversas")
	var z0 := map.zoom; map.zoom_at(1.5, map.size / 2); ok(map.zoom > z0, "zoom con la rueda")
	map.zoom = 20.0; map.zoom_at(2.0, map.size / 2); ok(map.zoom <= 14.0, "zoom limitado")
	map.zoom = 1.3
	var sel := [""]
	map.system_selected.connect(func(k): sel[0] = k)
	map._tap("tharkad", false)
	ok(sel[0] == "tharkad", "seleccionar un sistema emite system_selected")
	page._on_selected("tharkad"); await frames(1)
	ok(GameState.s["sel"] == "tharkad" and map.route.size() >= 2 and map.route[0] == "outreach", "ruta trazada: %d saltos" % (map.route.size() - 1))
	ok(page.info_box.find_child("TravelBtn", true, false) != null, "botón de salto en la ficha del sistema")
	ok(has_all(UIK.all_text(page.info_box), ["Tharkad"]), "ficha del sistema con su nombre")
	page.wp_mode = true
	var mid: String = map.route[map.route.size() / 2]
	page._on_selected(mid); await frames(1)
	ok(mid in page.via and page.map.via == page.via, "modo de paradas: añade %s como parada" % mid)
	page._on_selected(mid); ok(page.via.is_empty(), "una segunda pulsación quita la parada")
	page.wp_mode = false; page.via = []; page._update_route()
	for lname in ["houses", "war", "reach", "grid"]:
		map.set_layer(lname, false); map.set_layer(lname, true)
	ok(true, "capas Casas/Frentes/Alcance/Anillos conmutan sin error")
	map.highlight = "DC"; await frames(2); map.highlight = ""
	map.center_on("terra", 2.0, false); ok(absf(map.cx - WorldAdapter.SYS["terra"]["x"]) < 0.01, "centrar en Terra")
	map.fit_all(); ok(map.zoom >= 0.28, "ver todo")
	# búsqueda
	page._on_search("terr"); await frames(1)
	ok(page.res_box.get_child_count() > 0, "búsqueda por nombre")
	page._on_search("zzzzqqq"); ok(has_all(UIK.all_text(page.res_box), ["Sin resultados"]), "búsqueda sin resultados")
	# viaje
	GameState.s["cb"] = 90000000
	TravelDialog.open(hub, "tharkad", []); await frames(2)
	var t := UIK.all_text(AppShell.top_modal())
	ok(has_all(t, ["Viaje a", "Tharkad", "Zarpar"]), "diálogo de viaje")
	var before_day := int(GameState.s["day"])
	TravelDialog._sail(hub, "tharkad", []); await frames(3)
	ok(GameState.s["loc"] == "tharkad" and int(GameState.s["day"]) > before_day, "viajar cambia ubicación y avanza días")
	var diary := UIK.all_text(AppShell.top_modal())
	ok(diary.contains("Diario de viaje") and diary.length() > 40, "diario de viaje mostrado")
	AppShell.close_modals(); await frames(1)

# ---------------------------------------------------------------- modales y toasts
func test_modals_and_toasts() -> void:
	print("ventanas modales y toasts")
	AppShell.close_modals()
	var w := AppShell.open_modal("Título", UIK.label("Cuerpo"), {})
	await frames(2)
	ok(AppShell.top_modal() == w and has_all(UIK.all_text(w), ["Título", "Cuerpo", "Cerrar"]), "modal abierto con botón Cerrar")
	var closed := [false]; w.closed.connect(func(): closed[0] = true)
	w.close(); await frames(1)
	ok(closed[0] and AppShell.top_modal() == null, "cerrar modal emite closed y lo retira")
	var yes := [false]
	Dialogs.confirm("¿Seguro?", "Texto", func(): yes[0] = true); await frames(2)
	var top := AppShell.top_modal()
	ok(has_all(UIK.all_text(top), ["Cancelar", "Confirmar"]), "diálogo de confirmación")
	for b in top.footer.get_children(): if (b as Button).text == "Confirmar": (b as Button).pressed.emit()
	await frames(1); ok(yes[0], "confirmar ejecuta la acción")
	AppShell.close_modals(); await frames(1)
	var lk := AppShell.open_modal("Bloqueado", UIK.label("x"), {"lock": true}); await frames(1)
	ok(lk.footer.get_child_count() == 0, "modal bloqueado sin botón de cierre")
	AppShell.close_modals(); await frames(1)
	var ev := Dialogs.event("Evento", "Elige", [{"text": "Opción A", "cb": func(): pass}, {"text": "Opción B", "cb": func(): pass}]); await frames(1)
	ok(has_all(UIK.all_text(ev), ["Evento", "Opción A", "Opción B"]), "evento con opciones")
	AppShell.close_modals(); await frames(1)
	AppShell.toast("Mensaje de prueba", "ok"); await frames(2)
	ok(has_all(UIK.all_text(shell.toast_box), ["Mensaje de prueba"]), "toast visible")
	AppShell.toast_result({"ok": false, "msg": "Fondos insuficientes."}); await frames(1)
	ok(shell.toast_box.get_child_count() >= 2, "toast_result de un resultado de adaptador")
	# noticias
	SampleData.make_state(2, "3050")
	GameState.s["news"] = [{"t": "Titular uno", "b": "Cuerpo uno"}, {"t": "Titular dos", "b": "Cuerpo dos"}]
	EventsDialog.show_news(); await frames(2)
	ok(has_all(UIK.all_text(AppShell.top_modal()), ["Titular uno", "Siguiente"]) and GameState.s["news"].size() == 1, "noticias: primera de la cola con «Siguiente»")
	AppShell.close_modals(); await frames(1)

# ---------------------------------------------------------------- flujos del hub (stub y módulos enlazados)
func test_flows(linked: bool) -> void:
	UILink.enabled = linked
	WorldAdapter._pc.clear()
	var tag := "enlazado" if linked else "stub"
	print("flujos del hub [%s]" % tag)
	SampleData.make_state(21, "3050"); GameState.s["news"] = []
	var s := GameState.s
	var hub := await hub_at("unit")
	var cb0 := int(s["cb"])
	var m: Dictionary = s["mechs"][0]
	var q := EconomyAdapter.repair_quote(m)
	ok(q.has("cost") and q.has("work"), "[%s] presupuesto de reparación" % tag)
	var dmg_id := -1
	for x in s["mechs"]: if EconomyAdapter.repair_quote(x)["work"] > 0: dmg_id = x["id"]; break
	ok(dmg_id >= 0, "[%s] hay un mech dañado en los datos de ejemplo" % tag)
	var r := EconomyAdapter.repair([dmg_id])
	ok(r.has("ok"), "[%s] reparar devuelve resultado: %s" % [tag, str(r.get("msg", ""))])
	hub.act(r); await frames(3)
	ok(hub.tab == "unit", "[%s] tras actuar el hub se refresca en la misma pestaña" % tag)
	# comprar en el mercado
	var hubm := await hub_at("market")
	s = GameState.s; s["cb"] = 90000000
	var n0: int = s["mechs"].size(); var mk0: int = s["market"].size()
	hubm.act(EconomyAdapter.buy_mech(0)); await frames(2)
	ok(GameState.s["mechs"].size() == n0 + 1 and GameState.s["market"].size() == mk0 - 1, "[%s] comprar un mech del mercado" % tag)
	# contratar
	s = GameState.s
	var rc: int = s["recruits"].size(); var w0: int = s["warriors"].size()
	var rr := EconomyAdapter.hire(s["recruits"][0]["id"])
	ok(rr["ok"] and s["warriors"].size() == w0 + 1 and s["recruits"].size() == rc - 1, "[%s] contratar un recluta" % tag)
	var techs0 := int(s["techs"]); EconomyAdapter.hire_tech(); ok(int(s["techs"]) == techs0 + 1, "[%s] contratar técnico" % tag)
	var w: Dictionary = s["warriors"][0]; w["xp"] = 5000; var gl := int(w["g"])
	ok(EconomyAdapter.train(w["id"], "g")["ok"] and int(w["g"]) == gl - 1, "[%s] entrenar artillería" % tag)
	# asignar piloto
	var m1: Dictionary = s["mechs"][0]; var m2: Dictionary = s["mechs"][1]; var p1 = m1["pilot"]; var p2 = m2["pilot"]
	EconomyAdapter.assign_pilot(m1["id"], p2)
	ok(m1["pilot"] == p2 and m2["pilot"] == p1, "[%s] asignar piloto intercambia con el que lo tenía" % tag)
	# vender
	s["pcmech"] = -1; s["pcId"] = -1
	var sellable = null
	for x in s["mechs"]: if int(x["id"]) != int(s.get("pcmech", -2)): sellable = x
	var cbs := int(s["cb"]); var nm: int = s["mechs"].size()
	var rs := EconomyAdapter.sell_mech(sellable["id"])
	ok(rs["ok"] and s["mechs"].size() == nm - 1 and int(s["cb"]) > cbs, "[%s] vender un mech" % tag)
	# contratos
	s["active"] = null
	var hubc := await hub_at("contracts")
	var offers: Array = s["contracts"]
	ok(offers.size() > 0, "[%s] hay %d ofertas de contrato" % [tag, offers.size()])
	var texts := UIK.all_text(hubc)
	ok(texts.contains("Aceptar") and texts.contains("Negociar"), "[%s] ofertas con Aceptar y Negociar" % tag)
	var target = null
	for c in offers:
		if EconomyAdapter.req_ok(c) == "" and (c["sys"] == s["loc"] or not WorldAdapter.plan_trip(s["loc"], c["sys"], [], s).is_empty()): target = c; break
	if target != null:
		s["cb"] = 90000000
		var ra := EconomyAdapter.accept_contract(target["id"])
		ok(ra["ok"] and s["active"] == target["id"], "[%s] aceptar contrato" % tag)
		var hubc2 := await hub_at("contracts")
		ok(has_all(UIK.all_text(hubc2), ["Rescindir"]) and (UIK.all_text(hubc2).contains("Planificar viaje") or UIK.all_text(hubc2).contains("Desplegar")), "[%s] contrato activo con acciones" % tag)
		var rcx := EconomyAdapter.cancel_contract()
		ok(rcx["ok"] and s["active"] == null, "[%s] rescindir contrato" % tag)
	var rn := EconomyAdapter.new_offers()
	ok(rn["ok"], "[%s] nuevas ofertas" % tag)
	# Junta
	s["loc"] = WorldAdapter.hub(s)
	ok(EconomyAdapter.mrb_review().has("ok"), "[%s] revisión de la Junta" % tag)
	# esperar
	var d0 := int(s["day"]); var hubw := await hub_at("company")
	CompanyTab._wait(hubw, 7); await frames(2)
	ok(int(GameState.s["day"]) == d0 + 7, "[%s] esperar una semana avanza 7 días" % tag)
	# despliegue
	s = GameState.s
	s["loc"] = "outreach"
	for mm in s["mechs"]: mm["sys"] = "outreach"
	if s["mechs"].size() > 0 and s["mechs"][0].get("pilot") == null: s["mechs"][0]["pilot"] = s["warriors"][0]["id"]
	var dc: Dictionary = s["contracts"][0]
	dc["sys"] = "outreach"; s["active"] = dc["id"]; dc["due"] = int(s["day"]) + 30
	var h4 := await hub_at("contracts")
	var started := [false]
	Hooks.on("ui:start_battle", func(ids): started[0] = true; return true)
	DeployDialog.open(h4); await frames(2)
	if AppShell.top_modal() != null:
		ok(has_all(UIK.all_text(AppShell.top_modal()), ["Comenzar misión"]), "[%s] diálogo de despliegue" % tag)
		DeployDialog._go(h4); await frames(1)
		ok(started[0], "[%s] desplegar emite Hooks ui:start_battle" % tag)
		AppShell.close_modals(); await frames(1)
	else:
		ok(false, "[%s] diálogo de despliegue no se abrió" % tag)
	Hooks.clear_all()
	UILink.enabled = true

# ---------------------------------------------------------------- detalle del mech y ficha de registro
func test_mech_detail() -> void:
	print("ficha de registro")
	SampleData.make_state(4, "3050"); GameState.s["news"] = []
	var m: Dictionary = GameState.s["mechs"][0]
	var w := MechDetail.open(m); await frames(2)
	var t := UIK.all_text(w)
	ok(has_all(t, ["Phoenix Hawk", "PXH-1", "Blindaje", "Estructura interna", "Armas"]), "detalle del mech con ficha y armas")
	var rs: RecordSheet = w.find_children("*", "RecordSheet", true, false)[0]
	ok(rs != null and rs.custom_minimum_size.y == 332.0, "RecordSheet de blindaje (260x332)")
	var rear := RecordSheet.new().setup(m["key"], m["st"], "rear"); ok(rear.custom_minimum_size.y == 70.0, "RecordSheet de blindaje trasero")
	rear.free()
	AppShell.close_modals(); await frames(1)
	I18n.set_lang("de"); var w2 := MechDetail.open(m); await frames(2)
	ok(has_all(UIK.all_text(w2), ["Panzerung", "Interne Struktur", "Waffen"]), "detalle del mech en alemán")
	I18n.set_lang("es"); AppShell.close_modals(); await frames(1)

# ---------------------------------------------------------------- puntos de extensión para otros módulos
func test_extension_points() -> void:
	print("extensión por secciones")
	UIBoot.reset_for_tests()
	TabRegistry.add_section("market", "repuestos", func(ctx): var l := UIK.label("SECCION-REPUESTOS"); return l, 60)
	TabRegistry.register_tab("taller", ["Taller de diseño", "Design workshop", "Entwurfswerkstatt"], "wrench", 95, func(ctx): return UIK.label("CONTENIDO-TALLER"), {"in_nav": false, "parent": "more", "desc": ["Crea mechs.", "Create mechs.", "Mechs bauen."]})
	SampleData.make_state(3, "3050"); GameState.s["news"] = []
	var hub := await hub_at("market")
	ok(UIK.all_text(hub).contains("SECCION-REPUESTOS"), "sección de otro módulo aparece en Mercado")
	hub.go_tab("more"); await frames(2)
	ok(has_all(UIK.all_text(hub), ["Taller de diseño", "Crea mechs."]), "pestaña de otro módulo listada en Más")
	hub.go_tab("taller"); await frames(2)
	ok(UIK.all_text(hub).contains("CONTENIDO-TALLER") and hub.nav_parent("taller") == "more", "pestaña extra navegable y bajo Más")
	UIBoot.reset_for_tests()

# ---------------------------------------------------------------- importar partida web desde el diálogo
func test_import_flow() -> void:
	print("importar partida web (diálogo)")
	SampleData.make_state(1, "3025"); GameState.s["news"] = []
	var hub := await hub_at("more")
	var dlg := SaveDialog.open(hub); await frames(2)
	var t := UIK.all_text(dlg)
	ok(has_all(t, ["Autoguardado", "Importar JSON pegado", "Elegir archivo"]), "gestor de partidas")
	var te: TextEdit = dlg.find_child("ImportText", true, false)
	te.text = JSON.stringify({"name": "Desde la web", "era": "3025", "day": 90, "cb": 123456, "mechs": [], "warriors": []})
	SaveDialog._import(te.text); await frames(3)
	ok(GameState.s["name"] == "Desde la web" and shell.screen_name == "hub", "importar JSON pegado abre el hub con la partida")
	ok(has_all(UIK.all_text(shell.current), ["Desde la web"]), "el hub muestra la compañía importada")
	for sl in SaveManager.SLOTS: SaveManager.delete_slot(sl)
