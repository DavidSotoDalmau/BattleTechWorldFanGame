class_name UnitTab
extends RefCounted
## Pestaña Mi unidad: bahía de mechs (pilotos, reparar, vender), vehículos e infantería, aeroespacial y naves. (56-mi-unidad.js)
static var _anchors: Dictionary = {}

static func head(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	_anchors.clear()
	var c := EconomyAdapter.unit_counts(s)
	var box := UIK.vbox(10)
	box.add_child(UIK.label(UIK.T("Todo lo que posees. Las compras se hacen en Mercado; aquí asignas pilotos, reparas y vendes.", "Everything you own. Purchases are made in Market; here you assign pilots, repair and sell.", "Alles, was dir gehört. Gekauft wird auf dem Markt; hier teilst du Piloten zu, reparierst und verkaufst."), "Sub", true))
	var row := UIK.flow(8)
	for j in [["mech", "Mechs", "Mechs", "Mechs", c["mechs"]], ["sup", "Vehículos e infantería", "Vehicles and infantry", "Fahrzeuge und Infanterie", c["veh"] + c["inf"]], ["aero", "Aeroespacial", "Aerospace", "Luft- und Raumfahrt", c["aero"]], ["ship", "Naves", "Ships", "Schiffe", c["ships"]]]:
		var key: String = j[0]
		row.add_child(UIK.btn("%s  %d" % [UIK.T(j[1], j[2], j[3]), j[4]], func(): _jump(hub, key), "sm"))
	box.add_child(row)
	return box

static func _jump(hub: HubScreen, key: String) -> void:
	var n: Control = _anchors.get(key)
	if n and is_instance_valid(n): hub.scroll.ensure_control_visible(n)
	if n and is_instance_valid(n): hub.scroll.scroll_vertical = int(n.global_position.y - hub.scroll.global_position.y + hub.scroll.scroll_vertical - 10)

static func _section(key: String, title: String, sub: String) -> VBoxContainer:
	var v := UIK.vbox(10)
	var h := UIK.hbox(10); h.add_child(UIK.label(title, "H3")); h.add_child(UIK.label(sub, "Sub")); v.add_child(h)
	_anchors[key] = v
	return v

static func mech_bay(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var here := 0; var total := 0; var dmg := 0
	for m in s["mechs"]:
		if m.get("sys") == s["loc"]:
			here += 1
			var q := EconomyAdapter.repair_quote(m)
			if q["work"] > 0: dmg += 1; total += q["cost"]
	var box := _section("mech", UIK.T("Bahía de mechs", "Mech bay", "Mech-Bucht"), UIK.T("%d mechs (%d aquí) · %d pilotos · %d técnicos", "%d mechs (%d here) · %d pilots · %d technicians", "%d Mechs (%d hier) · %d Piloten · %d Techniker") % [s["mechs"].size(), here, s["warriors"].size(), int(s.get("techs", 0))])
	if dmg > 0:
		var c := UIK.card(true); var cb := UIK.cbox(c)
		cb.add_child(UIK.label(UIK.T("%d mech(s) con daños o sin munición", "%d mech(s) damaged or out of ammo", "%d Mech(s) beschädigt oder ohne Munition") % dmg, "Warn"))
		cb.add_child(UIK.label(UIK.T("Reparar todo: %s C", "Repair all: %s C", "Alles reparieren: %s C") % U.fmt(total), "Sub"))
		var ids: Array = []
		for m in s["mechs"]: if m.get("sys") == s["loc"]: ids.append(m["id"])
		cb.add_child(UIK.btn(UIK.T("Reparar todo", "Repair all", "Alles reparieren"), func(): hub.act(EconomyAdapter.repair(ids)), "smpri", "wrench"))
		box.add_child(c)
	if s["mechs"].is_empty(): var e := UIK.card(); UIK.cbox(e).add_child(UIK.label(UIK.T("No tienes mechs. Compra uno en el mercado.", "You have no mechs. Buy one at the market.", "Du hast keine Mechs. Kaufe einen auf dem Markt."))); box.add_child(e)
	var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 12); grid.add_theme_constant_override("v_separation", 12); grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for m in s["mechs"]: grid.add_child(mech_card(s, hub, m))
	box.add_child(grid)
	return box

static func mech_card(s: Dictionary, hub: HubScreen, m: Dictionary) -> Control:
	var d := RulesAdapter.mech_data(m["key"]); var here: bool = m.get("sys") == s["loc"]
	var q := EconomyAdapter.repair_quote(m); var hp := RulesAdapter.st_hp(m["st"], m["key"])
	var card := UIK.card(); var cb := UIK.cbox(card)
	var h := UIK.hbox(14)
	var tr := TextureRect.new(); tr.texture = UIGfx.mech_thumb(m["key"], 160); tr.custom_minimum_size = Vector2(80, 80); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; h.add_child(tr)
	var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var tl := UIK.hbox(8); tl.add_child(UIK.label(str(d.get("n", "?")), "H3")); tl.add_child(UIK.label(str(d.get("v", "")), "Sub")); v.add_child(tl)
	var loc_note := "" if here else " · " + UIK.T("en %s", "at %s", "auf %s") % WorldAdapter.sys_name(m.get("sys", ""))
	v.add_child(UIK.label("%d t · %s %d/%d%s%s" % [d.get("t", 0), UIK.T("mov", "move", "Bew."), d.get("w", 0), ceili(float(d.get("w", 0)) * 1.5), ("/%d" % d["j"]) if d.get("j", 0) > 0 else "", loc_note], "Warn" if not here else "Sub"))
	h.add_child(v)
	h.add_child(UIK.btn(UIK.T("Detalle", "Detail", "Detail"), func(): MechDetail.open(m), "sm"))
	cb.add_child(h); cb.add_child(UIK.bar(hp))
	if here:
		var items: Array = [[null, UIK.T("— sin piloto —", "— no pilot —", "— kein Pilot —")]]
		for w in s["warriors"]:
			var lbl := "%s (%d/%d)%s" % [w["name"], w["g"], w["p"], " ★" if w.get("pc", false) else ""]
			for o in s["mechs"]: if o != m and o.get("pilot") == w["id"]: lbl += " · " + UIK.T("en ", "in ", "in ") + RulesAdapter.mech_name(o)
			items.append([w["id"], lbl])
		var row := UIK.hbox(8); row.add_child(UIK.label(UIK.T("Piloto", "Pilot", "Pilot"), "Sub"))
		var opt := UIK.option(items, m.get("pilot"), func(v2): EconomyAdapter.assign_pilot(m["id"], v2); SaveManager.autosave(); hub.refresh())
		opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row.add_child(opt); cb.add_child(row)
		if q["work"] > 0:
			cb.add_child(UIK.label(UIK.T("Reparación: %s C · %d d", "Repair: %s C · %d d", "Reparatur: %s C · %d T") % [U.fmt(q["cost"]), q["days"]], "Sub"))
			var br := UIK.hbox(8); br.add_child(UIK.btn(UIK.T("Reparar", "Repair", "Reparieren"), func(): hub.act(EconomyAdapter.repair([m["id"]])), "sm", "wrench")); cb.add_child(br)
		else: cb.add_child(UIK.label(UIK.T("Operativo", "Operational", "Einsatzbereit"), "Ok"))
		cb.add_child(UIK.btn(UIK.T("Vender · %s C", "Sell · %s C", "Verkaufen · %s C") % U.fmt(EconomyAdapter.sell_value(m)), func(): Dialogs.confirm(UIK.T("Vender mech", "Sell mech", "Mech verkaufen"), "%s · %s C" % [RulesAdapter.mech_name(m), U.fmt(EconomyAdapter.sell_value(m))], func(): hub.act(EconomyAdapter.sell_mech(m["id"])), true), "sm"))
	else:
		cb.add_child(UIK.label(UIK.T("Guardado en el hangar; no viaja contigo.", "Stored in the hangar; it does not travel with you.", "Im Hangar eingelagert; reist nicht mit dir."), "Sub"))
	return card

static func support(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var c := EconomyAdapter.unit_counts(s)
	var box := _section("sup", UIK.T("Vehículos e infantería", "Vehicles and infantry", "Fahrzeuge und Infanterie"), str(c["veh"] + c["inf"]))
	if s["sup"].is_empty(): var e := UIK.card(); UIK.cbox(e).add_child(UIK.label(UIK.T("Sin unidades de apoyo (módulo economy: apoyo CityTech).", "No support units (economy module: CityTech support).", "Keine Unterstützungseinheiten (Modul economy: CityTech-Unterstützung)."), "Sub", true)); box.add_child(e)
	for x in s["sup"]:
		var card := UIK.card(); var cb := UIK.cbox(card)
		var h := UIK.hbox(12); h.add_child(UIK.icon("mech" if x.get("kind") != "inf" else "pe", 30, UITheme.BRASS))
		h.add_child(UIK.label(str(x.get("name", x.get("key", "?"))), "H3"))
		h.add_child(UIK.chip(UIK.T("Infantería", "Infantry", "Infanterie") if x.get("kind") == "inf" else UIK.T("Vehículo", "Vehicle", "Fahrzeug")))
		cb.add_child(h); box.add_child(card)
	return box

static func aero(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var box := _section("aero", UIK.T("Hangar aeroespacial", "Aerospace hangar", "Luft- und Raumfahrthangar"), str(s["aero"].size()))
	if s["aero"].is_empty(): var e := UIK.card(); UIK.cbox(e).add_child(UIK.label(UIK.T("Sin cazas aeroespaciales.", "No aerospace fighters.", "Keine Luft- und Raumjäger."), "Sub")); box.add_child(e)
	for x in s["aero"]:
		var card := UIK.card(); var cb := UIK.cbox(card)
		var h := UIK.hbox(12); h.add_child(UIK.icon("jet", 30, UITheme.BRASS)); h.add_child(UIK.label(str(x.get("name", x.get("key", "?"))), "H3")); cb.add_child(h)
		box.add_child(card)
	return box

static func ships(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var box := _section("ship", UIK.T("Naves", "Ships", "Schiffe"), "")
	var card := UIK.card(); var cb := UIK.cbox(card)
	var ds: Dictionary = GameData.dropships.get(s["ds"], {})
	cb.add_child(UIK.label(UIK.T("%s (DropShip): %s t · %d bahías de mechs · %d t de carga · empuje %s/%s g · tripulación %d", "%s (DropShip): %s t · %d mech bays · %d t cargo · thrust %s/%s g · crew %d", "%s (DropShip): %s t · %d Mech-Buchten · %d t Fracht · Schub %s/%s g · Besatzung %d") % [ds.get("n", "?"), U.fmt(ds.get("t", 0)), ds.get("bays", 0), ds.get("cargo", 0), ds.get("g", 0), ds.get("gm", 0), ds.get("crew", 0)], "", true))
	for k in s.get("fleet", []):
		var d: Dictionary = GameData.dropships.get(k, {})
		cb.add_child(UIK.label(UIK.T("%s (DropShip auxiliar): %d bahías · %d t de carga", "%s (auxiliary DropShip): %d bays · %d t cargo", "%s (Hilfs-DropShip): %d Buchten · %d t Fracht") % [d.get("n", k), d.get("bays", 0), d.get("cargo", 0)], "Sub", true))
	cb.add_child(UIK.label(UIK.T("Capacidad total de la flota: %d mechs en %d DropShip(s).", "Total fleet capacity: %d mechs in %d DropShip(s).", "Gesamtkapazität der Flotte: %d Mechs auf %d DropShip(s).") % [WorldAdapter.fleet_bays(s), WorldAdapter.fleet_keys(s).size()], "Sub", true))
	cb.add_child(UIK.label(UIK.T("JumpShip propio: sí", "Own JumpShip: yes", "Eigenes JumpShip: ja") if s.get("js") else UIK.T("Sin JumpShip propio: contratas pasaje comercial en cada trayecto.", "No own JumpShip: you hire commercial passage on every trip.", "Kein eigenes JumpShip: du buchst auf jeder Reise kommerzielle Passage."), "Sub", true))
	box.add_child(card)
	box.add_child(CompanyTab.warehouse(ctx))
	return box
