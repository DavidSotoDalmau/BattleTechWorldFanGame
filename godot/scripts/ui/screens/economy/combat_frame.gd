class_name CombatFrame
extends Control
## Marco común de las pantallas de combate de economy (aéreo, espacial, incursión): barra superior (título, fase, menú),
## zona de mapa (SpaceBoard o control propio) y hoja lateral con el panel de órdenes. Se muestra con CombatFrame.show_screen().
var h1: Label
var h2: Label
var map_host: Control
var sheet: VBoxContainer
var board: SpaceBoard = null
var menu_btn: Button

static func show_screen(c: Control, name: String) -> void:
	if AppShell.instance == null: return
	AppShell.instance._set_screen(c, name)

static func back_to_hub(tab := "contracts") -> void:
	if AppShell.instance == null: return
	AppShell.instance.show_hub(tab)

func build_frame(use_board := true) -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var root := VBoxContainer.new(); root.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_theme_constant_override("separation", 0); add_child(root)
	var bar := PanelContainer.new(); bar.theme_type_variation = "Bar"; root.add_child(bar)
	var hb := UIK.hbox(20); bar.add_child(hb)
	h1 = UIK.label("", "H3"); h2 = UIK.label("", "Brass")
	hb.add_child(h1); hb.add_child(h2); hb.add_child(UIK.spacer())
	menu_btn = UIK.btn(EcoUI.T("Menú", "Menu", "Menü"), Callable(), "sm", "menu"); menu_btn.name = "MenuBtn"
	hb.add_child(menu_btn)
	var body := HBoxContainer.new(); body.size_flags_vertical = Control.SIZE_EXPAND_FILL; body.add_theme_constant_override("separation", 0); root.add_child(body)
	map_host = Control.new(); map_host.size_flags_horizontal = Control.SIZE_EXPAND_FILL; map_host.size_flags_vertical = Control.SIZE_EXPAND_FILL; map_host.clip_contents = true
	body.add_child(map_host)
	if use_board:
		board = SpaceBoard.new(); board.name = "Board"; board.set_anchors_preset(Control.PRESET_FULL_RECT); map_host.add_child(board)
		var zb := UIK.vbox(6); zb.set_anchors_preset(Control.PRESET_TOP_RIGHT); zb.position = Vector2(-60, 14); zb.size = Vector2(44, 150)
		zb.offset_left = -64; zb.offset_right = -16; zb.offset_top = 14
		zb.add_child(UIK.btn("", func(): board.zoom_by(1.25), "ghost", "plus"))
		zb.add_child(UIK.btn("", func(): board.zoom_by(0.8), "ghost", "minus"))
		zb.add_child(UIK.btn("", func(): board.fit(); board.queue_redraw(), "ghost", "fit"))
		map_host.add_child(zb)
	var side := PanelContainer.new(); side.theme_type_variation = "Bar"; side.custom_minimum_size = Vector2(580, 0)
	var ss := side.get_theme_stylebox("panel").duplicate() as StyleBoxFlat; ss.border_width_bottom = 0; ss.border_width_left = 1; ss.border_color = UITheme.LINE
	side.add_theme_stylebox_override("panel", ss)
	var sc := ScrollContainer.new(); sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; side.add_child(sc)
	var m := MarginContainer.new(); m.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for sd in ["left", "right"]: m.add_theme_constant_override("margin_" + sd, 18)
	m.add_theme_constant_override("margin_top", 14); m.add_theme_constant_override("margin_bottom", 18)
	sc.add_child(m)
	sheet = UIK.vbox(8); m.add_child(sheet)
	body.add_child(side)

## Barras de blindaje por arco: ar/arMax con etiquetas ARCN
static func arc_bars(x: Dictionary, names: Dictionary) -> Control:
	var v := UIK.vbox(2)
	for k in x["ar"]:
		var f := float(x["ar"][k]) / maxf(1.0, float(x["arMax"][k]))
		var r := UIK.hbox(8)
		var l := UIK.label(str(names.get(k, k)), "Sub"); l.custom_minimum_size.x = 96; r.add_child(l)
		r.add_child(UIK.bar(f, 8))
		var n := UIK.label("%d/%d" % [int(x["ar"][k]), int(x["arMax"][k])]); n.custom_minimum_size.x = 60; n.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; r.add_child(n)
		v.add_child(r)
	return v

static func pct(p: float) -> String:
	return "%d %%" % roundi(p * 100.0)

static func arc_names() -> Dictionary:
	return {"N": EcoUI.T("proa", "bow", "Bug"), "L": EcoUI.T("babor", "port", "Backbord"), "R": EcoUI.T("estribor", "starboard", "Steuerbord"), "A": EcoUI.T("popa", "stern", "Heck"), "X": EcoUI.T("todo el contorno", "all around", "rundum")}

static func arc_names_ship() -> Dictionary:
	return arc_names()
