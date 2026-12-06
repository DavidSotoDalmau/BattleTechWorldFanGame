class_name RecordSheet
extends Control
## Ficha de registro del mech (círculos de blindaje y estructura): equivale a figSVG/recordSheet de 22-eventos.js.
## kind: "ar" blindaje, "rear" blindaje trasero, "is" estructura interna. Se dibuja con _draw: nítida a cualquier resolución.
const RG := {"H": Rect2(106, 2, 48, 42), "CT": Rect2(98, 48, 64, 98), "LT": Rect2(54, 48, 44, 98), "RT": Rect2(162, 48, 44, 98), "LA": Rect2(6, 54, 44, 132), "RA": Rect2(210, 54, 44, 132), "LL": Rect2(66, 152, 60, 176), "RL": Rect2(134, 152, 60, 176)}
const RGR := {"LT": Rect2(54, 2, 44, 66), "CT": Rect2(98, 2, 64, 66), "RT": Rect2(162, 2, 44, 66)}
var mech_key := ""
var st: Dictionary = {}
var kind := "ar"
var scale_f := 1.0

func setup(key: String, state: Dictionary, k := "ar", sc := 1.0) -> RecordSheet:
	mech_key = key; st = state; kind = k; scale_f = sc
	var h := 70.0 if k == "rear" else 332.0
	custom_minimum_size = Vector2(260, h) * sc
	return self

func _pips(n: int, mx: int, R: Rect2) -> Array:
	var x0 := R.position.x + 4; var y0 := R.position.y + 15; var w := R.size.x - 8; var h := R.size.y - 19
	var r := 7.0; var pitch := 0.0; var cols := 1
	while r >= 2.0:
		pitch = 2 * r + 2.4; cols = maxi(1, int(w / pitch)); var rows := maxi(1, int(h / pitch))
		if cols * rows >= mx: break
		r -= 0.5
	var out: Array = []
	for i in mx:
		var row := i / cols; var cnt := mini(cols, mx - row * cols); var col := i % cols
		var cx := x0 + (w - cnt * pitch) / 2 + pitch / 2 + col * pitch; var cy := y0 + pitch / 2 + row * pitch
		out.append([Vector2(cx, cy), r, i < n])
	return out

func _draw() -> void:
	if mech_key == "" or st.is_empty(): return
	var fresh := RulesAdapter.fresh_state(mech_key)
	var spec: Dictionary = RGR if kind == "rear" else RG
	var gone: Dictionary = st.get("gone", {})
	var font := UITheme.font("display")
	for l in spec:
		var R: Rect2 = spec[l]
		var n := 0; var mx := 0
		if kind == "ar": n = int(st["ar"].get(l, 0)); mx = int(fresh["ar"].get(l, 0))
		elif kind == "rear": n = int(st["ar"].get(l + "r", 0)); mx = int(fresh["ar"].get(l + "r", 0))
		else: n = int(st["is"].get(l, 0)); mx = int(fresh["is"].get(l, 0))
		var g: bool = gone.get(l, false)
		var rr := Rect2(R.position * scale_f, R.size * scale_f)
		var sb := UITheme.box(Color("3a1f22") if g else Color("17232e"), UITheme.ENEMY if g else UITheme.LINE, 1, int(8 * scale_f), Vector4(0, 0, 0, 0))
		draw_style_box(sb, rr)
		var label := "%s %d" % [RulesAdapter.LOC_SHORT[l], n]
		draw_string(font, rr.position + Vector2(0, 12 * scale_f), label, HORIZONTAL_ALIGNMENT_CENTER, rr.size.x, int(12 * scale_f), UITheme.INK2)
		var col: Color = UITheme.FRIEND if kind != "is" else UITheme.BRASS
		for p in _pips(n, mx, R):
			var c: Vector2 = p[0] * scale_f
			if p[2]:
				draw_circle(c, p[1] * scale_f, col)
			else:
				draw_arc(c, p[1] * scale_f * 0.85, 0, TAU, 14, Color(col, 0.35), 1.2, true)
		if g: draw_string(font, rr.position + Vector2(0, rr.size.y / 2 + 10 * scale_f), "X", HORIZONTAL_ALIGNMENT_CENTER, rr.size.x, int(30 * scale_f), UITheme.ENEMY)
