class_name CareerCard
extends RefCounted
## Tarjeta «Carrera» de la sala de control (40-carrera.js): rango, empleador, progreso de ascenso, ahorro para independizarse, mech de reserva
## y la ventana de independizarse (Career.found).

static func section(ctx: Dictionary) -> Control:
	var c: Dictionary = Career.card()
	if c.is_empty(): return null
	var card := UIK.card(true); var cb := UIK.cbox(card)
	var h := UIK.hbox(12)
	h.add_child(UIK.icon("flag", 28, UITheme.BRASS))
	var v := UIK.vbox(0); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_child(UIK.label("%s · %s" % [UITr.t(str(c["rank_name"])), UITr.t(str(c["emp"]))], "H3"))
	v.add_child(UIK.label(UITr.t(str(c["command"])), "Sub", true))
	h.add_child(v)
	h.add_child(UIK.chip("%s C/mes" % SWC.fmt(c["sal"]), UITheme.BRASS)); h.add_child(UIK.chip("%d %%" % int(c["share"])))
	cb.add_child(h)
	if str(c["next"]) != "":
		cb.add_child(UIK.label(SWC.T("Próximo rango: %s (%d/%d misiones ganadas)", "Next rank: %s (%d/%d victories)", "Nächster Rang: %s (%d/%d Siege)") % [UITr.t(str(c["next"])), int(c["pts"]), int(c["next_pts"])], "Sub"))
		cb.add_child(UIK.bar(float(c["rank_progress"]) / 100.0, 8))
	cb.add_child(UIK.label(SWC.T("Ahorro para independizarte: %s de %s C", "Savings to go independent: %s of %s C", "Erspartes zur Selbstständigkeit: %s von %s C") % [SWC.fmt(c["savings"]), SWC.fmt(c["need"])], "Sub"))
	cb.add_child(UIK.bar(float(c["savings_pct"]) / 100.0, 8))
	var row := UIK.hbox(10)
	if c["spare"]:
		var sb := UIK.btn(SWC.T("Pedir mech de reserva", "Request a spare mech", "Reservemech anfordern"), func(): spare_dialog(), "pri", "mech"); sb.name = "SpareBtn"; row.add_child(sb)
	var fb := UIK.btn(SWC.T("Independizarse", "Go independent", "Selbstständig machen"), func(): found_dialog(), "smpri" if c["can_found"] else "sm", "flag"); fb.name = "FoundBtn"
	fb.disabled = not c["can_found"]; row.add_child(fb)
	cb.add_child(row)
	return card

static func spare_dialog() -> SWC.Win:
	return SWC.win(SWC.T("Mech de reserva", "Spare mech", "Reservemech"), func(w):
		var k: Variant = Career.cr()
		if k == null: return
		w.box.add_child(UIK.label(SWC.T("Tu unidad te asigna un mech prestado (tope de peso según tu rango: %d t).", "Your unit assigns you a loaned mech (weight cap by rank: %d t).", "Deine Einheit weist dir einen geliehenen Mech zu (Gewichtsgrenze nach Rang: %d t).") % Career.spare_cap(k), "Sub", true))
		var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 8); grid.add_theme_constant_override("v_separation", 8); grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		for key in Career.spare_list(k):
			var d: Dictionary = CityDeps.mechs_data()[key]
			var kk: String = key
			var b := UIK.btn("%s %s · %d t" % [d["n"], d.get("v", ""), int(d["t"])], func():
				if Career.spare_pick(kk): w.close(); SWC.save(); SWC.refresh_hub(), "sm")
			b.name = "Spare_" + kk; b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; grid.add_child(b)
		w.box.add_child(grid), {"width": 860})

static func found_dialog() -> SWC.Win:
	var info := Career.found_info()
	if info.is_empty(): return null
	return SWC.win(SWC.T("Independizarse", "Go independent", "Selbstständig machen"), func(w):
		w.box.add_child(UIK.label(SWC.T("Dejas %s, compras tu mech (%s) por %s C y fundas tu propia compañía. Los mechs y pilotos prestados se quedan en la unidad.", "You leave %s, buy your mech (%s) for %s C and found your own company. Loaned mechs and pilots stay with the unit.", "Du verlässt %s, kaufst deinen Mech (%s) für %s C und gründest deine eigene Kompanie. Geliehene Mechs und Piloten bleiben bei der Einheit.") % [UITr.t(str(info["emp"])), str(info["mech"]), SWC.fmt(info["price"])], "", true))
		w.box.add_child(UIK.label(SWC.T("Te quedarán %s C.", "You will have %s C left.", "Dir bleiben %s C.") % SWC.fmt(info["left"]), "Brass"))
		var e := LineEdit.new(); e.text = "Los Lobos Grises"; e.max_length = 28; e.name = "CompanyName"; w.box.add_child(e)
		var row := UIK.hbox(10); row.alignment = BoxContainer.ALIGNMENT_END
		row.add_child(UIK.btn(SWC.T("Cancelar", "Cancel", "Abbrechen"), func(): w.close()))
		var b := UIK.btn(SWC.T("Fundar la compañía", "Found the company", "Kompanie gründen"), func():
			var r := Career.found(e.text)
			if r.get("ok", false): w.close(); SWC.save(); SWC.refresh_hub(); AppShell.toast(SWC.T("¡Ahora eres independiente!", "You are now independent!", "Du bist jetzt selbstständig!"), "ok")
			else: AppShell.toast(SWC.T("No tienes fondos suficientes.", "Not enough funds.", "Nicht genug Geld."), "warn"), "pri")
		b.name = "FoundGo"; b.disabled = not info["can"]; row.add_child(b); w.box.add_child(row), {"width": 780})
