class_name EShipyard
extends RefCounted
## Astillero (26-mapa-estelar.js shipyardModal + 34-warships.js wsMarket): cambiar de DropShip, flota auxiliar, JumpShips y WarShips.

static func ws_sum(k: String) -> String:
	var d: Dictionary = EcoData.tab("SPACE")[k]; var w: Dictionary = EcoData.tab("WSH")[k]
	var ff := 0.0
	for b in d["bays"]: ff += float(b["ff"])
	return EcoUI.T("%s t · empuje %d · estructura %d · blindaje %d · %d baterías (FF total %d) · tripulación %d", "%s t · thrust %d · structure %d · armor %d · %d batteries (total FF %d) · crew %d", "%s t · Schub %d · Struktur %d · Panzerung %d · %d Batterien (FF gesamt %d) · Besatzung %d") % [U.fmt(float(w["t"])), int(d["tp"]), int(d["si"]), int(Eco.sum_vals(d["ar"])), d["bays"].size(), int(ff), int(w["crew"])]

static func page(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var box := UIK.vbox(14); box.name = "ShipyardPage"
	box.add_child(EcoUI.note(EcoUI.T("Precios estimados (no oficiales). Cambiar de nave vende la actual por el 50 % de su valor.", "Estimated prices (unofficial). Changing ship sells the current one for 50 % of its value.", "Geschätzte Preise (inoffiziell). Beim Schiffswechsel wird das aktuelle für 50 % seines Werts verkauft.")))
	box.add_child(EcoUI.note(EcoUI.T("Fondos: %s · mantenimiento de las naves: %s/mes.", "Funds: %s · ship upkeep: %s/month.", "Mittel: %s · Schiffsunterhalt: %s/Monat.") % [EcoUI.C(s["cb"]), EcoUI.C(Fleet.ship_monthly())]))
	box.add_child(dropships(s))
	box.add_child(fleet_aux(s))
	box.add_child(jumpships(s))
	if Warships.avail(): box.add_child(warships(s))
	return box

static func _ship_row(title: String, sub: String, right: Control, name := "") -> Control:
	var c := UIK.card(); var cb := UIK.cbox(c)
	var v := UIK.vbox(2); v.add_child(UIK.label(title, "H3")); v.add_child(UIK.label(sub, "Sub", true))
	cb.add_child(UIK.rowh(v, right))
	if name != "": c.name = name
	return c

static func dropships(s: Dictionary) -> Control:
	var box := EcoUI.section(EcoUI.T("DropShips", "DropShips", "DropShips"))
	var cur: Dictionary = GameData.dropships[s["ds"]]
	var g := EcoUI.grid(2)
	for k in GameData.dropships:
		var d: Dictionary = GameData.dropships[k]
		var right: Control
		if k == s["ds"]: right = UIK.chip(EcoUI.T("Actual", "Current", "Aktuell"))
		else:
			var net: int = int(d["c"]) - Eco.jround(float(cur["c"]) * 0.5)
			var b := UIK.btn(EcoUI.C(net), func(): EcoUI.confirm(EcoUI.T("Cambiar de DropShip", "Change DropShip", "DropShip wechseln"), "%s → %s · %s" % [cur["n"], d["n"], EcoUI.C(net)], func(): EcoUI.done(Fleet.buy_ds(k)), false), "smpri"); b.name = "BuyDS_" + k
			b.disabled = net > int(s["cb"]); right = b
		g.add_child(_ship_row(str(d["n"]), EcoUI.T("%s t · %d mechs · %d cazas · %d t · %s/%s g · valor %s", "%s t · %d mechs · %d fighters · %d t · %s/%s g · value %s", "%s t · %d Mechs · %d Jäger · %d t · %s/%s g · Wert %s") % [U.fmt(float(d["t"])), int(d["bays"]), int(d.get("ftr", 0)), int(d["cargo"]), Eco.ns(d["g"]), Eco.ns(d["gm"]), EcoUI.C(d["c"])], right, "DS_" + k))
	box.add_child(g)
	return box

static func fleet_aux(s: Dictionary) -> Control:
	var box := EcoUI.section(EcoUI.T("Flota auxiliar", "Auxiliary fleet", "Hilfsflotte"), "%d/%d" % [Fleet.keys().size(), Fleet.cap()])
	box.add_child(EcoUI.note(EcoUI.T("Compra DropShips adicionales para llevar más mechs: sus bahías se suman. Con JumpShip propio, cada DropShip ocupa un collar. Sin JumpShip propio, la flota admite hasta %d naves y el pasaje comercial se paga por nave. El convoy viaja al empuje de la nave más lenta.", "Buy extra DropShips to carry more mechs: their bays add up. With your own JumpShip, each DropShip takes a collar. Without one, the fleet allows up to %d ships and commercial passage is paid per ship. The convoy travels at the thrust of the slowest ship.", "Kaufe zusätzliche DropShips, um mehr Mechs zu transportieren: ihre Buchten addieren sich. Mit eigenem JumpShip belegt jedes DropShip einen Kragen. Ohne JumpShip erlaubt die Flotte bis zu %d Schiffe, und die kommerzielle Passage wird pro Schiff bezahlt. Der Konvoi fliegt mit dem Schub des langsamsten Schiffs.") % Fleet.FLEETMAX))
	var fl: Array = s.get("fleet", [])
	for i in fl.size():
		var d: Dictionary = GameData.dropships[fl[i]]; var idx := i
		var b := UIK.btn("%s %s" % [EcoUI.T("Vender", "Sell", "Verkaufen"), EcoUI.C(Eco.jround(float(d["c"]) * 0.5))], func(): EcoUI.confirm(EcoUI.T("Vender DropShip", "Sell DropShip", "DropShip verkaufen"), "%s · %s" % [d["n"], EcoUI.C(Eco.jround(float(d["c"]) * 0.5))], func(): EcoUI.done(Fleet.sell_xds(idx))), "sm"); b.name = "SellXDS_%d" % i
		box.add_child(_ship_row(str(d["n"]), EcoUI.T("auxiliar · %d mechs", "auxiliary · %d mechs", "Hilfsschiff · %d Mechs") % int(d["bays"]), b, "Aux_%d" % i))
	var g := EcoUI.grid(2)
	for k in GameData.dropships:
		var d: Dictionary = GameData.dropships[k]
		var b := UIK.btn(EcoUI.C(d["c"]), func(): EcoUI.done(Fleet.buy_xds(k)), "smpri"); b.name = "BuyXDS_" + k
		b.disabled = int(d["c"]) > int(s["cb"]) or Fleet.keys().size() >= Fleet.cap()
		g.add_child(_ship_row(str(d["n"]), EcoUI.T("+%d bahías · %s", "+%d bays · %s", "+%d Buchten · %s") % [int(d["bays"]), EcoUI.C(d["c"])], b, "AuxShop_" + k))
	box.add_child(g)
	return box

static func jumpships(s: Dictionary) -> Control:
	var box := EcoUI.section(EcoUI.T("JumpShips", "JumpShips", "JumpShips"))
	var J: Dictionary = EcoData.tab("JUMPS")
	var g := EcoUI.grid(2)
	for k in J:
		var j: Dictionary = J[k]
		var right: Control
		if k == s.get("js"): right = UIK.chip(EcoUI.T("Actual", "Current", "Aktuell"))
		else:
			var net: int = int(j["c"]) - (Eco.jround(float(J[s["js"]]["c"]) * 0.5) if s.get("js") else 0)
			var b := UIK.btn(EcoUI.C(net), func(): EcoUI.done(Fleet.buy_js(k)), "smpri"); b.name = "BuyJS_" + k
			b.disabled = net > int(s["cb"]); right = b
		g.add_child(_ship_row(str(j["n"]), EcoUI.T("%s t · %d collar(es) · valor %s", "%s t · %d collar(s) · value %s", "%s t · %d Kragen · Wert %s") % [U.fmt(float(j["t"])), int(j["col"]), EcoUI.C(j["c"])], right, "JS_" + k))
	box.add_child(g)
	return box

# ------------------------------------------------------------------------------------------------ WarShips
static func warship_card() -> Control:
	var s := EcoUI.st(); var w: Dictionary = s["ws"]; var d: Dictionary = EcoData.tab("WSH")[w["k"]]
	var cond := Warships.cond(); var rc := Warships.repair_cost()
	var c := UIK.card(); var cb := UIK.cbox(c); c.name = "WarshipCard"
	var h := UIK.hbox(12); h.add_child(UIK.icon("ship", 36, UITheme.BRASS))
	var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var tl := UIK.hbox(8); tl.add_child(UIK.label("%s «%s»" % [d["n"], w["name"]], "H3")); tl.add_child(UIK.label(str(d["v"]), "Sub")); v.add_child(tl)
	v.add_child(UIK.label(EcoUI.T("Estado %d %% · %d misión(es) · %d nave(s) enemiga(s) destruida(s) · mantenimiento %s/mes", "Condition %d %% · %d mission(s) · %d enemy ship(s) destroyed · upkeep %s/month", "Zustand %d %% · %d Einsatz/Einsätze · %d feindliche(s) Schiff(e) zerstört · Unterhalt %s/Monat") % [roundi(cond * 100.0), int(w.get("m", 0)), int(w.get("k0", 0)), EcoUI.C(Warships.monthly())], "Sub", true))
	h.add_child(v); cb.add_child(h); cb.add_child(UIK.bar(cond))
	var br := UIK.hbox(8)
	var rb := UIK.btn("%s %s" % [EcoUI.T("Reparar", "Repair", "Reparieren"), EcoUI.C(rc) if rc > 0 else "(%s)" % EcoUI.T("intacta", "intact", "intakt")], func(): EcoUI.done(Warships.repair()), "sm", "wrench"); rb.name = "WsRepair"; rb.disabled = not (rc > 0 and int(s["cb"]) >= rc)
	br.add_child(rb)
	var sb := UIK.btn("%s %s" % [EcoUI.T("Vender", "Sell", "Verkaufen"), EcoUI.C(Warships.sell_price())], func(): EcoUI.confirm(EcoUI.T("Vender WarShip", "Sell WarShip", "WarShip verkaufen"), "%s «%s» · %s" % [d["n"], w["name"], EcoUI.C(Warships.sell_price())], func(): EcoUI.done(Warships.sell())), "sm"); sb.name = "WsSell"
	br.add_child(sb)
	cb.add_child(br)
	return c

static func warships(s: Dictionary) -> Control:
	var box := EcoUI.section(EcoUI.T("Astillero · WarShips", "Shipyard · WarShips", "Werft · WarShips"))
	box.name = "WarshipYard"
	box.add_child(EcoUI.note(EcoUI.T("Naves de guerra con motor de salto propio, disponibles desde 3050. Solo puedes tener una. Mantenimiento: %s/mes. Se usan en las misiones navales (Contratos) y escoltan tu nave en las emboscadas piratas.", "Warships with their own jump drive, available from 3050. You can own only one. Upkeep: %s/month. They fly naval missions (Contracts) and escort your ship in pirate ambushes.", "Kriegsschiffe mit eigenem Sprungantrieb, ab 3050 verfügbar. Du kannst nur eines besitzen. Unterhalt: %s/Monat. Sie fliegen Marineeinsätze (Verträge) und eskortieren dein Schiff bei Piratenhinterhalten.") % EcoUI.C(Warships.monthly())))
	box.add_child(UIK.label(EcoUI.T("Tu WarShip", "Your WarShip", "Dein WarShip"), "Brass"))
	if s.get("ws") != null: box.add_child(warship_card())
	else: box.add_child(EcoUI.empty_card(EcoUI.T("No tienes ningún WarShip.", "You own no WarShip.", "Du besitzt kein WarShip.")))
	var sv = Warships.salvage_offer()
	if sv != null:
		var d: Dictionary = EcoData.tab("WSH")[sv["k"]]; var p := Eco.jround(float(d["c"]) * 0.35 / 1000.0) * 1000
		box.add_child(UIK.label(EcoUI.T("Casco capturado", "Captured hull", "Erbeuteter Rumpf"), "Brass"))
		var b := UIK.btn(EcoUI.C(p), func(): EcoUI.done(Warships.buy_salvage()), "smpri"); b.name = "BuySalvage"; b.disabled = s.get("ws") != null or int(s["cb"]) < p
		box.add_child(_ship_row("%s · %s" % [d["n"], d["v"]], EcoUI.T("Casco recuperado de un combate, dañado y listo para rehabilitar. Oferta válida 30 días. ", "Hull recovered from a battle, damaged and ready for refit. Offer valid 30 days. ", "Aus einem Gefecht geborgener Rumpf, beschädigt und bereit zur Instandsetzung. Angebot 30 Tage gültig. ") + ws_sum(sv["k"]), b, "SalvageOffer"))
	box.add_child(UIK.label(EcoUI.T("A la venta", "For sale", "Zu verkaufen"), "Brass"))
	var g := EcoUI.grid(2)
	var WSH: Dictionary = EcoData.tab("WSH")
	for k in WSH:
		var d: Dictionary = WSH[k]
		if not Eco.b(d["buy"]): continue
		var b := UIK.btn(EcoUI.C(d["c"]), func(): EcoUI.done(Warships.buy(k)), "smpri"); b.name = "BuyWS_" + k
		b.disabled = s.get("ws") != null or int(s["cb"]) < int(d["c"])
		g.add_child(_ship_row("%s · %s" % [d["n"], d["v"]], ws_sum(k), b, "WS_" + k))
	box.add_child(g)
	return box
