class_name CompanyTab
extends RefCounted
## Pestaña Compañía: sala de control con vista del planeta + consola de mandos, resumen de la unidad y almacén. (20-hub.js bridgeView/viewCompany)

static func bridge(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var loc: String = s["loc"]
	var box := UIK.vbox(12)
	var win := PanelContainer.new(); win.theme_type_variation = "CardHi"
	var sb := win.get_theme_stylebox("panel").duplicate() as StyleBoxFlat; sb.content_margin_left = 3; sb.content_margin_right = 3; sb.content_margin_top = 3; sb.content_margin_bottom = 3
	win.add_theme_stylebox_override("panel", sb); win.clip_contents = true
	var stage := Control.new(); stage.custom_minimum_size = Vector2(0, 400); stage.clip_contents = true
	var pv := PlanetView.new(); pv.set_anchors_preset(Control.PRESET_FULL_RECT); stage.add_child(pv)
	pv.setup(loc, WorldAdapter.st_bits(loc, s) > 0)
	# rótulos del puente
	var own := WorldAdapter.own(loc, s)
	var bl := UIK.vbox(0); bl.position = Vector2(34, 262)
	bl.add_child(UIK.label(UIK.T("SISTEMA", "SYSTEM", "SYSTEM"), "Sub"))
	bl.add_child(UIK.label(WorldAdapter.sys_name(loc), "H1"))
	var fl := UIK.label(WorldAdapter.fac_name(own) if own != "" else UIK.T("Sin dueño", "Unclaimed", "Herrenlos"), "Brass"); bl.add_child(fl)
	stage.add_child(bl)
	var tr := UIK.vbox(0); tr.set_anchors_preset(Control.PRESET_TOP_LEFT); tr.position = Vector2(34, 24)
	tr.add_child(UIK.label(UIK.T("FECHA", "DATE", "DATUM"), "Sub")); tr.add_child(UIK.label(WorldAdapter.date_str(s), "H2"))
	tr.add_child(UIK.label(WorldAdapter.era_name(WorldAdapter.dkey(s)), "Sub"))
	stage.add_child(tr)
	win.add_child(stage); box.add_child(win)
	# placa de la nave
	var ds: Dictionary = GameData.dropships.get(s.get("ds", "LEO"), {"n": "?", "t": 0, "bays": 0})
	var plate := UIK.card(); var pb := UIK.cbox(plate)
	var js_txt := ""
	if s.get("js"): js_txt = " · JumpShip"
	var fk := WorldAdapter.fleet_keys(s)
	var nm := UIK.label("%s" % ds["n"], "H3")
	var sub := UIK.label("DropShip · %s t · %d %s%s%s" % [U.fmt(ds["t"]), WorldAdapter.fleet_bays(s), UIK.T("bahías", "bays", "Buchten"), (" (%d %s)" % [fk.size(), UIK.T("naves", "ships", "Schiffe")]) if fk.size() > 1 else "", js_txt], "Sub")
	var h := UIK.hbox(14); h.add_child(UIK.icon("ship", 30, UITheme.BRASS)); h.add_child(nm); h.add_child(sub); pb.add_child(h)
	box.add_child(plate)
	# consola de mandos
	var act: Variant = null
	for c in s.get("contracts", []): if c.get("id") == s.get("active"): act = c
	var out := not CityAdapter.can_go_out(s)
	var row := UIK.hbox(12)
	row.add_child(ConsoleKey.make("mp", UIK.T("Navegar", "Navigate", "Navigieren"), UIK.T("Trazar ruta de salto", "Plot a jump route", "Sprungroute planen"), UITheme.OK, func(): hub.go_tab("map")))
	var csub := UIK.T("%d ofertas · contrato activo" % s["contracts"].size(), "%d offers · active contract" % s["contracts"].size(), "%d Angebote · Vertrag aktiv" % s["contracts"].size()) if act else UIK.T("%d ofertas · sin contrato activo" % s["contracts"].size(), "%d offers · no active contract" % s["contracts"].size(), "%d Angebote · kein aktiver Vertrag" % s["contracts"].size())
	row.add_child(ConsoleKey.make("ct", UIK.T("Contratos", "Contracts", "Verträge"), csub, UITheme.WARN if act else UITheme.OK, func(): hub.go_tab("contracts")))
	var go_city := func():
		if not CityAdapter.go_out(): AppShell.toast(UIK.T("La ciudad aún no está enlazada (módulo city).", "The city is not linked yet (city module).", "Die Stadt ist noch nicht verknüpft (city-Modul)."), "warn")
	var city_sub := UIK.T("Ya has salido hoy", "Already out today", "Heute schon draußen") if out else UIK.T("Mapa del distrito: 3 visitas (1 día)", "District map: 3 visits (1 day)", "Distriktkarte: 3 Besuche (1 Tag)")
	row.add_child(ConsoleKey.make("city", UIK.T("Salir a la ciudad", "Go into the city", "In die Stadt"), city_sub, UITheme.ENEMY if out else UITheme.OK, go_city, out))
	var wait := PanelContainer.new(); wait.theme_type_variation = "Card"; wait.size_flags_horizontal = Control.SIZE_EXPAND_FILL; wait.custom_minimum_size = Vector2(300, 118)
	var wv := UIK.vbox(6)
	var wt := UIK.hbox(10); wt.add_child(UIK.icon("wait", 28, UITheme.BRASS)); wt.add_child(UIK.label(UIK.T("Esperar", "Wait", "Warten"), "H3")); wv.add_child(wt)
	var wb := UIK.hbox(8); wb.add_child(UIK.btn(UIK.T("1 día", "1 day", "1 Tag"), func(): _wait(hub, 1), "sm")); wb.add_child(UIK.btn(UIK.T("1 semana", "1 week", "1 Woche"), func(): _wait(hub, 7), "sm")); wv.add_child(wb)
	wait.add_child(wv); row.add_child(wait)
	box.add_child(row)
	return box

static func _wait(hub: HubScreen, n: int) -> void:
	var s := GameState.s
	s["day"] = int(s["day"]) + n
	Hooks.emit("ui:days_passed", [n])
	hub.act({"ok": true, "msg": UIK.T("Pasan %d día(s)." % n, "%d day(s) pass." % n, "%d Tag(e) vergehen." % n)})

static func unit_summary(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var c := EconomyAdapter.unit_counts(s)
	var dmg := 0
	for m in s["mechs"]: if m.get("sys") == s["loc"] and EconomyAdapter.repair_quote(m)["work"] > 0: dmg += 1
	var box := UIK.vbox(8)
	var t := UIK.hbox(10); t.add_child(UIK.label(UIK.T("Mi unidad", "My unit", "Meine Einheit"), "H3"))
	t.add_child(UIK.label("%d mechs · %d %s · %d %s" % [s["mechs"].size(), s["warriors"].size(), UIK.T("pilotos", "pilots", "Piloten"), int(s.get("techs", 0)), UIK.T("técnicos", "technicians", "Techniker")], "Sub"))
	box.add_child(t)
	var card := UIK.card(); var cb := UIK.cbox(card)
	var line := "%d mechs · %d %s · %d %s · %d %s · %d %s" % [c["mechs"], c["veh"], UIK.T("vehículos", "vehicles", "Fahrzeuge"), c["inf"], UIK.T("infantería", "infantry", "Infanterie"), c["aero"], UIK.T("cazas", "fighters", "Jäger"), c["ships"], UIK.T("naves", "ships", "Schiffe")]
	if dmg > 0: line += " · %d %s" % [dmg, UIK.T("por reparar", "to repair", "zu reparieren")]
	var l := UIK.label(line, "Warn" if dmg > 0 else "Sub", true)
	cb.add_child(UIK.rowh(l, UIK.btn(UIK.T("Gestionar", "Manage", "Verwalten"), func(): hub.go_tab("unit"), "smpri")))
	# fila de miniaturas
	var thumbs := UIK.flow(10)
	for m in s["mechs"]:
		var tr := TextureRect.new(); tr.texture = UIGfx.mech_thumb(m["key"], 192); tr.custom_minimum_size = Vector2(76, 76); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.tooltip_text = RulesAdapter.mech_name(m)
		thumbs.add_child(tr)
	cb.add_child(thumbs)
	box.add_child(card)
	return box

static func warehouse(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var w := EconomyAdapter.warehouse(s)
	var card := UIK.card(); var cb := UIK.cbox(card)
	cb.add_child(UIK.label(UIK.T("Almacén", "Warehouse", "Lager"), "H3"))
	cb.add_child(UIK.label(UIK.T("Cascos recuperados: %d · tipos de repuestos: %d · valor estimado %s C", "Salvaged hulks: %d · spare part types: %d · estimated value %s C", "Geborgene Wracks: %d · Ersatzteilarten: %d · geschätzter Wert %s C") % [w["hulks"], w["parts"], U.fmt(w["value"])], "Sub", true))
	return card
