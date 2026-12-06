class_name EMarket
extends RefCounted
## Pestaña Mercado: mechs en venta (detalle y compra), mercado de repuestos por sistema, apoyo CityTech, hangar aeroespacial
## (cazas a la venta) y accesos al taller y al astillero. (20-hub.js viewMarket, 55-mercado-partes.js, 31, 32, 34)

static func funds(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	return EcoUI.note(EcoUI.T("Mercado de %s · fondos: %s. Los mechs comprados se quedan en este sistema y los gestionas en Mi unidad. Se renueva cada 30 días; los usados vienen dañados y más baratos.", "Market of %s · funds: %s. Purchased mechs stay in this system and are managed in My unit. It renews every 30 days; used ones come damaged and cheaper.", "Markt von %s · Mittel: %s. Gekaufte Mechs bleiben in diesem System und werden in Meine Einheit verwaltet. Er erneuert sich alle 30 Tage; gebrauchte kommen beschädigt und billiger.") % [EcoWorld.sys_name(s["loc"]), EcoUI.C(s["cb"])])

static func mechs(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var box := UIK.vbox(10)
	box.add_child(UIK.label(EcoUI.T("Mechs en venta", "Mechs for sale", "Mechs zum Verkauf"), "H3"))
	var g := EcoUI.grid(2)
	var i := 0
	for e in s.get("market", []):
		var idx := i; i += 1
		var m: Dictionary = e["m"]; var d := EcoUI.mech_def(m["key"]); var hp := EcoRules.st_hp(m["st"], m["key"])
		var card := UIK.card(); var cb := UIK.cbox(card); card.name = "Offer_%d" % idx
		var h := UIK.hbox(14); h.add_child(EcoUI.thumb(m["key"], 80))
		var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var tl := UIK.hbox(8); tl.add_child(UIK.label(str(d.get("n", "?")), "H3")); tl.add_child(UIK.label(str(d.get("v", "")), "Sub"))
		if d.get("clan", false): tl.add_child(UIK.chip("Clan"))
		v.add_child(tl)
		v.add_child(UIK.label("%d t · %s %s · %s%s" % [int(d.get("t", 0)), EcoUI.T("mov", "move", "Bew."), EcoUI.move_str(d), EcoUI.T("usado", "used", "gebraucht") if hp < 0.98 else EcoUI.T("nuevo", "new", "neu"), " · %s %d %%" % [EcoUI.T("estado", "condition", "Zustand"), roundi(hp * 100.0)] if hp < 0.98 else ""], "Sub", true))
		v.add_child(UIK.label(EcoUI.weapon_summary(d.get("wp", [])), "Sub", true))
		h.add_child(v); cb.add_child(h); cb.add_child(UIK.bar(hp))
		var row := UIK.hbox(8)
		var b := UIK.btn("%s · %s" % [EcoUI.T("Comprar", "Buy", "Kaufen"), EcoUI.C(e["price"])], func(): EcoUI.done(Company.buy_mech(idx)), "smpri", "coin"); b.name = "Buy"; b.disabled = int(e["price"]) > int(s["cb"])
		row.add_child(b)
		row.add_child(UIK.btn(EcoUI.T("Ver detalle", "View detail", "Detail ansehen"), func(): MechDetail.open(m), "sm"))
		cb.add_child(row); g.add_child(card)
	if s.get("market", []).is_empty(): box.add_child(EcoUI.empty_card(EcoUI.T("No hay mechs en venta.", "No mechs for sale.", "Keine Mechs im Angebot.")))
	box.add_child(g)
	return box

# ------------------------------------------------------------------------------------------------ repuestos
static func parts(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var st := PartsMarket.stock()
	var box := UIK.vbox(10); box.name = "PartsMarket"
	box.add_child(UIK.label(EcoUI.T("Mercado de repuestos", "Spare parts market", "Ersatzteilmarkt"), "H3"))
	box.add_child(EcoUI.note(EcoUI.T("Existencias de %s, renovadas cada mes. Espacio en el almacén: %d/%d. Las piezas compradas rebajan reparaciones y fabricación.", "Stock at %s, renewed monthly. Warehouse space: %d/%d. Parts you buy cut repair and build costs.", "Bestand in %s, monatlich erneuert. Lagerplatz: %d/%d. Gekaufte Teile senken Reparatur- und Baukosten.") % [EcoWorld.sys_name(s["loc"]), Warehouse.wh_used_n(), Warehouse.wh_cap()]))
	var card := UIK.card(); var cb := UIK.cbox(card)
	if st["items"].is_empty():
		cb.add_child(UIK.label(EcoUI.T("Sin existencias este mes.", "Out of stock this month.", "Diesen Monat ausverkauft."), "Sub"))
	else:
		var g := GridContainer.new(); g.columns = 5; g.add_theme_constant_override("h_separation", 16); g.add_theme_constant_override("v_separation", 6); g.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		for hd in [EcoUI.T("Pieza", "Part", "Teil"), EcoUI.T("Existencias", "Stock", "Bestand"), EcoUI.T("Precio", "Price", "Preis"), EcoUI.T("Cantidad", "Quantity", "Menge"), ""]:
			g.add_child(UIK.label(hd, "Sub"))
		var i := 0
		for e in st["items"]:
			var idx := i; i += 1
			var nm := UIK.label(PartsMarket.pm_name(e["id"])); nm.size_flags_horizontal = Control.SIZE_EXPAND_FILL; g.add_child(nm)
			g.add_child(UIK.label(U.fmt(float(e["n"]))))
			var pc := roundi(float(e["p"]) / maxf(1.0, PartsMarket.base(e["id"])) * 100.0)
			g.add_child(UIK.label("%s (%d %%)" % [EcoUI.C(e["p"]), pc]))
			var qs := EcoUI.spin(1, 1, float(e["n"]), 1, 90); qs.name = "PQty_%d" % idx; g.add_child(qs)
			var bb := UIK.btn(EcoUI.T("Comprar", "Buy", "Kaufen"), func(): EcoUI.done(PartsMarket.buy(idx, qs.value)), "sm"); bb.name = "PBuy_%d" % idx
			g.add_child(bb)
		cb.add_child(g)
	box.add_child(card)
	var ob := UIK.btn(EcoUI.T("Abrir almacén y vender piezas", "Open warehouse and sell parts", "Lager öffnen und Teile verkaufen"), func(): EWarehouse.open(), "sm", "ma"); ob.name = "OpenWarehouse"
	box.add_child(ob)
	return box

# ------------------------------------------------------------------------------------------------ apoyo CityTech
static func support_shop(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	Support.list()
	var box := UIK.vbox(10); box.name = "SupportShop"
	box.add_child(UIK.label(EcoUI.T("Apoyo CityTech", "CityTech support", "CityTech-Unterstützung"), "H3"))
	box.add_child(EcoUI.note(EcoUI.T("Vehículos e infantería para desplegar junto a tus mechs (llevan su dotación, que mejora con la experiencia). Cabida de la flota: %d/%d. Lo que compres lo gestionas en Mi unidad.", "Vehicles and infantry to deploy alongside your mechs (they bring their crew, which improves with experience). Fleet capacity: %d/%d. Manage what you buy in My unit.", "Fahrzeuge und Infanterie, die du neben deinen Mechs einsetzt (sie bringen ihre Besatzung mit, die sich mit Erfahrung verbessert). Kapazität der Flotte: %d/%d. Gekauftes verwaltest du in Meine Einheit.") % [s["sup"].size(), Support.cap()]))
	for kind in ["veh", "inf"]:
		box.add_child(UIK.label(EcoUI.T("Vehículos", "Vehicles", "Fahrzeuge") if kind == "veh" else EcoUI.T("Infantería", "Infantry", "Infanterie"), "Brass"))
		var M: Dictionary = GameData.vehicles if kind == "veh" else GameData.infantry
		var g := EcoUI.grid(2)
		for k in M:
			var d: Dictionary = M[k]
			if kind == "inf" and d.get("clan", false): continue
			var card := UIK.card(); var cb := UIK.cbox(card); card.name = "SupOffer_" + k
			var t := UIK.hbox(8); t.add_child(UIK.label(str(d["n"]), "H3")); t.add_child(UIK.label(str(d["v"]), "Sub")); cb.add_child(t)
			cb.add_child(UIK.label(EcoUI.sup_sum(d, "inf" if kind == "inf" else "veh"), "Sub", true))
			var b := UIK.btn("%s %s" % [EcoUI.T("Comprar", "Buy", "Kaufen"), EcoUI.C(d["c"])], func(): EcoUI.done(Support.buy(k, "inf" if kind == "inf" else "veh")), "smpri", "coin"); b.name = "Buy"
			b.disabled = not (int(s["cb"]) >= int(d["c"]) and s["sup"].size() < Support.cap())
			cb.add_child(b); g.add_child(card)
		box.add_child(g)
	return box

# ------------------------------------------------------------------------------------------------ cazas
static func aero_shop(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	Aero.list()
	var box := UIK.vbox(10); box.name = "AeroShop"
	box.add_child(UIK.label(EcoUI.T("Hangar aeroespacial · AeroTech", "Aerospace hangar · AeroTech", "Luft- und Raumfahrthangar · AeroTech"), "H3"))
	box.add_child(EcoUI.note(EcoUI.T("Cazas para misiones aéreas y aeroespaciales (en Contratos). Bahías de cazas de la flota: %d/%d. Lo que compres lo gestionas en Mi unidad.", "Fighters for air and aerospace missions (in Contracts). Fleet fighter bays: %d/%d. Manage what you buy in My unit.", "Jäger für Luft- und Raumfahrtmissionen (unter Verträge). Jägerbuchten der Flotte: %d/%d. Gekauftes verwaltest du in Meine Einheit.") % [s["aero"].size(), Aero.cap()]))
	var g := EcoUI.grid(2)
	var yr := Aero.year()
	for k in Aero.AFT():
		var d: Dictionary = Aero.AFT()[k]
		if int(d["y"]) > yr: continue
		var card := UIK.card(); var cb := UIK.cbox(card); card.name = "AeroOffer_" + k
		var t := UIK.hbox(8); t.add_child(UIK.label(str(d["n"]), "H3")); t.add_child(UIK.label(str(d["v"]), "Sub")); cb.add_child(t)
		cb.add_child(UIK.label(EcoUI.aero_sum(d), "Sub", true))
		var b := UIK.btn("%s %s" % [EcoUI.T("Comprar", "Buy", "Kaufen"), EcoUI.C(d["c"])], func(): EcoUI.done(Aero.buy(k)), "smpri", "coin"); b.name = "Buy"
		b.disabled = not (int(s["cb"]) >= int(d["c"]) and s["aero"].size() < Aero.cap())
		cb.add_child(b); g.add_child(card)
	box.add_child(g)
	return box

# ------------------------------------------------------------------------------------------------ accesos
static func links(ctx: Dictionary) -> Control:
	var hub: HubScreen = ctx["hub"]
	var box := UIK.vbox(10)
	box.add_child(UIK.label(EcoUI.T("Taller y astillero", "Workshop and shipyard", "Werkstatt und Werft"), "H3"))
	var row := UIK.flow(10)
	var wb := UIK.btn(EcoUI.T("Taller de diseño de mechs", "Mech design workshop", "Mech-Konstruktionswerkstatt"), func(): hub.go_tab("workshop"), "sm", "wrench"); wb.name = "GoWorkshop"
	var yb := UIK.btn(EcoUI.T("Astillero: DropShips, JumpShips y WarShips", "Shipyard: DropShips, JumpShips and WarShips", "Werft: DropShips, JumpShips und WarShips"), func(): hub.go_tab("shipyard"), "sm", "ship"); yb.name = "GoShipyard"
	row.add_child(wb); row.add_child(yb)
	box.add_child(row)
	return box
