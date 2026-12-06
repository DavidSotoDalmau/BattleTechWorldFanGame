class_name RaidScreen
extends CombatFrame
## Pantalla del mapa urbano de una incursión (rcBuildView/rcDraw/rcUI): cruzar la ciudad a pie hasta el hangar, la DropShip o el centro
## de control esquivando patrullas. La lógica es Raids (Raids.rc).
var map: RaidMap

static func open() -> RaidScreen:
	var s := RaidScreen.new()
	CombatFrame.show_screen(s, "raid")
	return s

## tras un combate a pie ganado: se sigue por la ciudad (rccont)
static func resume_after_fight() -> void:
	AppShell.close_modals()
	if Raids.rc == null: return
	var s := RaidScreen.new(); s.set_meta("enemy_phase", true)
	CombatFrame.show_screen(s, "raid")

func _ready() -> void:
	build_frame(false)
	name = "RaidScreen"
	map = RaidMap.new(); map.set_anchors_preset(Control.PRESET_FULL_RECT); map_host.add_child(map)
	map.cell_tapped.connect(_tap)
	menu_btn.pressed.connect(_menu)
	refresh()
	if get_meta("enemy_phase", false):
		var r := Raids.enemy_phase()
		_after(r)

func _R() -> Dictionary:
	return Raids.rc

func refresh() -> void:
	if Raids.rc == null: return
	var rc := _R(); var S := EcoUI.st(); var R: Dictionary = S["raid"]
	h1.text = EcoUI.T("Incursión · turno %d/%d", "Raid · turn %d/%d", "Überfall · Runde %d/%d") % [int(rc["turn"]), int(rc["max"])]
	h2.text = EcoUI.T("Piratas", "Pirates", "Piraten") if R["kind"] == "pir" else EcoWorld.fac_name(R["foe"])
	map.queue_redraw()
	UIK.clear(sheet)
	var b := Raids.bfs(rc["g"], rc["pl"]["x"], rc["pl"]["y"]); var path = Raids.path_to_dest(); var pc = Company.pc_w()
	sheet.add_child(EcoUI.note(EcoUI.T("Llega a uno de los tres puntos marcados. Los círculos rojos son patrullas enemigas: si te alcanzan, hay combate a pie. Cada turno avanzas hasta %d casillas.", "Reach one of the three marked points. The red circles are enemy patrols: if they catch you there is a foot fight. Each turn you advance up to %d cells.", "Erreiche einen der drei markierten Punkte. Die roten Kreise sind feindliche Patrouillen: Erwischen sie dich, gibt es einen Fußkampf. Pro Runde ziehst du bis zu %d Felder weit.") % int(rc["mp"])))
	for k in ["hg", "ds", "cc"]:
		var d: Dictionary = rc["doors"][k]; var n: int = b["d"][d["y"]][d["x"]]
		var c := UIK.card(); var cb := UIK.cbox(c); c.name = "Door_" + k
		var sb := c.get_theme_stylebox("panel").duplicate() as StyleBoxFlat; sb.border_width_left = 4; sb.border_color = ERaids.RKC[k]; c.add_theme_stylebox_override("panel", sb)
		var v := UIK.vbox(2); v.add_child(UIK.label(ERaids.door_name(k), "H3")); v.add_child(UIK.label(ERaids.door_desc(k), "Sub", true))
		cb.add_child(UIK.rowh(v, UIK.label(EcoUI.T("sin ruta", "no route", "kein Weg") if n < 0 else EcoUI.T("a %d casilla(s)", "%d cell(s) away", "%d Feld(er) entfernt") % n, "Bad" if n < 0 else "Sub")))
		sheet.add_child(c)
	sheet.add_child(EcoUI.note(EcoUI.T("Patrullas: %d · %s%s", "Patrols: %d · %s%s", "Patrouillen: %d · %s%s") % [rc["pats"].size(), pc["name"] if pc != null else "?", (" · " + EcoUI.T("%d herida(s)", "%d wound(s)", "%d Verletzung(en)") % int(pc["w"])) if pc != null and int(pc["w"]) > 0 else ""]))
	var pl := EcoUI.note(EcoUI.T("Destino a %d casilla(s) · %d turno(s). Toca de nuevo el destino o pulsa Mover.", "Destination %d cell(s) away · %d turn(s). Tap the destination again or press Move.", "Ziel %d Feld(er) entfernt · %d Runde(n). Tippe das Ziel erneut an oder drücke Bewegen.") % [path.size(), ceili(float(path.size()) / float(rc["mp"]))] if path != null else EcoUI.T("Toca una casilla de la calle para elegir destino.", "Tap a street cell to choose a destination.", "Tippe auf ein Straßenfeld, um ein Ziel zu wählen.")); pl.name = "PathLabel"
	sheet.add_child(pl)
	var row := UIK.flow(8)
	var mb := UIK.btn(EcoUI.T("Mover", "Move", "Bewegen"), func(): do_move(), "pri"); mb.name = "Move"; mb.disabled = path == null
	var wb := UIK.btn(EcoUI.T("Esperar", "Wait", "Warten"), func(): do_wait(), "sm"); wb.name = "Wait"
	row.add_child(mb); row.add_child(wb)
	var here = Raids.door_at(rc["pl"]["x"], rc["pl"]["y"])
	if here != null:
		var eb := UIK.btn(EcoUI.T("Entrar: %s", "Enter: %s", "Betreten: %s") % ERaids.door_name(here), func(): ERaids.door_modal(here), "sm"); eb.name = "Enter"; row.add_child(eb)
	sheet.add_child(row)

func _tap(x: int, y: int) -> void:
	var rc := _R()
	if rc == null or rc["over"]: return
	if rc["dest"] != null and rc["dest"]["x"] == x and rc["dest"]["y"] == y and Raids.path_to_dest() != null:
		do_move(); return
	var ok := Raids.tap(x, y)
	if not ok: AppShell.toast(EcoUI.T("No hay ruta hasta ahí.", "There is no route there.", "Dorthin gibt es keinen Weg."), "warn")
	refresh()

func do_move() -> void:
	if Raids.rc == null: return
	_after(Raids.move())

func do_wait() -> void:
	if Raids.rc == null: return
	_after(Raids.wait())

## Resultado de un movimiento o fase enemiga: {state: fight|door|moved|over|none}
func _after(r: Dictionary) -> void:
	match str(r.get("state", "none")):
		"fight":
			SaveManager.autosave()
			AppShell.toast(EcoUI.T("¡Una patrulla te alcanza! Combate a pie.", "A patrol catches you! Foot fight.", "Eine Patrouille erwischt dich! Fußkampf."), "warn")
		"door":
			refresh(); ERaids.door_modal(str(r["k"]))
		"over":
			ERaids.end_report(Raids.last_end)
		_:
			refresh()

func _menu() -> void:
	var box := UIK.vbox(10); box.add_child(LangSelector.new())
	AppShell.open_modal(EcoUI.T("Menú de la incursión", "Raid menu", "Überfallmenü"), box, {"buttons": [
		{"text": EcoUI.T("Abandonar la misión", "Abandon the mission", "Einsatz abbrechen"), "kind": "dan", "cb": func(): ERaids.end_report(Raids.abort())},
		{"text": EcoUI.T("Seguir", "Resume", "Weiter"), "cb": Callable()}]})
