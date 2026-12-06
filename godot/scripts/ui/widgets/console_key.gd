class_name ConsoleKey
extends Button
## Tecla de la consola de mandos del puente: icono, título, subtítulo y LED de estado (verde/ámbar/rojo) con parpadeo suave.
var led := Color("5fb383")
var _t := 0.0

static func make(icon_name: String, title: String, sub: String, led_color: Color, cb: Callable, disabled_look := false) -> ConsoleKey:
	var k := ConsoleKey.new()
	k.led = led_color
	k.custom_minimum_size = Vector2(300, 118)
	k.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	k.focus_mode = Control.FOCUS_ALL
	k.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	if cb.is_valid(): k.pressed.connect(cb)
	var v := UIK.vbox(2); v.set_anchors_preset(Control.PRESET_FULL_RECT); v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.offset_left = 18; v.offset_top = 14; v.offset_right = -18; v.offset_bottom = -12
	var top := UIK.hbox(10); top.mouse_filter = Control.MOUSE_FILTER_IGNORE
	top.add_child(UIK.icon(icon_name, 28, UITheme.BRASS if not disabled_look else UITheme.INK2))
	var t := UIK.label(title, "H3"); t.mouse_filter = Control.MOUSE_FILTER_IGNORE; top.add_child(t)
	v.add_child(top)
	var s := UIK.label(sub, "Sub", true); s.mouse_filter = Control.MOUSE_FILTER_IGNORE; v.add_child(s)
	k.add_child(v)
	return k

func _process(delta: float) -> void:
	_t += delta
	if is_visible_in_tree(): queue_redraw()

func _draw() -> void:
	var c := led
	var a := 0.75 + 0.25 * sin(_t * 2.2)
	draw_circle(Vector2(size.x - 20, 20), 9.0, Color(c, 0.18 * a))
	draw_circle(Vector2(size.x - 20, 20), 4.5, Color(c, a))
