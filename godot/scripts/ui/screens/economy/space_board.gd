class_name SpaceBoard
extends Control
## Mapa hexagonal del combate espacial y aéreo (equivale a sbDraw/atDraw): fondo estelar, rejilla holográfica, naves y cazas con su
## velocidad (inercia), el plan de movimiento y marcas de selección/objetivo. Arrastrar para desplazar, rueda para acercar, clic para tocar un hex.
## Es solo vista: el llamante rellena `items` (Array de Dictionary) y recibe `hex_tapped(q, r)`.
##   item: {q, r, f, vq, vr, col: Color, kind: "ftr"|"ship"|"cnv"|"ds"|"gnd"|"aa", label, armor: 0..1, si: 0..1, sel: bool, tgt: bool, plan: {q,r,f,ok}|null, vel: bool}
signal hex_tapped(q: int, r: int)
const W := 26
const H := 18
const S := 24.0
var items: Array = []
var atm := false
var zoom := 1.0
var pan := Vector2.ZERO
var _fitted := false
var _drag := false
var _moved := 0.0
var _stars: Array = []

func _ready() -> void:
	clip_contents = true
	mouse_filter = Control.MOUSE_FILTER_STOP
	var r := RandomNumberGenerator.new(); r.seed = 31
	for i in 160: _stars.append(Vector3(r.randf(), r.randf(), r.randf()))
	resized.connect(func(): _fitted = false; queue_redraw())

func world_size() -> Vector2:
	return Vector2((1.5 * (W - 1) + 2) * S, sqrt(3.0) * (H + 0.5) * S)

func fit() -> void:
	var ws := world_size()
	zoom = clampf(minf(size.x / ws.x, size.y / ws.y) * 0.97, 0.25, 2.0)
	pan = Vector2((size.x - ws.x * zoom) / 2.0 + S * zoom, (size.y - ws.y * zoom) / 2.0 + S * zoom * 0.9)
	_fitted = true

func hex_center(q: float, r: float) -> Vector2:
	var p := EcoHex.to_px(q, r)
	return Vector2(p[0], p[1]) * S * zoom + pan

func hex_at(pos: Vector2) -> Dictionary:
	var w := (pos - pan) / zoom / S
	var q := 2.0 / 3.0 * w.x
	var r := -1.0 / 3.0 * w.x + sqrt(3.0) / 3.0 * w.y
	return EcoHex.cube_round(q, -q - r, r)

func set_items(a: Array) -> void:
	items = a; queue_redraw()

func _hex_pts(c: Vector2, s: float) -> PackedVector2Array:
	var p := PackedVector2Array()
	for i in 6:
		var a := PI / 3.0 * i
		p.append(c + Vector2(cos(a), sin(a)) * s)
	return p

func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseButton:
		var mb := e as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT:
			if mb.pressed: _drag = true; _moved = 0.0
			else:
				if _drag and _moved <= 8.0:
					var h := hex_at(mb.position); hex_tapped.emit(int(h["q"]), int(h["r"]))
				_drag = false
		elif mb.pressed and mb.button_index == MOUSE_BUTTON_WHEEL_UP: _zoom_at(1.15, mb.position)
		elif mb.pressed and mb.button_index == MOUSE_BUTTON_WHEEL_DOWN: _zoom_at(0.87, mb.position)
	elif e is InputEventMouseMotion and _drag:
		var mm := e as InputEventMouseMotion
		_moved += absf(mm.relative.x) + absf(mm.relative.y)
		if _moved > 8.0: pan += mm.relative; queue_redraw()

func _zoom_at(f: float, p: Vector2) -> void:
	var ns := clampf(zoom * f, 0.25, 3.0); var k := ns / zoom
	pan = p - (p - pan) * k; zoom = ns; queue_redraw()

func zoom_by(f: float) -> void:
	_zoom_at(f, size / 2.0)

func _draw() -> void:
	if not _fitted and size.x > 10: fit()
	var font := UITheme.font("bold")
	# fondo
	draw_rect(Rect2(Vector2.ZERO, size), Color("0a1a1f") if atm else Color("070d13"))
	if not atm:
		for nb in [[0.25, 0.3, 0.55, Color(0.29, 0.24, 0.55, 0.14)], [0.75, 0.7, 0.6, Color(0.12, 0.43, 0.5, 0.12)], [0.6, 0.2, 0.4, Color(0.55, 0.24, 0.35, 0.09)]]:
			var c: Vector2 = Vector2(nb[0] * size.x, nb[1] * size.y); var rad: float = nb[2] * maxf(size.x, size.y)
			for k in 5: draw_circle(c, rad * (1.0 - k * 0.18), Color(nb[3].r, nb[3].g, nb[3].b, nb[3].a * 0.35))
		for st in _stars:
			var d: float = 0.02 + st.z * 0.06
			var x := fposmod(st.x * size.x + pan.x * d, size.x); var y := fposmod(st.y * size.y + pan.y * d, size.y)
			draw_rect(Rect2(x, y, 2 if st.z > 0.85 else 1, 2 if st.z > 0.85 else 1), Color(0.82, 0.88, 0.94, 0.25 + st.z * 0.6))
	# rejilla
	var gcol := Color(0.59, 0.72, 0.51, 0.22) if atm else Color(0.47, 0.65, 0.76, 0.2)
	for x in W:
		for y in H:
			var h := EcoHex.from_off(x, y)
			var c := hex_center(h["q"], h["r"])
			if c.x < -S * zoom * 2 or c.y < -S * zoom * 2 or c.x > size.x + S * zoom * 2 or c.y > size.y + S * zoom * 2: continue
			var pts := _hex_pts(c, (S - 0.5) * zoom)
			draw_colored_polygon(pts, Color(gcol.r, gcol.g, gcol.b, 0.035))
			pts.append(pts[0]); draw_polyline(pts, gcol, 1.0)
	# entidades
	for it in items:
		var c := hex_center(it["q"], it["r"]); var col: Color = it["col"]; var sz := S * zoom
		var kind: String = it.get("kind", "ftr")
		if it.get("vel", false) and (int(it.get("vq", 0)) != 0 or int(it.get("vr", 0)) != 0):
			var ve := hex_center(it["q"] + it["vq"], it["r"] + it["vr"])
			_dashed(c, ve, Color("7ad0c8"), 1.5)
		var pl: Variant = it.get("plan")
		if pl != null:
			var pe := hex_center(pl["q"], pl["r"]); var pcol := Color("d2b25f") if pl.get("ok", true) else Color("e0a24a")
			draw_line(c, pe, pcol, 1.5, true)
			_tri(pe, int(pl["f"]), pcol, sz, 0.6, false)
		if it.get("sel", false): draw_arc(c, sz * 1.05, 0, TAU, 28, Color("d2b25f"), 2.0, true)
		if it.get("tgt", false): draw_arc(c, sz * 0.95, 0, TAU, 28, Color("e0a24a"), 3.0, true)
		match kind:
			"ftr": _tri(c, int(it["f"]), col, sz, 1.0, true)
			"cnv", "ship": _ship(c, int(it["f"]), col, sz, kind == "ship")
			"ds":
				var hp := _hex_pts(c, sz * 0.95); draw_colored_polygon(hp, col); hp.append(hp[0]); draw_polyline(hp, Color.WHITE, 1.5)
			_:
				draw_rect(Rect2(c - Vector2(sz, sz) * 0.45, Vector2(sz, sz) * 0.9), col)
				draw_rect(Rect2(c - Vector2(sz, sz) * 0.45, Vector2(sz, sz) * 0.9), Color(1, 1, 1, 0.6), false, 1.5)
				if kind == "aa": draw_line(c, c + Vector2(sz * 0.6, -sz * 0.6), Color.WHITE, 2.0)
		var lab: String = str(it.get("label", ""))
		if lab != "": draw_string(font, c + Vector2(-sz * 1.4, sz * 1.5), lab, HORIZONTAL_ALIGNMENT_CENTER, sz * 2.8, maxi(10, int(11 * minf(zoom, 1.4))), Color("e4e8e2"))
		var ay := c.y - sz * 1.15
		draw_rect(Rect2(c.x - 14 * zoom, ay, 28 * zoom, 4), Color(0, 0, 0, 0.5))
		var a: float = float(it.get("armor", 1.0))
		draw_rect(Rect2(c.x - 14 * zoom, ay, 28 * zoom * clampf(a, 0, 1), 4), Color("5fb383") if a > 0.5 else (Color("e0a24a") if a > 0.25 else Color("e0675c")))
		draw_rect(Rect2(c.x - 14 * zoom, ay + 5, 28 * zoom * clampf(float(it.get("si", 1.0)), 0, 1), 3), Color("5d9be0"))

func _dashed(a: Vector2, b: Vector2, col: Color, w: float) -> void:
	var d := b - a; var n := int(d.length() / 7.0)
	for i in range(0, n, 2):
		draw_line(a + d * (float(i) / maxf(1, n)), a + d * (float(i + 1) / maxf(1, n)), col, w)

func _tri(c: Vector2, f: int, col: Color, sz: float, alpha: float, fill: bool) -> void:
	var a := deg_to_rad(-90.0 + 60.0 * f)
	var pts := PackedVector2Array([c + Vector2(cos(a), sin(a)) * sz * 0.8, c + Vector2(cos(a + 2.5), sin(a + 2.5)) * sz * 0.6, c + Vector2(cos(a - 2.5), sin(a - 2.5)) * sz * 0.6])
	var cc := Color(col.r, col.g, col.b, alpha)
	if fill: draw_colored_polygon(pts, cc)
	pts.append(pts[0]); draw_polyline(pts, cc, 2.0, true)

func _ship(c: Vector2, f: int, col: Color, sz: float, big: bool) -> void:
	var a := deg_to_rad(-90.0 + 60.0 * f)
	var fw := Vector2(cos(a), sin(a)); var sd := Vector2(-fw.y, fw.x)
	var L := sz * (1.1 if big else 0.9); var Wd := sz * (0.5 if big else 0.38)
	var pts := PackedVector2Array([c + fw * L, c + fw * L * 0.3 + sd * Wd, c - fw * L * 0.8 + sd * Wd * 0.8, c - fw * L * 0.8 - sd * Wd * 0.8, c + fw * L * 0.3 - sd * Wd])
	draw_colored_polygon(pts, col)
	pts.append(pts[0]); draw_polyline(pts, Color(1, 1, 1, 0.8), 1.5, true)
