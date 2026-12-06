class_name BattleReport
extends RefCounted
## Informe de tiradas (equivale a reportHTML de 24-dados.js): construye una lista de tarjetas con dados dibujados, tablas de impacto y de misiles
## a partir de los eventos b.ev ({k:...}). `BattleReport.build(ev, animate)` devuelve un Control (VBox) listo para meter en un modal.

const NS := [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const SIDEN := {"front": "frente", "rear": "espalda", "left": "flanco izquierdo", "right": "flanco derecho"}
const ARCN := {"F": "frente", "L": "costado izquierdo", "R": "costado derecho", "B": "retaguardia"}
const INK2 := "#9fb0bb"

## Dado dibujado (cara 1-6). Con animate, rueda unos instantes antes de mostrar el valor.
class DieFace extends Control:
	var value := 1
	var shown := 1
	var _t := 0.0
	var _anim := false
	var _final := 1
	func setup(v: int, animate := false) -> DieFace:
		value = v; _final = v; shown = v
		custom_minimum_size = Vector2(30, 30)
		_anim = animate
		if animate:
			_t = 0.45 + randf() * 0.25
			shown = 1 + randi() % 6
		return self
	func _process(delta: float) -> void:
		if not _anim: set_process(false); return
		_t -= delta
		if _t > 0.0:
			if int(_t * 24.0) != int((_t + delta) * 24.0): shown = 1 + randi() % 6; queue_redraw()
		else:
			_anim = false; shown = _final; queue_redraw(); set_process(false)
	func _draw() -> void:
		var s := minf(size.x, size.y)
		var r := Rect2(Vector2.ZERO, Vector2(s, s))
		var sb := StyleBoxFlat.new(); sb.bg_color = Color("#f2efe6") if _anim else Color("#f6f3ea"); sb.set_corner_radius_all(int(s * 0.18)); sb.border_color = Color("#8d7332"); sb.set_border_width_all(1)
		draw_style_box(sb, r)
		var P := {1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]}
		for i in P.get(shown, []):
			var cx: float = s * (0.26 + 0.24 * (i % 3)); var cy: float = s * (0.26 + 0.24 * (i / 3))
			draw_circle(Vector2(cx, cy), s * 0.085, Color("#1a1f26"))

static func _rt(bb: String) -> RichTextLabel:
	var r := UIK.rich(bb)
	return r

static func nm(n: String, side: String) -> String:
	return "[b][color=%s]%s[/color][/b]" % ["#5d9be0" if side == "p" else ("#e0675c" if side == "e" else "#9fb0bb"), n]

static func sub(t: String) -> String:
	return "[color=%s]%s[/color]" % [INK2, t]

static func pct(p: float) -> String:
	return "%d %%" % roundi(p * 100.0)

static func dice_row(dice: Array, tail: String, badge := "", good := true, animate := false) -> HBoxContainer:
	var h := UIK.hbox(6)
	for d in dice: h.add_child(DieFace.new().setup(int(d), animate))
	var sum := 0
	for d in dice: sum += int(d)
	var l := UIK.label("= %d" % sum if tail == "" else tail, "Brass"); h.add_child(l)
	if badge != "":
		var c := PanelContainer.new(); c.theme_type_variation = "Chip"
		var bl := UIK.label(badge, "Ok" if good else "Bad"); c.add_child(bl); h.add_child(c)
	return h

static func table(head: String, row_label: String, cells: Array, hl: int) -> RichTextLabel:
	var s := "[table=%d]" % (NS.size() + 1)
	s += "[cell][color=%s]%s[/color][/cell]" % [INK2, head]
	for n in NS: s += "[cell bg=%s][center]%d[/center][/cell]" % ["#d2b25f66" if n == hl else "#00000000", n]
	s += "[cell][color=%s]%s[/color][/cell]" % [INK2, row_label]
	for i in NS.size(): s += "[cell bg=%s][center]%s[/center][/cell]" % ["#d2b25f66" if NS[i] == hl else "#00000000", str(cells[i])]
	s += "[/table]"
	var r := UIK.rich(s); r.add_theme_font_size_override("normal_font_size", 15); r.add_theme_font_size_override("bold_font_size", 15)
	return r

static func loc_table(side: String, roll: int) -> RichTextLabel:
	var t: Dictionary = RulesData.LT_L if side == "left" else (RulesData.LT_R if side == "right" else RulesData.LT_F)
	var cells: Array = []
	for n in NS: cells.append(RulesAdapter.LOC_SHORT[t[n]])
	return table("2d6", "Loc.", cells, roll)

static func cl_table(size: int, roll: int) -> RichTextLabel:
	var cells: Array = []
	for n in NS: cells.append(RulesData.CL[size][n - 2])
	return table("2d6", "Mis.", cells, roll)

static func vloc_table(side: String, roll: int) -> RichTextLabel:
	var t: Dictionary = RulesData.VT[side if RulesData.VT.has(side) else "front"]
	var cells: Array = []
	for n in NS: cells.append(t[n])
	return table("2d6", "Loc.", cells, roll)

static func _card(nested := false) -> VBoxContainer:
	var p := PanelContainer.new(); p.theme_type_variation = "Card"
	p.add_theme_stylebox_override("panel", UITheme.box(UITheme.BG2 if not nested else UITheme.BG, UITheme.LINE, 1, 6, Vector4(12, 8, 12, 8)))
	p.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var v := UIK.vbox(4); p.add_child(v)
	v.set_meta("card", p)
	return v

static func build(evs: Array, animate := false) -> Control:
	var root := UIK.vbox(6)
	var nest := false
	var add := func(card: VBoxContainer, indent := false) -> void:
		var p: Control = card.get_meta("card")
		if indent: root.add_child(UIK.margin(p, 22, 0, 0, 0))
		else: root.add_child(p)
	for e in evs:
		match e.k:
			"sec":
				nest = false
				root.add_child(UIK.label(str(e.t), "H3"))
			"init":
				nest = false
				var c := _card()
				c.add_child(UIK.label("Iniciativa · turno %d" % e.turn, "Brass"))
				for i in e.tries.size():
					var a: Array = e.tries[i][0]; var bb: Array = e.tries[i][1]
					var sa := int(a[0]) + int(a[1]); var sb := int(bb[0]) + int(bb[1])
					var row := UIK.hbox(8)
					row.add_child(UIK.label("Repetición" if i > 0 else "Tirada", "Sub"))
					row.add_child(UIK.label("Tú", "Sub")); row.add_child(DieFace.new().setup(a[0], animate)); row.add_child(DieFace.new().setup(a[1], animate)); row.add_child(UIK.label(str(sa), "Brass"))
					row.add_child(UIK.label("Enemigo", "Sub")); row.add_child(DieFace.new().setup(bb[0], animate)); row.add_child(DieFace.new().setup(bb[1], animate)); row.add_child(UIK.label(str(sb), "Brass"))
					if sa == sb: row.add_child(UIK.label("empate", "Sub"))
					c.add_child(row)
				if e.get("bonus", 0): c.add_child(UIK.label("Tu comandante suma +%d a tu iniciativa." % e.bonus, "Sub"))
				c.add_child(_rt("[b]%s[/b]" % ("Tu iniciativa es menor: mueves primero." if e.first == "p" else "La iniciativa enemiga es menor: mueve primero.")))
				c.add_child(UIK.label("Quien pierde la iniciativa mueve primero y el otro reacciona. El fuego se declara y se resuelve de forma simultánea.", "Sub", true))
				add.call(c)
			"atk":
				nest = e.hit
				var c := _card()
				var mods := ""
				for i in e.parts.size():
					var pr: Array = e.parts[i]
					mods += ("" if i == 0 else " · ") + "%s %s%d" % [pr[0], "+" if (pr[1] > 0 and i > 0) else "", pr[1]]
				var wl: String = e.get("wl", "")
				c.add_child(_rt("%s → %s · %s%s" % [nm(e.a, e["as"]), nm(e.t, e.ts), e.w, (" (%s)" % RulesData.LOCN.get(wl, wl)) if wl != "" else ""]))
				c.add_child(_rt(sub("Necesita [b]%d+[/b] en 2d6 (%s) · %s" % [e.need, pct(U.p2(e.need)), mods])))
				c.add_child(dice_row(e.dice, "= %d" % e.roll, "IMPACTO" if e.hit else "FALLO", e.hit, animate))
				add.call(c)
			"cl":
				var c := _card(true)
				c.add_child(_rt(sub("Tabla de misiles · %s" % e.w)))
				if e.get("st", 0): c.add_child(_rt("[b]Streak: los %d misiles impactan[/b]" % e.n))
				else:
					c.add_child(dice_row(e.dice, "= %d → %d de %d misiles" % [e.roll, e.n, e.size], "", true, animate))
					c.add_child(cl_table(e.size, e.roll))
				add.call(c, true)
			"loc":
				var c := _card(nest)
				c.add_child(_rt(sub("Tabla de impactos · %s · " % SIDEN.get(e.side, e.side)) + nm(e.u, e.us)))
				c.add_child(dice_row(e.dice, "= %d → %s%s · %d de daño" % [e.roll, RulesData.LOCN[e.loc], " (atrás)" if e.rear else "", e.dmg], "", true, animate))
				c.add_child(loc_table(e.side, e.roll))
				c.add_child(_rt(sub(str(e.note))))
				add.call(c, nest)
			"vloc":
				var c := _card(nest)
				c.add_child(_rt(sub("Tabla de impactos de vehículo · %s · " % SIDEN.get(e.side, e.side)) + nm(e.u, e.us)))
				c.add_child(dice_row(e.dice, "= %d → %s · %d de daño" % [e.roll, RulesData.LOCV.get(e.loc, e.loc), e.dmg], "", true, animate))
				c.add_child(vloc_table(e.side, e.roll))
				c.add_child(_rt(sub(str(e.note))))
				if e.get("crit") != null:
					var cr: Dictionary = e.crit
					c.add_child(_rt(sub("Posible crítico (2d6, %s+): %s" % ["6" if e.get("star") else "8", "= %d" % cr.roll]) + ((" → [b]%s[/b]" % cr.res) if cr.get("res") else " → sin crítico")))
				if e.get("mot") != null:
					var mo: Dictionary = e.mot
					c.add_child(_rt(sub("Daño motriz (2d6): = %d" % mo.roll) + ((" → [b]%s[/b]" % mo.res) if mo.get("res") else " → sin efecto")))
				add.call(c, nest)
			"loc1":
				var c := _card(nest)
				c.add_child(_rt(sub("Tabla de %s (1d6) · " % str(e.table).to_lower()) + nm(e.u, e.us)))
				var row := UIK.hbox(6); row.add_child(DieFace.new().setup(int(e.die), animate)); row.add_child(UIK.label("→ %s · %d de daño" % [RulesData.LOCN[e.loc], e.dmg], "Brass")); c.add_child(row)
				add.call(c, nest)
			"crit":
				var r: int = e.roll
				var res := "sin crítico" if r < 8 else ("1 crítico" if r < 10 else ("2 críticos" if r < 12 else (("¡%s arrancado!" % RulesData.LOCN[e.loc]) if ["H", "LA", "RA", "LL", "RL"].has(e.loc) else "3 críticos")))
				var c := _card(true)
				c.add_child(_rt(sub("Tabla de críticos · ") + nm(e.n, e.side) + sub(" · %s" % RulesData.LOCN[e.loc])))
				c.add_child(dice_row(e.dice, "= %d → %s" % [r, res], "", true, animate))
				c.add_child(_rt(sub("2–7 ninguno · 8–9 uno · 10–11 dos · 12 tres, o parte arrancada")))
				add.call(c, true)
			"chk":
				nest = false
				var c := _card()
				c.add_child(_rt("%s · %s" % [nm(e.n, e.side), e.title]))
				c.add_child(_rt(sub("Necesita %d+ (%s)" % [e.need, pct(U.p2(e.need))])))
				c.add_child(dice_row(e.dice, "= %d" % e.roll, str(e.okT if e.ok else e.failT), e.ok, animate))
				add.call(c)
			"heat":
				nest = false
				var c := _card()
				c.add_child(_rt(sub("Calor: anterior + generado − disipación")))
				for r in e.rows:
					var col := "#e0675c" if r.h1 >= 14 else ("#e0a24a" if r.h1 >= 8 else "#e4e8e2")
					c.add_child(_rt("%s    %d + %d − %d  →  [b][color=%s]%d[/color][/b]" % [nm(r.n, r.side), r.h0, r.gen, r.dis, col, r.h1]))
				add.call(c)
			"duel":
				nest = false
				var c := _card()
				c.add_child(_rt("[b]%s[/b]" % e.title))
				c.add_child(dice_row(e.a, "%d  (%d + %d de tu nave)" % [e.ta, int(e.a[0]) + int(e.a[1]), e.ab], "", true, animate))
				c.add_child(dice_row(e.b, "%d  (%d + %d)" % [e.tb, int(e.b[0]) + int(e.b[1]), e.bb], "", true, animate))
				c.add_child(_rt("[b]%s[/b]  %s" % [e.res, sub(str(e.text))]))
				add.call(c)
			"sdmg":
				var c := _card(nest)
				c.add_child(_rt(sub("Impacto en el arco de %s de " % ARCN.get(e.arc, e.arc)) + nm(e.u, e.us)))
				c.add_child(_rt("[b]%d de daño[/b]  %s" % [e.dmg, sub("blindaje %d→%d · estructura %d→%d" % [e.a0, e.a1, e.s0, e.s1])]))
				add.call(c, nest)
			"scrit":
				var c := _card(true)
				c.add_child(_rt(sub("Tabla de daños críticos · ") + nm(e.u, e.us)))
				c.add_child(dice_row(e.dice, "= %d" % e.roll, str(e.res) if e.get("res") else "sin consecuencias", not e.get("res"), animate))
				add.call(c, true)
			"iloc":
				var c := _card(nest)
				c.add_child(_rt(sub("Daño a infantería · ") + nm(e.u, e.us)))
				c.add_child(_rt("[b]%d baja%s[/b]  %s" % [e.kills, "" if e.kills == 1 else "s", sub("(%d de daño %s%s) · quedan %d de %d" % [e.dmg, "con arma antipersona ×1,5" if e.ap else "con arma antiblindaje ÷2", ", a cubierto ÷2" if e.cover else "", e.left, e.n0])]))
				add.call(c, nest)
			"bloc":
				var c := _card(nest)
				c.add_child(_rt(sub(str(e.n))))
				c.add_child(_rt("[b]%d de daño[/b] · FC %d→%d de %d%s" % [e.dmg, e.c0, e.c1, e.max, "  [color=#e0675c][b]DERRUMBE[/b][/color]" if e.c1 <= 0 else ""]))
				add.call(c, nest)
			"bcol":
				var c := _card(true)
				c.add_child(_rt("[color=#e0675c][b]¡El edificio se derrumba![/b][/color] %s" % sub("%d de daño a quien estuviera dentro" % e.dmg)))
				add.call(c, true)
			"rpg":
				nest = false
				var c := _card()
				c.add_child(_rt("%s · %s" % [nm(e.n, "p"), e.skill]))
				c.add_child(_rt(sub("Objetivo %d · bonificación %s%d → necesita %d+ (%s)" % [e.tn, "+" if e.mod >= 0 else "", e.mod, e.need, pct(U.p2(e.need))])))
				c.add_child(dice_row(e.dice, "= %d" % e.roll, "ÉXITO" if e.ok else "FALLO", e.ok, animate))
				add.call(c)
			"txt":
				var l := _rt(sub(str(e.t)))
				root.add_child(UIK.margin(l, 18 if nest else 0, 0, 0, 0))
	return root
