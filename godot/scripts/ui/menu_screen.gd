class_name MenuScreen
extends Control
## Menú principal: continuar / nueva campaña (lanzas, elegir la propia, carrera) / importar partida web / idioma / créditos. (menuView de 20-hub.js)
var name_edit: LineEdit
var era_opt: OptionButton

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bgp := PlanetView.new(); bgp.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(bgp); bgp.setup("terra", false)
	bgp._mat.set_shader_parameter("center", Vector2(0.28, 1.12)); bgp._mat.set_shader_parameter("radius", 0.62)
	var shade := ColorRect.new(); shade.set_anchors_preset(Control.PRESET_FULL_RECT); shade.color = Color(0.03, 0.06, 0.1, 0.25); shade.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(shade)
	_build()

func rebuild() -> void:
	for c in get_children():
		if c.name == "Content": c.queue_free()
	_build()

func _build() -> void:
	var root := HBoxContainer.new(); root.name = "Content"; root.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_theme_constant_override("separation", 40); add_child(root)
	var m := MarginContainer.new(); m.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for sd in ["left", "right", "top", "bottom"]: m.add_theme_constant_override("margin_" + sd, 70)
	root.add_child(m)
	var hero := UIK.vbox(10); hero.alignment = BoxContainer.ALIGNMENT_BEGIN
	var em := TextureRect.new(); em.texture = UIGfx.emblem(220); em.custom_minimum_size = Vector2(110, 110); em.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; em.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT; em.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	hero.add_child(em)
	var t1 := UIK.label("BATTLE", "H1"); t1.add_theme_font_size_override("font_size", 150); hero.add_child(t1); hero.add_theme_constant_override("separation", -34)
	var t2 := UIK.label("TECH", "H1"); t2.add_theme_font_size_override("font_size", 150); t2.add_theme_color_override("font_color", UITheme.INK); hero.add_child(t2)
	var tag := UIK.label(UIK.T("Campaña mercenaria con viaje interestelar. Reglas del Compendium: calor, localizaciones, críticos y munición.", "Mercenary campaign with interstellar travel. Compendium rules: heat, hit locations, criticals and ammunition.", "Söldnerkampagne mit interstellarer Reise. Compendium-Regeln: Wärme, Trefferzonen, Kritische Treffer und Munition."), "Sub", true)
	tag.add_theme_font_size_override("font_size", 20); tag.custom_minimum_size.x = 560; tag.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN; hero.add_child(tag)
	hero.add_child(UIK.spacer())
	var fp := UIK.label(UIK.T("Proyecto de aficionado, no oficial. BattleTech es marca de sus propietarios.", "Unofficial fan project. BattleTech is a trademark of its owners.", "Inoffizielles Fanprojekt. BattleTech ist eine Marke ihrer Eigentümer."), "Sub", true); fp.add_theme_font_size_override("font_size", 14); hero.add_child(fp)
	m.add_child(hero)
	# columna derecha
	var panel := PanelContainer.new(); panel.theme_type_variation = "Card"; panel.custom_minimum_size = Vector2(700, 0)
	var ps := panel.get_theme_stylebox("panel").duplicate() as StyleBoxFlat; ps.bg_color = Color(UITheme.BG2, 0.94); ps.content_margin_left = 28; ps.content_margin_right = 28; ps.content_margin_top = 24; ps.content_margin_bottom = 24
	panel.add_theme_stylebox_override("panel", ps)
	root.add_child(panel)
	var sc := ScrollContainer.new(); sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; panel.add_child(sc)
	var col := UIK.vbox(14); col.size_flags_horizontal = Control.SIZE_EXPAND_FILL; sc.add_child(col)
	var lh := UIK.hbox(10); lh.add_child(UIK.label("Language · Idioma · Sprache", "Sub")); lh.add_child(UIK.spacer()); lh.add_child(LangSelector.new()); col.add_child(lh)
	# continuar
	var slots := SaveManager.list_slots()
	if not slots.is_empty():
		col.add_child(UIK.label(UIK.T("Continuar", "Continue", "Fortsetzen"), "H3"))
		for i in slots:
			var card := UIK.card(true); var cb := UIK.cbox(card)
			var title := "%s · %s" % [i["name"], UIK.T("Autoguardado", "Autosave", "Automatisch") if i["slot"] == "auto" else str(i["slot"]).trim_prefix("slot")]
			cb.add_child(UIK.label(title, "H3"))
			cb.add_child(UIK.label("%s %s · %s C · %d mechs" % [UIK.T("Día", "Day", "Tag"), i["date"], U.fmt(i["cb"]), i["mechs"]], "Sub"))
			var row := UIK.hbox(8)
			var slot: String = i["slot"]
			var cont := UIK.btn(UIK.T("Continuar", "Continue", "Fortsetzen"), func(): _continue(slot), "pri", "load"); cont.name = "Continue_" + slot; row.add_child(cont)
			row.add_child(UIK.btn(UIK.T("Borrar", "Delete", "Löschen"), func(): Dialogs.confirm(UIK.T("Borrar partida", "Delete save", "Spielstand löschen"), UIK.T("Esta acción no se puede deshacer.", "This cannot be undone.", "Das kann nicht rückgängig gemacht werden."), func(): SaveManager.delete_slot(slot); rebuild(), true), "dan"))
			cb.add_child(row); col.add_child(card)
	# nueva campaña
	col.add_child(UIK.label(UIK.T("Nueva campaña", "New campaign", "Neue Kampagne"), "H3"))
	var nc := UIK.card(); var nb := UIK.cbox(nc)
	var r1 := UIK.hbox(10); r1.add_child(UIK.label(UIK.T("Nombre de la compañía", "Company name", "Name der Kompanie"), "Sub"))
	name_edit = LineEdit.new(); name_edit.text = "Los Lobos Grises"; name_edit.max_length = 28; name_edit.size_flags_horizontal = Control.SIZE_EXPAND_FILL; name_edit.name = "CompanyName"; r1.add_child(name_edit); nb.add_child(r1)
	var r2 := UIK.hbox(10); r2.add_child(UIK.label(UIK.T("Época", "Era", "Epoche"), "Sub"))
	era_opt = UIK.option([["3025", "3025 · " + UIK.T("Guerras de Sucesión", "Succession Wars", "Nachfolgekriege")], ["3050", "3050 · " + UIK.T("Invasión Clan", "Clan Invasion", "Clan-Invasion")]], "3025", func(_v): pass)
	era_opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL; r2.add_child(era_opt); nb.add_child(r2)
	nb.add_child(_big_btn(UIK.T("Elegir mi propia lanza", "Choose my own lance", "Eigene Lanze wählen"), UIK.T("18.000.000 C para comprar tus mechs", "18,000,000 C to buy your mechs", "18.000.000 C, um deine Mechs zu kaufen"), "mech", func(): LanceBuilder.open(_name(), _era(), func(custom): _start("", custom)), true))
	for k in EconomyAdapter.PACKS:
		var p: Dictionary = EconomyAdapter.PACKS[k]
		var kk: String = k
		nb.add_child(_big_btn(EconomyAdapter.tn(p["n"]), EconomyAdapter.tn(p["d"]), "flag", func(): _start(kk, {})))
	nb.add_child(_big_btn(UIK.T("Carrera: recién graduado", "Career: fresh graduate", "Karriere: frisch ausgebildet"), UIK.T("Empieza sin mech propio, busca trabajo y ahorra para independizarte", "Start without your own mech, find work and save up to go independent", "Beginne ohne eigenen Mech, such Arbeit und spare für die Selbstständigkeit"), "pe", func(): _start("career", {})))
	col.add_child(nc)
	# importar / créditos
	var ic := UIK.card(); var ib := UIK.cbox(ic)
	ib.add_child(UIK.label(UIK.T("Importar una partida de la versión web", "Import a save from the web version", "Spielstand der Webversion importieren"), "H3"))
	ib.add_child(UIK.label(UIK.T("Pega el JSON de tu partida o elige el archivo exportado.", "Paste your save JSON or pick the exported file.", "Füge das JSON deines Spielstands ein oder wähle die exportierte Datei."), "Sub", true))
	var ir := UIK.hbox(8)
	var imp := UIK.btn(UIK.T("Importar…", "Import…", "Importieren…"), func(): SaveDialog.open(null), "sm", "import"); imp.name = "ImportBtn"; ir.add_child(imp)
	ir.add_child(UIK.btn(UIK.T("Créditos", "Credits", "Danksagung"), func(): MoreTab._credits(), "sm"))
	ib.add_child(ir); col.add_child(ic)

func _name() -> String:
	return name_edit.text.strip_edges() if name_edit else "Los Lobos Grises"

func _era() -> String:
	return str(era_opt.get_item_metadata(era_opt.selected)) if era_opt else "3025"

func _big_btn(title: String, sub: String, icon: String, cb: Callable, pri := false) -> Control:
	var b := Button.new(); b.custom_minimum_size = Vector2(0, 86); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.theme_type_variation = "BtnPri" if pri else "Button"; b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND; b.pressed.connect(cb)
	var h := UIK.hbox(14); h.set_anchors_preset(Control.PRESET_FULL_RECT); h.mouse_filter = Control.MOUSE_FILTER_IGNORE; h.offset_left = 18; h.offset_right = -18; h.offset_top = 8; h.offset_bottom = -8
	h.add_child(UIK.icon(icon, 30, UITheme.BG if pri else UITheme.BRASS))
	var v := UIK.vbox(0); v.mouse_filter = Control.MOUSE_FILTER_IGNORE; v.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var t := UIK.label(title, "H3"); t.mouse_filter = Control.MOUSE_FILTER_IGNORE; if pri: t.add_theme_color_override("font_color", UITheme.BG)
	v.add_child(t)
	var d := UIK.label(sub, "Sub", true); d.mouse_filter = Control.MOUSE_FILTER_IGNORE; if pri: d.add_theme_color_override("font_color", UITheme.BG.lightened(0.15))
	v.add_child(d); h.add_child(v); b.add_child(h)
	return b

func _continue(slot: String) -> void:
	if SaveManager.load_slot(slot): AppShell.instance.show_hub("company")
	else: AppShell.toast(UIK.T("No se pudo cargar la partida.", "Could not load the save.", "Spielstand konnte nicht geladen werden."), "bad")

func _start(pack: String, custom: Dictionary) -> void:
	# pantalla de creación de personaje (screens/city): el hook devuelve true si la abre; si no, arranque directo (stub)
	if Hooks.first("ui:new_career" if pack == "career" else "ui:new_campaign", [_name(), _era()] if pack == "career" else [pack, _name(), custom, _era()]): return
	EconomyAdapter.start_campaign(pack, _name(), custom, _era())
	SaveManager.autosave()
	AppShell.instance.show_hub("company")
