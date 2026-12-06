class_name EWarehouse
extends RefCounted
## Almacén de la nave (35-almacen.js + 55-mercado-partes.js): chasis (restaurar, desguazar, fusionar) y piezas con VENTA SELECTIVA
## por pieza (cantidad y % del valor). La tabla de piezas también la usa el mercado de repuestos.

static func open() -> ModalWindow:
	return EcoUI.live_modal(EcoUI.T("Almacén de la nave", "Ship warehouse", "Schiffslager"), func(m): return build(m), {"width": 980})

static func build(m: ModalWindow) -> Control:
	var w := Warehouse.wh()
	var used := Warehouse.wh_used_n(); var cap := Warehouse.wh_cap()
	var box := UIK.vbox(12); box.name = "WarehouseBody"
	box.add_child(EcoUI.note(EcoUI.T("Capacidad: %d/%d. Lo que no cabe se vende al 40 %%. Las reparaciones y el taller usan primero las piezas del almacén.", "Capacity: %d/%d. What does not fit is sold at 40 %%. Repairs and the workshop use warehouse parts first.", "Kapazität: %d/%d. Was nicht passt, wird zu 40 %% verkauft. Reparaturen und Werkstatt verwenden zuerst Lagerteile.") % [used, cap]))
	var cp := UIK.bar(maxf(0.0, 1.0 - float(used) / float(maxi(1, cap)))); box.add_child(cp)
	# chasis
	box.add_child(UIK.label(EcoUI.T("Chasis", "Hulks", "Wracks"), "H3"))
	if w["hulks"].is_empty():
		box.add_child(EcoUI.empty_card(EcoUI.T("No hay chasis guardados. Tras una victoria puedes recuperar mechs enemigos en mal estado.", "No hulks stored. After a victory you can recover badly damaged enemy mechs.", "Keine Wracks eingelagert. Nach einem Sieg kannst du stark beschädigte feindliche Mechs bergen.")))
	for h in w["hulks"]:
		var q := Warehouse.hulk_quote(h); var c := roundi(Warehouse.st_cond(h["st"], h["key"]) * 100.0)
		var mates: Array = w["hulks"].filter(func(x): return x != h and x["key"] == h["key"])
		var card := UIK.card(); var cb := UIK.cbox(card); card.name = "Hulk_%d" % int(h["id"])
		var row := UIK.hbox(12); row.add_child(EcoUI.thumb(h["key"], 52))
		var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		v.add_child(UIK.label(Warehouse.mech_label(h["key"]), "H3"))
		var gone: int = h["st"]["gone"].size()
		v.add_child(UIK.label(EcoUI.T("Chasis al %d %% de estructura", "Hulk at %d %% structure", "Wrack bei %d %% Struktur") % c + ((" · " + EcoUI.T("%d sección(es) perdida(s)", "%d section(s) lost", "%d Sektion(en) verloren") % gone) if gone > 0 else ""), "Sub", true))
		row.add_child(v); cb.add_child(row)
		var br := UIK.hbox(8)
		var rb := UIK.btn(EcoUI.T("Restaurar · %s · %d d", "Restore · %s · %d d", "Wiederherstellen · %s · %d T") % [EcoUI.C(q["cost"]), int(q["days"])], func(): EcoUI.done(Warehouse.hulk_restore(h["id"]), m), "smpri"); rb.name = "Restore"
		br.add_child(rb)
		var sb := UIK.btn(EcoUI.T("Desguazar", "Scrap", "Verschrotten"), func(): EcoUI.done(Warehouse.hulk_scrap(h["id"]), m), "sm"); sb.name = "Scrap"
		br.add_child(sb)
		if not mates.is_empty():
			var mb := UIK.btn(EcoUI.T("Fusionar con otro", "Merge with another", "Mit anderem verschmelzen"), func(): EcoUI.done(Warehouse.hulk_merge(h["id"], mates[0]["id"]), m), "sm"); mb.name = "Merge"
			br.add_child(mb)
		cb.add_child(br); box.add_child(card)
	# piezas
	box.add_child(UIK.label(EcoUI.T("Piezas", "Parts", "Teile"), "H3"))
	var ids := PartsMarket.list()
	if ids.is_empty():
		box.add_child(EcoUI.empty_card(EcoUI.T("Sin piezas. Se recuperan armas, blindaje y componentes de los enemigos abatidos.", "No parts. Weapons, armor and components are recovered from downed enemies.", "Keine Teile. Waffen, Panzerung und Komponenten werden von abgeschossenen Gegnern geborgen.")))
	else:
		box.add_child(sell_table(ids, m))
		var val := roundi(Warehouse.part_val(w) * 0.4)
		var ab := UIK.btn(EcoUI.T("Vender todo al 40 %% · %s", "Sell everything at 40 %% · %s", "Alles zu 40 %% verkaufen · %s") % EcoUI.C(val), func(): EcoUI.done(Warehouse.wh_sell_parts(), m), "sm"); ab.name = "SellAll"
		box.add_child(ab)
	return box

## Tabla de venta selectiva: una fila por pieza con cantidad, % del valor y botón Vender.
static func sell_table(ids: Array, m: ModalWindow) -> Control:
	var card := UIK.card(); var cb := UIK.cbox(card); card.name = "SellTable"
	var g := GridContainer.new(); g.columns = 5; g.add_theme_constant_override("h_separation", 14); g.add_theme_constant_override("v_separation", 6)
	g.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for hd in [EcoUI.T("Pieza", "Part", "Teil"), EcoUI.T("Tienes", "Owned", "Vorrat"), EcoUI.T("Cantidad", "Quantity", "Menge"), EcoUI.T("% del valor", "% of value", "% des Werts"), ""]:
		g.add_child(UIK.label(hd, "Sub"))
	for id in ids:
		var n := PartsMarket.have(id); var b := PartsMarket.base(id)
		var nm := UIK.vbox(0); nm.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		nm.add_child(UIK.label(PartsMarket.pm_name(id)))
		nm.add_child(UIK.label("%s / %s" % [EcoUI.C(b), EcoUI.T("ud.", "ea.", "Stk.")], "Sub"))
		g.add_child(nm)
		g.add_child(UIK.label(U.fmt(float(n))))
		var qs := EcoUI.spin(n, 1, n, 1, 100); qs.name = "Qty_" + id
		var ps := EcoUI.spin(PartsMarket.PMSELL, 20, 150, 5, 90); ps.name = "Pct_" + id
		g.add_child(qs); g.add_child(ps)
		var sb := UIK.btn(EcoUI.T("Vender", "Sell", "Verkaufen"), func(): EcoUI.done(PartsMarket.sell(id, qs.value, ps.value), m), "sm"); sb.name = "Sell_" + id
		g.add_child(sb)
	cb.add_child(g)
	cb.add_child(UIK.label(EcoUI.T("Elige cuántas y a qué % de su valor. Hasta el 40 % se vende todo al instante; más caro, solo parte, y un intento por día y pieza.", "Choose how many and at what % of value. Up to 40 % sells everything at once; higher sells only part, one try per day and item.", "Wähle Menge und % des Werts. Bis 40 % wird alles sofort verkauft; teurer nur ein Teil, ein Versuch pro Tag und Teil."), "Sub", true))
	return card
