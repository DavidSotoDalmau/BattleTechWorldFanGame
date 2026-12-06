class_name BattleHud
extends Control
## HUD del combate (equivale a updUI de 21-batalla-ui.js + modales de 22/24/39/51): barra superior (turno, iniciativa, fase, misión), lista de unidades,
## panel contextual por fase (movimiento, fuego con probabilidades y modificadores desglosados, físicos, apoyo aéreo), hoja de registro del mech
## (blindaje, estructura, calor, munición, armas), registro de combate, barra de órdenes y ventanas modales (tiradas, pruebas previas, pasada aérea,
## órdenes, menú e informe final). Se reconstruye cuando el controlador emite `changed`.

var ctl: BattleController
var b: Battle
var top_turn: Label
var top_phase: Label
var top_mission: Label
var left_box: VBoxContainer
var right_box: VBoxContainer
var log_label: RichTextLabel
var orders_box: HBoxContainer
var modal_layer: Control
var _pending := false
var _sheet_scale := 0.62
var modals: Array = []

## barra de calor de 30 casillas
class HeatBar extends Control:
	var heat := 0
	func _init() -> void:
		custom_minimum_size = Vector2(300, 14)
		size_flags_horizontal = Control.SIZE_EXPAND_FILL
	func _draw() -> void:
		var n := 30
		var w := size.x / n
		for i in n:
			var col := Color("#26333f")
			if i < heat: col = Color("#e0675c") if i >= 13 else (Color("#e0a24a") if i >= 7 else Color("#5fb383"))
			draw_rect(Rect2(i * w + 1, 0, w - 2, size.y), col)

func setup(c: BattleController) -> BattleHud:
	ctl = c; b = c.b
	c.auto_continue = false
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_build_layout()
	c.changed.connect(_queue_rebuild)
	c.report_ready.connect(_on_report)
	c.result_ready.connect(_on_result)
	c.air_report.connect(_on_air_report)
	c.prep_ready.connect(_on_prep)
	rebuild()
	return self

func T(es: String, en := "", de := "") -> String:
	return I18n.tx(es, en, de)

## ---------- estructura ----------
func _panel(variation := "Card") -> PanelContainer:
	var p := PanelContainer.new(); p.theme_type_variation = variation; return p

func _build_layout() -> void:
	# barra superior
	var bar := _panel("Bar"); bar.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE); bar.offset_bottom = 58
	add_child(bar)
	var h := UIK.hbox(18); bar.add_child(h)
	top_turn = UIK.label("", "H3"); h.add_child(top_turn)
	top_phase = UIK.label("", "Brass"); h.add_child(top_phase)
	top_mission = UIK.label("", "Sub"); top_mission.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(top_mission)
	h.add_child(UIK.btn("⟲", func(): if ctl.view: ctl.view.rotate_cam(-0.5), "sm"))
	h.add_child(UIK.btn("⟳", func(): if ctl.view: ctl.view.rotate_cam(0.5), "sm"))
	h.add_child(UIK.btn("+", func(): if ctl.view: ctl.view.zoom(0.8), "sm"))
	h.add_child(UIK.btn("−", func(): if ctl.view: ctl.view.zoom(1.25), "sm"))
	h.add_child(UIK.btn("◎", func(): if ctl.view: ctl.view.fit_camera(), "sm"))
	h.add_child(UIK.btn(T("Tiradas", "Rolls", "Würfe"), func(): show_last_rolls(), "sm"))
	h.add_child(UIK.btn(T("Órdenes", "Orders", "Befehle"), func(): show_orders(), "sm"))
	h.add_child(UIK.btn(T("Menú", "Menu", "Menü"), func(): show_menu(), "sm"))
	# panel izquierdo: unidades
	var lp := _panel(); lp.set_anchors_and_offsets_preset(Control.PRESET_LEFT_WIDE); lp.offset_top = 66; lp.offset_bottom = -200; lp.offset_right = 292; lp.offset_left = 8
	add_child(lp)
	var ls := ScrollContainer.new(); ls.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; lp.add_child(ls)
	left_box = UIK.vbox(6); ls.add_child(left_box)
	# panel derecho: contexto
	var rp := _panel(); rp.set_anchors_and_offsets_preset(Control.PRESET_RIGHT_WIDE); rp.offset_top = 66; rp.offset_bottom = -8; rp.offset_left = -500; rp.offset_right = -8
	add_child(rp)
	var rs := ScrollContainer.new(); rs.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; rp.add_child(rs)
	right_box = UIK.vbox(8); rs.add_child(right_box)
	# registro (abajo izquierda)
	var lg := _panel(); lg.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT); lg.offset_left = 8; lg.offset_bottom = -8; lg.offset_top = -190; lg.offset_right = 760
	lg.mouse_filter = Control.MOUSE_FILTER_STOP; add_child(lg)
	var lv := UIK.vbox(4); lg.add_child(lv)
	lv.add_child(UIK.label(T("Registro de combate", "Combat log", "Kampfprotokoll"), "Sub"))
	log_label = RichTextLabel.new(); log_label.bbcode_enabled = true; log_label.size_flags_vertical = Control.SIZE_EXPAND_FILL; log_label.scroll_active = true
	log_label.add_theme_font_size_override("normal_font_size", 15); log_label.add_theme_font_size_override("bold_font_size", 15)
	lv.add_child(log_label)
	# barra de órdenes (abajo, entre registro y panel derecho)
	var op := _panel(); op.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT); op.offset_left = 768; op.offset_bottom = -8; op.anchor_right = 1.0; op.offset_top = -120; op.offset_right = -508
	add_child(op)
	var os := ScrollContainer.new(); os.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; op.add_child(os)
	var ov := UIK.vbox(2); os.add_child(ov)
	ov.add_child(UIK.label(T("Órdenes a tus unidades", "Orders to your units", "Befehle an deine Einheiten"), "Sub"))
	orders_box = UIK.hbox(10); ov.add_child(orders_box)
	op.set_meta("orders_panel", true)
	modal_layer = Control.new(); modal_layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); modal_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(modal_layer)

func _queue_rebuild() -> void:
	if _pending: return
	_pending = true
	call_deferred("_do_rebuild")

func _do_rebuild() -> void:
	_pending = false
	if is_inside_tree(): rebuild()

## ---------- reconstrucción ----------
func rebuild() -> void:
	if b == null: return
	var PH := {"move": T("Movimiento", "Movement", "Bewegung"), "fire": T("Fuego", "Fire", "Feuer"), "phys": T("Cuerpo a cuerpo", "Melee", "Nahkampf"), "over": T("Fin", "End", "Ende")}
	top_turn.text = "%s %d" % [T("Turno", "Turn", "Runde"), b.turn]
	if b.phase != "over": top_turn.text += "  ·  %s %d–%d" % [T("Ini", "Init", "Ini"), b.init.p, b.init.e]
	top_phase.text = (PH[b.phase] as String).to_upper() if b.phase != "over" else T("Misión terminada", "Mission over", "Mission beendet")
	var m := b.mission
	var turns := ""
	if m.get("obj", "") == "survive" or m.get("obj", "") == "dem": turns = " (%d/%d)" % [b.turn, m.get("turns", 0)]
	top_mission.text = "%s%s" % [UITr.t(str(m.get("n", ""))), turns]
	_build_left()
	_build_right()
	_build_orders()
	var lines: Array = b.log.slice(0, 40)
	log_label.text = "\n".join(lines)
	log_label.scroll_to_line(0)

func _row_button(text: String, selected: bool, cb: Callable, disabled := false) -> Button:
	var bt := UIK.btn(text, cb, "on" if selected else "sm")
	bt.alignment = HORIZONTAL_ALIGNMENT_LEFT; bt.size_flags_horizontal = Control.SIZE_EXPAND_FILL; bt.disabled = disabled; bt.clip_text = true
	bt.custom_minimum_size.y = 34
	return bt

func _unit_row(u: Dictionary) -> Control:
	var v := UIK.vbox(1)
	var alive := Battle.is_alive(u)
	var flags := ""
	if u.done and b.phase == "move" and u.side == "p": flags += " ✓"
	if b.decl.any(func(d): return d.a == u.id) or b.pdecl.any(func(d): return d.a == u.id): flags += " ◎"
	if u.side == "p" and u.ai: flags += " [%s]" % ctl.order_of(u)
	if u.prone: flags += " ↓"
	if u.heat >= 8: flags += " ♨"
	var txt := "%s%s" % [u.d.n, flags] if alive else "✕ %s" % u.d.n
	var sel: bool = b.ui.get("sel") == u.id
	var cb := func():
		if u.side == "p": ctl.pick(u.id) if not u.ai else ctl.set_info(u.id)
		elif b.phase != "move" and b.ui.get("sel") != null: ctl.set_target(u.id)
		else: ctl.set_info(u.id)
	v.add_child(_row_button(txt, sel or b.ui.get("tgt") == u.id, cb, not alive and false))
	v.add_child(UIK.bar(b.hp_of(u) if alive else 0.0, 5))
	return v

func _build_left() -> void:
	UIK.clear(left_box)
	left_box.add_child(UIK.label(T("Tu lanza", "Your lance", "Deine Lanze"), "Brass"))
	for u in b.units.filter(func(x): return x.side == "p"): left_box.add_child(_unit_row(u))
	left_box.add_child(UIK.hsep())
	left_box.add_child(UIK.label(T("Enemigos", "Enemies", "Feinde"), "Brass"))
	for u in b.units.filter(func(x): return x.side == "e" and not x.retired): left_box.add_child(_unit_row(u))

## ---------- panel contextual ----------
func _hint(t: String) -> Label:
	return UIK.label(t, "Sub", true)

func _build_right() -> void:
	UIK.clear(right_box)
	if b.phase == "over":
		right_box.add_child(UIK.label({"win": T("Victoria", "Victory", "Sieg"), "lose": T("Derrota", "Defeat", "Niederlage"), "retreat": T("Retirada", "Retreat", "Rückzug"), "timeout": T("Tiempo agotado", "Time out", "Zeit abgelaufen")}.get(b.over, b.over), "H2"))
		if not ctl.result_lines.is_empty(): right_box.add_child(UIK.btn(T("Informe de misión", "Mission report", "Missionsbericht"), func(): _show_result_modal(b.over, ctl.result_lines), "pri"))
		return
	var sel: Variant = ctl.sel_unit()
	_build_air_card()
	if sel != null and Battle.is_alive(sel):
		right_box.add_child(_unit_head(sel))
		if Battle.can_act(sel) and Battle.kind_of(sel) == "": right_box.add_child(_torso_row(sel))
	else:
		right_box.add_child(_hint(T("Selecciona uno de tus mechs en el mapa o en la lista.", "Select one of your mechs on the map or in the list.", "Wähle einen deiner Mechs auf der Karte oder in der Liste.")))
	match b.phase:
		"move": _phase_move(sel)
		"fire": _phase_fire(sel)
		"phys": _phase_phys(sel)
	if sel != null and Battle.is_alive(sel): right_box.add_child(_unit_sheet(sel, true))
	var info: Variant = b.unit_by_id(b.ui.get("info")) if (b.ui.get("info") != null and not (b.ui.get("info") is String)) else null
	if info != null and Battle.is_alive(info) and (sel == null or not is_same(info, sel)):
		right_box.add_child(UIK.hsep())
		right_box.add_child(_unit_head(info))
		right_box.add_child(_unit_sheet(info, false))

func _mv_text(u: Dictionary) -> String:
	var j := Battle.jump_mp(u)
	return "PM %d/%d%s" % [Battle.walk_mp(u), Battle.run_mp(u), ("/%d" % j) if j else ""]

func _unit_head(u: Dictionary) -> Control:
	var h := UIK.hbox(10)
	if Battle.kind_of(u) == "":
		var tr := TextureRect.new(); tr.texture = UIGfx.mech_thumb(u.key, 112); tr.custom_minimum_size = Vector2(56, 56); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; h.add_child(tr)
	var v := UIK.vbox(0); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var nm := UIK.label(BattleCore.uname(u), "Brass"); nm.add_theme_color_override("font_color", UITheme.FRIEND if u.side == "p" else UITheme.ENEMY); v.add_child(nm)
	var sub := "%s · %s (%d/%d)" % [(UITr.t(str(u.d.get("v", ""))) if Battle.kind_of(u) == "inf" else "%d t" % int(u.d.t)), u.pilot.name, int(u.pilot.g), int(u.pilot.p)]
	v.add_child(UIK.label(sub, "Sub"))
	var st := ""
	if u.prone: st += T("caído", "prone", "am Boden") + " "
	if u.shut: st += T("apagado", "shut down", "abgeschaltet") + " "
	if u.unc: st += T("inconsciente", "unconscious", "bewusstlos") + " "
	if int(u.pilot.w) > 0: st += "%s %d " % [T("heridas", "wounds", "Wunden"), int(u.pilot.w)]
	if st != "": v.add_child(UIK.label(st.strip_edges(), "Warn"))
	h.add_child(v)
	h.add_child(UIK.label(_mv_text(u), "Sub"))
	return h

func _torso_row(u: Dictionary) -> Control:
	var v := UIK.vbox(2)
	var h := UIK.hbox(6)
	var l := UIK.btn("⟲ " + T("Torso", "Torso", "Torso"), func(): ctl.torso(-1), "sm"); l.disabled = int(u.get("tw", 0)) < 0; h.add_child(l)
	var r := UIK.btn(T("Torso", "Torso", "Torso") + " ⟳", func(): ctl.torso(1), "sm"); r.disabled = int(u.get("tw", 0)) > 0; h.add_child(r)
	var c := UIK.btn(T("Centrar", "Center", "Zentrieren"), func(): ctl.torso(0), "sm"); c.disabled = int(u.get("tw", 0)) == 0; h.add_child(c)
	v.add_child(h)
	var tw := int(u.get("tw", 0))
	v.add_child(UIK.label("%s %s (%s)" % [T("Torso", "Torso", "Torso"), (T("girado a la izquierda", "turned left", "nach links gedreht") if tw < 0 else T("girado a la derecha", "turned right", "nach rechts gedreht")) if tw != 0 else T("recto", "straight", "gerade"), T("gratis, un lado", "free, one side", "gratis, eine Seite")], "Sub"))
	return v

func _phase_move(sel: Variant) -> void:
	if sel != null and Battle.is_alive(sel):
		var mode: Variant = b.ui.get("mode")
		if sel.prone and not sel.done:
			right_box.add_child(UIK.btn(T("Levantarse", "Stand up", "Aufstehen"), func(): ctl.stand(), "pri"))
		elif not sel.done:
			var f := UIK.flow(6)
			var bw := UIK.btn(T("Caminar", "Walk", "Gehen"), func(): ctl.set_mode("walk"), "on" if mode == "walk" else ""); bw.disabled = Battle.walk_mp(sel) <= 0; f.add_child(bw)
			var br := UIK.btn(T("Correr", "Run", "Rennen"), func(): ctl.set_mode("run"), "on" if mode == "run" else ""); br.disabled = Battle.run_mp(sel) <= 0; f.add_child(br)
			if Battle.jump_mp(sel) > 0: f.add_child(UIK.btn(T("Saltar", "Jump", "Springen"), func(): ctl.set_mode("jump"), "on" if mode == "jump" else ""))
			f.add_child(UIK.btn(T("Quieto", "Stand still", "Stehen"), func(): ctl.still(), ""))
			if HexRules.is_edge(b.map, sel.q, sel.r): f.add_child(UIK.btn(T("Retirarse", "Retire", "Rückzug"), func(): ctl.retire_unit(), "dan"))
			right_box.add_child(f)
			if mode != null: right_box.add_child(_hint(T("Toca una casilla azul (el número es el coste en PM). Avanzar o retroceder en línea recta no cuesta giro; girar cuesta 1 PM por cada 60°.", "Tap a blue hex (the number is the MP cost). Moving straight ahead or back costs no turning; turning costs 1 MP per 60°.", "Tippe ein blaues Feld (die Zahl sind die BP-Kosten). Geradeaus oder rückwärts kostet keine Drehung; Drehen kostet 1 BP pro 60°.")))
		else:
			var f2 := UIK.flow(6)
			var rl := UIK.btn("⟲ " + T("Girar", "Turn", "Drehen"), func(): ctl.rot(-1), ""); rl.disabled = sel.mpLeft <= 0; f2.add_child(rl)
			var rr := UIK.btn(T("Girar", "Turn", "Drehen") + " ⟳", func(): ctl.rot(1), ""); rr.disabled = sel.mpLeft <= 0; f2.add_child(rr)
			if HexRules.is_edge(b.map, sel.q, sel.r): f2.add_child(UIK.btn(T("Retirarse", "Retire", "Rückzug"), func(): ctl.retire_unit(), "dan"))
			right_box.add_child(f2)
			right_box.add_child(_hint(T("Ya ha movido. Girar cuesta 1 PM.", "Already moved. Turning costs 1 MP.", "Bereits bewegt. Drehen kostet 1 BP.")))
	right_box.add_child(UIK.btn(T("Terminar movimiento ▶", "End movement ▶", "Bewegung beenden ▶"), func(): ctl.end_move(), "pri"))

func _pct(need: int) -> String:
	return "%d %%" % roundi(U.p2(need) * 100.0)

func _phase_fire(sel: Variant) -> void:
	if sel != null and Battle.is_alive(sel):
		var t: Variant = ctl.tgt_unit()
		if t != null and Battle.is_alive(t):
			var fi := ctl.fire_info(sel, t)
			if not fi.decls.is_empty():
				var dl := UIK.vbox(2)
				dl.add_child(UIK.label(T("Objetivos fijados", "Targets set", "Gesetzte Ziele"), "Sub"))
				for d in fi.decls:
					var r := UIK.hbox(6)
					r.add_child(UIK.label("%s (%s, %d %s)" % [d.name, T("principal", "primary", "primär") if d.primary else T("secundario", "secondary", "sekundär"), d.n, T("arma(s)", "weapon(s)", "Waffe(n)")], "", true))
					var id: Variant = d.t
					r.add_child(UIK.btn("✕", func(): ctl.undeclare_target(id), "sm"))
					dl.add_child(r)
				right_box.add_child(dl)
			if fi.secondary: right_box.add_child(UIK.label(T("Objetivo secundario: +1 a impactar si está al frente, +2 si no. Cada arma solo dispara a un objetivo.", "Secondary target: +1 to hit if in front, +2 otherwise. Each weapon fires at one target only.", "Sekundärziel: +1 auf Treffer im Frontbereich, sonst +2. Jede Waffe schießt nur auf ein Ziel."), "Warn", true))
			var side_name: String = {"front": T("frente", "front", "vorne"), "rear": T("espalda", "rear", "hinten")}.get(fi.side, T("flanco", "flank", "Flanke"))
			var hl := UIK.rich("%s [b][color=#e0675c]%s[/color][/b] · %d hex. · %s" % [T("Objetivo:", "Target:", "Ziel:"), BattleCore.uname(t) if t.has("d") else "?", fi.dist, side_name]); right_box.add_child(hl)
			for row in fi.rows:
				right_box.add_child(_weapon_row(sel, row))
			var heat_col := UITheme.ENEMY if fi.heat >= 14 else (UITheme.WARN if fi.heat >= 8 else UITheme.INK)
			var hv := UIK.hbox(8); hv.add_child(UIK.label(T("Calor previsto:", "Predicted heat:", "Voraussichtliche Hitze:"), "Sub"))
			var hl2 := UIK.label(str(maxi(0, fi.heat))); hl2.add_theme_color_override("font_color", heat_col); hv.add_child(hl2)
			hv.add_child(UIK.label("%s %.1f" % [T("· daño esperado", "· expected damage", "· erwarteter Schaden"), fi.exp], "Sub")); right_box.add_child(hv)
			var bb := UIK.hbox(6)
			bb.add_child(UIK.btn(T("Fijar fuego", "Set fire", "Feuer festlegen"), func(): ctl.declare(), "pri"))
			bb.add_child(UIK.btn(T("Quitar", "Clear", "Löschen"), func(): ctl.undeclare(), ""))
			right_box.add_child(bb)
		else:
			right_box.add_child(_hint(T("Toca un enemigo para elegir objetivo.", "Tap an enemy to pick a target.", "Tippe einen Feind, um ein Ziel zu wählen.")))
	var f := UIK.flow(6)
	f.add_child(UIK.btn(T("Fuego automático", "Auto fire", "Automatisches Feuer"), func(): ctl.auto_fire(), ""))
	f.add_child(UIK.btn(T("Resolver fuego ▶", "Resolve fire ▶", "Feuer auflösen ▶"), func(): ctl.resolve_fire(), "pri"))
	right_box.add_child(f)

func _weapon_row(a: Dictionary, row: Dictionary) -> Control:
	var W: Dictionary = RulesData.wpn[row.k]
	var th: Dictionary = row.th
	var card := UIK.card(false, 2)
	card.add_theme_stylebox_override("panel", UITheme.box(UITheme.BG2 if th.ok else UITheme.BG, UITheme.BRASS_D if row.on else UITheme.LINE, 1, 5, Vector4(8, 4, 8, 4)))
	var cb := UIK.cbox(card)
	var h := UIK.hbox(8)
	var chk := CheckBox.new(); chk.button_pressed = row.on; chk.disabled = not th.ok
	var i: int = row.i
	chk.toggled.connect(func(on: bool): ctl.toggle_weapon(i, on))
	h.add_child(chk)
	var info := "%s %s · %s · %s %d" % [UITr.t(str(W.n)), "[" + str(row.loc) + "]", ("%d %s" % [W.cl, T("mis.", "msl.", "Rak.")]) if W.get("cl", 0) else "%d %s" % [W.dmg, T("daño", "dmg", "Schaden")], T("calor", "heat", "Hitze"), W.heat]
	var other = row.used_by
	var rt := UIK.rich(info + ((" · " + T("ya apunta a otro", "aimed at another", "zielt auf anderes")) if (other != null and not row.on) else ""))
	rt.add_theme_font_size_override("normal_font_size", 16); h.add_child(rt)
	var pc := UIK.label(_pct(th.need) if th.ok else str(th.why), "Brass" if th.ok else "Sub"); h.add_child(pc)
	cb.add_child(h)
	if th.ok:
		var parts := ""
		for p in th.parts: parts += "%s %s%d  ·  " % [UITr.t(str(p[0])), "+" if p[1] > 0 else "", p[1]]
		var pl := UIK.label("%s %d+ · %s" % [T("Necesita", "Needs", "Braucht"), th.need, parts.trim_suffix("  ·  ")], "Sub", true); pl.add_theme_font_size_override("font_size", 13); cb.add_child(pl)
	return card

func _phase_phys(sel: Variant) -> void:
	if sel != null and Battle.is_alive(sel):
		var t: Variant = ctl.tgt_unit()
		if t != null:
			right_box.add_child(UIK.rich("%s [b][color=#e0675c]%s[/color][/b]" % [T("Objetivo:", "Target:", "Ziel:"), BattleCore.uname(t)]))
			var f := UIK.flow(6)
			var names := {"punch": T("Puñetazo", "Punch", "Schlag"), "kick": T("Patada", "Kick", "Tritt"), "push": T("Empujón", "Push", "Stoß"), "charge": T("Carga", "Charge", "Sturmangriff"), "dfa": T("Muerte desde el cielo", "Death from above", "Todessprung")}
			for o in ctl.phys_options(sel, t):
				var ty: String = o.type
				var bt := UIK.btn("%s %s" % [names[ty], _pct(o.th.need) if o.th.ok else str(o.th.why)], func(): ctl.phys_declare(ty), "on" if o.declared else "")
				bt.disabled = not o.th.ok; f.add_child(bt)
			f.add_child(UIK.btn(T("Quitar", "Clear", "Löschen"), func(): ctl.undeclare(), ""))
			right_box.add_child(f)
		else:
			right_box.add_child(_hint(T("Toca un enemigo adyacente.", "Tap an adjacent enemy.", "Tippe einen angrenzenden Feind.")))
	right_box.add_child(UIK.btn(T("Resolver cuerpo a cuerpo ▶", "Resolve melee ▶", "Nahkampf auflösen ▶"), func(): ctl.resolve_phys(), "pri"))

## ---------- apoyo aéreo ----------
func _build_air_card() -> void:
	if b.air.is_empty() or b.phase != "fire": return
	var card := UIK.card(true, 4)
	var cb := UIK.cbox(card)
	cb.add_child(UIK.label(T("Apoyo aéreo", "Air support", "Luftunterstützung"), "Brass"))
	var air_sel: Variant = b.ui.get("air")
	for f in b.air:
		var h := UIK.hbox(8)
		h.add_child(UIK.label("%s  %s · %s %d %% · %d %s · %d %s" % [f.d.n, f.pil.name, T("integridad", "integrity", "Integrität"), AirSupport.integrity(f), f.bombs, T("bombas", "bombs", "Bomben"), 2 - f.passes, T("pasadas", "passes", "Anflüge")], "Sub", true))
		var st := AirSupport.status_text(b, f)
		if st != "": h.add_child(UIK.label(st, "Sub"))
		else:
			var fid: Variant = f.id
			h.add_child(UIK.btn(T("Elige objetivo…", "Choose target…", "Ziel wählen…") if air_sel == f.id else T("Pasada de ataque", "Strafing run", "Angriffsanflug"), func(): ctl.air_select(fid), "on" if air_sel == f.id else "sm"))
		cb.add_child(h)
	if air_sel != null:
		cb.add_child(UIK.label(T("Toca el hexágono objetivo y elige la dirección de la pasada: se ataca ese hexágono y los dos contiguos en la línea de vuelo (se ven marcados). El fuego amigo es posible. Toca de nuevo el objetivo o pulsa Atacar para confirmar.", "Tap the target hex and choose the strafing direction: that hex and the two next to it along the flight line are attacked (shown highlighted). Friendly fire is possible. Tap the target again or press Attack to confirm.", "Tippe das Zielfeld und wähle die Anflugrichtung: Das Feld und die zwei angrenzenden auf der Flugbahn werden angegriffen (markiert). Eigenbeschuss ist möglich. Tippe das Ziel erneut oder drücke Angriff."), "Sub", true))
		var dh := UIK.hbox(4)
		for i in 6:
			var di := i
			dh.add_child(UIK.btn(AirSupport.ARROWS[i], func(): ctl.air_set_dir(di), "on" if int(b.ui.get("airDir", 0)) == i else "sm"))
		cb.add_child(dh)
		var ah := UIK.hbox(6)
		var go := UIK.btn(T("Atacar", "Attack", "Angriff"), func(): ctl.air_go(), "smpri"); go.disabled = b.ui.get("airT") == null; ah.add_child(go)
		ah.add_child(UIK.btn(T("Cancelar", "Cancel", "Abbrechen"), func(): ctl.air_cancel(), "sm"))
		cb.add_child(ah)
	right_box.add_child(card)

## ---------- hoja de registro ----------
func _unit_sheet(u: Dictionary, own: bool) -> Control:
	var v := UIK.vbox(4)
	var kd := Battle.kind_of(u)
	if kd != "":
		v.add_child(_kind_sheet(u))
		return v
	var hb := UIK.hbox(8)
	hb.add_child(UIK.label("%s %d" % [T("Calor", "Heat", "Hitze"), u.heat], "Sub"))
	var hbar := HeatBar.new(); hbar.heat = u.heat; hb.add_child(hbar)
	v.add_child(hb)
	var sheets := UIK.hbox(6)
	var arm := UIK.vbox(0); arm.add_child(UIK.label(T("Blindaje", "Armor", "Panzerung"), "Sub")); arm.add_child(RecordSheet.new().setup(u.key, u, "ar", _sheet_scale)); arm.add_child(RecordSheet.new().setup(u.key, u, "rear", _sheet_scale))
	var ist := UIK.vbox(0); ist.add_child(UIK.label(T("Estructura", "Structure", "Struktur"), "Sub")); ist.add_child(RecordSheet.new().setup(u.key, u, "is", _sheet_scale))
	sheets.add_child(arm); sheets.add_child(ist)
	v.add_child(sheets)
	# munición
	var am: Array = u.d.get("am", [])
	if not am.is_empty():
		var parts: Array = []
		for i in am.size(): parts.append("%s ×%d%s" % [UITr.t(str(RulesData.wpn[am[i][0]].n)), u.ammo[i], " ✕" if u.gone.get(am[i][1], false) else ""])
		v.add_child(UIK.label("%s: %s" % [T("Munición", "Ammo", "Munition"), " · ".join(parts)], "Sub", true))
	# armas
	var wl := UIK.vbox(1)
	for i in u.d.wp.size():
		var k: String = u.d.wp[i][0]; var W: Dictionary = RulesData.wpn[k]
		var ok := Battle.weapon_ok(u, i)
		var l := UIK.label("%s [%s] · %s · %s %d%s" % [UITr.t(str(W.n)), u.d.wp[i][1], ("%d %s" % [W.cl, T("mis.", "msl.", "Rak.")]) if W.get("cl", 0) else "%d" % W.dmg, T("calor", "heat", "Hitze"), W.heat, "" if ok else "  ✕ " + T("destruida", "destroyed", "zerstört")], "Sub" if ok else "Bad", true)
		l.add_theme_font_size_override("font_size", 14); wl.add_child(l)
	v.add_child(wl)
	return v

func _kind_sheet(u: Dictionary) -> Control:
	var v := UIK.vbox(2)
	if Battle.kind_of(u) == "inf":
		v.add_child(UIK.label("%s %d / %d · %s %d %%" % [T("Soldados", "Troopers", "Soldaten"), u.n, u.d.n0, T("estado", "state", "Zustand"), roundi(b.hp_of(u) * 100.0)], "Sub"))
	else:
		var names := {"F": T("Frente", "Front", "Front"), "L": T("Izq.", "Left", "Links"), "R": T("Der.", "Right", "Rechts"), "B": T("Atrás", "Rear", "Heck"), "T": T("Torreta", "Turret", "Turm")}
		for l in u.ar:
			var h := UIK.hbox(6); h.add_child(UIK.label("%s  %s %d · %s %d" % [names.get(l, l), T("blindaje", "armor", "Panzerung"), u.ar[l], T("estruct.", "struct.", "Struktur"), u["is"].get(l, 0)], "Sub")); v.add_child(h)
		v.add_child(UIK.label("%s %d" % [T("Motriz", "Motive", "Antrieb"), u.get("mot", 0)], "Sub"))
	for i in u.d.wp.size():
		var k: String = u.d.wp[i][0]; var W: Dictionary = RulesData.wpn[k]
		var ok := Battle.weapon_ok(u, i)
		var l := UIK.label("%s · %s%s" % [UITr.t(str(W.n)), ("%d %s" % [W.cl, T("mis.", "msl.", "Rak.")]) if W.get("cl", 0) else "%d" % W.dmg, "" if ok else " ✕"], "Sub" if ok else "Bad"); l.add_theme_font_size_override("font_size", 14); v.add_child(l)
	return v

## ---------- barra de órdenes ----------
func _build_orders() -> void:
	UIK.clear(orders_box)
	var panel: Control = orders_box.get_parent().get_parent().get_parent()
	var vis := b.phase != "over" and ctl.orders_enabled() and not ctl.orderable_units().is_empty()
	panel.visible = vis
	if not vis: return
	for u in ctl.orderable_units():
		var c := UIK.vbox(1)
		var cur := ctl.order_of(u)
		var l := UIK.label("%s %d %%" % [u.d.n, roundi(b.hp_of(u) * 100.0)], "Sub"); l.add_theme_font_size_override("font_size", 14); c.add_child(l)
		var r := UIK.hbox(2)
		for o in BattleController.ORDS:
			var key: String = o[0]
			if key == "man" and ctl.order_locked(u): continue
			var bt := UIK.btn(BattleController.order_name(key).substr(0, 3), func(): ctl.set_order(u.id, key), "on" if cur == key else "sm")
			bt.tooltip_text = BattleController.order_name(key)
			r.add_child(bt)
		c.add_child(r)
		orders_box.add_child(c)

## ---------- ventanas modales ----------
func _modal(title: String, content: Control, opts := {}) -> ModalWindow:
	var m := ModalWindow.make(title, content, opts)
	if AppShell.instance != null:
		AppShell.instance.modal_layer.add_child(m); AppShell.instance.modals.append(m)
	else:
		modal_layer.add_child(m)
	modals.append(m)
	m.closed.connect(func(): modals.erase(m))
	return m

func close_modals() -> void:
	for m in modals.duplicate():
		if is_instance_valid(m): m.queue_free()
	modals.clear()

func _on_report(ev: Array, over: bool) -> void:
	var scroll_content := BattleReport.build(ev, true)
	_modal(T("Tiradas", "Rolls", "Würfe"), scroll_content, {"lock": true, "width": 900, "buttons": [
		{"text": T("Informe de misión ▶", "Mission report ▶", "Missionsbericht ▶") if over else T("Continuar ▶", "Continue ▶", "Weiter ▶"), "kind": "pri", "cb": func(): ctl.continue_report()}]})

func show_last_rolls() -> void:
	if ctl.last_ev.is_empty():
		AppShell.toast(T("Todavía no hay tiradas.", "No rolls yet.", "Noch keine Würfe."), "info") if AppShell.instance else print("sin tiradas")
		return
	_modal(T("Últimas tiradas", "Last rolls", "Letzte Würfe"), BattleReport.build(ctl.last_ev, false), {"width": 900})

func _on_prep(rows: Array) -> void:
	var v := UIK.vbox(8)
	v.add_child(UIK.label(T("Antes de combatir, tu compañía pone a prueba su pericia.", "Before the fight, your company tests its skills.", "Vor dem Kampf prüft deine Kompanie ihr Können."), "Sub", true))
	for r in rows:
		var t: Dictionary = r.t
		var line: String = t.get("line", "") if t.get("line", "") != "" else "[b]%s[/b] · %s: %d [i](necesita %d)[/i] → %s" % [t.w.get("name", ""), t.sk, t.r.roll, t.r.need, "éxito" if t.ok else "fallo"]
		var c := UIK.card(false, 2)
		UIK.cbox(c).add_child(UIK.rich(line)); UIK.cbox(c).add_child(UIK.label(str(r.x), "Sub", true)); v.add_child(c)
	_modal(T("Pruebas previas", "Pre-battle tests", "Vorab-Proben"), v, {"width": 760})

func _on_air_report(lines: Array) -> void:
	var v := UIK.vbox(6)
	for l in lines: v.add_child(UIK.rich(str(l)))
	_modal(T("Pasada de ataque", "Strafing run", "Angriffsanflug"), v, {"lock": true, "width": 720, "buttons": [{"text": T("Continuar", "Continue", "Weiter"), "kind": "pri", "cb": func(): ctl.air_continue()}]})

func _on_result(res: String, lines: Array) -> void:
	_show_result_modal(res, lines)

func _show_result_modal(res: String, lines: Array) -> void:
	var titles := {"win": T("Victoria", "Victory", "Sieg"), "lose": T("Derrota", "Defeat", "Niederlage"), "retreat": T("Retirada", "Retreat", "Rückzug"), "timeout": T("Tiempo agotado", "Time out", "Zeit abgelaufen")}
	var v := UIK.vbox(6)
	v.add_child(UIK.label("%s · %s" % [T("Informe de misión", "Mission report", "Missionsbericht"), b.mission.get("n", "")], "Sub"))
	for l in lines:
		var rt := UIK.rich(UITr.t(str(l)))
		v.add_child(rt)
	var fin := func(): ctl.finish()
	_modal(titles.get(res, res), v, {"lock": true, "width": 860, "buttons": [{"text": T("Volver al hub", "Back to the hub", "Zurück zur Zentrale"), "kind": "pri", "cb": fin}]})

func show_menu() -> void:
	var v := UIK.vbox(8)
	v.add_child(UIK.label(T("¿Qué quieres hacer?", "What do you want to do?", "Was möchtest du tun?"), "Sub"))
	_modal(T("Menú de batalla", "Battle menu", "Kampfmenü"), v, {"width": 520, "buttons": [
		{"text": T("Retirar a todos", "Withdraw all", "Alle zurückziehen"), "kind": "dan", "cb": func(): ctl.abandon()},
		{"text": T("Seguir", "Continue", "Weiter"), "cb": Callable()}]})

func show_orders() -> void:
	if not ctl.orders_enabled():
		return
	var v := UIK.vbox(6)
	v.add_child(UIK.label(T("Tu mech siempre lo mandas tú. Las demás unidades pueden actuar solas: Agresivo ataca al enemigo más cercano, Defensivo se queda cerca de ti, Apoyo cubre al que mandas y Retirada huye hacia el borde del mapa.", "You always command your own mech. The other units can act on their own: Aggressive hits the nearest enemy, Defensive stays near you, Support covers whoever you command and Retreat runs for the map edge.", "Deinen Mech führst du immer selbst. Die anderen Einheiten können selbstständig handeln."), "Sub", true))
	var us := ctl.orderable_units()
	if us.is_empty(): v.add_child(UIK.label(T("No tienes más unidades.", "You have no other units.", "Du hast keine weiteren Einheiten."), "Sub"))
	for u in us:
		var items: Array = []
		for o in BattleController.ORDS:
			if o[0] == "man" and ctl.order_locked(u): continue
			items.append([o[0], BattleController.order_name(o[0])])
		var uid: int = u.id
		var opt := UIK.option(items, ctl.order_of(u), func(val): ctl.set_order(uid, str(val)))
		var r := UIK.hbox(10); r.add_child(UIK.label("%s  %d %%" % [BattleCore.uname(u), roundi(b.hp_of(u) * 100.0)], "", true)); r.add_child(opt); v.add_child(r)
	_modal(T("Órdenes a tus unidades", "Orders to your units", "Befehle an deine Einheiten"), v, {"width": 720, "buttons": [{"text": T("Hecho", "Done", "Fertig"), "kind": "pri"}]})
