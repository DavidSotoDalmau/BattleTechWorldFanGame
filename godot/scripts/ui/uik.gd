class_name UIK
extends RefCounted
## Fábrica de controles con el tema del hub (etiquetas, botones, tarjetas, barras...). Todo con `static func`.

static func T(es: String, en: String = "", de: String = "") -> String:
	return I18n.tx(es, en, de)

static func label(text: String, variation := "", wrap := false) -> Label:
	var l := Label.new(); l.text = text
	if variation != "": l.theme_type_variation = variation
	if wrap:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		l.custom_minimum_size.x = 120
	return l

static func btn(text: String, cb: Callable = Callable(), kind := "", icon := "") -> Button:
	var b := Button.new(); b.text = text
	match kind:
		"pri": b.theme_type_variation = "BtnPri"
		"dan": b.theme_type_variation = "BtnDan"
		"sm": b.theme_type_variation = "BtnSm"
		"smpri": b.theme_type_variation = "BtnSmPri"
		"ghost": b.theme_type_variation = "BtnGhost"
		"on": b.theme_type_variation = "BtnOn"
	if icon != "":
		b.icon = UIIcons.tex(icon, 36); b.expand_icon = false; b.add_theme_constant_override("icon_max_width", 20)
		b.add_theme_color_override("icon_normal_color", UITheme.BG if kind in ["pri", "smpri"] else UITheme.INK2)
	b.focus_mode = Control.FOCUS_ALL
	b.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN; b.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	if cb.is_valid(): b.pressed.connect(cb)
	return b

## Texto con BBCode ([b], [color]...) que se ajusta al ancho
static func rich(bbcode: String) -> RichTextLabel:
	var r := RichTextLabel.new(); r.bbcode_enabled = true; r.fit_content = true; r.scroll_active = false
	r.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; r.size_flags_horizontal = Control.SIZE_EXPAND_FILL; r.custom_minimum_size.x = 120
	r.text = bbcode
	return r

static func vbox(sep := 8) -> VBoxContainer:
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", sep); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL; return v

static func hbox(sep := 10) -> HBoxContainer:
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", sep); return h

static func flow(sep := 8) -> HFlowContainer:
	var f := HFlowContainer.new(); f.add_theme_constant_override("h_separation", sep); f.add_theme_constant_override("v_separation", sep); f.size_flags_horizontal = Control.SIZE_EXPAND_FILL; return f

static func spacer(h := 0.0, expand := true) -> Control:
	var c := Control.new()
	if expand: c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; c.size_flags_vertical = Control.SIZE_EXPAND_FILL
	c.custom_minimum_size = Vector2(0, h); c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return c

static func hsep() -> HSeparator:
	return HSeparator.new()

## Tarjeta: devuelve el PanelContainer; el contenedor interior vertical es cbox(card).
static func card(hi := false, sep := 8) -> PanelContainer:
	var p := PanelContainer.new(); p.theme_type_variation = "CardHi" if hi else "Card"
	p.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var v := vbox(sep); p.add_child(v); p.set_meta("box", v)
	return p

static func cbox(card: Control) -> VBoxContainer:
	return card.get_meta("box")

static func chip(text: String, color: Color = Color(0, 0, 0, 0)) -> PanelContainer:
	var p := PanelContainer.new(); p.theme_type_variation = "Chip"
	var h := hbox(6)
	if color.a > 0:
		var d := ColorRect.new(); d.color = color; d.custom_minimum_size = Vector2(10, 10); d.size_flags_vertical = Control.SIZE_SHRINK_CENTER; h.add_child(d)
	var l := label(text, "Sub"); l.add_theme_font_size_override("font_size", 15); h.add_child(l)
	p.add_child(h)
	return p

static func bar(frac: float, height := 8) -> ProgressBar:
	var b := ProgressBar.new(); b.min_value = 0; b.max_value = 1; b.value = clampf(frac, 0, 1); b.show_percentage = false
	b.custom_minimum_size = Vector2(60, height); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var col := UITheme.OK if frac > 0.66 else (UITheme.WARN if frac > 0.33 else UITheme.ENEMY)
	b.add_theme_stylebox_override("fill", UITheme.box(col, Color(0, 0, 0, 0), 0, 4, Vector4(0, 0, 0, 0)))
	return b

## Fila título + contenido a la derecha
static func rowh(left: Control, right: Control = null) -> HBoxContainer:
	var h := hbox(12); left.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(left)
	if right: h.add_child(right)
	return h

static func kv(k: String, v: String, vcol: Color = UITheme.INK) -> HBoxContainer:
	var h := hbox(10)
	var a := label(k, "Sub"); a.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(a)
	var b := label(v); b.add_theme_color_override("font_color", vcol); h.add_child(b)
	return h

static func icon(name: String, px := 22, color := UITheme.INK2) -> TextureRect:
	return UIIcons.rect(name, px, color)

static func clear(n: Node) -> void:
	for c in n.get_children():
		n.remove_child(c); c.queue_free()

static func margin(child: Control, l := 0, t := 0, r := 0, b := 0) -> MarginContainer:
	var m := MarginContainer.new()
	m.add_theme_constant_override("margin_left", l); m.add_theme_constant_override("margin_top", t)
	m.add_theme_constant_override("margin_right", r); m.add_theme_constant_override("margin_bottom", b)
	m.add_child(child); return m

## Selector con opciones [[valor, texto], ...]
static func option(items: Array, selected_value: Variant, cb: Callable) -> OptionButton:
	var o := OptionButton.new(); var idx := 0
	for i in items.size():
		o.add_item(str(items[i][1]), i); o.set_item_metadata(i, items[i][0])
		if items[i][0] == selected_value: idx = i
	o.select(idx)
	o.item_selected.connect(func(i: int): cb.call(o.get_item_metadata(i)))
	return o

static func fade_in(c: CanvasItem, t := 0.25) -> void:
	if not c.is_inside_tree(): return
	c.modulate.a = 0.0
	c.create_tween().tween_property(c, "modulate:a", 1.0, t)

## Descendientes de un nodo que sean Label/Button/RichTextLabel: concatena todos los textos (para pruebas)
static func all_text(n: Node) -> String:
	var out := ""
	if n is Label: out += (n as Label).text + "\n"
	elif n is Button: out += (n as Button).text + "\n"
	elif n is RichTextLabel: out += (n as RichTextLabel).get_parsed_text() + "\n"
	elif n is LineEdit: out += (n as LineEdit).placeholder_text + "\n"
	elif n is OptionButton:
		var o := n as OptionButton
		for i in o.item_count: out += o.get_item_text(i) + "\n"
	for c in n.get_children(): out += all_text(c)
	return out
