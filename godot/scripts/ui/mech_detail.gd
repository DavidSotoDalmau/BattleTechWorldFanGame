class_name MechDetail
extends RefCounted
## Ventana de detalle de un mech: ficha técnica y registro (blindaje, blindaje trasero, estructura) + armas. (mechDetail/recordSheet de la web)

static func open(m: Dictionary) -> ModalWindow:
	var d := RulesAdapter.mech_data(m["key"])
	var box := UIK.vbox(12)
	var head := UIK.hbox(16)
	var tr := TextureRect.new(); tr.texture = UIGfx.mech_thumb(m["key"], 200); tr.custom_minimum_size = Vector2(100, 100); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; head.add_child(tr)
	var v := UIK.vbox(2)
	v.add_child(UIK.label("%s %s" % [d.get("n", "?"), d.get("v", "")], "H2"))
	var dh := " · %d %s" % [d.get("hs", 0), UIK.T("disipadores", "heat sinks", "Wärmetauscher")]
	v.add_child(UIK.label("%s %d/%d%s%s · %s %s C" % [UIK.T("Movimiento", "Movement", "Bewegung"), d.get("w", 0), ceili(float(d.get("w", 0)) * 1.5), (" · " + UIK.T("salto", "jump", "Sprung") + " %d" % d["j"]) if d.get("j", 0) > 0 else "", dh, UIK.T("valor", "value", "Wert"), U.fmt(d.get("c", 0))], "Sub", true))
	v.add_child(UIK.label("%d t" % d.get("t", 0), "Brass"))
	head.add_child(v); box.add_child(head)
	var figs := UIK.hbox(20); figs.alignment = BoxContainer.ALIGNMENT_CENTER
	for k in [["ar", UIK.T("Blindaje", "Armor", "Panzerung")], ["is", UIK.T("Estructura interna", "Internal structure", "Interne Struktur")]]:
		var col := UIK.vbox(4); col.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		col.add_child(UIK.label(k[1], "Brass"))
		col.add_child(RecordSheet.new().setup(m["key"], m["st"], k[0], 1.0))
		if k[0] == "ar":
			col.add_child(UIK.label(UIK.T("Blindaje trasero", "Rear armor", "Rückenpanzerung"), "Brass"))
			col.add_child(RecordSheet.new().setup(m["key"], m["st"], "rear", 1.0))
		figs.add_child(col)
	box.add_child(figs)
	# armas
	var wc := UIK.card(); var wb := UIK.cbox(wc)
	wb.add_child(UIK.label(UIK.T("Armas", "Weapons", "Waffen"), "H3"))
	var gone: Dictionary = m["st"].get("gone", {})
	for w in d.get("wp", []):
		var W: Dictionary = GameData.weapons.get(w[0], {}); var loc: String = w[1]
		var bad: bool = gone.get(loc, false)
		var r: Array = W.get("r", [0, 0, 0])
		var line := "%s · %s · %s %s · %s %s · %s %d/%d/%d%s" % [UITr.t(str(W.get("n", w[0]))), RulesAdapter.LOC_SHORT.get(loc, loc), UIK.T("daño", "dmg", "Schaden"), U.fmt(float(W.get("dmg", 0))), UIK.T("calor", "heat", "Wärme"), U.fmt(float(W.get("heat", 0))), UIK.T("alcance", "range", "Reichweite"), r[0], r[1], r[2], (" · " + UIK.T("DAÑADA", "DAMAGED", "BESCHÄDIGT")) if bad else ""]
		wb.add_child(UIK.label(line, "Bad" if bad else "", true))
	box.add_child(wc)
	return AppShell.open_modal("%s %s" % [d.get("n", "?"), d.get("v", "")], box, {"width": 920})
