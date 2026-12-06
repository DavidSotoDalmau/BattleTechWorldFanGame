class_name SheetDialog
extends RefCounted
## Fichas MechWarrior (29-mw-fichas.js): lista de la plantilla con roles, hoja de personaje (atributos, habilidades, rasgos, historia de vida,
## Suerte), entrenamiento con XP, vista previa y contratación de reclutas.

static func portrait(name: String, px: int) -> TextureRect:
	var t := TextureRect.new(); t.texture = UIGfx.portrait(name, px * 2); t.custom_minimum_size = Vector2(px, px)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	return t

static func mech_of(w: Dictionary) -> String:
	for m in GameState.s.get("mechs", []):
		if m.get("pilot") == w["id"]: return RulesAdapter.mech_name(m)
	return SWC.T("sin mech", "no mech", "kein Mech")

## Lista de la plantilla con roles
static func open_list() -> SWC.Win:
	return SWC.win(SWC.T("Fichas MechWarrior", "MechWarrior sheets", "MechWarrior-Akten"), func(win): roster(win.box, func(): win.refresh()), {"width": 980})

static func roster(box: VBoxContainer, on_change: Callable) -> void:
	var s := GameState.s
	box.add_child(roles_card(on_change))
	for w in s["warriors"]:
		var card := UIK.card(w.get("pc", false)); var cb := UIK.cbox(card)
		var h := UIK.hbox(14); h.add_child(portrait(w["name"], 72))
		var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		v.add_child(UIK.label(w["name"] + (" ★" if w.get("pc", false) else ""), "H3"))
		v.add_child(UIK.label("%s %d / %s %d · %s" % [SWC.T("Artillería", "Gunnery", "Schießen"), int(w["g"]), SWC.T("Pilotaje", "Piloting", "Pilotieren"), int(w["p"]), mech_of(w)], "Sub", true))
		if int(w.get("w", 0)) > 0: v.add_child(UIK.label(SWC.T("%d herida(s)", "%d wound(s)", "%d Verwundung(en)") % int(w["w"]), "Warn"))
		h.add_child(v)
		var wid: Variant = w["id"]
		var b := UIK.btn(SWC.T("Ficha", "Sheet", "Akte"), func(): open(Fichas.warrior_by_id(wid)), "smpri", "pe"); b.name = "Sheet_%s" % str(wid)
		h.add_child(b); cb.add_child(h); box.add_child(card)

## Funciones de la compañía (comandante, negociador, médico, navegante, jefe técnico)
static func roles_card(on_change: Callable) -> Control:
	var card := UIK.card(); var cb := UIK.cbox(card)
	cb.add_child(UIK.label(SWC.T("Funciones en la compañía", "Company roles", "Aufgaben in der Kompanie"), "H3"))
	var roles: Dictionary = GameState.s.get("roles", {})
	for r in Fichas.ROLES:
		var key: String = r[0]
		var row := UIK.hbox(10)
		var l := UIK.label("%s · %s" % [UITr.t(str(r[1])), UITr.t(str(Fichas.SKL()[r[2]][0]))], "Sub"); l.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row.add_child(l)
		var pick := SWC.warrior_picker(roles.get(key), func(id): 
			var res := Fichas.set_role(key, id)
			if not res.get("ok", false): AppShell.toast(UITr.t(str(res.get("msg", ""))), "warn")
			SWC.save(); on_change.call())
		pick.name = "Role_" + key; pick.custom_minimum_size = Vector2(260, 0); pick.disabled = key == "cmd"
		row.add_child(pick); cb.add_child(row)
	return card

## Hoja de personaje. `recruit` = vista previa de un recluta (sin entrenar, con botón de contratar).
static func open(w: Variant, recruit := false) -> SWC.Win:
	if w == null: return null
	var wd: Dictionary = w
	return SWC.win("%s%s" % [wd["name"], " ★" if wd.get("pc", false) else ""], func(win): _build(win, wd, recruit), {"width": 1040})

static func _build(win: SWC.Win, w: Dictionary, recruit: bool) -> void:
	var box := win.box
	var sd := Fichas.sheet_data(w, recruit)
	var head := UIK.hbox(18)
	head.add_child(portrait(w["name"], 120))
	var hv := UIK.vbox(4); hv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	if str(w.get("call", "")) != "": hv.add_child(UIK.label("«%s»" % str(w["call"]), "Brass"))
	hv.add_child(UIK.label("%s %d · %s %d · XP %d" % [SWC.T("Artillería", "Gunnery", "Schießen"), int(sd["g"]), SWC.T("Pilotaje", "Piloting", "Pilotieren"), int(sd["p"]), int(sd["xp"])], "H3"))
	hv.add_child(UIK.label("%s %d/%d · %s" % [SWC.T("Suerte", "Edge", "Glück"), int(sd["edge"]), int(sd["edge_max"]), mech_of(w)], "Sub"))
	if int(sd["w"]) > 0: hv.add_child(UIK.label(SWC.T("%d herida(s)", "%d wound(s)", "%d Verwundung(en)") % int(sd["w"]), "Warn"))
	head.add_child(hv)
	if recruit:
		var cost := Fichas.recruit_cost(w)
		var wid: Variant = w["id"]
		var hb := UIK.btn(SWC.T("Contratar · %s C", "Hire · %s C", "Einstellen · %s C") % SWC.fmt(cost), func():
			var r := Fichas.hire(wid)
			AppShell.toast_result(r)
			if r.get("ok", false): win.close(); SWC.save(); SWC.refresh_hub(), "pri")
		hb.name = "HireBtn"; hb.disabled = cost > int(GameState.s["cb"]); head.add_child(hb)
	box.add_child(head)
	box.add_child(UIK.hsep())
	var cols := HBoxContainer.new(); cols.add_theme_constant_override("separation", 24); cols.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	# atributos
	var ca := UIK.vbox(6); ca.custom_minimum_size = Vector2(300, 0)
	ca.add_child(UIK.label(SWC.T("Atributos", "Attributes", "Attribute"), "H3"))
	for a in sd["attrs"]:
		var ad: Dictionary = a
		var row := UIK.hbox(8)
		var nl := UIK.label(UITr.t(str(ad["name"])), "Sub"); nl.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row.add_child(nl)
		row.add_child(_pips(int(ad["v"]), 10))
		row.add_child(UIK.label(str(ad["v"]), "Brass"))
		if not recruit:
			var ab := UIK.btn("+%d" % int(ad["cost"]) if not ad["max"] else "—", func(): if Fichas.train_attr(w, str(ad["a"])): SWC.save(); win.refresh(), "sm")
			ab.disabled = not ad["can"]; ab.name = "TrainAttr_" + str(ad["a"]); ab.tooltip_text = SWC.T("Subir con %d XP", "Raise for %d XP", "Für %d XP steigern") % int(ad["cost"])
			row.add_child(ab)
		ca.add_child(row)
	ca.add_child(UIK.label(SWC.T("Rasgos", "Traits", "Eigenschaften"), "H3"))
	if sd["traits"].is_empty(): ca.add_child(UIK.label(SWC.T("Ninguno", "None", "Keine"), "Sub"))
	for t in sd["traits"]:
		var tl := UIK.label("%s — %s" % [UITr.t(str(t["n"])), UITr.t(str(t["d"]))], "Sub", true); ca.add_child(tl)
	cols.add_child(ca)
	# habilidades
	var cs := UIK.vbox(6); cs.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cs.add_child(UIK.label(SWC.T("Habilidades", "Skills", "Fertigkeiten"), "H3"))
	var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 20); grid.add_theme_constant_override("v_separation", 6); grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for sk in sd["skills"]:
		var skd: Dictionary = sk
		var row2 := UIK.hbox(8); row2.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var nl2 := UIK.label("%s (%s)" % [UITr.t(str(skd["name"])), str(skd["attr"])], "Ok" if int(skd["level"]) >= 4 else ("" if int(skd["level"]) > 0 else "Sub")); nl2.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row2.add_child(nl2)
		row2.add_child(_pips(int(skd["level"]), 7))
		if not recruit:
			var kb := UIK.btn("+%d" % int(skd["cost"]) if not skd["max"] else "—", func(): if Fichas.train_skill(w, str(skd["k"])): SWC.save(); win.refresh(), "sm")
			kb.disabled = not skd["can"]; kb.name = "TrainSkill_" + str(skd["k"]); kb.tooltip_text = SWC.T("Entrenar con %d XP", "Train for %d XP", "Für %d XP trainieren") % int(skd["cost"])
			row2.add_child(kb)
		grid.add_child(row2)
	cs.add_child(grid)
	cols.add_child(cs)
	box.add_child(cols)
	var life: Array = sd.get("life", [])
	if not life.is_empty():
		box.add_child(UIK.hsep())
		box.add_child(UIK.label(SWC.T("Historia de vida", "Life story", "Lebenslauf"), "H3"))
		var lv := UIK.vbox(3)
		for l in life: lv.add_child(UIK.label(UITr.t(str(l)), "Sub", true))
		box.add_child(lv)

static func _pips(v: int, mx: int) -> Control:
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 3); h.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	for i in mx:
		var r := ColorRect.new(); r.custom_minimum_size = Vector2(10, 14); r.color = UITheme.BRASS if i < v else UITheme.LINE; h.add_child(r)
	return h

## Secciones de la pestaña Personal
static func people_section(ctx: Dictionary) -> Control:
	var box := UIK.vbox(10)
	var card := UIK.card(); var cb := UIK.cbox(card)
	var left := UIK.vbox(2)
	left.add_child(UIK.label(SWC.T("Fichas y funciones", "Sheets and roles", "Akten und Aufgaben"), "H3"))
	left.add_child(UIK.label(SWC.T("Habilidades, entrenamiento con XP y funciones de la compañía (negociador, médico, navegante, jefe técnico).", "Skills, XP training and company roles (negotiator, medic, navigator, chief tech).", "Fertigkeiten, XP-Training und Aufgaben (Verhandler, Arzt, Navigator, Cheftechniker)."), "Sub", true))
	var b := UIK.btn(SWC.T("Abrir fichas", "Open sheets", "Akten öffnen"), func(): open_list(), "smpri", "pe"); b.name = "OpenSheets"
	cb.add_child(UIK.rowh(left, b))
	box.add_child(card)
	return box

static func recruits_section(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var box := UIK.vbox(10)
	box.add_child(UIK.label(SWC.T("Reclutas disponibles", "Available recruits", "Verfügbare Rekruten"), "H3"))
	var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 12); grid.add_theme_constant_override("v_separation", 12); grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for w in s.get("recruits", []):
		var card := UIK.card(); var cb := UIK.cbox(card)
		var h := UIK.hbox(14); h.add_child(portrait(w["name"], 72))
		var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		v.add_child(UIK.label(w["name"], "H3"))
		v.add_child(UIK.label("%s %d / %s %d" % [SWC.T("Artillería", "Gunnery", "Schießen"), int(w["g"]), SWC.T("Pilotaje", "Piloting", "Pilotieren"), int(w["p"])], "Sub"))
		var f := UIK.flow(6)
		for sk in CityAdapter.skill_chips(w, 4): f.add_child(UIK.chip("%s %d" % [UITr.t(str(Fichas.SKL().get(sk[0], [sk[0]])[0])), sk[1]]))
		v.add_child(f)
		h.add_child(v); cb.add_child(h)
		var row := UIK.hbox(8)
		var cost := Fichas.recruit_cost(w)
		var wid: Variant = w["id"]
		row.add_child(UIK.btn(SWC.T("Ver ficha", "View sheet", "Akte ansehen"), func():
			for x in GameState.s["recruits"]:
				if x["id"] == wid: open(x, true), "sm", "search"))
		var hb := UIK.btn(SWC.T("Contratar · %s C", "Hire · %s C", "Einstellen · %s C") % SWC.fmt(cost), func():
			var r := Fichas.hire(wid); AppShell.toast_result(r)
			if r.get("ok", false): SWC.save(); SWC.refresh_hub(), "smpri")
		hb.disabled = cost > int(s["cb"]); hb.name = "Hire_%s" % str(wid)
		row.add_child(hb); cb.add_child(row)
		grid.add_child(card)
	if s.get("recruits", []).is_empty():
		var c := UIK.card(); UIK.cbox(c).add_child(UIK.label(SWC.T("No hay reclutas ahora.", "No recruits right now.", "Derzeit keine Rekruten."), "Sub")); box.add_child(c)
	box.add_child(grid)
	return box
