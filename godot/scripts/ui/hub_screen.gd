class_name HubScreen
extends Control
## Pantalla principal de la campaña: barra superior (fecha, sistema, créditos, reputación, idioma, guardar, menú), carril de navegación
## y contenido de la pestaña activa construido por TabRegistry. Equivale a hubView()/topBar() de 20-hub.js.
var start_tab := "company"
var tab := ""
var scroll: ScrollContainer
var content: VBoxContainer
var nav_box: VBoxContainer
var top_box: HBoxContainer
var _news_shown := false

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var root := VBoxContainer.new(); root.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_theme_constant_override("separation", 0); add_child(root)
	var bar := PanelContainer.new(); bar.theme_type_variation = "Bar"; root.add_child(bar)
	top_box = UIK.hbox(22); bar.add_child(top_box)
	var body := HBoxContainer.new(); body.size_flags_vertical = Control.SIZE_EXPAND_FILL; body.add_theme_constant_override("separation", 0); root.add_child(body)
	var rail := PanelContainer.new(); rail.theme_type_variation = "Bar"; rail.custom_minimum_size = Vector2(250, 0)
	var rs := rail.get_theme_stylebox("panel").duplicate() as StyleBoxFlat; rs.border_width_bottom = 0; rs.border_width_right = 1; rs.border_color = UITheme.LINE
	rail.add_theme_stylebox_override("panel", rs); body.add_child(rail)
	nav_box = UIK.vbox(6); rail.add_child(nav_box)
	scroll = ScrollContainer.new(); scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL; scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; body.add_child(scroll)
	var m := MarginContainer.new(); m.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for side in ["left", "right"]: m.add_theme_constant_override("margin_" + side, 36)
	m.add_theme_constant_override("margin_top", 26); m.add_theme_constant_override("margin_bottom", 40)
	scroll.add_child(m)
	content = UIK.vbox(16); m.add_child(content)
	go_tab(start_tab)
	get_tree().create_timer(0.35).timeout.connect(_maybe_news)

func _exit_tree() -> void:
	pass

func ctx() -> Dictionary:
	return {"state": GameState.s, "shell": AppShell.instance, "hub": self, "tab": tab}

func nav_parent(id: String) -> String:
	var t: Dictionary = TabRegistry.tabs.get(id, {})
	return t.get("parent", "") if t.get("parent", "") != "" else id

func go_tab(id: String) -> void:
	if not TabRegistry.tabs.has(id): id = "company"
	tab = id
	_build_top(); _build_nav(); _build_content()
	scroll.scroll_vertical = 0

func rebuild() -> void:
	go_tab(tab)

## Reconstruye barra y pestaña conservando el desplazamiento (tras una acción)
func refresh() -> void:
	var sv := scroll.scroll_vertical
	_build_top(); _build_nav(); _build_content()
	await get_tree().process_frame
	if is_inside_tree(): scroll.scroll_vertical = sv

## Procesa el resultado de una acción de adaptador: toast, autoguardado y refresco
func act(r: Dictionary, autosave := true) -> void:
	AppShell.toast_result(r)
	if r.get("ok", false) and autosave: SaveManager.autosave()
	refresh()

func _build_content() -> void:
	UIK.clear(content)
	var c := TabRegistry.build_tab(tab, ctx())
	var title := UIK.label(TabRegistry.title_of(tab), "H2")
	var t: Dictionary = TabRegistry.tabs.get(tab, {})
	if t.get("parent", "") != "":
		var h := UIK.hbox(10)
		h.add_child(UIK.btn(UIK.T("Volver", "Back", "Zurück"), func(): go_tab(t["parent"]), "sm", "close"))
		h.add_child(title); content.add_child(h)
	else:
		content.add_child(title)
	content.add_child(c)
	UIK.fade_in(c, 0.22)

func _build_nav() -> void:
	UIK.clear(nav_box)
	var act_id := nav_parent(tab)
	for t in TabRegistry.nav_tabs():
		var b := UIK.btn(TabRegistry.title_of(t["id"]), func(): go_tab(t["id"]), "", t["icon"])
		b.theme_type_variation = "NavBtnOn" if t["id"] == act_id else "NavBtn"
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.add_theme_color_override("icon_normal_color", UITheme.BRASS if t["id"] == act_id else UITheme.INK2)
		b.name = "Nav_" + t["id"]
		nav_box.add_child(b)
	nav_box.add_child(UIK.spacer())
	var s := GameState.s
	var l := UIK.label(UIK.T("Proyecto de aficionado, no oficial.", "Unofficial fan project.", "Inoffizielles Fanprojekt."), "Sub", true); l.add_theme_font_size_override("font_size", 13)
	nav_box.add_child(l)

func _build_top() -> void:
	UIK.clear(top_box)
	var s := GameState.s
	var em := TextureRect.new(); em.texture = UIGfx.emblem(80); em.custom_minimum_size = Vector2(40, 40); em.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; em.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	top_box.add_child(em)
	var brand := UIK.vbox(0); brand.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	var b1 := UIK.label("BATTLETECH", "H3"); b1.add_theme_color_override("font_color", UITheme.BRASS); brand.add_child(b1)
	brand.add_child(UIK.label(str(s.get("name", "")), "Sub"))
	top_box.add_child(brand)
	top_box.add_child(UIK.spacer())
	var meta := UIK.hbox(26)
	var loc: String = s.get("loc", "")
	meta.add_child(_meta(UIK.T("Fecha", "Date", "Datum"), WorldAdapter.date_str(s) + " · " + WorldAdapter.sys_name(loc), "wait"))
	meta.add_child(_meta(UIK.T("Fondos", "Funds", "Mittel"), U.fmt(float(s.get("cb", 0))) + " C", "coin"))
	meta.add_child(_meta(UIK.T("Reputación", "Reputation", "Ruf"), str(s.get("rep", 0)), "star"))
	top_box.add_child(meta)
	top_box.add_child(UIK.spacer())
	var ls := LangSelector.new(); top_box.add_child(ls)
	top_box.add_child(UIK.btn(UIK.T("Guardar", "Save", "Speichern"), func(): _save(), "sm", "save"))
	top_box.add_child(UIK.btn(UIK.T("Menú", "Menu", "Menü"), func(): _to_menu(), "sm", "menu"))

func _meta(k: String, v: String, ic: String) -> Control:
	var h := UIK.hbox(8)
	h.add_child(UIK.icon(ic, 22, UITheme.BRASS))
	var vb := UIK.vbox(0)
	vb.add_child(UIK.label(k, "Sub")); var l := UIK.label(v, "Brass"); l.add_theme_color_override("font_color", UITheme.INK); vb.add_child(l)
	h.add_child(vb)
	return h

func _save() -> void:
	if SaveManager.save("auto"): AppShell.toast(UIK.T("Partida guardada.", "Game saved.", "Spiel gespeichert."), "ok")
	else: AppShell.toast(UIK.T("No se pudo guardar.", "Could not save.", "Speichern fehlgeschlagen."), "bad")

func _to_menu() -> void:
	SaveManager.autosave()
	AppShell.instance.show_menu()

func _maybe_news() -> void:
	if _news_shown or not is_inside_tree(): return
	_news_shown = true
	if not GameState.s.get("news", []).is_empty() and AppShell.top_modal() == null:
		EventsDialog.show_news(self)
