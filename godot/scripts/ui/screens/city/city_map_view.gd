class_name CityMapView
extends Control
## Plano del distrito dibujado con `_draw` a partir de CityLogic.city_gen (calles, manzanas, río, puentes, lugares y puntos de interés de
## capitales). Clic en una manzana: emite `tapped(x, y)` en coordenadas del plano (CVW x CVH). El peón recorre el camino con `walk()`.
## (equivale a 44-ciudad-mapa.js)
signal tapped(x: float, y: float)
static var fast := false
var m: Dictionary = {}
var slot := 0
var token := Vector2.ZERO
var hover_cell: Variant = null
var visited: Array = []
var _walking := false
var _walk_t := 0.0

func setup(map: Dictionary, node: int, slot_: int, vis: Array) -> void:
	m = map; slot = slot_; visited = vis
	var n: Dictionary = m["nodes"][node]
	token = Vector2(n["x"], n["y"])
	mouse_filter = Control.MOUSE_FILTER_STOP
	custom_minimum_size = Vector2(960, 660)
	queue_redraw()

func set_slot(s: int, vis: Array) -> void:
	slot = s; visited = vis; queue_redraw()

func _k() -> float:
	return minf(size.x / float(CityLogic.CVW), size.y / float(CityLogic.CVH))

func _off() -> Vector2:
	var k := _k()
	return Vector2((size.x - CityLogic.CVW * k) / 2.0, (size.y - CityLogic.CVH * k) / 2.0)

func _to_view(p: Vector2) -> Vector2:
	return _off() + p * _k()

func _to_map(p: Vector2) -> Vector2:
	return (p - _off()) / _k()

func _quad(c: Dictionary) -> PackedVector2Array:
	var a := PackedVector2Array()
	for p in c["p"]: a.append(_to_view(Vector2(p["x"], p["y"])))
	return a

func _shrink(a: PackedVector2Array, f: float) -> PackedVector2Array:
	var c := Vector2.ZERO
	for p in a: c += p
	c /= a.size()
	var o := PackedVector2Array()
	for p in a: o.append(c + (p - c) * f)
	return o

func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT and not _walking:
		var p := _to_map(e.position)
		tapped.emit(p.x, p.y)
	elif e is InputEventMouseMotion and not m.is_empty():
		var p := _to_map(e.position)
		var c: Variant = CityLogic.cell_at(m, p.x, p.y)
		if c != hover_cell:
			hover_cell = c; queue_redraw()
			tooltip_text = _tip(c)

func _tip(c: Variant) -> String:
	if c == null: return ""
	if c["t"] == "poi":
		var p: Variant = CityLogic.poi_by_id(c["id"])
		if p == null: return ""
		var slots: Array = []
		for s in p["s"]: slots.append(str(CityLogic.slot_names()[s]))
		return "%s · %s" % [UITr.t(str(p["n"])), ", ".join(slots)]
	if c["t"] == "lm": return Scenes.lt(c["lm"]["n"])
	return ""

## Anima el peón a lo largo de `path` (índices de nodo) y llama a `done` al llegar.
func walk(path: Array, done: Callable) -> void:
	if fast or path.size() < 2 or not is_inside_tree():
		var n: Dictionary = m["nodes"][path[path.size() - 1]]
		token = Vector2(n["x"], n["y"]); queue_redraw(); done.call(); return
	_walking = true
	var tw := create_tween()
	for i in range(1, path.size()):
		var a: Dictionary = m["nodes"][path[i - 1]]; var b: Dictionary = m["nodes"][path[i]]
		var d := Vector2(a["x"], a["y"]).distance_to(Vector2(b["x"], b["y"]))
		tw.tween_method(func(v: Vector2): token = v; queue_redraw(), Vector2(a["x"], a["y"]), Vector2(b["x"], b["y"]), maxf(0.05, d / 300.0))
	tw.tween_callback(func(): _walking = false; done.call())

func _draw() -> void:
	if m.is_empty(): return
	var k := _k()
	var th: Variant = m.get("th")
	var cols: Array = CityLogic.themes().get(th, ["#1d2a3a", "#2c3e52"])
	var bg := Color(str(cols[0])); var fg := Color(str(cols[1]))
	draw_rect(Rect2(Vector2.ZERO, size), Color("0c141c"))
	draw_rect(Rect2(_off(), Vector2(CityLogic.CVW, CityLogic.CVH) * k), bg.darkened(0.2))
	var rng := RandomNumberGenerator.new(); rng.seed = UIGfx.hash_str(str(m["id"]))
	var font := UITheme.font("bold")
	for c in m["cells"]:
		var q := _quad(c)
		match str(c["t"]):
			"water":
				draw_colored_polygon(q, Color("1e4a6b"))
				for i in 4:
					var y0: float = c["cy"] + (i - 1.5) * 18
					draw_line(_to_view(Vector2(c["cx"] - 18, y0)), _to_view(Vector2(c["cx"] + 18, y0 + 2)), Color("3b7ba3", 0.45), 1.5)
			"park":
				draw_colored_polygon(_shrink(q, 0.9), Color("2d5a3a"))
				for i in 5:
					var pp := CityLogic.bl(c, rng.randf_range(0.15, 0.85), rng.randf_range(0.15, 0.85))
					draw_circle(_to_view(pp), 4.0 * k, Color("3f8a52"))
			"plaza":
				draw_colored_polygon(_shrink(q, 0.9), fg.lightened(0.2))
				draw_circle(_to_view(Vector2(c["cx"], c["cy"])), 9.0 * k, fg.lightened(0.45))
			"poi", "lm":
				var base := _poi_col(c)
				var open := _is_open(c)
				var hov: bool = c == hover_cell
				draw_colored_polygon(_shrink(q, 0.9), base.darkened(0.45 if open else 0.75))
				draw_colored_polygon(_shrink(q, 0.72), base.lightened(0.1 if hov else 0.0) if open else base.darkened(0.55))
				draw_polyline(_shrink_closed(q, 0.9), UITheme.BRASS if (hov and open) else base.lightened(0.25), 2.0 if hov else 1.0)
				var ctr := _to_view(Vector2(c["cx"], c["cy"]))
				var nm := _cell_name(c)
				var fs := int(clampf(11.0 * k, 9, 17))
				var tw := font.get_string_size(nm, HORIZONTAL_ALIGNMENT_LEFT, -1, fs)
				draw_string(font, ctr + Vector2(-tw.x / 2.0, tw.y * 0.32), nm, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color("f4ead0") if open else Color("94a0a8"))
				if c["id"] in visited: draw_circle(ctr + Vector2(0, -16.0 * k), 4.0 * k, UITheme.OK)
				if str(c["t"]) == "lm" and CityLogic.eff_rep() < int(c["lm"]["rep"]): draw_circle(ctr + Vector2(0, 16.0 * k), 4.0 * k, UITheme.ENEMY)
			_:
				draw_colored_polygon(_shrink(q, 0.9), fg.darkened(0.15))
				var kk := 2 + int(rng.randf() * 3)
				for i in kk:
					var pp := CityLogic.bl(c, rng.randf_range(0.2, 0.8), rng.randf_range(0.2, 0.8))
					draw_rect(Rect2(_to_view(pp) - Vector2(5, 4) * k, Vector2(10, 8) * k), fg.lightened(0.12 + rng.randf() * 0.1))
	# calles
	for e in m["E"].values():
		if not e["alive"]: continue
		var ps: Array = e["pts"]
		for i in ps.size() - 1:
			var a: Dictionary = m["nodes"][ps[i]]; var b: Dictionary = m["nodes"][ps[i + 1]]
			draw_line(_to_view(Vector2(a["x"], a["y"])), _to_view(Vector2(b["x"], b["y"])), Color("55697c"), 3.0 * k)
	for e in m["bridges"]:
		var ps: Array = e["pts"]
		var a: Dictionary = m["nodes"][ps[0]]; var b: Dictionary = m["nodes"][ps[ps.size() - 1]]
		draw_line(_to_view(Vector2(a["x"], a["y"])), _to_view(Vector2(b["x"], b["y"])), Color("a98f55"), 5.0 * k)
	for n in m["nodes"]:
		if n.get("door", false): draw_circle(_to_view(Vector2(n["x"], n["y"])), 2.5 * k, UITheme.BRASS)
	# peón
	var tp := _to_view(token)
	draw_circle(tp + Vector2(0, 3), 9.0 * k, Color(0, 0, 0, 0.4))
	draw_circle(tp, 8.0 * k, UITheme.BRASS); draw_circle(tp, 4.5 * k, Color("101922"))
	if slot >= 2: draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.05, 0.12, 0.28))
	elif slot == 0: draw_rect(Rect2(Vector2.ZERO, size), Color(1, 0.8, 0.5, 0.05))

func _shrink_closed(a: PackedVector2Array, f: float) -> PackedVector2Array:
	var s := _shrink(a, f); s.append(s[0]); return s

func _poi_col(c: Dictionary) -> Color:
	if str(c["t"]) == "lm": return Color(str(c["lm"]["col"]))
	var p: Variant = CityLogic.poi_by_id(c["id"])
	return Color(str(p["col"])) if p != null else Color("5a6b7a")

func _cell_name(c: Dictionary) -> String:
	if str(c["t"]) == "lm": return Scenes.lt(c["lm"]["n"])
	var p: Variant = CityLogic.poi_by_id(c["id"])
	return UITr.t(str(p["n"])) if p != null else ""

func _is_open(c: Dictionary) -> bool:
	if str(c["t"]) == "lm": return CityLogic.eff_rep() >= int(c["lm"]["rep"])
	var p: Variant = CityLogic.poi_by_id(c["id"])
	return p != null and CityLogic.poi_open(p, slot)
