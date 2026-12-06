class_name PlanetaryScreen
extends RefCounted
## Lanzas y campaña planetaria (48-planetaria.js): gestor de lanzas (asignar mechs, mando, modo auto/manual) y mapa planetario con
## nodos, fuerzas visibles, órdenes, turnos y choques (auto-resolver BattleForce o jugar el combate táctico).
static var win: SWC.Win = null
static var sel_lance: Variant = null

class PlanetMap extends Control:
	signal picked(id: int)
	var P: Dictionary = {}
	func setup(plan: Dictionary) -> void:
		P = plan; custom_minimum_size = Vector2(760, 470); mouse_filter = Control.MOUSE_FILTER_STOP; queue_redraw()
	func _pt(n: Dictionary) -> Vector2:
		return Vector2(30 + float(n["x"]) / 100.0 * (size.x - 60), 30 + float(n["y"]) / 62.0 * (size.y - 60))
	func _gui_input(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			for n in P["nodes"]:
				if _pt(n).distance_to(e.position) < 22: picked.emit(int(n["id"])); return
	func _draw() -> void:
		if P.is_empty(): return
		var vis := Planetary.visible(); var font := UITheme.font("bold")
		draw_rect(Rect2(Vector2.ZERO, size), Color("142029"))
		for n in P["nodes"]:
			for a in n["adj"]:
				if int(a) > int(n["id"]): draw_line(_pt(n), _pt(P["nodes"][int(a)]), Color("3a4f61"), 3.0)
		for n in P["nodes"]:
			var p := _pt(n); var id := int(n["id"])
			var col := UITheme.FRIEND if n["own"] == "p" else (UITheme.ENEMY if n["own"] == "e" else Color("7d8a94"))
			if not vis.has(id) and n["own"] != "p": col = col.darkened(0.55)
			var r := 17.0 if n["t"] in ["cap", "port"] else 13.0
			if n["t"] == "cap": draw_colored_polygon(PackedVector2Array([p + Vector2(0, -r - 4), p + Vector2(r + 4, 0), p + Vector2(0, r + 4), p + Vector2(-r - 4, 0)]), col)
			elif n["t"] == "port": draw_rect(Rect2(p - Vector2(r, r), Vector2(r, r) * 2), col)
			else: draw_circle(p, r, col)
			if int(P["sel"]) == id: draw_arc(p, r + 6, 0, TAU, 28, UITheme.BRASS, 3.0)
			draw_string(font, p + Vector2(-30, r + 18), str(n["n"]), HORIZONTAL_ALIGNMENT_CENTER, 60, 13, Color("c8d2d9"))
			if vis.has(id):
				var fs := Planetary.forces_at(id)
				if not fs.is_empty(): draw_string(font, p + Vector2(-8, 5), "×%d" % fs.size(), HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color("fff0ee"))
			var ls := Planetary.lance_at(id)
			if not ls.is_empty():
				draw_circle(p + Vector2(r, -r), 9, UITheme.BRASS); draw_string(font, p + Vector2(r - 4, -r + 5), str(ls.size()), HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color("101922"))

# ---------------------------------------------------------------- gestor de lanzas
static func lances() -> SWC.Win:
	return SWC.win(SWC.T("Lanzas", "Lances", "Lanzen"), func(w): lance_manager(w.box, func(): w.refresh()), {"width": 1000})

static func lance_manager(box: VBoxContainer, changed: Callable) -> void:
	var s := GameState.s
	var L := Planetary.lc_get()
	box.add_child(UIK.label(SWC.T("Cada lanza lleva varios mechs y un comandante. En modo manual decides cada choque; en auto se resuelve solo.", "Each lance carries several mechs and a commander. In manual mode you decide each clash; in auto it resolves itself.", "Jede Lanze führt mehrere Mechs und einen Kommandeur. Manuell entscheidest du jeden Zusammenstoß; im Automodus läuft er selbst ab."), "Sub", true))
	for l in L:
		var ld: Dictionary = l
		var card := UIK.card(); var cb := UIK.cbox(card)
		var h := UIK.hbox(10)
		var t := UIK.label("%s · %d mechs · %s %d · PG %d %%" % [str(ld["n"]), Planetary.lc_mechs(ld).size(), SWC.T("valor", "rating", "Wert"), Planetary.lc_rating(ld), roundi(Planetary.lc_hp(ld) * 100.0)], "H3"); t.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(t)
		var mb := UIK.btn("Auto" if ld["mode"] == "auto" else SWC.T("Manual", "Manual", "Manuell"), func(): Planetary.set_mode(ld["id"], "manual" if ld["mode"] == "auto" else "auto"); changed.call(), "sm"); mb.name = "Mode_%s" % str(ld["id"])
		h.add_child(mb)
		var db := UIK.btn(SWC.T("Disolver", "Disband", "Auflösen"), func(): Planetary.lc_disband(ld["id"]); changed.call(), "sm"); db.disabled = not Planetary.lc_mechs(ld).is_empty(); h.add_child(db)
		cb.add_child(h)
		var fl := UIK.flow(6)
		for m in Planetary.lc_mechs(ld): fl.add_child(UIK.chip(RulesAdapter.mech_name(m)))
		cb.add_child(fl)
		box.add_child(card)
	var ac := UIK.card(); var ab := UIK.cbox(ac)
	ab.add_child(UIK.label(SWC.T("Asignar mechs", "Assign mechs", "Mechs zuweisen"), "H3"))
	for m in s["mechs"]:
		var md: Dictionary = m
		var items: Array = [["", SWC.T("— reserva —", "— reserve —", "— Reserve —")]]
		for l in L: items.append([str(l["id"]), str(l["n"])])
		var cur := ""
		for l in L: if (l["mechs"] as Array).has(md["id"]): cur = str(l["id"])
		var row := UIK.hbox(10)
		var nl := UIK.label(RulesAdapter.mech_name(md), ""); nl.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row.add_child(nl)
		var o := UIK.option(items, cur, func(v): Planetary.lc_assign(md["id"], v if str(v) != "" else null); changed.call()); o.name = "Assign_%s" % str(md["id"]); row.add_child(o)
		ab.add_child(row)
	var nb := UIK.btn(SWC.T("Nueva lanza", "New lance", "Neue Lanze"), func(): Planetary.lc_add(); changed.call(), "sm", "plus"); nb.name = "NewLance"
	ab.add_child(nb)
	box.add_child(ac)

# ---------------------------------------------------------------- campaña
static func open() -> SWC.Win:
	if not (GameState.s.get("plan") is Dictionary):
		AppShell.toast(SWC.T("No hay campaña planetaria en curso.", "No planetary campaign in progress.", "Keine planetare Kampagne im Gange."), "warn"); return null
	if win != null and is_instance_valid(win.modal): win.close()
	win = SWC.win(SWC.T("Campaña planetaria", "Planetary campaign", "Planetare Kampagne"), func(w): _build(w), {"width": 1500, "lock": true})
	return win

static func _build(w: SWC.Win) -> void:
	var P: Variant = GameState.s.get("plan")
	if not (P is Dictionary): w.close(); return
	var box := w.box
	var head := UIK.hbox(14)
	head.add_child(UIK.label("%s %d/%d" % [SWC.T("Turno", "Turn", "Zug"), int(P["turn"]), int(P["max"])], "H3"))
	head.add_child(UIK.chip("%s: %d" % [SWC.T("Mundos tomados", "Worlds taken", "Eroberte Welten"), int(P["capt"])], UITheme.FRIEND))
	head.add_child(UIK.spacer())
	var tb := UIK.btn(SWC.T("Terminar turno", "End turn", "Zug beenden"), func(): turn(w), "pri", "wait"); tb.name = "TurnBtn"; head.add_child(tb)
	box.add_child(head)
	var cols := HBoxContainer.new(); cols.add_theme_constant_override("separation", 16); cols.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var pm := PlanetMap.new(); pm.name = "Map"; pm.setup(P)
	pm.picked.connect(func(id: int): Planetary.sel_node(id); w.refresh())
	var pp := PanelContainer.new(); pp.theme_type_variation = "CardHi"; pp.add_child(pm); pp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cols.add_child(pp)
	var rc := UIK.vbox(8); rc.custom_minimum_size = Vector2(430, 0)
	var n: Dictionary = P["nodes"][int(P["sel"])]
	var ic := UIK.card(); var ib := UIK.cbox(ic)
	ib.add_child(UIK.label("%s · %s" % [str(n["n"]), {"cap": SWC.T("Capital", "Capital", "Hauptstadt"), "port": SWC.T("Puerto", "Port", "Hafen"), "city": SWC.T("Ciudad", "City", "Stadt"), "fact": SWC.T("Fábrica", "Factory", "Fabrik"), "mine": SWC.T("Mina", "Mine", "Mine"), "pass": SWC.T("Paso", "Pass", "Pass"), "plain": SWC.T("Llanura", "Plain", "Ebene")}.get(str(n["t"]), str(n["t"]))], "Brass"))
	var vis := Planetary.visible()
	var fs := Planetary.forces_at(int(n["id"]))
	if vis.has(int(n["id"])) and not fs.is_empty():
		var cnt := 0
		for f in fs: cnt += Planetary.bf_alive(f["els"]).size()
		ib.add_child(UIK.label(SWC.T("Fuerzas enemigas: %d elementos", "Enemy forces: %d elements", "Feindliche Kräfte: %d Elemente") % cnt, "Bad"))
	elif not vis.has(int(n["id"])): ib.add_child(UIK.label(SWC.T("Sin información: fuera de tu alcance de sensores.", "No information: out of sensor range.", "Keine Information: außerhalb der Sensorreichweite."), "Sub"))
	rc.add_child(ic)
	for l in Planetary.lc_live():
		var ld: Dictionary = l
		var card := UIK.card(); var cb := UIK.cbox(card)
		var o: Dictionary = ld.get("order", {"t": "hold"})
		cb.add_child(UIK.label("%s · %s · %s" % [str(ld["n"]), str(P["nodes"][int(ld["at"])]["n"]), {"hold": SWC.T("mantiene", "holding", "hält"), "seek": SWC.T("busca", "seeking", "sucht"), "defend": SWC.T("defiende", "defending", "verteidigt"), "retreat": SWC.T("se retira", "retreating", "zieht sich zurück"), "go": SWC.T("en marcha", "moving", "unterwegs")}.get(str(o["t"]), str(o["t"]))], "Brass"))
		var fl := UIK.flow(6)
		for t in [["hold", SWC.T("Mantener", "Hold", "Halten")], ["seek", SWC.T("Buscar", "Seek", "Suchen")], ["defend", SWC.T("Defender", "Defend", "Verteidigen")], ["retreat", SWC.T("Retirada", "Retreat", "Rückzug")]]:
			var tt: String = t[0]
			var b := UIK.btn(str(t[1]), func(): Planetary.set_order(ld["id"], tt); w.refresh(), "smpri" if o["t"] == tt else "sm"); b.name = "Order_%s_%s" % [str(ld["id"]), tt]
			fl.add_child(b)
		var gb := UIK.btn(SWC.T("Ir al nodo elegido", "Go to selected node", "Zum gewählten Knoten"), func(): Planetary.go_to(ld["id"], int(P["sel"])); w.refresh(), "sm"); gb.name = "Go_%s" % str(ld["id"])
		fl.add_child(gb); cb.add_child(fl); rc.add_child(card)
	var lg := UIK.card(); var lb := UIK.cbox(lg)
	for l in P["log"].slice(0, 6): lb.add_child(UIK.label(UITr.t(SWC.plain(str(l))), "Sub", true))
	rc.add_child(lg)
	cols.add_child(rc); box.add_child(cols)

## Resuelve el turno: bucle sobre clash_next() mostrando informes y elecciones
static func turn(w: SWC.Win) -> void:
	_handle(Planetary.turn(), w)

static func _handle(r: Dictionary, w: SWC.Win) -> void:
	match str(r.get("kind", "")):
		"report":
			SWC.win(SWC.T("Informe del choque", "Clash report", "Gefechtsbericht"), func(rw):
				rw.box.add_child(SWC.lines_box(r["lines"]))
				var b := UIK.btn(SWC.T("Continuar", "Continue", "Weiter"), func(): rw.close(); _handle(Planetary.clash_next(), w), "pri"); b.name = "ClashOk"; rw.box.add_child(b), {"width": 820, "lock": true})
		"choose":
			var n: Dictionary = r["node"]
			SWC.win("%s %s" % [SWC.T("Choque en", "Clash at", "Gefecht bei"), str(n["n"])], func(cw):
				cw.box.add_child(UIK.label(SWC.T("%d elementos enemigos. Ataca: %s.", "%d enemy elements. Attacker: %s.", "%d feindliche Elemente. Angreifer: %s.") % [int(r["enemy_mechs"]), SWC.T("tú", "you", "du") if r["attacker"] == "p" else SWC.T("el enemigo", "the enemy", "der Feind")], "", true))
				var row := UIK.hbox(10)
				var ab := UIK.btn(SWC.T("Auto-resolver (BattleForce)", "Auto-resolve (BattleForce)", "Automatisch (BattleForce)"), func(): cw.close(); _handle(Planetary.resolve_clash(r["clash"]), w), "pri"); ab.name = "AutoResolve"; row.add_child(ab)
				var pb := UIK.btn(SWC.T("Jugar el combate", "Play the battle", "Gefecht spielen"), func(): cw.close(); play(r["clash"]), "sm", "target"); pb.name = "PlayClash"; pb.disabled = not r["can_play"]; row.add_child(pb)
				cw.box.add_child(row), {"width": 760, "lock": true})
		"turn_end":
			SWC.save(); w.refresh()
		"win", "conq_win", "fail", "conq_fail":
			w.close(); SWC.save(); AppShell.refresh()
			SWC.win({"win": SWC.T("Victoria", "Victory", "Sieg"), "conq_win": SWC.T("¡Mundo conquistado!", "World conquered!", "Welt erobert!")}.get(str(r["kind"]), SWC.T("Campaña perdida", "Campaign lost", "Kampagne verloren")), func(rw):
				rw.box.add_child(SWC.lines_box(r.get("lines", [UITr.t(str(r.get("msg", "")))])))
				var b := UIK.btn(SWC.T("Continuar", "Continue", "Weiter"), func(): rw.close(), "pri"); b.name = "EndOk"; rw.box.add_child(b), {"width": 820, "lock": true})
		_:
			w.refresh()

## Combate táctico de un choque: lo monta el módulo battle (hook `ui:planetary_battle` [choque]); si nadie lo atiende, se auto-resuelve.
static func play(clash: Dictionary) -> void:
	if bool(Hooks.first("ui:planetary_battle", [clash])): return
	AppShell.toast(SWC.T("El combate táctico no está enlazado: se auto-resuelve.", "Tactical combat is not linked: auto-resolving.", "Taktischer Kampf nicht verknüpft: automatische Auflösung."), "info")
	if win != null: _handle(Planetary.resolve_clash(clash), win)

static func section(ctx: Dictionary) -> Control:
	var card := UIK.card(); var cb := UIK.cbox(card)
	var left := UIK.vbox(2)
	left.add_child(UIK.label(SWC.T("Lanzas y campaña planetaria", "Lances and planetary campaign", "Lanzen und planetare Kampagne"), "H3"))
	left.add_child(UIK.label("%d %s · %d %s" % [Planetary.lc_live().size(), SWC.T("lanzas", "lances", "Lanzen"), Politics.regs(), SWC.T("regimientos", "regiments", "Regimenter")], "Sub"))
	var row := UIK.hbox(8)
	var b := UIK.btn(SWC.T("Gestionar lanzas", "Manage lances", "Lanzen verwalten"), func(): lances(), "smpri"); b.name = "OpenLances"; row.add_child(b)
	if GameState.s.get("plan") is Dictionary:
		var pb := UIK.btn(SWC.T("Campaña en curso", "Campaign in progress", "Laufende Kampagne"), func(): open(), "sm"); pb.name = "OpenPlan"; row.add_child(pb)
	cb.add_child(UIK.rowh(left, row))
	return card
