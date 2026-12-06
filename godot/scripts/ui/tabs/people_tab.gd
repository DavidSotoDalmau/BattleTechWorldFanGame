class_name PeopleTab
extends RefCounted
## Pestaña Personal: pilotos (retratos procedurales, habilidades, entrenamiento), técnicos y reclutas.

static func portrait(name: String, px: int) -> TextureRect:
	var t := TextureRect.new(); t.texture = UIGfx.portrait(name, px * 2); t.custom_minimum_size = Vector2(px, px)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	return t

static func _chips(w: Dictionary) -> Control:
	var f := UIK.flow(6)
	for sk in CityAdapter.skill_chips(w, 4): f.add_child(UIK.chip("%s %d" % [UITr.t(str(sk[0])), sk[1]]))
	return f

static func crew(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var box := UIK.vbox(10)
	box.add_child(UIK.label(UIK.T("Pilotos de la compañía", "Company pilots", "Piloten der Kompanie"), "H3"))
	if s["warriors"].is_empty(): var c := UIK.card(); UIK.cbox(c).add_child(UIK.label(UIK.T("No tienes pilotos.", "You have no pilots.", "Du hast keine Piloten."), "")); box.add_child(c)
	var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 12); grid.add_theme_constant_override("v_separation", 12); grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for w in s["warriors"]:
		var card := UIK.card(w.get("pc", false)); var cb := UIK.cbox(card)
		var h := UIK.hbox(16)
		h.add_child(portrait(w["name"], 92))
		var v := UIK.vbox(4); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var nm := UIK.label(w["name"] + (" ★" if w.get("pc", false) else ""), "H3"); v.add_child(nm)
		var mech_txt := UIK.T("sin mech", "no mech", "kein Mech")
		for m in s["mechs"]: if m.get("pilot") == w["id"]: mech_txt = RulesAdapter.mech_name(m)
		v.add_child(UIK.label("%s %d / %s %d · %s" % [UIK.T("Artillería", "Gunnery", "Schießen"), w["g"], UIK.T("Pilotaje", "Piloting", "Pilotieren"), w["p"], mech_txt], "Sub", true))
		if int(w.get("w", 0)) > 0: v.add_child(UIK.label(UIK.T("%d herida(s)", "%d wound(s)", "%d Verwundung(en)") % int(w["w"]), "Warn"))
		v.add_child(_chips(w))
		h.add_child(v); cb.add_child(h)
		cb.add_child(UIK.label("XP %d" % int(w["xp"]), "Sub"))
		var row := UIK.hbox(8)
		for sk in [["g", UIK.T("Mejorar artillería", "Train gunnery", "Schießen trainieren")], ["p", UIK.T("Mejorar pilotaje", "Train piloting", "Pilotieren trainieren")]]:
			var lv := int(w[sk[0]]) - 1
			var cost: int = EconomyAdapter.XPC.get(lv, 0)
			var b := UIK.btn("%s · %d XP" % [sk[1], cost], func(): hub.act(EconomyAdapter.train(w["id"], sk[0])), "sm")
			b.disabled = lv < 0 or int(w["xp"]) < cost
			row.add_child(b)
		cb.add_child(row)
		grid.add_child(card)
	box.add_child(grid)
	return box

static func techs(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var card := UIK.card(); var cb := UIK.cbox(card)
	var left := UIK.vbox(2)
	left.add_child(UIK.label(UIK.T("Técnicos", "Technicians", "Techniker"), "H3"))
	left.add_child(UIK.label(UIK.T("%d técnicos en plantilla. Cada uno acelera las reparaciones.", "%d technicians on staff. Each speeds up repairs.", "%d Techniker angestellt. Jeder beschleunigt Reparaturen.") % int(s.get("techs", 0)), "Sub", true))
	cb.add_child(UIK.rowh(left, UIK.btn(UIK.T("Contratar · 30.000 C", "Hire · 30,000 C", "Einstellen · 30.000 C"), func(): hub.act(EconomyAdapter.hire_tech()), "smpri", "plus")))
	return card

static func recruits(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var box := UIK.vbox(10)
	box.add_child(UIK.label(UIK.T("Reclutas disponibles", "Available recruits", "Verfügbare Rekruten"), "H3"))
	var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 12); grid.add_theme_constant_override("v_separation", 12); grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for w in s.get("recruits", []):
		var card := UIK.card(); var cb := UIK.cbox(card)
		var h := UIK.hbox(14); h.add_child(portrait(w["name"], 72))
		var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		v.add_child(UIK.label(w["name"], "H3")); v.add_child(UIK.label("%s %d / %s %d" % [UIK.T("Artillería", "Gunnery", "Schießen"), w["g"], UIK.T("Pilotaje", "Piloting", "Pilotieren"), w["p"]], "Sub")); v.add_child(_chips(w))
		h.add_child(v); cb.add_child(h)
		var cost := EconomyAdapter.hire_cost(w)
		var b := UIK.btn(UIK.T("Contratar · %s C", "Hire · %s C", "Einstellen · %s C") % U.fmt(cost), func(): hub.act(EconomyAdapter.hire(w["id"])), "smpri"); b.disabled = cost > int(s["cb"])
		cb.add_child(b)
		grid.add_child(card)
	if s.get("recruits", []).is_empty(): var c := UIK.card(); UIK.cbox(c).add_child(UIK.label(UIK.T("No hay reclutas ahora.", "No recruits right now.", "Derzeit keine Rekruten."))); box.add_child(c)
	box.add_child(grid)
	return box
