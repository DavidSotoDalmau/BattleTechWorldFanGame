class_name RaidMap
extends Control
## Mapa urbano de casillas cuadradas de la incursión (rcDraw): calles, edificios, parques, escombros, los tres destinos, patrullas, ruta y jugador.
signal cell_tapped(x: int, y: int)
const ROOF := [Color("5b646e"), Color("6d645a"), Color("4f5b6b"), Color("63585a")]

func _ready() -> void:
	clip_contents = true
	mouse_filter = Control.MOUSE_FILTER_STOP

func _cs() -> int:
	return maxi(8, int(floor(minf(size.x / Raids.RW, size.y / Raids.RH))))

func _origin(cs: int) -> Vector2:
	return Vector2(floorf((size.x - cs * Raids.RW) / 2.0), floorf((size.y - cs * Raids.RH) / 2.0))

func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		var cs := _cs(); var o := _origin(cs)
		var p: Vector2 = (e.position - o) / float(cs)
		cell_tapped.emit(int(floor(p.x)), int(floor(p.y)))

func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color("0f1417"))
	var rc = Raids.rc
	if rc == null: return
	var cs := _cs(); var o := _origin(cs); var font := UITheme.font("bold")
	var b := Raids.bfs(rc["g"], rc["pl"]["x"], rc["pl"]["y"]); var path = Raids.path_to_dest()
	var onp := {}; var farp := {}
	if path != null:
		for i in path.size():
			var c: Array = path[i]
			(onp if i < int(rc["mp"]) else farp)["%d,%d" % [c[0], c[1]]] = true
	for y in Raids.RH:
		for x in Raids.RW:
			var t: int = rc["g"][y][x]
			var col: Color
			match t:
				0, 3: col = Color("3a4047")
				1: col = ROOF[int(rc["bk"][y][x]) % 4]
				2: col = Color("3f6b45")
				4: col = Color("4d5560")
				5: col = Color("7a6a35")
				6: col = Color("2f5a8a")
				_: col = Color("6a4a86")
			var r := Rect2(o + Vector2(x, y) * cs, Vector2(cs, cs))
			draw_rect(r, col)
			if t == 1:
				draw_rect(r.grow(-1), Color(0, 0, 0, 0.22)); draw_rect(r.grow(-2), col)
			elif t == 3:
				draw_line(r.position + Vector2(2, 2), r.end - Vector2(2, 2), Color("d0782f"), 2.0); draw_line(Vector2(r.end.x - 2, r.position.y + 2), Vector2(r.position.x + 2, r.end.y - 2), Color("d0782f"), 2.0)
			elif t == 0 or t == 2 or t == 4:
				draw_rect(r, Color(1, 1, 1, 0.04), false, 1.0)
			var k := "%d,%d" % [x, y]
			if onp.has(k): draw_rect(r.grow(-1), Color(0.82, 0.7, 0.37, 0.55))
			elif farp.has(k): draw_rect(r.grow(-1), Color(0.82, 0.7, 0.37, 0.22))
	for kk in ["hg", "ds", "cc"]:
		var d: Dictionary = rc["doors"][kk]; var bl: Dictionary = d["b"]; var col2: Color = ERaids.RKC[kk]
		var br := Rect2(o + Vector2(bl["x0"], bl["y0"]) * cs, Vector2(bl["x1"] - bl["x0"] + 1, bl["y1"] - bl["y0"] + 1) * cs)
		draw_rect(br.grow(-1), col2, false, 2.0)
		var ch: String = "H" if kk == "hg" else ("▲" if kk == "ds" else "C")
		draw_string(font, br.get_center() + Vector2(-cs * 0.3, cs * 0.3), ch, HORIZONTAL_ALIGNMENT_CENTER, cs * 0.6, int(cs * 0.7), Color.WHITE)
		var dc := o + Vector2(d["x"] + 0.5, d["y"] + 0.5) * cs
		draw_arc(dc, cs * 0.38, 0, TAU, 20, col2, 2.5, true)
		if b["d"][d["y"]][d["x"]] < 0: draw_line(dc - Vector2(cs * 0.3, 0), dc + Vector2(cs * 0.3, 0), Color(0.88, 0.4, 0.36, 0.8), 2.0)
	for p in rc["pats"]:
		var pc := o + Vector2(p["x"] + 0.5, p["y"] + 0.5) * cs
		draw_circle(pc, cs * 0.36, Color("e0675c"))
		draw_string(font, pc + Vector2(-cs * 0.12, cs * 0.22), "!", HORIZONTAL_ALIGNMENT_CENTER, cs * 0.3, int(cs * 0.6), Color.WHITE)
	if rc["dest"] != null:
		draw_rect(Rect2(o + Vector2(rc["dest"]["x"], rc["dest"]["y"]) * cs, Vector2(cs, cs)).grow(-1), Color("e0a24a"), false, 2.0)
	var pl := o + Vector2(rc["pl"]["x"] + 0.5, rc["pl"]["y"] + 0.5) * cs
	draw_circle(pl, cs * 0.4, Color("5d9be0")); draw_arc(pl, cs * 0.4, 0, TAU, 20, Color.WHITE, 2.0, true)
