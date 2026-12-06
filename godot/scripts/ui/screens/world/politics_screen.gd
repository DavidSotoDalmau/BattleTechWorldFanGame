class_name PoliticsScreen
extends RefCounted
## Política y reputación (49-politica.js): reputación con cada facción, medallas, títulos, feudos, reino y conquista de mundos.
## Y la Liga Estelar (50-liga.js): requisitos, donaciones, Consejo con votos, tributo y secesión.

static func _bar(v: float) -> Control:
	var b := UIK.bar((v + 100.0) / 200.0, 8)
	return b

static func politics(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var P := Politics.pol()
	var box := UIK.vbox(12)
	var card := UIK.card(true); var cb := UIK.cbox(card)
	cb.add_child(UIK.label(SWC.T("Reputación con las facciones", "Reputation with factions", "Ruf bei den Fraktionen"), "H3"))
	for code in Politics.repf():
		var v := Politics.val(str(code))
		var row := UIK.hbox(10)
		var l := UIK.label(Politics.pol_name(str(code)), ""); l.custom_minimum_size = Vector2(260, 0); row.add_child(l)
		row.add_child(_bar(v))
		row.add_child(UIK.label("%d · %s" % [int(v), Politics.tier(v)], "Brass" if v >= 30 else ("Bad" if v < -20 else "Sub")))
		cb.add_child(row)
	box.add_child(card)
	# medallas, títulos, feudos
	var hc := UIK.card(); var hb := UIK.cbox(hc)
	hb.add_child(UIK.label(SWC.T("Honores", "Honours", "Ehren"), "H3"))
	var MEDT: Array = WorldData.C["MEDT"]; var TITT: Array = WorldData.C["TITT"]
	if P["medals"].is_empty() and P["titles"].is_empty() and P["fiefs"].is_empty(): hb.add_child(UIK.label(SWC.T("Aún sin condecoraciones, títulos ni feudos.", "No decorations, titles or fiefs yet.", "Noch keine Auszeichnungen, Titel oder Lehen."), "Sub"))
	for m in P["medals"]: hb.add_child(UIK.label("%s — %s" % [Universe.lt(MEDT[int(m["t"])][1]), Politics.pol_name(str(m["f"]))], ""))
	for k in P["titles"]: hb.add_child(UIK.label("%s — %s (%s C/mes)" % [Universe.lt(TITT[int(P["titles"][k])][3]), Politics.pol_name(str(k)), SWC.fmt(TITT[int(P["titles"][k])][2])], "Ok"))
	for f in P["fiefs"]: hb.add_child(UIK.label("%s %s — %s (%s C/mes)" % [SWC.T("Feudo", "Fief", "Lehen"), Universe.sys_name(str(f["sys"])), Politics.pol_name(str(f["f"])), SWC.fmt(Politics.fief_inc(str(f["sys"])))], ""))
	box.add_child(hc)
	# reino y conquista
	var rc := UIK.card(); var rb := UIK.cbox(rc)
	rb.add_child(UIK.label(SWC.T("Reino y conquista", "Realm and conquest", "Reich und Eroberung"), "H3"))
	if P["realm"] != null:
		var inc := 0
		for k in P["realm"]["planets"]: inc += Politics.tax_inc(str(k))
		rb.add_child(UIK.label("%s: %d %s · %s C/mes" % [str(P["realm"]["n"]), (P["realm"]["planets"] as Array).size(), SWC.T("mundos", "worlds", "Welten"), SWC.fmt(inc)], "Ok"))
	rb.add_child(UIK.label(SWC.T("Para conquistar un mundo necesitas %d mechs en lanzas (%d ahora) y suministros.", "To conquer a world you need %d mechs in lances (%d now) and supplies.", "Zur Eroberung brauchst du %d Mechs in Lanzen (%d jetzt) und Nachschub.") % [Politics.regn() * Politics.regm(), Politics.mechs_in_lances()], "Sub", true))
	for t in Politics.conq_targets():
		var td: Dictionary = t
		var row2 := UIK.hbox(10)
		var l2 := UIK.label("%s · %s · %s" % [Universe.sys_name(str(td["k"])), Universe.fac_name(str(td["own"])), ContractScreens.dn(int(td["df"]))], ""); l2.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row2.add_child(l2)
		var b := UIK.btn("%s · %s C" % [SWC.T("Conquistar", "Conquer", "Erobern"), SWC.fmt(Politics.conq_cost(int(td["df"])))], func():
			Dialogs.confirm(SWC.T("Conquista", "Conquest", "Eroberung"), SWC.T("La compañía viajará a %s y abrirá una campaña planetaria. ¿Seguro?", "The company will travel to %s and open a planetary campaign. Sure?", "Die Kompanie reist nach %s und eröffnet eine planetare Kampagne. Sicher?") % Universe.sys_name(str(td["k"])), func(): conquer(str(td["k"]))), "sm")
		b.name = "Conq_" + str(td["k"]); b.disabled = Politics.regs() < Politics.regn()
		row2.add_child(b); rb.add_child(row2)
	box.add_child(rc)
	if not P["log"].is_empty():
		var lc := UIK.card(); var lb := UIK.cbox(lc)
		lb.add_child(UIK.label(SWC.T("Registro político", "Political log", "Politisches Protokoll"), "H3"))
		for l in P["log"]: lb.add_child(UIK.label(UITr.t(SWC.plain(str(l))), "Sub", true))
		box.add_child(lc)
	return box

static func conquer(id: String) -> Dictionary:
	var r := Politics.conq_start(id)
	if not r.get("ok", false): AppShell.toast(UITr.t(str(r.get("msg", ""))), "warn"); return r
	SWC.save(); AppShell.refresh()
	PlanetaryScreen.open()
	return r

# ---------------------------------------------------------------- Liga Estelar
static func league(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var P := Politics.pol()
	var box := UIK.vbox(12)
	var head := UIK.card(true); var hb := UIK.cbox(head)
	if Universe.truthy(P.get("sl")):
		hb.add_child(UIK.label(SWC.T("Eres Primer Señor de la Liga Estelar", "You are First Lord of the Star League", "Du bist Erster Lord der Sternenliga"), "H2"))
		hb.add_child(UIK.label(SWC.T("Tributo mensual: %s C. Si una Casa baja de 20 de reputación, la Liga se rompe.", "Monthly tribute: %s C. If a House falls below 20 reputation, the League breaks.", "Monatlicher Tribut: %s C. Fällt ein Haus unter 20 Ruf, zerbricht die Liga.") % SWC.fmt(League.sltrib() * League.slh().size()), "Ok", true))
	else:
		hb.add_child(UIK.label(SWC.T("Liga Estelar", "Star League", "Sternenliga"), "H2"))
		hb.add_child(UIK.label(SWC.T("Con reputación %d con las cinco grandes Casas y reputación general 70 puedes convocar el Consejo (%s C). Con 3 de 5 votos serás elegido Primer Señor.", "With reputation %d with all five great Houses and general reputation 70 you can convene the Council (%s C). With 3 of 5 votes you become First Lord.", "Mit Ruf %d bei allen fünf Großen Häusern und allgemeinem Ruf 70 kannst du den Rat einberufen (%s C). Mit 3 von 5 Stimmen wirst du Erster Lord.") % [League.slmin(), SWC.fmt(League.slcost())], "Sub", true))
	box.add_child(head)
	var hc := UIK.card(); var cb := UIK.cbox(hc)
	for code in League.slh():
		var c: String = code
		var v := Politics.val(c)
		var row := UIK.hbox(10)
		var l := UIK.label(Politics.pol_name(c), ""); l.custom_minimum_size = Vector2(240, 0); row.add_child(l)
		row.add_child(_bar(v))
		row.add_child(UIK.label("%d/%d" % [int(v), League.slmin()], "Ok" if v >= League.slmin() else "Warn"))
		row.add_child(UIK.label("%d %%" % roundi(League.p(c) * 100.0), "Sub"))
		var d := UIK.btn("%s · %s C" % [SWC.T("Donar", "Donate", "Spenden"), SWC.fmt(League.don_cost(c))], func():
			var r := League.donate(c); AppShell.toast_result(r); SWC.save(); hub.refresh(), "sm"); d.name = "Donate_" + c
		row.add_child(d); cb.add_child(row)
	box.add_child(hc)
	var cd := League.cool()
	if cd > 0: box.add_child(UIK.label(SWC.T("El Consejo no volverá a reunirse hasta dentro de %d días.", "The Council will not meet again for %d days.", "Der Rat tritt erst in %d Tagen wieder zusammen.") % cd, "Warn"))
	if not Universe.truthy(P.get("sl")):
		var cb2 := UIK.btn(SWC.T("Convocar el Consejo", "Convene the Council", "Rat einberufen"), func(): council(hub), "pri", "scale"); cb2.name = "CouncilBtn"
		cb2.disabled = not League.ready() or cd > 0 or int(s["cb"]) < League.slcost()
		box.add_child(cb2)
	return box

static func council(hub: HubScreen = null, rolls: Array = []) -> Dictionary:
	var r := League.council(rolls)
	if not r.get("ok", false): AppShell.toast(UITr.t(str(r.get("msg", ""))), "warn"); return r
	SWC.win(SWC.T("El Consejo de la Liga", "The League Council", "Der Rat der Liga"), func(w):
		for v in r["votes"]:
			var row := UIK.hbox(10); row.add_child(UIK.label(Politics.pol_name(str(v["c"])), "")); row.add_child(UIK.spacer())
			row.add_child(UIK.label(SWC.T("A favor", "In favour", "Dafür") if v["yes"] else SWC.T("En contra", "Against", "Dagegen"), "Ok" if v["yes"] else "Bad")); w.box.add_child(row)
		w.box.add_child(UIK.label("%d/5 — %s" % [int(r["yes"]), SWC.T("¡Eres elegido Primer Señor!", "You are elected First Lord!", "Du wirst zum Ersten Lord gewählt!") if r["elected"] else SWC.T("El Consejo rechaza tu candidatura.", "The Council rejects your candidacy.", "Der Rat lehnt deine Kandidatur ab.")], "Ok" if r["elected"] else "Bad", true))
		var b := UIK.btn(SWC.T("Continuar", "Continue", "Weiter"), func(): w.close(); SWC.save(); AppShell.refresh(), "pri"); b.name = "CouncilOk"; w.box.add_child(b), {"width": 700, "lock": true})
	return r
