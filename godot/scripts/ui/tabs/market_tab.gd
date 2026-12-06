class_name MarketTab
extends RefCounted
## Pestaña Mercado: mechs en venta (con detalle), y punto de extensión para repuestos, apoyo, aeroespacial, etc. (secciones de TabRegistry "market").

static func funds(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var l := UIK.label(UIK.T("Mercado de %s · fondos: %s C. Los mechs comprados se quedan en este sistema.", "Market of %s · funds: %s C. Purchased mechs stay in this system.", "Markt von %s · Mittel: %s C. Gekaufte Mechs bleiben in diesem System.") % [WorldAdapter.sys_name(s["loc"]), U.fmt(float(s["cb"]))], "Sub", true)
	return l

static func mechs(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]; var hub: HubScreen = ctx["hub"]
	var box := UIK.vbox(10)
	box.add_child(UIK.label(UIK.T("Mechs en venta", "Mechs for sale", "Mechs zum Verkauf"), "H3"))
	var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 12); grid.add_theme_constant_override("v_separation", 12); grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var i := 0
	for e in s.get("market", []):
		var idx := i; i += 1
		var m: Dictionary = e["m"]; var d := RulesAdapter.mech_data(m["key"]); var hp := RulesAdapter.st_hp(m["st"], m["key"])
		var card := UIK.card(); var cb := UIK.cbox(card)
		var h := UIK.hbox(14)
		var tr := TextureRect.new(); tr.texture = UIGfx.mech_thumb(m["key"], 160); tr.custom_minimum_size = Vector2(80, 80); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; h.add_child(tr)
		var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var tl := UIK.hbox(8); tl.add_child(UIK.label(str(d.get("n", "?")), "H3")); tl.add_child(UIK.label(str(d.get("v", "")), "Sub")); v.add_child(tl)
		v.add_child(UIK.label("%d t · %s %d/%d · %s" % [d.get("t", 0), UIK.T("mov", "move", "Bew."), d.get("w", 0), ceili(float(d.get("w", 0)) * 1.5), UIK.T("estado %d %%", "condition %d %%", "Zustand %d %%") % roundi(hp * 100.0)], "Sub"))
		h.add_child(v); cb.add_child(h); cb.add_child(UIK.bar(hp))
		var row := UIK.hbox(8)
		var b := UIK.btn("%s · %s C" % [UIK.T("Comprar", "Buy", "Kaufen"), U.fmt(e["price"])], func(): hub.act(EconomyAdapter.buy_mech(idx)), "smpri", "coin"); b.disabled = int(e["price"]) > int(s["cb"]); row.add_child(b)
		row.add_child(UIK.btn(UIK.T("Detalle", "Detail", "Detail"), func(): MechDetail.open(m), "sm"))
		cb.add_child(row)
		grid.add_child(card)
	if s.get("market", []).is_empty(): var c := UIK.card(); UIK.cbox(c).add_child(UIK.label(UIK.T("No hay mechs en venta.", "No mechs for sale.", "Keine Mechs im Angebot."))); box.add_child(c)
	box.add_child(grid)
	return box
