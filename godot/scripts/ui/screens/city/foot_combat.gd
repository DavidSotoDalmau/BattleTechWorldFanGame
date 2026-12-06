class_name FootCombat
extends RefCounted
## Ventana del combate a pie de los trabajos locales: cuadrícula dibujada (muros, cajas, objetivos, unidades con PG), alcance de movimiento,
## probabilidades de disparo, acciones (apuntar, cubrirse, cuerpo a cuerpo, botiquín, sigilo, hackear, liberar) y registro con tiradas.
## Es una vista de LocalJobs.fc; cada pulsación llama a LocalJobs.act_* y repinta. Al acabar muestra JobsScreen.show_result().
static var win: SWC.Win = null

class GridView extends Control:
	signal tile(x: int, y: int)
	signal hover(x: int, y: int)
	var cs := 52.0
	var reach: Dictionary = {}
	var hx := -1
	var hy := -1
	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_STOP
	func setup() -> void:
		var F: Dictionary = LocalJobs.fc
		custom_minimum_size = Vector2(F["C"] * cs, F["R"] * cs)
		var u: Variant = LocalJobs.sel_unit()
		reach = LocalJobs.fc_reach(u) if (u != null and F["phase"] == "p" and int(u["ap"]) > 0) else {}
		queue_redraw()
	func _cell(p: Vector2) -> Vector2i:
		return Vector2i(int(p.x / cs), int(p.y / cs))
	func _gui_input(e: InputEvent) -> void:
		if LocalJobs.fc == null: return
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			var c := _cell(e.position); tile.emit(c.x, c.y)
		elif e is InputEventMouseMotion:
			var c2 := _cell(e.position)
			if c2.x != hx or c2.y != hy:
				hx = c2.x; hy = c2.y; hover.emit(hx, hy); queue_redraw()
	func _draw() -> void:
		var F: Variant = LocalJobs.fc
		if F == null: return
		var font := UITheme.font("bold")
		for y in F["R"]:
			for x in F["C"]:
				var r := Rect2(x * cs, y * cs, cs, cs)
				var v: int = F["g"][y][x]
				var col := Color("1d2a36") if (x + y) % 2 == 0 else Color("202f3c")
				if x == 0 and F["k"] != "def": col = Color("1d3a2c")
				if x == F["C"] - 1 and F["k"] == "esc": col = Color("1d3a2c")
				draw_rect(r, col)
				if reach.has("%d,%d" % [x, y]): draw_rect(r.grow(-3), Color(UITheme.FRIEND, 0.28)); 
				if v == 1:
					draw_rect(r.grow(-2), Color("55677a")); draw_rect(Rect2(r.position + Vector2(2, 2), Vector2(cs - 4, 7)), Color("6d8197"))
				elif v == 2:
					draw_rect(r.grow(-9), Color("8d6a3a")); draw_rect(r.grow(-9), Color("c9a25f"), false, 2.0)
				draw_rect(r, Color("2e4151"), false, 1.0)
		if F.get("cargo") != null:
			var c: Dictionary = F["cargo"]
			var r2 := Rect2(int(c["x"]) * cs + 12, int(c["y"]) * cs + 12, cs - 24, cs - 24)
			draw_rect(r2, UITheme.BRASS); draw_rect(r2, Color("101922"), false, 2.0)
		for t in F.get("terms", []):
			var ctr := Vector2((int(t["x"]) + 0.5) * cs, (int(t["y"]) + 0.5) * cs)
			draw_colored_polygon(PackedVector2Array([ctr + Vector2(0, -16), ctr + Vector2(16, 0), ctr + Vector2(0, 16), ctr + Vector2(-16, 0)]), UITheme.OK if t["done"] else UITheme.WARN)
		var sel: Variant = LocalJobs.sel_unit()
		for u in F["units"]:
			var ctr2 := Vector2((int(u["x"]) + 0.5) * cs, (int(u["y"]) + 0.5) * cs)
			var down: bool = u["st"] != "ok"
			var col2 := UITheme.FRIEND if u["side"] == "p" else (UITheme.ENEMY if u["side"] == "e" else UITheme.BRASS)
			if down: col2 = col2.darkened(0.6)
			draw_circle(ctr2 + Vector2(0, 3), cs * 0.34, Color(0, 0, 0, 0.4))
			draw_circle(ctr2, cs * 0.33, col2)
			draw_circle(ctr2, cs * 0.33 - 4, col2.darkened(0.5))
			var ini := str(u["n"]).substr(0, 1).to_upper() if str(u.get("ic", "")) == "" else "#"
			var tw := font.get_string_size(ini, HORIZONTAL_ALIGNMENT_LEFT, -1, 20)
			draw_string(font, ctr2 + Vector2(-tw.x / 2.0, 7), ini, HORIZONTAL_ALIGNMENT_LEFT, -1, 20, Color("f4ead0"))
			if sel != null and u["id"] == sel["id"]: draw_arc(ctr2, cs * 0.42, 0, TAU, 28, UITheme.BRASS, 3.0)
			if F.get("obj") != null and u["id"] == F["obj"]["id"]: draw_arc(ctr2, cs * 0.46, 0, TAU, 28, UITheme.WARN, 2.0)
			if not down:
				var f := clampf(float(u["hp"]) / maxf(1.0, float(u["mhp"])), 0.0, 1.0)
				draw_rect(Rect2(ctr2.x - 18, ctr2.y + cs * 0.36, 36, 5), Color("0c141c"))
				draw_rect(Rect2(ctr2.x - 18, ctr2.y + cs * 0.36, 36 * f, 5), UITheme.OK if f > 0.5 else (UITheme.WARN if f > 0.25 else UITheme.ENEMY))
				if u["side"] == "p" and int(u["ap"]) > 0: draw_circle(ctr2 + Vector2(cs * 0.3, -cs * 0.3), 5, UITheme.OK)
				if int(u.get("cv", 0)) > 0: draw_arc(ctr2, cs * 0.28, 3.6, 5.8, 8, UITheme.INK, 2.0)
			if str(u.get("st", "")) == "cap": draw_string(font, ctr2 + Vector2(-16, -cs * 0.4), "CAP", HORIZONTAL_ALIGNMENT_LEFT, -1, 12, UITheme.BRASS)
		# probabilidad de disparo sobre la casilla bajo el ratón
		if sel != null and hx >= 0:
			var t: Variant = LocalJobs.fc_at(hx, hy)
			if t != null and t["side"] == "e":
				var th := LocalJobs.fc_th(sel, t)
				var s := ("%d %%" % roundi(float(th["p"]) * 100.0)) if th.get("ok", false) else str(th.get("why", ""))
				var pos := Vector2(hx * cs + 2, hy * cs - 4)
				draw_rect(Rect2(pos + Vector2(0, -16), Vector2(font.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x + 8, 20)), Color(0.04, 0.07, 0.1, 0.9))
				draw_string(font, pos + Vector2(4, 0), s, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, UITheme.BRASS)

static func open() -> SWC.Win:
	if LocalJobs.fc == null: return null
	if win != null and is_instance_valid(win.modal): win.close()
	win = SWC.win(SWC.T("Combate a pie", "On-foot combat", "Kampf zu Fuß"), func(w): _build(w), {"width": 1500, "lock": true})
	return win

static func _after(w: SWC.Win) -> void:
	if LocalJobs.fc == null:
		w.close()
		win = null
		JobsScreen.show_result()
		return
	w.refresh()

static func _fmt_entry(e: Dictionary) -> String:
	match str(e.get("t", "")):
		"txt": return str(e["m"])
		"atk":
			var s := "[b]%s[/b] → %s · %s (%s) · 2d6 %d (%d+) %s" % [e["n"], e["tn"], e["wp"], e["parts"], int(e["roll"]), int(e["need"]), "[color=#5fb383]OK[/color]" if e["ok"] else "[color=#e0675c]X[/color]"]
			if e["ok"]: s += " · %s %d%s" % [SWC.T("daño", "dmg", "Schaden"), int(e["dmg"]), (" (-%d)" % int(e["av"])) if int(e["av"]) > 0 else ""]
			return s
		"chk": return "[b]%s[/b] · %s · 2d6 %d (%d+) %s · %s" % [e["n"], e["lbl"], int(e["roll"]), int(e["need"]), "[color=#5fb383]OK[/color]" if e["ok"] else "[color=#e0675c]X[/color]", e["res"]]
		"init": return "[b]%s %d[/b] · %s" % [SWC.T("Ronda", "Round", "Runde"), int(e["round"]), SWC.T("iniciativa", "initiative", "Initiative")]
	return ""

static func _build(w: SWC.Win) -> void:
	var F: Variant = LocalJobs.fc
	if F == null: _after(w); return
	var box := w.box
	var info := UIK.hbox(12)
	info.add_child(UIK.label("%s %d/%d" % [SWC.T("Ronda", "Round", "Runde"), int(F["round"]), int(F["max"])], "H3"))
	var phase_txt := SWC.T("tu turno", "your turn", "dein Zug") if F["phase"] == "p" else SWC.T("turno enemigo", "enemy turn", "Feindzug")
	info.add_child(UIK.chip(phase_txt, UITheme.OK if F["phase"] == "p" else UITheme.ENEMY))
	if F.get("alarm", false): info.add_child(UIK.chip(SWC.T("ALARMA", "ALARM", "ALARM"), UITheme.ENEMY))
	info.add_child(UIK.spacer())
	box.add_child(info)
	box.add_child(SWC.rich(LocalJobs.fc_objective()))
	var cols := HBoxContainer.new(); cols.add_theme_constant_override("separation", 18); cols.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var gv := GridView.new(); gv.name = "Grid"; gv.setup()
	gv.tile.connect(func(x: int, y: int): LocalJobs.act_tile(x, y); _after(w))
	var gp := PanelContainer.new(); gp.theme_type_variation = "CardHi"; gp.add_child(gv); gp.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	cols.add_child(gp)
	var rc := UIK.vbox(8); rc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var u: Variant = LocalJobs.sel_unit()
	var uc := UIK.card(); var ub := UIK.cbox(uc)
	if u != null:
		ub.add_child(UIK.label("%s · %d/%d PG · PA %d" % [u["n"], int(u["hp"]), int(u["mhp"]), int(u["ap"])], "Brass"))
		if u["side"] == "p":
			var wr := UIK.flow(6)
			for i in (u["wa"] as Array).size():
				var wi := i
				var fw: Dictionary = LocalJobs.FW()[u["wa"][i]]
				var wb := UIK.btn("%s (%d)" % [UITr.t(str(fw["n"])), int(fw["dm"])], func(): LocalJobs.act_weapon(wi); w.refresh(), "smpri" if int(u["wi"]) == i else "sm"); wb.name = "Weapon%d" % i
				wr.add_child(wb)
			ub.add_child(wr)
			var ar := UIK.flow(6)
			var turn_ok: bool = F["phase"] == "p" and int(u["ap"]) > 0
			var mk := func(name: String, text: String, fn: Callable, kind := "sm") -> void:
				var b := UIK.btn(text, func(): fn.call(); _after(w), kind); b.name = name; b.disabled = not turn_ok; ar.add_child(b)
			mk.call("Aim", SWC.T("Apuntar", "Aim", "Zielen"), func(): LocalJobs.act_aim())
			mk.call("Cover", SWC.T("Cubrirse", "Take cover", "Deckung"), func(): LocalJobs.act_cover())
			mk.call("Melee", SWC.T("Cuerpo a cuerpo", "Melee", "Nahkampf"), func(): LocalJobs.act_melee_toggle(), "smpri" if F["mode"] == "melee" else "sm")
			mk.call("Kit", "%s (%d)" % [SWC.T("Botiquín", "Medkit", "Verbandskasten"), int(u.get("kit", 0))], func(): LocalJobs.act_kit())
			if F.get("stealth", false): mk.call("Sneak", SWC.T("Sigilo", "Sneak", "Schleichen"), func(): LocalJobs.act_sneak(), "smpri" if u.get("sn", false) else "sm")
			if not F.get("terms", []).is_empty(): mk.call("Hack", SWC.T("Hackear/Cargar", "Hack/Charge", "Hacken/Ladung"), func(): LocalJobs.act_hack())
			mk.call("Free", SWC.T("Liberar", "Free", "Befreien"), func(): LocalJobs.act_free())
			mk.call("Skip", SWC.T("Pasar", "Skip", "Passen"), func(): LocalJobs.act_skip())
			ub.add_child(ar)
	else:
		ub.add_child(UIK.label(SWC.T("Selecciona una unidad tuya en el plano.", "Select one of your units on the map.", "Wähle eine deiner Einheiten auf der Karte."), "Sub", true))
	rc.add_child(uc)
	var row := UIK.hbox(8)
	var et := UIK.btn(SWC.T("Terminar turno", "End turn", "Zug beenden"), func(): LocalJobs.fx_end(); _after(w), "pri", "wait"); et.name = "EndTurn"; et.disabled = F["phase"] != "p"
	row.add_child(et)
	var ab := UIK.btn(SWC.T("Abandonar", "Abort", "Abbrechen"), func():
		var r := LocalJobs.act_abort()
		if r.get("confirm", false): AppShell.toast(SWC.T("Pulsa otra vez para abandonar.", "Press again to abort.", "Nochmals drücken zum Abbrechen."), "warn")
		else: _after(w), "dan"); ab.name = "Abort"
	row.add_child(ab); rc.add_child(row)
	var lg := UIK.card(); var lb := UIK.cbox(lg); lb.add_theme_constant_override("separation", 4)
	lb.add_child(UIK.label(SWC.T("Registro", "Log", "Protokoll"), "H3"))
	var n := 0
	for e in F["log"]:
		var t := _fmt_entry(e)
		if t == "": continue
		var rl := UIK.rich(UITr.t(t)); rl.add_theme_font_size_override("normal_font_size", 15); rl.add_theme_font_size_override("bold_font_size", 15)
		lb.add_child(rl); n += 1
		if n >= 14: break
	lg.name = "Log"; rc.add_child(lg)
	cols.add_child(rc)
	box.add_child(cols)
