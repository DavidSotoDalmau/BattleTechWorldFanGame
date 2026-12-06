class_name EUnit
extends RefCounted
## Pestaña Mi unidad completa (56-mi-unidad.js + 20-hub.js mechBay): mechs con piloto, reparar y vender; vehículos e infantería;
## hangar aeroespacial; naves (DropShips, JumpShip, WarShip) y almacén. Todo opera con las clases de scripts/economy/.
static var _anchors: Dictionary = {}

static func _jump(hub: HubScreen, key: String) -> void:
	var n: Control = _anchors.get(key)
	if n == null or not is_instance_valid(n) or hub == null: return
	hub.scroll.scroll_vertical = int(n.global_position.y - hub.scroll.global_position.y + hub.scroll.scroll_vertical - 10)

static func counts() -> Dictionary:
	var s := EcoUI.st(); Support.list(); Aero.list()
	var veh := 0; var inf := 0
	for x in s["sup"]: if x.get("kind") == "inf": inf += 1
	else: veh += 1
	var here := 0
	for m in s["mechs"]: if m.get("sys") == s["loc"]: here += 1
	return {"mechs": s["mechs"].size(), "here": here, "veh": veh, "inf": inf, "aero": s["aero"].size(), "ships": 1 + s.get("fleet", []).size() + (1 if s.get("js") else 0) + (1 if s.get("ws") else 0), "hulks": Warehouse.wh()["hulks"].size()}

static func _sec(key: String, title: String, sub := "") -> VBoxContainer:
	var v := EcoUI.section(title, sub)
	_anchors[key] = v
	return v

# ------------------------------------------------------------------------------------------------ cabecera
static func head(ctx: Dictionary) -> Control:
	var hub: HubScreen = ctx["hub"]
	_anchors.clear()
	var c := counts()
	var box := UIK.vbox(10)
	box.add_child(EcoUI.note(EcoUI.T("Todo lo que posees. Las compras se hacen en Mercado; aquí asignas pilotos, reparas y vendes.", "Everything you own. Purchases are made in Market; here you assign pilots, repair and sell.", "Alles, was dir gehört. Gekauft wird auf dem Markt; hier teilst du Piloten zu, reparierst und verkaufst.")))
	var row := UIK.flow(8)
	for j in [["mech", "Mechs", "Mechs", "Mechs", c["mechs"]], ["sup", "Vehículos e infantería", "Vehicles and infantry", "Fahrzeuge und Infanterie", c["veh"] + c["inf"]], ["aero", "Aeroespacial", "Aerospace", "Luft- und Raumfahrt", c["aero"]], ["ship", "Naves", "Ships", "Schiffe", c["ships"]]]:
		var key: String = j[0]
		var b := UIK.btn("%s  %d" % [EcoUI.T(j[1], j[2], j[3]), j[4]], func(): _jump(hub, key), "sm"); b.name = "Jump_" + key
		row.add_child(b)
	box.add_child(row)
	return box

# ------------------------------------------------------------------------------------------------ mechs
static func mech_bay(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var here: Array = []; var dmg := 0; var total := 0
	for m in s["mechs"]:
		if m.get("sys") == s["loc"]:
			here.append(m)
			var q := Warehouse.repair_quote(m)
			total += int(q["cost"])
			if q["work"] > 0: dmg += 1
	var box := _sec("mech", EcoUI.T("Bahía de mechs", "Mech bay", "Mech-Bucht"), EcoUI.T("%d mechs (%d aquí) · %d pilotos · %d técnicos", "%d mechs (%d here) · %d pilots · %d technicians", "%d Mechs (%d hier) · %d Piloten · %d Techniker") % [s["mechs"].size(), here.size(), s["warriors"].size(), int(s.get("techs", 0))])
	if dmg > 0:
		var c := UIK.card(true); var cb := UIK.cbox(c)
		cb.add_child(UIK.label(EcoUI.T("%d mech(s) con daños o sin munición", "%d mech(s) damaged or out of ammo", "%d Mech(s) beschädigt oder ohne Munition") % dmg, "Warn"))
		cb.add_child(UIK.label(EcoUI.T("Reparar todo: %s", "Repair all: %s", "Alles reparieren: %s") % EcoUI.C(total), "Sub"))
		var b := UIK.btn(EcoUI.T("Reparar todo", "Repair all", "Alles reparieren"), func(): EcoUI.done(Company.repair_all(true)), "smpri", "wrench"); b.name = "RepairAll"
		cb.add_child(b)
		box.add_child(c)
	if s["mechs"].is_empty(): box.add_child(EcoUI.empty_card(EcoUI.T("No tienes mechs. Compra uno en el mercado.", "You have no mechs. Buy one at the market.", "Du hast keine Mechs. Kaufe einen auf dem Markt.")))
	var g := EcoUI.grid(2)
	for m in s["mechs"]: g.add_child(mech_card(s, m))
	box.add_child(g)
	return box

static func pilot_label(s: Dictionary, w: Dictionary, m: Dictionary) -> String:
	var lbl := "%s%s (%d/%d%s)" % [w["name"], " ★" if w.get("pc", false) else "", int(w["g"]), int(w["p"]), (" · %d %s" % [int(w["w"]), EcoUI.T("her.", "wd.", "Verl.")]) if int(w.get("w", 0)) > 0 else ""]
	for o in s["mechs"]:
		if o != m and o.get("pilot") == w["id"]: lbl += " · " + EcoUI.T("en %s (se intercambian)", "in %s (swap)", "in %s (Tausch)") % EcoUI.mech_def(o["key"]).get("n", "?")
	return lbl

static func mech_card(s: Dictionary, m: Dictionary) -> Control:
	var d := EcoUI.mech_def(m["key"]); var here: bool = m.get("sys") == s["loc"]
	var q := Warehouse.repair_quote(m); var hp := EcoRules.st_hp(m["st"], m["key"])
	var card := UIK.card(); var cb := UIK.cbox(card); card.name = "Mech_%d" % int(m["id"])
	var h := UIK.hbox(14)
	h.add_child(EcoUI.thumb(m["key"], 80))
	var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var tl := UIK.hbox(8); tl.add_child(UIK.label(str(d.get("n", "?")), "H3")); tl.add_child(UIK.label(str(d.get("v", "")), "Sub"))
	if d.get("custom", false): tl.add_child(UIK.chip(EcoUI.T("diseño propio", "own design", "Eigenbau")))
	if d.get("clan", false): tl.add_child(UIK.chip("Clan"))
	if int(s.get("pcmech", -1)) == int(m["id"]): tl.add_child(UIK.chip("★ " + EcoUI.T("comandante", "commander", "Kommandant")))
	v.add_child(tl)
	var loc_note := "" if here else " · " + EcoUI.T("en %s", "at %s", "auf %s") % EcoWorld.sys_name(m.get("sys", ""))
	v.add_child(UIK.label("%d t · %s %s · %s %d%s" % [int(d.get("t", 0)), EcoUI.T("mov", "move", "Bew."), EcoUI.move_str(d), EcoUI.T("valor", "rating", "Wert"), EcoRules.rating(m["key"]), loc_note], "Warn" if not here else "Sub", true))
	v.add_child(UIK.label(EcoUI.weapon_summary(d.get("wp", [])), "Sub", true))
	h.add_child(v)
	h.add_child(UIK.btn(EcoUI.T("Detalle", "Detail", "Detail"), func(): MechDetail.open(m), "sm"))
	cb.add_child(h)
	cb.add_child(UIK.rowh(UIK.bar(hp), UIK.label("%d %%" % roundi(hp * 100.0), "Sub")))
	if here:
		var items: Array = [[null, EcoUI.T("— sin piloto —", "— no pilot —", "— kein Pilot —")]]
		for w in s["warriors"]: items.append([w["id"], pilot_label(s, w, m)])
		var row := UIK.hbox(8); row.add_child(UIK.label(EcoUI.T("Piloto", "Pilot", "Pilot"), "Sub"))
		var opt := UIK.option(items, m.get("pilot"), func(pid): Company.assign_pilot(m["id"], pid); SaveManager.autosave(); AppShell.refresh())
		opt.name = "Pilot"; opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row.add_child(opt); cb.add_child(row)
		var br := UIK.hbox(8)
		if q["work"] > 0:
			var txt := EcoUI.T("Reparación: %s · %d d", "Repair: %s · %d d", "Reparatur: %s · %d T") % [EcoUI.C(q["cost"]), int(q["days"])]
			if int(q.get("saved", 0)) > 0: txt += " · " + EcoUI.T("el almacén aporta %s", "warehouse supplies %s", "das Lager liefert %s") % EcoUI.C(q["saved"])
			cb.add_child(UIK.label(txt, "Sub", true))
			var rb := UIK.btn(EcoUI.T("Reparar", "Repair", "Reparieren"), func(): EcoUI.done(Company.repair(m["id"])), "sm", "wrench"); rb.name = "Repair"; rb.disabled = int(q["cost"]) > int(s["cb"])
			br.add_child(rb)
		else:
			cb.add_child(UIK.label(EcoUI.T("Operativo", "Operational", "Einsatzbereit"), "Ok"))
		var sb := UIK.btn(EcoUI.T("Vender · %s", "Sell · %s", "Verkaufen · %s") % EcoUI.C(Company.sell_price(m)), func(): EcoUI.confirm(EcoUI.T("Vender mech", "Sell mech", "Mech verkaufen"), "%s · %s" % [EcoRules.mech_name(m), EcoUI.C(Company.sell_price(m))], func(): EcoUI.done(Company.sell_mech(m["id"]))), "dan"); sb.name = "Sell"
		sb.theme_type_variation = "BtnSm"
		br.add_child(sb)
		cb.add_child(br)
	else:
		cb.add_child(UIK.label(EcoUI.T("Guardado en el hangar; no viaja contigo.", "Stored in the hangar; it does not travel with you.", "Im Hangar eingelagert; reist nicht mit dir."), "Sub", true))
	return card

# ------------------------------------------------------------------------------------------------ apoyo CityTech
static func support(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	Support.list()
	var c := counts()
	var box := _sec("sup", EcoUI.T("Vehículos e infantería", "Vehicles and infantry", "Fahrzeuge und Infanterie"), str(c["veh"] + c["inf"]))
	var ds: Dictionary = GameData.dropships.get(s.get("ds", "LEO"), {"n": "?"})
	box.add_child(EcoUI.note(EcoUI.T("Cabida de la flota: %d/%d. Mantenimiento: %s/mes. Desplegados en combate: hasta 4 (por defecto los 3 mejores).", "Fleet capacity: %d/%d. Upkeep: %s/month. Deployed in battle: up to 4 (the best 3 by default).", "Kapazität der Flotte: %d/%d. Unterhalt: %s/Monat. Im Gefecht eingesetzt: bis zu 4 (standardmäßig die besten 3).") % [s["sup"].size(), Support.cap(), EcoUI.C(Support.monthly())]))
	if s["sup"].is_empty(): box.add_child(EcoUI.empty_card(EcoUI.T("Aún no tienes apoyo. Compra vehículos e infantería en el Mercado.", "You have no support yet. Buy vehicles and infantry at the Market.", "Du hast noch keine Unterstützung. Kaufe Fahrzeuge und Infanterie auf dem Markt.")))
	var g := EcoUI.grid(2)
	for x in s["sup"]:
		var d := Support.def(x); var cond := Support.cond(x); var rc := Support.repair_cost(x); var inf: bool = x.get("kind") == "inf"
		var card := UIK.card(); var cb := UIK.cbox(card); card.name = "Sup_%d" % int(x["id"])
		var h := UIK.hbox(12); h.add_child(UIK.icon("pe" if inf else "mech", 30, UITheme.BRASS))
		var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var tl := UIK.hbox(8); tl.add_child(UIK.label(str(d.get("n", "?")), "H3")); tl.add_child(UIK.label(str(d.get("v", "")), "Sub")); v.add_child(tl)
		var vet := EcoUI.T("veteranos", "veterans", "Veteranen") if Support.crew(x)["g"] < 4 else EcoUI.T("regulares", "regulars", "Reguläre")
		var cur: int = int(x["st"]["n"]) if (x.get("st") != null and x["st"].get("n") != null) else int(d.get("n0", 0))
		var st_txt := (EcoUI.T("%d/%d soldados", "%d/%d soldiers", "%d/%d Soldaten") % [cur, int(d.get("n0", 0))]) if inf else (EcoUI.T("Estado %d %%", "Condition %d %%", "Zustand %d %%") % roundi(cond * 100.0))
		v.add_child(UIK.label("%s · %d %s · %s" % [st_txt, int(x.get("m", 0)), EcoUI.T("misión(es)", "mission(s)", "Einsatz/Einsätze"), vet], "Sub", true))
		h.add_child(v); cb.add_child(h); cb.add_child(UIK.bar(cond))
		var br := UIK.hbox(8)
		var on: bool = Support.deps.has(x["id"])
		var tb := UIK.btn(EcoUI.T("Desplegado", "Deployed", "Eingesetzt") if on else EcoUI.T("Reserva", "Reserve", "Reserve"), func(): Support.toggle_deploy(x["id"]); AppShell.refresh(), "smpri" if on else "sm"); tb.name = "Deploy"; tb.disabled = cond <= 0.1
		br.add_child(tb)
		var needs := Support.needs(x)
		var rb := UIK.btn("%s %s" % [EcoUI.T("Reponer bajas", "Replenish", "Auffüllen") if inf else EcoUI.T("Reparar", "Repair", "Reparieren"), EcoUI.C(rc) if needs else "(%s)" % EcoUI.T("intacto", "intact", "intakt")], func(): EcoUI.done(Support.repair(x["id"])), "sm"); rb.name = "Repair"; rb.disabled = not (needs and int(s["cb"]) >= rc)
		br.add_child(rb)
		var sb := UIK.btn("%s %s" % [EcoUI.T("Vender", "Sell", "Verkaufen"), EcoUI.C(Support.sell_price(x))], func(): EcoUI.confirm(EcoUI.T("Vender", "Sell", "Verkaufen"), "%s · %s" % [d.get("n", "?"), EcoUI.C(Support.sell_price(x))], func(): EcoUI.done(Support.sell(x["id"]))), "sm"); sb.name = "Sell"
		br.add_child(sb)
		cb.add_child(br); g.add_child(card)
	box.add_child(g)
	return box

# ------------------------------------------------------------------------------------------------ hangar aeroespacial
static func aero(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	Aero.list()
	var box := _sec("aero", EcoUI.T("Hangar aeroespacial", "Aerospace hangar", "Luft- und Raumfahrthangar"), str(s["aero"].size()))
	box.add_child(EcoUI.note(EcoUI.T("Bahías de cazas de la flota: %d/%d. Mantenimiento: %s/mes. Pilotos de reserva: %d.", "Fighter bays of the fleet: %d/%d. Upkeep: %s/month. Reserve pilots: %d.", "Jägerbuchten der Flotte: %d/%d. Unterhalt: %s/Monat. Reservepiloten: %d.") % [s["aero"].size(), Aero.cap(), EcoUI.C(Aero.monthly()), s["apool"].size()]))
	var top := UIK.hbox(8)
	var mb := UIK.btn(EcoUI.T("Misiones aéreas", "Air missions", "Luftmissionen"), func(): EAero.jobs_modal(), "smpri", "jet"); mb.name = "AirMissions"
	top.add_child(mb); box.add_child(top)
	if s["aero"].is_empty(): box.add_child(EcoUI.empty_card(EcoUI.T("Sin cazas aeroespaciales. Cómpralos en el Mercado.", "No aerospace fighters. Buy them at the Market.", "Keine Luft- und Raumjäger. Kaufe sie auf dem Markt.")))
	var g := EcoUI.grid(2)
	for a in s["aero"]: g.add_child(aero_card(s, a))
	box.add_child(g)
	return box

static func aero_card(s: Dictionary, a: Dictionary) -> Control:
	var d: Dictionary = Aero.AFT()[a["key"]]; var cond := Aero.cond(a); var rc := Aero.repair_cost(a); var p = a.get("pil")
	var card := UIK.card(); var cb := UIK.cbox(card); card.name = "Aero_%d" % int(a["id"])
	var h := UIK.hbox(12)
	if p != null: h.add_child(EcoUI.portrait(str(p["name"]), 56))
	else: h.add_child(UIK.icon("jet", 40, UITheme.BRASS))
	var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var tl := UIK.hbox(8); tl.add_child(UIK.label(str(d["n"]), "H3")); tl.add_child(UIK.label(str(d["v"]), "Sub")); v.add_child(tl)
	v.add_child(UIK.label(EcoUI.T("Estado %d %% · %d misión(es)", "Condition %d %% · %d mission(s)", "Zustand %d %% · %d Einsatz/Einsätze") % [roundi(cond * 100.0), int(a.get("m", 0))], "Sub", true))
	if p != null:
		var t := EcoUI.T("Piloto: %s · artillería %d · pilotaje %d", "Pilot: %s · gunnery %d · piloting %d", "Pilot: %s · Schießen %d · Fliegen %d") % [p["name"], int(p["g"]), int(p["p"])]
		if int(p.get("w", 0)) > 0: t += " · %d %s" % [int(p["w"]), EcoUI.T("herida(s)", "wound(s)", "Verletzung(en)")]
		if int(p.get("k", 0)) > 0: t += " · %d %s" % [int(p["k"]), EcoUI.T("derribo(s)", "kill(s)", "Abschuss/Abschüsse")]
		v.add_child(UIK.label(t, "Sub", true))
	else: v.add_child(UIK.label(EcoUI.T("Sin piloto", "No pilot", "Kein Pilot"), "Warn"))
	h.add_child(v); cb.add_child(h); cb.add_child(UIK.bar(cond))
	var br := UIK.hbox(8)
	if p == null:
		var pool: int = s["apool"].size()
		var hb := UIK.btn(EcoUI.T("Asignar piloto de la reserva", "Assign reserve pilot", "Reservepiloten zuteilen") if pool > 0 else EcoUI.T("Contratar piloto 30.000 C", "Hire pilot 30,000 C", "Piloten anheuern 30.000 C"), func(): EcoUI.done(Aero.hire_pilot(a["id"])), "smpri"); hb.name = "HirePilot"; hb.disabled = not (pool > 0 or int(s["cb"]) >= 30000)
		br.add_child(hb)
	var rb := UIK.btn("%s %s" % [EcoUI.T("Reparar", "Repair", "Reparieren"), EcoUI.C(rc) if rc > 0 else "(%s)" % EcoUI.T("intacto", "intact", "intakt")], func(): EcoUI.done(Aero.repair(a["id"])), "sm", "wrench"); rb.name = "Repair"; rb.disabled = not (rc > 0 and int(s["cb"]) >= rc)
	br.add_child(rb)
	var sb := UIK.btn("%s %s" % [EcoUI.T("Vender", "Sell", "Verkaufen"), EcoUI.C(Aero.sell_price(a))], func(): EcoUI.confirm(EcoUI.T("Vender caza", "Sell fighter", "Jäger verkaufen"), "%s · %s" % [d["n"], EcoUI.C(Aero.sell_price(a))], func(): EcoUI.done(Aero.sell(a["id"]))), "sm"); sb.name = "Sell"
	br.add_child(sb)
	cb.add_child(br)
	return card

# ------------------------------------------------------------------------------------------------ naves y almacén
static func ships(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var box := _sec("ship", EcoUI.T("Naves", "Ships", "Schiffe"), "")
	var card := UIK.card(); var cb := UIK.cbox(card); card.name = "ShipsCard"
	cb.add_child(UIK.label(EcoUI.T("Tus naves", "Your ships", "Deine Schiffe"), "H3"))
	var ds: Dictionary = GameData.dropships.get(s.get("ds", "LEO"), {})
	cb.add_child(UIK.label(EcoUI.T("%s (DropShip): %s t · %d bahías de mechs · %d t de carga · empuje %s/%s g · tripulación %d", "%s (DropShip): %s t · %d mech bays · %d t cargo · thrust %s/%s g · crew %d", "%s (DropShip): %s t · %d Mech-Buchten · %d t Fracht · Schub %s/%s g · Besatzung %d") % [ds.get("n", "?"), U.fmt(float(ds.get("t", 0))), int(ds.get("bays", 0)), int(ds.get("cargo", 0)), Eco.ns(ds.get("g", 0)), Eco.ns(ds.get("gm", 0)), int(ds.get("crew", 0))], "", true))
	for k in s.get("fleet", []):
		var d: Dictionary = GameData.dropships.get(k, {})
		cb.add_child(UIK.label(EcoUI.T("%s (DropShip auxiliar): %d bahías · %d t de carga", "%s (auxiliary DropShip): %d bays · %d t cargo", "%s (Hilfs-DropShip): %d Buchten · %d t Fracht") % [d.get("n", k), int(d.get("bays", 0)), int(d.get("cargo", 0))], "Sub", true))
	cb.add_child(UIK.label(EcoUI.T("Capacidad total de la flota: %d mechs en %d DropShip(s).", "Total fleet capacity: %d mechs in %d DropShip(s).", "Gesamtkapazität der Flotte: %d Mechs auf %d DropShip(s).") % [Fleet.bays(), Fleet.keys().size()], "Sub", true))
	if s.get("js"):
		var j: Dictionary = EcoData.tab("JUMPS")[s["js"]]
		cb.add_child(UIK.label(EcoUI.T("JumpShip propio: %s (%d collar%s).", "Own JumpShip: %s (%d collar%s).", "Eigenes JumpShip: %s (%d Kragen).") % [j["n"], int(j["col"]), "es" if int(j["col"]) > 1 else ""], "Sub", true))
	else:
		cb.add_child(UIK.label(EcoUI.T("Sin JumpShip propio: contratas pasaje comercial en cada trayecto.", "No own JumpShip: you hire commercial passage on every trip.", "Kein eigenes JumpShip: du buchst auf jeder Reise kommerzielle Passage."), "Sub", true))
	cb.add_child(UIK.label(EcoUI.T("Mantenimiento mensual de las naves: %s", "Monthly ship upkeep: %s", "Monatlicher Schiffsunterhalt: %s") % EcoUI.C(Fleet.ship_monthly()), "Sub", true))
	var yb := UIK.btn(EcoUI.T("Astillero", "Shipyard", "Werft"), func(): hub.go_tab("shipyard"), "sm", "ship"); yb.name = "Shipyard"
	cb.add_child(yb)
	box.add_child(card)
	if s.get("ws") != null: box.add_child(EShipyard.warship_card())
	box.add_child(warehouse_card())
	return box

static func warehouse_card() -> Control:
	var w := Warehouse.wh()
	var card := UIK.card(); var cb := UIK.cbox(card); card.name = "WarehouseCard"
	var val := roundi(Warehouse.part_val(w) * 0.4)
	var t := UIK.vbox(2)
	t.add_child(UIK.label(EcoUI.T("Almacén", "Warehouse", "Lager"), "H3"))
	t.add_child(UIK.label(EcoUI.T("%d chasis · piezas por valor de %s · espacio %d/%d", "%d hulks · parts worth %s · space %d/%d", "%d Wracks · Teile im Wert von %s · Platz %d/%d") % [w["hulks"].size(), EcoUI.C(val), Warehouse.wh_used_n(), Warehouse.wh_cap()], "Sub", true))
	var ob := UIK.btn(EcoUI.T("Abrir", "Open", "Öffnen"), func(): EWarehouse.open(), "smpri", "ma"); ob.name = "OpenWarehouse"
	cb.add_child(UIK.rowh(t, ob))
	return card
