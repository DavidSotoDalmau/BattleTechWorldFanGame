class_name PlaceArt
extends Control
## Ilustración vectorial de un lugar de la ciudad (equivale a 45-lugares-arte.js): cielo según la franja, horizonte, fachada con toldo y
## un símbolo propio del lugar. Se dibuja con `_draw`, sin imágenes. `PlaceArt.make(id, slot, color)`.
var art_id := "cafe"
var slot := 0
var tint := Color("8a5a3b")
var theme_cols: Array = []   # colores del distrito (THEMES) para el horizonte

static func make(id: String, slot_: int = 0, col: Color = Color("8a5a3b"), h := 190.0) -> PlaceArt:
	var a := PlaceArt.new(); a.art_id = id; a.slot = slot_; a.tint = col
	a.custom_minimum_size = Vector2(0, h); a.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	a.clip_contents = true
	return a

static func color_of(id: String) -> Color:
	var p: Variant = CityLogic.poi_by_id(id)
	if p != null: return Color(str(p["col"]))
	for k in CityLogic.caps():
		for lm in CityLogic.caps()[k]["lm"]:
			if lm["id"] == id: return Color(str(lm["col"]))
	return Color("5a6b7a")

func _rng(seed_extra := 0) -> RandomNumberGenerator:
	var r := RandomNumberGenerator.new(); r.seed = UIGfx.hash_str(art_id) + seed_extra; return r

func _draw() -> void:
	var w := size.x; var h := size.y
	if w < 10 or h < 10: return
	var sky_a: Color = [Color("e8b97a"), Color("7fb4e0"), Color("0d1424")][clampi(slot, 0, 2)]
	var sky_b: Color = [Color("6f8fb8"), Color("c8dff0"), Color("2a2f55")][clampi(slot, 0, 2)]
	# cielo en bandas
	var bands := 14
	for i in bands:
		var f := float(i) / bands
		draw_rect(Rect2(0, f * h * 0.78, w, h * 0.78 / bands + 1), sky_b.lerp(sky_a, f))
	if slot == 2:
		var rs := _rng(5)
		for i in 40: draw_circle(Vector2(rs.randf() * w, rs.randf() * h * 0.5), rs.randf_range(0.6, 1.6), Color(1, 1, 0.9, rs.randf_range(0.4, 0.95)))
		draw_circle(Vector2(w * 0.82, h * 0.2), 16, Color("e8e6d2"))
	else:
		draw_circle(Vector2(w * (0.2 if slot == 0 else 0.78), h * (0.3 if slot == 0 else 0.18)), 20, Color("fbe9b0", 0.9))
	# horizonte
	var r := _rng(1)
	var x := -10.0
	var base := h * 0.74
	while x < w:
		var bw := r.randf_range(34, 80); var bh := r.randf_range(h * 0.12, h * 0.42)
		var c := Color("1b2736").lerp(Color("324a63"), r.randf() * 0.6)
		if slot == 2: c = c.darkened(0.35)
		draw_rect(Rect2(x, base - bh, bw, bh + 2), c)
		var wy := base - bh + 8.0
		while wy < base - 8:
			var wx := x + 6.0
			while wx < x + bw - 8:
				if r.randf() < (0.55 if slot == 2 else 0.18): draw_rect(Rect2(wx, wy, 4, 5), Color("f6d98a", 0.9 if slot == 2 else 0.5))
				wx += 11
			wy += 13
		x += bw + r.randf_range(0, 6)
	# suelo
	draw_rect(Rect2(0, base, w, h - base), Color("232d38"))
	draw_rect(Rect2(0, base, w, 3), Color("3a4a5c"))
	# fachada
	var fw := minf(w * 0.5, 330.0); var fh := h * 0.62
	var fx := (w - fw) / 2.0; var fy := base - fh + 10
	draw_rect(Rect2(fx, fy, fw, fh), tint.darkened(0.35))
	draw_rect(Rect2(fx, fy, fw, 5), tint.lightened(0.15))
	# ventanas iluminadas
	var lit := Color("ffd98a") if slot == 2 else Color("9ec6e4")
	for i in 3:
		draw_rect(Rect2(fx + 16 + i * (fw - 32) / 3.0 + 6, fy + fh * 0.2, (fw - 32) / 3.0 - 16, fh * 0.28), lit.darkened(0.15))
	# puerta y toldo
	draw_rect(Rect2(fx + fw / 2 - 18, base - fh * 0.34, 36, fh * 0.34 + 10), Color("10161d"))
	draw_rect(Rect2(fx + fw / 2 - 18, base - fh * 0.34, 36, 3), tint.lightened(0.3))
	var aw := PackedVector2Array([Vector2(fx - 8, fy + fh * 0.52), Vector2(fx + fw + 8, fy + fh * 0.52), Vector2(fx + fw, fy + fh * 0.38), Vector2(fx, fy + fh * 0.38)])
	draw_colored_polygon(aw, tint)
	for i in 8:
		if i % 2 == 0:
			var ax := fx + i * fw / 8.0
			draw_colored_polygon(PackedVector2Array([Vector2(ax, fy + fh * 0.38), Vector2(ax + fw / 8.0, fy + fh * 0.38), Vector2(ax + fw / 8.0 + 2, fy + fh * 0.52), Vector2(ax - 2, fy + fh * 0.52)]), tint.lightened(0.35))
	# rótulo con el símbolo
	var sc := Vector2(fx + fw / 2, fy + fh * 0.17)
	draw_circle(sc, 17, Color("0e151c", 0.85)); draw_arc(sc, 17, 0, TAU, 28, tint.lightened(0.4), 2.0)
	_symbol(art_id, sc, 11.0, Color("f4ead0"))
	if slot == 2:
		draw_circle(Vector2(fx + fw / 2, base - fh * 0.3), 46, Color("ffd98a", 0.07))

func _symbol(id: String, c: Vector2, s: float, col: Color) -> void:
	var pts := PackedVector2Array()
	match id:
		"cafe", "taberna", "bar":   # copa / taza
			draw_rect(Rect2(c.x - s * 0.6, c.y - s * 0.5, s * 1.2, s), col); draw_arc(c + Vector2(s * 0.75, 0), s * 0.35, -1.5, 1.5, 8, col, 2.0)
		"mercado":    # carro
			draw_rect(Rect2(c.x - s * 0.8, c.y - s * 0.4, s * 1.6, s * 0.7), col); draw_circle(c + Vector2(-s * 0.4, s * 0.55), s * 0.2, col); draw_circle(c + Vector2(s * 0.4, s * 0.55), s * 0.2, col)
		"chatar", "armeria":   # llave / escudo
			if id == "chatar": draw_line(c + Vector2(-s * 0.7, s * 0.7), c + Vector2(s * 0.5, -s * 0.5), col, 3.0); draw_arc(c + Vector2(s * 0.6, -s * 0.6), s * 0.4, 0, TAU, 12, col, 2.0)
			else: draw_colored_polygon(PackedVector2Array([c + Vector2(-s * 0.7, -s * 0.7), c + Vector2(s * 0.7, -s * 0.7), c + Vector2(s * 0.6, s * 0.2), c + Vector2(0, s * 0.9), c + Vector2(-s * 0.6, s * 0.2)]), col)
		"clinica":   # cruz
			draw_rect(Rect2(c.x - s * 0.25, c.y - s * 0.8, s * 0.5, s * 1.6), col); draw_rect(Rect2(c.x - s * 0.8, c.y - s * 0.25, s * 1.6, s * 0.5), col)
		"casino", "disco":   # dado / nota
			if id == "casino": draw_rect(Rect2(c.x - s * 0.7, c.y - s * 0.7, s * 1.4, s * 1.4), col, false, 2.0); draw_circle(c, s * 0.18, col); draw_circle(c + Vector2(s * 0.35, s * 0.35), s * 0.15, col); draw_circle(c - Vector2(s * 0.35, s * 0.35), s * 0.15, col)
			else: draw_circle(c + Vector2(-s * 0.2, s * 0.4), s * 0.35, col); draw_line(c + Vector2(s * 0.1, s * 0.3), c + Vector2(s * 0.1, -s * 0.8), col, 2.5)
		"callejon":   # luna
			draw_arc(c, s * 0.7, 0.6, TAU - 0.6, 14, col, 3.0)
		"hpg":   # antena
			draw_line(c + Vector2(0, s * 0.8), c + Vector2(0, -s * 0.3), col, 2.5); draw_arc(c + Vector2(0, -s * 0.3), s * 0.6, 3.6, 5.8, 10, col, 2.0); draw_arc(c + Vector2(0, -s * 0.3), s * 0.9, 3.6, 5.8, 10, col, 2.0)
		"puerto":   # ancla / nave
			draw_colored_polygon(PackedVector2Array([c + Vector2(0, -s * 0.9), c + Vector2(s * 0.45, s * 0.7), c + Vector2(-s * 0.45, s * 0.7)]), col)
		"gym":   # pesa
			draw_line(c + Vector2(-s * 0.8, 0), c + Vector2(s * 0.8, 0), col, 3.0); draw_rect(Rect2(c.x - s * 0.9, c.y - s * 0.5, s * 0.3, s), col); draw_rect(Rect2(c.x + s * 0.6, c.y - s * 0.5, s * 0.3, s), col)
		"parque":   # árbol
			draw_circle(c + Vector2(0, -s * 0.2), s * 0.65, col); draw_rect(Rect2(c.x - 2, c.y + s * 0.2, 4, s * 0.6), col)
		"arena":   # estrella
			for i in 5:
				var a := -PI / 2 + i * TAU / 5; var b := a + TAU / 10
				pts.append(c + Vector2(cos(a), sin(a)) * s); pts.append(c + Vector2(cos(b), sin(b)) * s * 0.45)
			draw_colored_polygon(pts, col)
		_:   # emblema genérico: rombo
			draw_colored_polygon(PackedVector2Array([c + Vector2(0, -s), c + Vector2(s, 0), c + Vector2(0, s), c + Vector2(-s, 0)]), col)
