class_name ChronicleScreen
extends RefCounted
## Crónica (28-cronica.js): época, guerra en curso y cronología de hechos ya ocurridos; ventana de información de sistema (política, frentes, equilibrio).

static func section(ctx: Dictionary) -> Control:
	var box := UIK.vbox(10)
	var head := UIK.card(true); var hb := UIK.cbox(head)
	var K := Universe.dkey()
	hb.add_child(UIK.label(Chronicle.era_name(), "H3"))
	var wn := Universe.war_name(K)
	if wn != "": hb.add_child(UIK.label(SWC.T("En curso: %s", "Ongoing: %s", "Laufend: %s") % wn, "Warn"))
	hb.add_child(UIK.label(SWC.T("Fecha: %s", "Date: %s", "Datum: %s") % Universe.date_str(), "Sub"))
	box.add_child(head)
	var q := LineEdit.new(); q.placeholder_text = SWC.T("Buscar en la crónica", "Search the chronicle", "Chronik durchsuchen"); q.custom_minimum_size = Vector2(420, 0); q.name = "ChronSearch"
	box.add_child(q)
	var list := UIK.vbox(8); box.add_child(list)
	var fill := func(f: String):
		UIK.clear(list)
		var n := 0
		for it in Chronicle.past():
			var e: Dictionary = it["e"]
			var t := UITr.t(str(e["t"])); var b := UITr.t(str(e["b"]))
			if f != "" and not (t + " " + b).to_lower().contains(f.to_lower()): continue
			var c := UIK.card(); var cb := UIK.cbox(c)
			cb.add_child(UIK.label(t, "H3")); cb.add_child(UIK.label(Chronicle.tl_date(e), "Sub")); cb.add_child(UIK.label(b, "", true))
			list.add_child(c); n += 1
		if n == 0: list.add_child(UIK.label(SWC.T("Sin entradas.", "No entries.", "Keine Einträge."), "Sub"))
	fill.call("")
	q.text_changed.connect(func(t: String): fill.call(t))
	return box

static func sys_dialog(id: String) -> SWC.Win:
	return SWC.win(Universe.sys_name(id), func(w):
		var s := GameState.s; var o := Universe.own(id)
		var q := Universe.sys(id)
		w.box.add_child(UIK.label("%s · %s %s · %s %s" % [Universe.fac_name(o) if o != "" else SWC.T("Sin dueño", "Unclaimed", "Herrenlos"), SWC.T("población", "population", "Bevölkerung"), SWC.fmt(Universe.pop(id)), SWC.T("estrella", "star", "Stern"), str(q.get("sp", ""))], "Brass", true))
		if o != "" and Politics.repf().has(o):
			w.box.add_child(UIK.label("%s %s: %d (%s)" % [SWC.T("Tu reputación con", "Your reputation with", "Dein Ruf bei"), Politics.pol_name(o), int(Politics.val(o)), Politics.tier(Politics.val(o))], "Sub"))
		for l in Fronts.sys_ctx(id): w.box.add_child(SWC.rich(str(l)))
		for l in Balance.line(id): w.box.add_child(SWC.rich(str(l)))
		var nc := 0
		for c in s.get("contracts", []): if c["sys"] == id: nc += 1
		w.box.add_child(UIK.label(SWC.T("Contratos aquí: %d", "Contracts here: %d", "Verträge hier: %d") % nc, "Sub"))
		if Universe.truthy(s.get("conq", {}).get(id)): w.box.add_child(UIK.label(SWC.T("Mundo de tu reino.", "A world of your realm.", "Welt deines Reichs."), "Ok")), {"width": 760})

static func map_section(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var id: String = str(s.get("sel", s.get("loc", "")))
	if id == "" or Universe.sys(id).is_empty(): return null
	var b := UIK.btn(SWC.T("Ficha política de %s", "Political file on %s", "Politische Akte zu %s") % Universe.sys_name(id), func(): sys_dialog(id), "sm", "scroll"); b.name = "SysInfoBtn"
	return b
