class_name ContractsTab
extends RefCounted
## Pestaña Contratos + página de La Junta (MRB). Equivale a viewContracts/viewMrb de 20-hub.js.

static func dn(df: int) -> String:
	return EconomyAdapter.tn(EconomyAdapter.DIFF[clampi(df, 0, 3)]["n"])

static func mtype(id: String) -> Dictionary:
	for t in EconomyAdapter.MTYPES: if t["id"] == id: return t
	return EconomyAdapter.MTYPES[0]

static func board_card(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var m: Dictionary = s["mrb"]
	var card := UIK.card(); var cb := UIK.cbox(card)
	var left := UIK.vbox(2)
	left.add_child(UIK.label(WorldAdapter.mrb_name(s), "Brass"))
	left.add_child(UIK.label(UIK.T("Calificación oficial: %s · fiabilidad %s", "Official rating: %s · reliability %s", "Offizielle Bewertung: %s · Zuverlässigkeit %s") % [WorldAdapter.exp_names()[int(m["exp"])], WorldAdapter.rel_letter(m["rel"])], "Sub"))
	cb.add_child(UIK.rowh(left, UIK.btn(UIK.T("La Junta", "The Board", "Das Gremium"), func(): hub.go_tab("mrb"), "sm", "scale")))
	return card

static func contracts(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var box := UIK.vbox(12)
	var active: Dictionary = {}
	for c in s["contracts"]: if c.get("id") == s.get("active"): active = c
	if not active.is_empty():
		box.add_child(_active_card(s, hub, active))
	else:
		if s["contracts"].is_empty(): box.add_child(_msg(UIK.T("No hay ofertas ahora.", "There are no offers right now.", "Derzeit gibt es keine Angebote.")))
		for c in s["contracts"]: box.add_child(_offer_card(s, hub, c))
		var wait_txt := UIK.T("sin espera", "no wait", "ohne Wartezeit") if s["loc"] == WorldAdapter.hub(s) else UIK.T("3 días", "3 days", "3 Tage")
		box.add_child(UIK.btn(UIK.T("Buscar nuevas ofertas (%s)", "Look for new offers (%s)", "Neue Angebote suchen (%s)") % wait_txt, func():
			s["contracts"] = EconomyAdapter.gen_contracts(s)
			if s["loc"] != WorldAdapter.hub(s): s["day"] = int(s["day"]) + 3
			hub.act({"ok": true, "msg": UIK.T("Nuevas ofertas disponibles.", "New offers available.", "Neue Angebote verfügbar.")}), "", "search"))
	return box

static func _msg(t: String) -> Control:
	var c := UIK.card(); UIK.cbox(c).add_child(UIK.label(t, "", true)); return c

static func _active_card(s: Dictionary, hub: HubScreen, a: Dictionary) -> Control:
	var here: bool = s["loc"] == a["sys"]
	var P: Dictionary = {} if here else WorldAdapter.plan_trip(s["loc"], a["sys"], [], s)
	var mt := mtype(a["types"][mini(int(a.get("done", 0)), a["types"].size() - 1)])
	var card := UIK.card(true); var cb := UIK.cbox(card)
	var head := UIK.hbox(10); head.add_child(UIK.icon("flag", 26, UITheme.BRASS)); var t := UIK.label(a["emp"], "H3"); t.size_flags_horizontal = Control.SIZE_EXPAND_FILL; head.add_child(t)
	head.add_child(UIK.chip(WorldAdapter.sys_name(a["sys"]), WorldAdapter.fac_color(WorldAdapter.own(a["sys"], s))))
	cb.add_child(head)
	cb.add_child(UIK.label(UIK.T("Misión %d de %d: %s · %s", "Mission %d of %d: %s · %s", "Mission %d von %d: %s · %s") % [int(a.get("done", 0)) + 1, a["types"].size(), EconomyAdapter.tn(mt["n"]), dn(int(a["df"]))] + (UIK.T(" · Enemigo: Clan", " · Enemy: Clan", " · Gegner: Clan") if a.get("foe") == "clan" else ""), "Sub", true))
	cb.add_child(UIK.label(EconomyAdapter.tn(mt["d"]), "", true))
	cb.add_child(UIK.label(UIK.T("Pago estimado %s C · salvamento %d %% · transporte pagado %d %%", "Estimated pay %s C · salvage %d %% · transport paid %d %%", "Geschätzte Bezahlung %s C · Bergung %d %% · Transport bezahlt %d %%") % [U.fmt(a["est"]), a["salv"], a["trans"]] + ((UIK.T(" · fianza retenida %s C", " · bond held %s C", " · Kaution einbehalten %s C") % U.fmt(a["bond"])) if a.get("bond", 0) > 0 else ""), "Sub", true))
	var left := int(a["due"]) - int(s["day"])
	cb.add_child(UIK.label(UIK.T("Plazo: quedan %d días", "Deadline: %d days left", "Frist: noch %d Tage") % left if left > 0 else UIK.T("Plazo vencido", "Deadline passed", "Frist abgelaufen"), "Sub" if left > 0 else "Bad"))
	if here: cb.add_child(UIK.label(UIK.T("Estás en el sistema del contrato.", "You are in the contract's system.", "Du bist im System des Vertrags."), "Ok"))
	elif not P.is_empty(): cb.add_child(UIK.label(UIK.T("Estás en %s: viaje de ~%d días y %s C.", "You are on %s: trip of ~%d days and %s C.", "Du bist auf %s: Reise von ~%d Tagen und %s C.") % [WorldAdapter.sys_name(s["loc"]), P["days"], U.fmt(P["cost"])], "Warn", true))
	else: cb.add_child(UIK.label(UIK.T("Sin ruta de salto hasta el destino.", "No jump route to the destination.", "Keine Sprungroute zum Ziel."), "Bad"))
	var row := UIK.hbox(10)
	if here: row.add_child(UIK.btn(UIK.T("Desplegar", "Deploy", "Einsetzen"), func(): DeployDialog.open(hub), "pri", "target"))
	else: row.add_child(UIK.btn(UIK.T("Planificar viaje", "Plan trip", "Reise planen"), func(): s["sel"] = a["sys"]; hub.go_tab("map"), "pri", "mp"))
	row.add_child(UIK.btn(UIK.T("Rescindir", "Terminate", "Auflösen"), func(): Dialogs.confirm(UIK.T("Rescindir contrato", "Terminate contract", "Vertrag auflösen"), UIK.T("Perderás reputación y la Junta anotará un incumplimiento.", "You will lose reputation and the Board will record a breach.", "Du verlierst Ruf und das Gremium verzeichnet einen Verstoß."), func(): hub.act(EconomyAdapter.cancel_contract()), true), "dan"))
	cb.add_child(row)
	return card

static func _offer_card(s: Dictionary, hub: HubScreen, c: Dictionary) -> Control:
	var P: Dictionary = {} if c["sys"] == s["loc"] else WorldAdapter.plan_trip(s["loc"], c["sys"], [], s)
	var why := EconomyAdapter.req_ok(c, s); var bond := EconomyAdapter.bond_for(c, s)
	var card := UIK.card(); var cb := UIK.cbox(card)
	var head := UIK.hbox(10)
	var left := UIK.vbox(2)
	left.add_child(UIK.label(c["emp"], "H3"))
	var dist := UIK.T("estás aquí", "you are here", "du bist hier") if c["sys"] == s["loc"] else (UIK.T("%d ly · ~%d d de viaje", "%d ly · ~%d d travel", "%d LJ · ~%d T Reise") % [roundi(P["D"]), P["days"]] if not P.is_empty() else UIK.T("sin ruta", "no route", "keine Route"))
	left.add_child(UIK.label("%s · %s" % [WorldAdapter.sys_name(c["sys"]), dist], "Sub"))
	head.add_child(left); head.get_child(0).size_flags_horizontal = Control.SIZE_EXPAND_FILL
	if c.get("foe") == "clan": head.add_child(UIK.chip("Clan", UITheme.ENEMY))
	head.add_child(UIK.chip(dn(int(c["df"]))))
	cb.add_child(head)
	if c.get("ctx", "") != "": cb.add_child(UIK.label(c["ctx"], "Warn", true))
	var names: Array = []
	for tid in c["types"]: names.append(EconomyAdapter.tn(mtype(tid)["n"]))
	cb.add_child(UIK.label(UIK.T("%d misión(es): %s", "%d mission(s): %s", "%d Mission(en): %s") % [c["types"].size(), ", ".join(names)], "Sub", true))
	cb.add_child(UIK.label(UIK.T("~%s C por misión · salvamento %d %% · transporte pagado %d %%", "~%s C per mission · salvage %d %% · transport paid %d %%", "~%s C pro Mission · Bergung %d %% · Transport bezahlt %d %%") % [U.fmt(c["est"]), c["salv"], c["trans"]], "Sub", true))
	var r := EconomyAdapter.req_of(int(c["df"]))
	cb.add_child(UIK.label(UIK.T("Requisitos de la Junta: %s+ · fiabilidad %s · fianza %s C", "Board requirements: %s+ · reliability %s · bond %s C", "Anforderungen des Gremiums: %s+ · Zuverlässigkeit %s · Kaution %s C") % [WorldAdapter.exp_names()[r["exp"]], (WorldAdapter.rel_letter(r["rel"]) + "+") if r["rel"] > 0 else UIK.T("sin mínimo", "no minimum", "kein Minimum"), U.fmt(bond)], "Sub", true))
	if why != "": cb.add_child(UIK.label(why + ".", "Bad", true))
	var row := UIK.hbox(10)
	var acc := UIK.btn(UIK.T("Aceptar", "Accept", "Annehmen"), func(): hub.act(EconomyAdapter.accept_contract(c["id"])), "pri", "check")
	acc.disabled = why != "" or (c["sys"] != s["loc"] and P.is_empty())
	row.add_child(acc)
	row.add_child(UIK.btn(UIK.T("Ver en el mapa", "See on map", "Auf der Karte"), func(): s["sel"] = c["sys"]; hub.go_tab("map"), "sm", "mp"))
	var neg := UIK.btn(UIK.T("Negociar", "Negotiate", "Verhandeln"), func(): hub.act(EconomyAdapter.negotiate(c["id"])), "sm"); neg.disabled = c.get("neg", false)
	row.add_child(neg)
	cb.add_child(row)
	return card

static func mrb_page(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var m: Dictionary = s["mrb"]; var L := WorldAdapter.rel_letter(m["rel"]); var ex := WorldAdapter.exp_level(s)
	var hubk := WorldAdapter.hub(s); var here: bool = s["loc"] == hubk
	var pending: bool = float(m["rel"]) < float(s["rep"]) or int(m["exp"]) < ex
	var box := UIK.vbox(14)
	box.add_child(UIK.label("%s · %s %s." % [WorldAdapter.mrb_name(s), UIK.T("sede en", "based on", "Sitz auf"), WorldAdapter.sys_name(hubk)], "Sub", true))
	var card := UIK.card(); var cb := UIK.cbox(card)
	cb.add_child(UIK.label(UIK.T("Calificación oficial", "Official rating", "Offizielle Bewertung"), "H3"))
	var h := UIK.hbox(30)
	var a := UIK.vbox(0); var big := UIK.label(L, "H1"); big.add_theme_font_size_override("font_size", 72); a.add_child(big); a.add_child(UIK.label(UIK.T("fiabilidad %d/100", "reliability %d/100", "Zuverlässigkeit %d/100") % int(m["rel"]), "Sub")); h.add_child(a)
	var b := UIK.vbox(0); var ex_l := UIK.label(WorldAdapter.exp_names()[int(m["exp"])], "H2"); b.add_child(ex_l); b.add_child(UIK.label(UIK.T("experiencia", "experience", "Erfahrung"), "Sub")); h.add_child(b)
	cb.add_child(h); cb.add_child(UIK.bar(float(m["rel"]) / 100.0, 10))
	cb.add_child(UIK.label(UIK.T("Contratos cumplidos: %d · incumplidos: %d · última revisión: %s.", "Contracts fulfilled: %d · breached: %d · last review: %s.", "Erfüllte Verträge: %d · gebrochene: %d · letzte Prüfung: %s.") % [m["ok"], m["bad"], (UIK.T("hace %d días", "%d days ago", "vor %d Tagen") % (int(s["day"]) - int(m["rev"]))) if int(m["rev"]) > 0 else UIK.T("al fundarse la compañía", "when the company was founded", "bei der Gründung der Kompanie")], "Sub", true))
	if pending: cb.add_child(UIK.label(UIK.T("Tu rendimiento real es mejor que tu calificación oficial. Una revisión la actualizaría.", "Your real performance is better than your official rating. A review would update it.", "Deine tatsächliche Leistung ist besser als deine offizielle Bewertung. Eine Prüfung würde sie aktualisieren."), "Ok", true))
	else: cb.add_child(UIK.label(UIK.T("Tu calificación oficial refleja tu rendimiento actual.", "Your official rating reflects your current performance.", "Deine offizielle Bewertung spiegelt deine aktuelle Leistung wider."), "Sub", true))
	if here:
		var rev := UIK.btn(UIK.T("Solicitar revisión (20.000 C)", "Request a review (20,000 C)", "Prüfung beantragen (20.000 C)"), func(): hub.act(EconomyAdapter.mrb_review()), "pri"); rev.disabled = not pending
		cb.add_child(rev)
	else:
		cb.add_child(UIK.btn(UIK.T("Ir a la sede: %s", "Go to headquarters: %s", "Zum Hauptsitz: %s") % WorldAdapter.sys_name(hubk), func(): s["sel"] = hubk; hub.go_tab("map")))
	box.add_child(card)
	var req := UIK.card(); var rb := UIK.cbox(req)
	rb.add_child(UIK.label(UIK.T("Requisitos por dificultad", "Requirements by difficulty", "Anforderungen nach Schwierigkeit"), "H3"))
	for i in 4:
		var r: Dictionary = EconomyAdapter.REQ[i]
		rb.add_child(UIK.kv(dn(i), "%s+ · %s" % [WorldAdapter.exp_names()[r["exp"]], (WorldAdapter.rel_letter(r["rel"]) + UIK.T(" o mejor", " or better", " oder besser")) if r["rel"] > 0 else UIK.T("sin mínimo", "no minimum", "kein Minimum")]))
	box.add_child(req)
	var bonds := UIK.card(); var bb := UIK.cbox(bonds)
	bb.add_child(UIK.label(UIK.T("Fianzas", "Bonds", "Kautionen"), "H3"))
	bb.add_child(UIK.label(UIK.T("Al aceptar un contrato, la Junta retiene en depósito un porcentaje de su pago total. Se devuelve al completarlo.", "When you accept a contract, the Board holds a percentage of its total pay in escrow. It is returned on completion.", "Beim Annehmen eines Vertrags behält das Gremium einen Prozentsatz der Gesamtbezahlung ein. Er wird bei Abschluss zurückgezahlt."), "Sub", true))
	for k in EconomyAdapter.BONDP: bb.add_child(UIK.kv(UIK.T("Fiabilidad %s", "Reliability %s", "Zuverlässigkeit %s") % k, "%d %%" % EconomyAdapter.BONDP[k]))
	box.add_child(bonds)
	return box
