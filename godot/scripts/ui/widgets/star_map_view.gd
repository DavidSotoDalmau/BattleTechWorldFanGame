class_name StarMapView
extends Control
## Mapa estelar 2D (equivale al canvas de 26-mapa-estelar.js): 2.875 sistemas de data/sysdata.json, arrastrar/rueda/pellizco,
## capas Casas (territorios), Frentes (guerras), Alcance de salto y Anillos de distancia, selección, ruta de saltos y viaje.
## Señales: system_hovered(k), system_selected(k), system_activated(k) (segundo clic sobre el sistema seleccionado / doble clic).
signal system_hovered(k)
signal system_selected(k)
signal system_activated(k)

const SPC := {"O": Color("9db4ff"), "B": Color("aabfff"), "A": Color("cad7ff"), "F": Color("f6f4ff"), "G": Color("fff0d8"), "K": Color("ffcf96"), "M": Color("ff9f62")}
const BR := Color("d2b25f")
const ROUTE := Color("ffb347")

var state: Dictionary = {}
var cx := 0.0
var cy := 60.0
var zoom := 0.6
var layers := {"houses": true, "reach": true, "grid": true, "war": true}
var sel := ""
var loc := ""
var hub_k := ""
var via: Array = []
var route: Array = []            # claves de los saltos de la ruta trazada
var highlight := ""              # código de casa resaltada
var hover := ""
var contract_sys: Array = []
var active_sys := ""
var _t := 0.0
var _own: Dictionary = {}
var _pop: Dictionary = {}
var _war: Dictionary = {}
var _counts: Dictionary = {}
var _dk := -1
var _glow: Control
var _glow_tex: GradientTexture2D
var _drag := false
var _moved := 0.0
var _stars: Array = []
var _press_pos := Vector2.ZERO
var _tween: Tween

class _Layer extends Control:
	var fn: Callable
	func _draw() -> void:
		if fn.is_valid(): fn.call(self)

func _init() -> void:
	clip_contents = true
	mouse_filter = Control.MOUSE_FILTER_STOP
	focus_mode = Control.FOCUS_CLICK
	custom_minimum_size = Vector2(600, 420)
	var r := RandomNumberGenerator.new(); r.seed = 12345
	for i in 280: _stars.append([r.randf(), r.randf(), 0.2 + r.randf() * 0.8, 0.15 + r.randf() * 0.55])

func _ready() -> void:
	WorldAdapter.load_data()
	_glow_tex = GradientTexture2D.new()
	var g := Gradient.new(); g.set_color(0, Color(1, 1, 1, 1)); g.set_color(1, Color(1, 1, 1, 0)); g.add_point(0.4, Color(1, 1, 1, 0.35))
	_glow_tex.gradient = g; _glow_tex.fill = GradientTexture2D.FILL_RADIAL; _glow_tex.fill_from = Vector2(0.5, 0.5); _glow_tex.fill_to = Vector2(1.0, 0.5)
	_glow_tex.width = 64; _glow_tex.height = 64
	_glow = _Layer.new(); _glow.fn = _draw_glow; _glow.set_anchors_preset(Control.PRESET_FULL_RECT); _glow.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var mat := CanvasItemMaterial.new(); mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD; _glow.material = mat
	add_child(_glow)
	if not state.is_empty(): refresh_state()

func _process(delta: float) -> void:
	if not is_visible_in_tree(): return
	_t += delta
	queue_redraw(); if _glow: _glow.queue_redraw()

# ---------- datos ----------
func set_state(s: Dictionary) -> void:
	state = s; refresh_state()

func refresh_state() -> void:
	WorldAdapter.load_data()
	loc = state.get("loc", "outreach"); sel = state.get("sel", loc); hub_k = WorldAdapter.hub(state)
	contract_sys.clear(); active_sys = ""
	for c in state.get("contracts", []):
		contract_sys.append(c["sys"])
		if c.get("id") == state.get("active"): active_sys = c["sys"]
	var K := WorldAdapter.dkey(state)
	if K != _dk:
		_dk = K; _own.clear(); _pop.clear(); _war.clear(); _counts.clear()
		for k in WorldAdapter.SYSK:
			var o := WorldAdapter.owner_at(k, K); _own[k] = o
			var p: float = WorldAdapter.SYS[k]["pop"][WorldAdapter.ei(state)]; _pop[k] = p
			if p > 0 and o != "" and o != "ABN" and o != "UND": _counts[o] = int(_counts.get(o, 0)) + 1
			if not WorldAdapter.SYS[k]["ev"].is_empty():
				var w := WorldAdapter.war_of(k, K)
				if not w.is_empty(): _war[k] = w
	queue_redraw()

func faction_counts() -> Dictionary:
	return _counts

func inhab(k: String) -> bool:
	var o: String = _own.get(k, "")
	return float(_pop.get(k, 0)) > 0 and o != "" and o != "ABN" and o != "UND"

func war_count() -> int:
	return _war.size()

# ---------- cámara ----------
func m2s(x: float, y: float) -> Vector2:
	return Vector2((x - cx) * zoom + size.x / 2.0, size.y / 2.0 - (y - cy) * zoom)

func s2m(p: Vector2) -> Vector2:
	return Vector2((p.x - size.x / 2.0) / zoom + cx, cy - (p.y - size.y / 2.0) / zoom)

func zoom_at(f: float, p: Vector2) -> void:
	var before := s2m(p)
	zoom = clampf(zoom * f, 0.28, 14.0)
	var after := s2m(p)
	cx += before.x - after.x; cy += before.y - after.y
	queue_redraw()

func center_on(k: String, z := 0.0, animate := true) -> void:
	if not WorldAdapter.SYS.has(k): return
	var q: Dictionary = WorldAdapter.SYS[k]
	var tz := zoom if z <= 0.0 else z
	if _tween: _tween.kill()
	if animate and is_inside_tree():
		_tween = create_tween().set_parallel(true).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
		_tween.tween_property(self, "cx", float(q["x"]), 0.45); _tween.tween_property(self, "cy", float(q["y"]), 0.45); _tween.tween_property(self, "zoom", tz, 0.45)
	else:
		cx = q["x"]; cy = q["y"]; zoom = tz
	queue_redraw()

func fit_all() -> void:
	if _tween: _tween.kill()
	zoom = maxf(0.28, size.x / 1150.0); cx = 0.0; cy = 60.0; queue_redraw()

func set_layer(name: String, on: bool) -> void:
	layers[name] = on; queue_redraw()

func hit(p: Vector2) -> String:
	var best := ""; var bd := 16.0
	for k in WorldAdapter.SYSK:
		var q: Dictionary = WorldAdapter.SYS[k]; var sp := m2s(q["x"], q["y"])
		if absf(sp.x - p.x) > bd + 4 or absf(sp.y - p.y) > bd + 4: continue
		var d := sp.distance_to(p) - (3.0 if inhab(k) else 0.0)
		if d < bd: bd = d; best = k
	return best

# ---------- entrada ----------
func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseButton:
		var mb := e as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_WHEEL_UP and mb.pressed: zoom_at(1.15, mb.position); accept_event()
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN and mb.pressed: zoom_at(0.87, mb.position); accept_event()
		elif mb.button_index in [MOUSE_BUTTON_LEFT, MOUSE_BUTTON_MIDDLE, MOUSE_BUTTON_RIGHT]:
			if mb.pressed:
				_drag = true; _moved = 0.0; _press_pos = mb.position; grab_focus()
			else:
				if _drag and _moved <= 8.0 and mb.button_index == MOUSE_BUTTON_LEFT:
					var k := hit(mb.position)
					if k != "": _tap(k, mb.double_click)
				_drag = false
	elif e is InputEventMouseMotion:
		var mm := e as InputEventMouseMotion
		if _drag:
			_moved += absf(mm.relative.x) + absf(mm.relative.y)
			if _moved > 8.0:
				cx -= mm.relative.x / zoom; cy += mm.relative.y / zoom; queue_redraw()
		else:
			var h := hit(mm.position)
			if h != hover:
				hover = h; mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND if h != "" else Control.CURSOR_ARROW
				system_hovered.emit(h); queue_redraw()
	elif e is InputEventMagnifyGesture:
		zoom_at((e as InputEventMagnifyGesture).factor, (e as InputEventMagnifyGesture).position)
	elif e is InputEventPanGesture:
		var pg := e as InputEventPanGesture
		cx += pg.delta.x * 4 / zoom; cy -= pg.delta.y * 4 / zoom; queue_redraw()

func _tap(k: String, dbl: bool) -> void:
	if k == sel and k != loc or dbl and k == sel: system_activated.emit(k)
	else:
		sel = k; system_selected.emit(k)
	queue_redraw()

func _notification(what: int) -> void:
	if what == NOTIFICATION_MOUSE_EXIT:
		hover = ""; system_hovered.emit("")

# ---------- dibujo ----------
func _draw_glow(c: Control) -> void:
	if not layers["houses"] or state.is_empty(): return
	var rad := clampf(13.0 * zoom, 12.0, 64.0)
	var lo := s2m(Vector2(-40, size.y + 40)); var hi := s2m(Vector2(size.x + 40, -40))
	for k in WorldAdapter.SYSK:
		var q: Dictionary = WorldAdapter.SYS[k]
		if q["x"] < lo.x or q["x"] > hi.x or q["y"] < lo.y or q["y"] > hi.y: continue
		if not inhab(k): continue
		var col := WorldAdapter.fac_color(_own[k])
		var a := 0.30
		if highlight != "": a = 0.9 if _own[k] == highlight else 0.08
		var sp := m2s(q["x"], q["y"])
		c.draw_texture_rect(_glow_tex, Rect2(sp - Vector2(rad, rad), Vector2(rad, rad) * 2), false, Color(col, a))

func _draw() -> void:
	if state.is_empty() or WorldAdapter.SYSK.is_empty(): return
	var W := size.x; var H := size.y
	draw_rect(Rect2(Vector2.ZERO, size), Color("04070e"))
	# resplandor central del fondo
	draw_circle(Vector2(W * 0.5, H * 0.5), maxf(W, H) * 0.55, Color(0.055, 0.094, 0.19, 0.55))
	for st in _stars:
		var px := fposmod(st[0] * W - cx * zoom * 0.05 * st[2], W); var py := fposmod(st[1] * H + cy * zoom * 0.05 * st[2], H)
		var tw := 0.75 + 0.25 * sin(_t * 1.3 + st[0] * 40.0)
		draw_rect(Rect2(px, py, st[2] * 1.6, st[2] * 1.6), Color(0.82, 0.88, 1.0, st[3] * tw))
	var font := UITheme.font("body")
	var o := m2s(0, 0)
	if layers["grid"]:
		for r in [100, 200, 300, 400, 500]:
			_dashed_circle(o, r * zoom, Color(0.47, 0.63, 0.82, 0.16))
			draw_string(font, o + Vector2(r * zoom * 0.7 + 2, -r * zoom * 0.7 - 2), "%d ly" % r, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color(0.59, 0.71, 0.86, 0.5))
	var lo := s2m(Vector2(-40, H + 40)); var hi := s2m(Vector2(W + 40, -40))
	var vis: Array = []
	for k in WorldAdapter.SYSK:
		var q: Dictionary = WorldAdapter.SYS[k]
		if q["x"] < lo.x or q["x"] > hi.x or q["y"] < lo.y or q["y"] > hi.y: continue
		vis.append(k)
	var z := 0.85 if zoom < 0.7 else (1.5 if zoom > 3.0 else 1.0)
	for k in vis:
		var q: Dictionary = WorldAdapter.SYS[k]; var sp := m2s(q["x"], q["y"]); var pop: float = _pop[k]
		if inhab(k):
			var r := (4.6 if pop >= 5e9 else (3.8 if pop >= 1e9 else (3.0 if pop >= 1e8 else (2.4 if pop >= 1e7 else 1.9)))) * z
			var col := WorldAdapter.fac_color(_own[k]) if layers["houses"] else Color("aab8c6")
			var dim: bool = highlight != "" and _own[k] != highlight
			if dim: col = Color(col, 0.25)
			if zoom >= 0.5 and not dim: draw_circle(sp, r * 2.2, Color(col, 0.16))
			draw_circle(sp, r, col)
			draw_circle(sp, maxf(0.7, r * 0.35), Color(1, 1, 1, 0.85 if not dim else 0.2))
		else:
			var sc: Color = SPC.get(String(q["sp"]).substr(0, 1), Color("cfd8e8"))
			draw_circle(sp, 1.1 * z, Color(sc, 0.55))
	# alcance de un salto
	if layers["reach"] and WorldAdapter.SYS.has(loc):
		var lq: Dictionary = WorldAdapter.SYS[loc]; var lp := m2s(lq["x"], lq["y"]); var R := 30.0 * zoom
		draw_circle(lp, R, Color(0.35, 0.78, 0.86, 0.045))
		_dashed_circle(lp, R, Color(0.43, 0.86, 0.94, 0.5), -_t * 6.0, 1.4)
		if R > 40: draw_string(font, lp + Vector2(-48, -R - 6), UIK.T("alcance de salto 30 ly", "jump range 30 ly", "Sprungweite 30 LJ"), HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color(0.51, 0.88, 0.94, 0.75))
	# frentes de guerra
	if layers["war"]:
		for k in _war:
			var q: Dictionary = WorldAdapter.SYS[k]; var sp := m2s(q["x"], q["y"])
			if sp.x < -30 or sp.x > W + 30 or sp.y < -30 or sp.y > H + 30: continue
			var w: Dictionary = _war[k]; var wc := Color("ff8a3d") if w["clan"] != "" else Color("ff4a4a")
			var pu := sin(_t * 3.0 + float(q["x"])) * 0.5 + 0.5
			draw_arc(sp, 7.0 + pu * 5.0, 0, TAU, 24, Color(wc, 0.85 - 0.5 * pu), 1.6, true)
			draw_line(sp + Vector2(-4, -4), sp + Vector2(4, 4), wc, 1.6, true); draw_line(sp + Vector2(4, -4), sp + Vector2(-4, 4), wc, 1.6, true)
	# ruta
	var P: Array = route if sel != loc or not route.is_empty() else []
	if P.size() >= 2:
		var pts: Array = []
		for k in P: pts.append(m2s(WorldAdapter.SYS[k]["x"], WorldAdapter.SYS[k]["y"]))
		draw_polyline(PackedVector2Array(pts), Color(ROUTE, 0.22), 7.0, true)
		_dashed_poly(pts, 8.0, 6.0, _t * 26.0, ROUTE, 2.0)
		for i in range(1, pts.size() - 1):
			var isv: bool = P[i] in via
			draw_circle(pts[i], 6.5 if isv else 5.0, Color("0b1220")); draw_arc(pts[i], 6.5 if isv else 5.0, 0, TAU, 20, Color("7ee0ff") if isv else ROUTE, 1.6, true)
			draw_string(font, pts[i] + Vector2(-4, 5), str(i), HORIZONTAL_ALIGNMENT_CENTER, 10, 12, Color("e6edf5"))
	# contratos (rombos)
	for cs in contract_sys:
		var sp := m2s(WorldAdapter.SYS[cs]["x"], WorldAdapter.SYS[cs]["y"])
		if sp.x < -30 or sp.x > W + 30 or sp.y < -30 or sp.y > H + 30: continue
		var act: bool = cs == active_sys
		var dm := PackedVector2Array([sp + Vector2(0, -9), sp + Vector2(6, 0), sp + Vector2(0, 9), sp + Vector2(-6, 0)])
		draw_colored_polygon(dm, BR if act else Color(0.82, 0.7, 0.37, 0.15))
		draw_polyline(PackedVector2Array([dm[0], dm[1], dm[2], dm[3], dm[0]]), BR if act else Color(0.9, 0.93, 0.96, 0.8), 1.5, true)
	# sede mercenaria (estrella)
	if WorldAdapter.SYS.has(hub_k):
		var hp := m2s(WorldAdapter.SYS[hub_k]["x"], WorldAdapter.SYS[hub_k]["y"])
		_star_shape(hp + Vector2(0, -13), 6.5, BR)
	# posición de la compañía
	if WorldAdapter.SYS.has(loc):
		var lp2 := m2s(WorldAdapter.SYS[loc]["x"], WorldAdapter.SYS[loc]["y"]); var pu2 := sin(_t * 3.0) * 0.5 + 0.5
		draw_arc(lp2, 10.0 + pu2 * 7.0, 0, TAU, 28, Color(BR, 0.9 - 0.5 * pu2), 2.0, true)
		draw_arc(lp2, 8.0, 0, TAU, 24, BR, 3.0, true)
		draw_colored_polygon(PackedVector2Array([lp2 + Vector2(0, -4), lp2 + Vector2(3.5, 3.5), lp2 + Vector2(-3.5, 3.5)]), BR)
	if hover != "" and hover != sel:
		draw_arc(m2s(WorldAdapter.SYS[hover]["x"], WorldAdapter.SYS[hover]["y"]), 9.0, 0, TAU, 20, Color(0.9, 0.93, 0.96, 0.7), 1.0, true)
	if WorldAdapter.SYS.has(sel):
		var sp := m2s(WorldAdapter.SYS[sel]["x"], WorldAdapter.SYS[sel]["y"]); var a := 14.0 + sin(_t * 4.0) * 1.5
		for d in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]:
			draw_polyline(PackedVector2Array([sp + Vector2(d.x * a, d.y * (a - 6)), sp + Vector2(d.x * a, d.y * a), sp + Vector2(d.x * (a - 6), d.y * a)]), Color("e6edf5"), 1.8, true)
	_draw_labels(vis, font)
	_draw_tip(font)
	# marco
	draw_rect(Rect2(Vector2.ZERO, size), UITheme.LINE, false, 1.0)

func _imp(k: String) -> int:
	var p: float = _pop[k]
	return 3 if p >= 3e9 else (2 if p >= 1e9 else (1 if p >= 2e8 else 0))

func _draw_labels(vis: Array, font: Font) -> void:
	var T := 3 if zoom < 0.8 else (2 if zoom < 3.5 else (1 if zoom < 6.0 else 0))
	var must := {loc: true, sel: true, hub_k: true}
	for cs in contract_sys: must[cs] = true
	for v in via: must[v] = true
	for v in route: if route.size() <= 15: must[v] = true
	var lab: Array = []
	for k in vis:
		if not inhab(k) and not must.has(k): continue
		if must.has(k) or _imp(k) >= T: lab.append(k)
	var rk := func(k: String) -> int: return 20 if (k == loc or k == sel or k == hub_k) else (9 if must.has(k) else _imp(k))
	lab.sort_custom(func(a, b): return rk.call(a) > rk.call(b))
	var rects: Array = []
	var fs := 14
	for k in lab:
		var q: Dictionary = WorldAdapter.SYS[k]; var sp := m2s(q["x"], q["y"]); var txt: String = q["n"]
		var w := font.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		var right := sp.x + w + 12 < size.x
		var x0 := sp.x + 8 if right else sp.x - 8 - w
		var r := Rect2(x0 - 2, sp.y - 8, w + 4, 16)
		var vip: bool = k == loc or k == sel or k == hub_k
		if not vip:
			var clash := false
			for q2 in rects: if r.intersects(q2): clash = true; break
			if clash: continue
		rects.append(r)
		draw_string_outline(font, Vector2(x0, sp.y + 5), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, 4, Color(0.016, 0.03, 0.06, 0.9))
		draw_string(font, Vector2(x0, sp.y + 5), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color.WHITE if (k == sel or k == loc) else Color("e6edf5"))

func _draw_tip(font: Font) -> void:
	if hover == "" or not WorldAdapter.SYS.has(hover): return
	var q: Dictionary = WorldAdapter.SYS[hover]; var sp := m2s(q["x"], q["y"])
	var o: String = _own.get(hover, "")
	var l1: String = q["n"]
	var l2 := "%s · %s" % [WorldAdapter.fac_name(o) if inhab(hover) else UIK.T("Sin población", "Uninhabited", "Unbewohnt"), WorldAdapter.pop_fmt(_pop[hover])]
	var l3 := UIK.T("Tu posición", "Your position", "Deine Position") if hover == loc else UIK.T("%d ly de tu posición", "%d ly from you", "%d LJ von dir") % int(round(WorldAdapter.hyp(loc, hover)))
	var w := maxf(font.get_string_size(l2, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x, font.get_string_size(l1, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x) + 22
	var r := Rect2(sp + Vector2(16, -26), Vector2(w, 70))
	if r.end.x > size.x - 4: r.position.x = sp.x - 16 - w
	if r.position.y < 4: r.position.y = 4
	draw_style_box(UITheme.box(Color(0.024, 0.04, 0.078, 0.94), Color("35506d"), 1, 6, Vector4(0, 0, 0, 0)), r)
	draw_string(UITheme.font("bold"), r.position + Vector2(11, 22), l1, HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color.WHITE)
	draw_string(font, r.position + Vector2(11, 42), l2, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color("b9c6d3"))
	draw_string(font, r.position + Vector2(11, 61), l3, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, UITheme.BRASS)

func _star_shape(c: Vector2, r: float, col: Color) -> void:
	var pts := PackedVector2Array()
	for i in 10:
		var a := -PI / 2 + i * PI / 5; var rr := r if i % 2 == 0 else r * 0.45
		pts.append(c + Vector2(cos(a), sin(a)) * rr)
	draw_colored_polygon(pts, col)

func _dashed_circle(c: Vector2, r: float, col: Color, off := 0.0, w := 1.0) -> void:
	if r < 2.0: return
	var n := clampi(int(r / 3.0), 12, 90)
	for i in range(0, n, 2):
		var a0 := TAU * i / n + off * 0.01; var a1 := TAU * (i + 1) / n + off * 0.01
		draw_arc(c, r, a0, a1, 3, col, w, true)

func _dashed_poly(pts: Array, dash: float, gap: float, off: float, col: Color, w: float) -> void:
	var period := dash + gap; var acc := -fposmod(off, period)
	for i in range(1, pts.size()):
		var a: Vector2 = pts[i - 1]; var b: Vector2 = pts[i]; var L := a.distance_to(b)
		if L < 0.5: continue
		var dir := (b - a) / L; var t := acc
		while t < L:
			var s0 := maxf(t, 0.0); var s1 := minf(t + dash, L)
			if s1 > s0: draw_line(a + dir * s0, a + dir * s1, col, w, true)
			t += period
		acc = t - L
