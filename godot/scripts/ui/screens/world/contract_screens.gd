class_name ContractScreens
extends RefCounted
## Contratos: lista de ofertas, informe de misión (briefing), negociación con tirada, diálogo de la Junta (MRB) para aceptar con fianza,
## despliegue (guarnición, patrulla, campaña planetaria, combate) y rescisión. Sustituye la sección «list» de la pestaña Contratos.
## (20-hub.js contratos, 29 negociar, 46-misiones-rutina.js, 48/49 pl/conq)

static func mt_name(id: String) -> String:
	var t: Variant = Contracts.mtype(id)
	return UITr.t(str(t["n"])) if t != null else id

static func dn(df: int) -> String:
	return UITr.t(str(Contracts.diff()[clampi(df, 0, 3)]["n"]))

static func active(s: Dictionary) -> Dictionary:
	var c: Variant = Universe.find_by_id(s["contracts"], s.get("active"))
	return c if c != null else {}

static func section(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var box := UIK.vbox(12)
	var k: Variant = Career.cr()
	if k != null:
		box.add_child(UIK.label("%s %s" % [SWC.T("Órdenes de", "Orders from", "Befehle von"), UITr.t(str(k["emp"]))], "H3"))
		box.add_child(UIK.label(SWC.T("En servicio no eliges: tu unidad te asigna la misión.", "On duty you do not choose: your unit assigns the mission.", "Im Dienst wählst du nicht: deine Einheit weist die Mission zu."), "Sub", true))
	var a := active(s)
	if not a.is_empty():
		box.add_child(active_card(s, hub, a))
	else:
		if s["contracts"].is_empty(): var c0 := UIK.card(); UIK.cbox(c0).add_child(UIK.label(SWC.T("No hay ofertas ahora.", "There are no offers right now.", "Derzeit gibt es keine Angebote."), "", true)); box.add_child(c0)
		for c in s["contracts"]: box.add_child(offer_card(s, hub, c))
		if k == null:
			var nb := UIK.btn(SWC.T("Buscar nuevas ofertas", "Look for new offers", "Neue Angebote suchen"), func(): Universe.new_offers(); SWC.save(); hub.refresh(), "", "search"); nb.name = "NewOffers"
			box.add_child(nb)
	return box

static func _tags(c: Dictionary, h: HBoxContainer) -> void:
	if c.get("foe") == "clan": h.add_child(UIK.chip("Clan", UITheme.ENEMY))
	if Universe.truthy(c.get("story")): h.add_child(UIK.chip(SWC.T("Historia", "Story", "Story"), UITheme.BRASS))
	if Universe.truthy(c.get("pl")): h.add_child(UIK.chip(SWC.T("Campaña planetaria", "Planetary campaign", "Planetare Kampagne"), UITheme.FRIEND))
	if Universe.truthy(c.get("order")): h.add_child(UIK.chip(SWC.T("Orden", "Order", "Befehl")))
	h.add_child(UIK.chip(dn(int(c["df"]))))

static func offer_card(s: Dictionary, hub: HubScreen, c: Dictionary) -> Control:
	var P: Variant = null if c["sys"] == s["loc"] else Universe.plan_trip(s["loc"], c["sys"])
	var why := Universe.req_ok(c)
	var card := UIK.card(); var cb := UIK.cbox(card)
	var head := UIK.hbox(10)
	var left := UIK.vbox(2); left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left.add_child(UIK.label(UITr.t(str(c["emp"])), "H3"))
	var dist := SWC.T("estás aquí", "you are here", "du bist hier") if c["sys"] == s["loc"] else (SWC.T("%d ly · ~%d d", "%d ly · ~%d d", "%d LJ · ~%d T") % [roundi(P["D"]), P["days"]] if P != null else SWC.T("sin ruta", "no route", "keine Route"))
	left.add_child(UIK.label("%s · %s" % [Universe.sys_name(c["sys"]), dist], "Sub"))
	head.add_child(left); _tags(c, head); cb.add_child(head)
	if str(c.get("ctx", "")) != "": cb.add_child(SWC.rich(UITr.t(str(c["ctx"]))))
	var names: Array = (c["types"] as Array).map(func(t): return mt_name(str(t)))
	cb.add_child(UIK.label("%s · ~%s C %s · %d %% %s" % [", ".join(names), SWC.fmt(c["est"]), SWC.T("por misión", "per mission", "pro Mission"), int(c["salv"]), SWC.T("salvamento", "salvage", "Bergung")], "Sub", true))
	if why != "": cb.add_child(UIK.label(UITr.t(why) + ".", "Bad", true))
	var row := UIK.hbox(10)
	var cid: Variant = c["id"]
	var bb := UIK.btn(SWC.T("Informe y contrato", "Briefing and contract", "Briefing und Vertrag"), func(): brief(Universe.find_by_id(GameState.s["contracts"], cid), hub), "pri", "scale"); bb.name = "Brief_%s" % str(cid)
	row.add_child(bb)
	row.add_child(UIK.btn(SWC.T("Ver en el mapa", "See on map", "Auf der Karte"), func(): s["sel"] = c["sys"]; hub.go_tab("map"), "sm", "mp"))
	cb.add_child(row)
	return card

static func active_card(s: Dictionary, hub: HubScreen, a: Dictionary) -> Control:
	var here: bool = s["loc"] == a["sys"]
	var card := UIK.card(true); var cb := UIK.cbox(card)
	var head := UIK.hbox(10); head.add_child(UIK.icon("flag", 26, UITheme.BRASS))
	var t := UIK.label(UITr.t(str(a["emp"])), "H3"); t.size_flags_horizontal = Control.SIZE_EXPAND_FILL; head.add_child(t)
	head.add_child(UIK.chip(Universe.sys_name(a["sys"]), WorldAdapter.fac_color(Universe.own(a["sys"])))); cb.add_child(head)
	var idx := mini(int(a.get("done", 0)), (a["types"] as Array).size() - 1)
	var mt: Variant = Contracts.mtype(str(a["types"][idx]))
	cb.add_child(UIK.label("%s %d/%d: %s · %s" % [SWC.T("Misión", "Mission", "Mission"), int(a.get("done", 0)) + 1, (a["types"] as Array).size(), mt_name(str(a["types"][idx])), dn(int(a["df"]))], "Sub", true))
	if mt != null: cb.add_child(UIK.label(UITr.t(str(mt["d"])), "", true))
	var left := int(a.get("due", int(s["day"]) + 60)) - int(s["day"])
	cb.add_child(UIK.label(SWC.T("Plazo: quedan %d días", "Deadline: %d days left", "Frist: noch %d Tage") % left if left > 0 else SWC.T("Plazo vencido", "Deadline passed", "Frist abgelaufen"), "Sub" if left > 0 else "Bad"))
	var row := UIK.hbox(10)
	if here:
		var d := UIK.btn(SWC.T("Desplegar", "Deploy", "Einsetzen"), func(): deploy(hub), "pri", "target"); d.name = "DeployBtn"; row.add_child(d)
	else:
		row.add_child(UIK.btn(SWC.T("Planificar viaje", "Plan trip", "Reise planen"), func(): s["sel"] = a["sys"]; hub.go_tab("map"), "pri", "mp"))
	var xb := UIK.btn(SWC.T("Rescindir", "Terminate", "Auflösen"), func(): Dialogs.confirm(SWC.T("Rescindir contrato", "Terminate contract", "Vertrag auflösen"), SWC.T("Perderás reputación y la Junta anotará un incumplimiento.", "You will lose reputation and the Board will record a breach.", "Du verlierst Ruf und das Gremium verzeichnet einen Verstoß."), func(): cancel(hub), true), "dan"); xb.name = "CancelBtn"
	row.add_child(xb); cb.add_child(row)
	return card

static func cancel(hub: HubScreen = null) -> Dictionary:
	var a := active(GameState.s)
	var r := GameFlow.cancel()
	if Universe.truthy(a.get("story")): Stories.lost()
	AppShell.toast_result(r); SWC.save()
	if hub: hub.refresh()
	return r

## Informe de la misión: tipos, objetivos, distancia, pago, requisitos de la Junta, relación con el empleador y negociación
static func brief(c: Variant, hub: HubScreen = null) -> SWC.Win:
	if c == null: return null
	var cid: Variant = c["id"]
	return SWC.win(UITr.t(str(c["emp"])), func(w): _build_brief(w, Universe.find_by_id(GameState.s["contracts"], cid), hub), {"width": 940})

static func _build_brief(w: SWC.Win, c: Variant, hub: HubScreen) -> void:
	if c == null: w.close(); return
	var s := GameState.s; var box := w.box
	var head := UIK.hbox(8); _tags(c, head); head.add_child(UIK.chip(Universe.sys_name(c["sys"]), WorldAdapter.fac_color(Universe.own(c["sys"]))))
	box.add_child(head)
	if str(c.get("ctx", "")) != "": box.add_child(SWC.rich(UITr.t(str(c["ctx"]))))
	var code := Politics.code_of(c)
	box.add_child(UIK.label("%s %s: %s (%s)" % [SWC.T("Relación con", "Relation with", "Beziehung zu"), Politics.pol_name(code), SWC.fmt(Politics.val(code)), Politics.tier(Politics.val(code))], "Sub"))
	for i in (c["types"] as Array).size():
		var tid := str(c["types"][i]); var mt: Variant = Contracts.mtype(tid)
		var mc := UIK.card(); var mb := UIK.cbox(mc)
		mb.add_child(UIK.label("%d. %s" % [i + 1, mt_name(tid)], "Brass"))
		if mt != null: mb.add_child(UIK.label(UITr.t(str(mt["d"])), "Sub", true))
		var br: Variant = WorldData.C["BRIEF"].get(tid)
		if br is Array and not (br as Array).is_empty(): mb.add_child(UIK.label(Universe.lt((br as Array)[0]), "", true))
		box.add_child(mc)
	var pay := UIK.card(); var pb := UIK.cbox(pay)
	pb.add_child(UIK.kv(SWC.T("Pago estimado por misión", "Estimated pay per mission", "Geschätzte Bezahlung pro Mission"), "%s C" % SWC.fmt(c["est"]), UITheme.BRASS))
	pb.add_child(UIK.kv(SWC.T("Salvamento", "Salvage", "Bergung"), "%d %%" % int(c["salv"])))
	pb.add_child(UIK.kv(SWC.T("Transporte pagado", "Transport paid", "Transport bezahlt"), "%d %%" % int(c["trans"])))
	var P: Variant = null if c["sys"] == s["loc"] else Universe.plan_trip(s["loc"], c["sys"])
	if c["sys"] == s["loc"]: pb.add_child(UIK.kv(SWC.T("Distancia", "Distance", "Entfernung"), SWC.T("estás aquí", "you are here", "du bist hier")))
	elif P != null: pb.add_child(UIK.kv(SWC.T("Viaje", "Trip", "Reise"), "%d ly · %d d · %s C" % [roundi(P["D"]), P["days"], SWC.fmt(P["cost"])]))
	else: pb.add_child(UIK.label(SWC.T("Sin ruta de salto hasta el destino.", "No jump route to the destination.", "Keine Sprungroute zum Ziel."), "Bad"))
	for l in Balance.line(c["sys"]): pb.add_child(SWC.rich(str(l)))
	for l in Fronts.sys_ctx(c["sys"]): pb.add_child(SWC.rich(str(l)))
	box.add_child(pay)
	var row := UIK.hbox(10); row.alignment = BoxContainer.ALIGNMENT_END
	var neg_ok := not Universe.truthy(c.get("neg")) and not Universe.truthy(c.get("order")) and Career.cr() == null
	if neg_ok:
		var nb := UIK.btn(SWC.T("Negociar", "Negotiate", "Verhandeln"), func(): negotiate(c, w), "", "scale"); nb.name = "NegotiateBtn"; row.add_child(nb)
	var acc := UIK.btn(SWC.T("Aceptar…", "Accept…", "Annehmen…"), func(): mrb_dialog(c, w, hub), "pri", "check"); acc.name = "AcceptBtn"
	acc.disabled = Universe.req_ok(c) != "" or (c["sys"] != s["loc"] and P == null)
	row.add_child(acc); box.add_child(row)

static func negotiate(c: Dictionary, w: SWC.Win) -> void:
	var r := Fichas.negotiate(c)
	if r.is_empty(): return
	var win := SWC.win(SWC.T("Negociación", "Negotiation", "Verhandlung"), func(nw):
		nw.box.add_child(UIK.label("%s: %s" % [SWC.T("Negocia", "Negotiator", "Verhandler"), r["actor"]["name"]], "Sub"))
		var after := UIK.vbox(8); after.visible = false
		nw.box.add_child(SWC.dice_box(r["ev"], func(): after.visible = true)); nw.box.add_child(after)
		after.add_child(SWC.rich(str(r["tx"])))
		var ob := UIK.btn(SWC.T("Continuar", "Continue", "Weiter"), func(): nw.close(); w.refresh(), "pri"); ob.name = "NegOk"; after.add_child(ob), {"width": 760, "lock": true})
	win.data["r"] = r

## Diálogo de la Junta (MRB): calificación, requisitos, fianza y fondos tras aceptar
static func mrb_dialog(c: Dictionary, parent: SWC.Win, hub: HubScreen) -> SWC.Win:
	var cid: Variant = c["id"]
	return SWC.win(Universe.mrb_name(), func(w):
		var s := GameState.s; var m: Dictionary = s["mrb"]
		var bond := Universe.bond_for(c); var r := Universe.req_of(int(c["df"]))
		var EXPN: Array = WorldData.C["EXPN"]
		w.box.add_child(UIK.label(SWC.T("Calificación: %s · fiabilidad %s", "Rating: %s · reliability %s", "Bewertung: %s · Zuverlässigkeit %s") % [EXPN[int(m["exp"])], Universe.rel_letter(float(m["rel"]))], "Brass"))
		w.box.add_child(UIK.label(SWC.T("Requisito de dificultad %s: %s+ · fiabilidad %s o mejor", "Requirement for %s: %s+ · reliability %s or better", "Anforderung für %s: %s+ · Zuverlässigkeit %s oder besser") % [dn(int(c["df"])), EXPN[int(r["exp"])], Universe.rel_letter(float(r["rel"]))], "Ok" if Universe.req_ok(c) == "" else "Bad", true))
		w.box.add_child(UIK.label(SWC.T("La Junta retiene una fianza de %s C hasta que cumplas. Fondos tras el depósito: %s C.", "The Board holds a bond of %s C until you fulfil it. Funds after the deposit: %s C.", "Das Gremium hält eine Kaution von %s C bis zur Erfüllung. Mittel nach der Einzahlung: %s C.") % [SWC.fmt(bond), SWC.fmt(int(s["cb"]) - bond)], "", true))
		var row := UIK.hbox(10); row.alignment = BoxContainer.ALIGNMENT_END
		row.add_child(UIK.btn(SWC.T("Cancelar", "Cancel", "Abbrechen"), func(): w.close()))
		var b := UIK.btn(SWC.T("Firmar el contrato", "Sign the contract", "Vertrag unterzeichnen"), func():
			var res := accept(cid)
			if res.get("ok", false):
				w.close()
				if parent: parent.close()
				if hub: hub.refresh(), "pri")
		b.name = "SignContract"; b.disabled = bond > int(s["cb"]) or Universe.req_ok(c) != ""
		row.add_child(b); w.box.add_child(row), {"width": 780, "lock": true})

static func accept(id: Variant) -> Dictionary:
	var r := GameFlow.accept(id)
	AppShell.toast_result(r); SWC.save(); AppShell.refresh()
	return r

## Despliegue: guarnición con/sin alarma, campaña planetaria, o combate (selección de mechs)
static func deploy(hub: HubScreen) -> Dictionary:
	var d := GameFlow.deploy_prepare()
	if not d.get("ok", false):
		AppShell.toast(UITr.t(str(d.get("msg", ""))), "warn"); return d
	match str(d.get("kind", "")):
		"planetary": PlanetaryScreen.open()
		"garrison_quiet":
			SWC.win(SWC.T("Guarnición", "Garrison", "Garnison"), func(w):
				w.box.add_child(UIK.rich(UITr.t(str(d["msg"]))))
				w.box.add_child(UIK.label(SWC.T("No ocurre nada: cobras la paga base por mantener la posición.", "Nothing happens: you collect the base pay for holding the position.", "Nichts passiert: Du erhältst den Grundsold fürs Halten der Position."), "Sub", true))
				var b := UIK.btn(SWC.T("Cobrar", "Collect", "Kassieren"), func():
					var lines := GameFlow.quiet_garrison(); w.close(); report(SWC.T("Guarnición", "Garrison", "Garnison"), lines, hub), "pri")
				b.name = "GarQuiet"; w.box.add_child(b), {"width": 760, "lock": true})
		_:
			if str(d.get("msg", "")) != "":
				SWC.win(SWC.T("Misión", "Mission", "Mission"), func(w):
					w.box.add_child(UIK.rich(UITr.t(str(d["msg"]))))
					var b := UIK.btn(SWC.T("A sus puestos", "To your posts", "Auf eure Posten"), func(): w.close(); DeployDialog.open(hub), "pri"); b.name = "GarFight"
					w.box.add_child(b), {"width": 760, "lock": true})
			else: DeployDialog.open(hub)
	return d

static func report(title: String, lines: Array, hub: HubScreen = null) -> SWC.Win:
	return SWC.win(title, func(w):
		w.box.add_child(SWC.lines_box(lines))
		var a := GameFlow.after_mission()
		var b := UIK.btn(SWC.T("Continuar", "Continue", "Weiter"), func():
			w.close(); SWC.save(); AppShell.refresh()
			if str(a.get("story_node", "")) != "": StoryDialog.open(), "pri")
		b.name = "ReportOk"; w.box.add_child(b), {"width": 860, "lock": true})
