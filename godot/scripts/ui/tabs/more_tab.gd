class_name MoreTab
extends RefCounted
## Pestaña Más: submenú (páginas registradas con parent "more"), diario (registro), crónica, partidas y créditos.

static func menu(ctx: Dictionary) -> Control:
	var hub: HubScreen = ctx["hub"]
	var box := UIK.vbox(12)
	var lc := UIK.card(); var lb := UIK.cbox(lc)
	lb.add_child(UIK.label("Language · Idioma · Sprache", "H3")); lb.add_child(LangSelector.new()); box.add_child(lc)
	var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 12); grid.add_theme_constant_override("v_separation", 12); grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for t in TabRegistry.children_of("more"):
		grid.add_child(_entry(t["icon"], TabRegistry.title_of(t["id"]), TabRegistry.desc_of(t["id"]), func(): hub.go_tab(t["id"])))
	grid.add_child(_entry("save", UIK.T("Partidas", "Saves", "Spielstände"), UIK.T("Guardar, cargar, exportar e importar una partida web.", "Save, load, export and import a web save.", "Speichern, laden, exportieren und Web-Spielstand importieren."), func(): SaveDialog.open(hub)))
	grid.add_child(_entry("scroll", UIK.T("Créditos y licencias", "Credits and licenses", "Danksagung und Lizenzen"), UIK.T("Origen de los datos del mapa.", "Origin of the map data.", "Herkunft der Kartendaten."), func(): _credits()))
	grid.add_child(_entry("menu", UIK.T("Menú principal", "Main menu", "Hauptmenü"), UIK.T("Tu progreso se guarda solo.", "Your progress is saved automatically.", "Dein Fortschritt wird automatisch gespeichert."), func(): hub._to_menu()))
	box.add_child(grid)
	return box

static func _entry(icon: String, title: String, desc: String, cb: Callable) -> Control:
	var b := Button.new(); b.custom_minimum_size = Vector2(0, 96); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND; b.pressed.connect(cb)
	var h := UIK.hbox(16); h.set_anchors_preset(Control.PRESET_FULL_RECT); h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.offset_left = 20; h.offset_right = -20; h.offset_top = 10; h.offset_bottom = -10; h.alignment = BoxContainer.ALIGNMENT_BEGIN
	h.add_child(UIK.icon(icon, 34, UITheme.BRASS))
	var v := UIK.vbox(2); v.mouse_filter = Control.MOUSE_FILTER_IGNORE; v.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var t := UIK.label(title, "H3"); t.mouse_filter = Control.MOUSE_FILTER_IGNORE; v.add_child(t)
	var d := UIK.label(desc, "Sub", true); d.mouse_filter = Control.MOUSE_FILTER_IGNORE; v.add_child(d)
	h.add_child(v); b.add_child(h)
	return b

static func _credits() -> void:
	var box := UIK.vbox(10)
	box.add_child(UIK.label(UIK.T("Sistemas estelares: posición, tipo de estrella, afiliación en 3025 y 3050, población y estaciones de recarga proceden de MegaMek Data © The MegaMek Team, licencia CC BY-NC-SA 4.0 (datos adaptados y simplificados). Uso no comercial.", "Star systems: position, star type, affiliation in 3025 and 3050, population and recharge stations come from MegaMek Data © The MegaMek Team, CC BY-NC-SA 4.0 license (adapted and simplified data). Non-commercial use.", "Sternsysteme: Position, Sterntyp, Zugehörigkeit 3025 und 3050, Bevölkerung und Ladestationen stammen aus MegaMek Data © The MegaMek Team, Lizenz CC BY-NC-SA 4.0 (angepasste und vereinfachte Daten). Nicht kommerzielle Nutzung."), "", true))
	box.add_child(UIK.label(UIK.T("Naves: datos de BattleTechWiki (Sarna.net); los precios son estimaciones propias. Tipografías: Anton e Inter (SIL OFL).", "Ships: data from BattleTechWiki (Sarna.net); prices are own estimates. Typefaces: Anton and Inter (SIL OFL).", "Schiffe: Daten aus BattleTechWiki (Sarna.net); Preise sind eigene Schätzungen. Schriften: Anton und Inter (SIL OFL)."), "Sub", true))
	box.add_child(UIK.label(UIK.T("Proyecto de aficionado, no oficial. MechWarrior, BattleMech y BattleTech son marcas de sus propietarios.", "Unofficial fan project. MechWarrior, BattleMech and BattleTech are trademarks of their owners.", "Inoffizielles Fanprojekt. MechWarrior, BattleMech und BattleTech sind Marken ihrer Eigentümer."), "Sub", true))
	AppShell.open_modal(UIK.T("Créditos y licencias", "Credits and licenses", "Danksagung und Lizenzen"), box, {"width": 820})

static func diary(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var box := UIK.vbox(10)
	var search := LineEdit.new(); search.placeholder_text = UIK.T("Buscar en el diario", "Search the journal", "Tagebuch durchsuchen"); search.custom_minimum_size = Vector2(420, 0)
	var sr := UIK.hbox(10); sr.add_child(UIK.icon("search", 22, UITheme.INK2)); sr.add_child(search); box.add_child(sr)
	var card := UIK.card(); var cb := UIK.cbox(card); cb.add_theme_constant_override("separation", 0)
	box.add_child(card)
	var fill := func(q: String):
		UIK.clear(cb)
		var n := 0
		for line in s.get("log", []):
			if q != "" and not str(line).to_lower().contains(q.to_lower()): continue
			var l := UIK.label(str(line), "", true); l.add_theme_font_size_override("font_size", 17)
			cb.add_child(UIK.margin(l, 0, 6, 0, 6)); cb.add_child(UIK.hsep()); n += 1
		if n == 0: cb.add_child(UIK.label(UIK.T("Sin entradas.", "No entries.", "Keine Einträge."), "Sub"))
	fill.call("")
	search.text_changed.connect(func(t: String): fill.call(t))
	return box

static func chronicle(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var box := UIK.vbox(10)
	var K := WorldAdapter.dkey(s)
	var head := UIK.card(true); var hb := UIK.cbox(head)
	hb.add_child(UIK.label(WorldAdapter.era_name(K), "H3"))
	var wn := WorldAdapter.war_name(K)
	if wn != "": hb.add_child(UIK.label(UIK.T("En curso: %s", "Ongoing: %s", "Laufend: %s") % wn, "Warn"))
	hb.add_child(UIK.label(UIK.T("Fecha: %s", "Date: %s", "Datum: %s") % WorldAdapter.date_str(s), "Sub"))
	box.add_child(head)
	for e in WorldAdapter.chronicle(s):
		var c := UIK.card(); var cb := UIK.cbox(c)
		var t: Array = e["t"]; var b: Array = e["b"]
		cb.add_child(UIK.label(I18n.tx(t[0], t[1], t[2]), "H3"))
		cb.add_child(UIK.label("%d/%02d" % [int(e["k"]) / 100, int(e["k"]) % 100], "Sub"))
		cb.add_child(UIK.label(I18n.tx(b[0], b[1], b[2]), "", true))
		box.add_child(c)
	return box
