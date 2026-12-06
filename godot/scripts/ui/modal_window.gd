class_name ModalWindow
extends Control
## Ventana modal con fondo atenuado, animación y cierre con Esc / clic fuera (salvo lock). Se crea con ModalWindow.make(...) y la gestiona AppShell.
signal closed
var lock := false
var panel: PanelContainer
var body: VBoxContainer
var footer: HBoxContainer
var title_label: Label

static func make(title: String, content: Control, opts: Dictionary = {}) -> ModalWindow:
	## opts: lock(bool), width(float), buttons([{text, cb, kind}]), close_button(bool, por defecto true si no hay buttons)
	var m := ModalWindow.new()
	m.lock = opts.get("lock", false)
	m.set_anchors_preset(Control.PRESET_FULL_RECT)
	m.mouse_filter = Control.MOUSE_FILTER_STOP
	var dim := ColorRect.new(); dim.color = Color(0.02, 0.04, 0.07, 0.72); dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE; m.add_child(dim)
	var center := CenterContainer.new(); center.set_anchors_preset(Control.PRESET_FULL_RECT); center.mouse_filter = Control.MOUSE_FILTER_IGNORE; m.add_child(center)
	m.panel = PanelContainer.new(); m.panel.theme_type_variation = "Modal"
	m.panel.custom_minimum_size = Vector2(float(opts.get("width", 760)), 0)
	center.add_child(m.panel)
	var v := UIK.vbox(14); m.panel.add_child(v)
	var head := UIK.hbox(12)
	m.title_label = UIK.label(title, "H2"); m.title_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL; head.add_child(m.title_label)
	if not m.lock:
		var x := UIK.btn("", func(): m.close(), "ghost", "close"); head.add_child(x)
	v.add_child(head)
	v.add_child(UIK.hsep())
	var sc := ScrollContainer.new(); sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL; sc.custom_minimum_size = Vector2(0, 60)
	m.body = UIK.vbox(10); sc.add_child(m.body); v.add_child(sc)
	if content: m.body.add_child(content)
	m.footer = UIK.hbox(10); m.footer.alignment = BoxContainer.ALIGNMENT_END
	var btns: Array = opts.get("buttons", [])
	if btns.is_empty() and opts.get("close_button", true) and not m.lock:
		btns = [{"text": UIK.T("Cerrar", "Close", "Schließen"), "cb": Callable(), "kind": ""}]
	for b in btns:
		var cb: Callable = b.get("cb", Callable())
		var bt := UIK.btn(b["text"], func():
			if cb.is_valid(): cb.call()
			if b.get("close", true): m.close(), b.get("kind", ""))
		m.footer.add_child(bt)
	if not btns.is_empty(): v.add_child(m.footer)
	return m

func _ready() -> void:
	# altura máxima: 86 % del viewport
	panel.custom_minimum_size.y = 0
	var sc: ScrollContainer = body.get_parent()
	sc.custom_minimum_size.y = 80
	resized.connect(_fit)
	_fit()
	for i in 3:
		await get_tree().process_frame
		if not is_inside_tree(): return
		_fit()
	modulate.a = 0.0
	panel.pivot_offset = panel.size / 2.0
	panel.scale = Vector2(0.96, 0.96)
	var tw := create_tween().set_parallel(true).set_trans(Tween.TRANS_QUART).set_ease(Tween.EASE_OUT)
	tw.tween_property(self, "modulate:a", 1.0, 0.18)
	tw.tween_property(panel, "scale", Vector2.ONE, 0.22)

func _fit() -> void:
	var sc: ScrollContainer = body.get_parent()
	var maxh := size.y * 0.86 - 200.0
	sc.custom_minimum_size.y = clampf(minf(body.get_combined_minimum_size().y, maxh), 80.0, maxf(80.0, maxh))

func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed and not lock:
		if not panel.get_global_rect().has_point(e.global_position): close()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE and not lock and is_inside_tree():
		close(); get_viewport().set_input_as_handled()

func close() -> void:
	if not is_inside_tree(): return
	closed.emit()
	if AppShell.instance: AppShell.instance._modal_closed(self)
	var tw := create_tween(); tw.tween_property(self, "modulate:a", 0.0, 0.12); tw.tween_callback(queue_free)
