class_name AeroBattle
extends CombatFrame
## Pantalla del combate aeroespacial por turnos (atBuildView/atUI de 32-aerotech.js). La lógica es Aero (Aero.at).
const NAV_P := Color("5d9be0")
const NAV_E := Color("e0675c")
const NAV_C := Color("5fb3a0")

static func open() -> AeroBattle:
	var s := AeroBattle.new()
	CombatFrame.show_screen(s, "aero")
	return s

func _ready() -> void:
	build_frame(true)
	name = "AeroBattle"
	menu_btn.pressed.connect(_menu)
	board.atm = bool(Aero.at["atm"])
	board.hex_tapped.connect(_tap)
	refresh()

func at() -> Dictionary:
	return Aero.at

func _goal() -> String:
	match at()["mis"]["k"]:
		"cap": return EcoUI.T("Objetivo: derribar o ahuyentar a todos los cazas hostiles.", "Objective: shoot down or drive off all hostile fighters.", "Ziel: Alle feindlichen Jäger abschießen oder vertreiben.")
		"esc": return EcoUI.T("Objetivo: que la nave de carga salga viva por el borde derecho del mapa o resista hasta el final.", "Objective: get the freighter off the right edge of the map alive, or hold out to the end.", "Ziel: Das Frachtschiff lebend über den rechten Kartenrand bringen oder bis zum Ende durchhalten.")
		"int": return EcoUI.T("Objetivo: destruir el DropShip hostil. Los bombardeos cuentan: sobrevuela el objetivo.", "Objective: destroy the hostile DropShip. Bombing counts: fly over the target.", "Ziel: Das feindliche DropShip zerstören. Bomben zählen: überfliege das Ziel.")
	return EcoUI.T("Objetivo: destruir al menos el 60 % de los vehículos. Las bombas se lanzan al sobrevolar un objetivo.", "Objective: destroy at least 60 % of the vehicles. Bombs are dropped when overflying a target.", "Ziel: Mindestens 60 % der Fahrzeuge zerstören. Bomben werden beim Überfliegen eines Ziels abgeworfen.")

func _col(x: Dictionary) -> Color:
	return NAV_C if x["kind"] == "cnv" else (NAV_P if x["side"] == "p" else NAV_E)

func _items() -> Array:
	var out: Array = []
	var me = Aero.sel()
	for x in at()["ents"]:
		if not Aero.alive(x): continue
		var tot := 0.0; var mt := 0.0
		for k in x["ar"]: tot += float(x["ar"][k]); mt += float(x["arMax"][k])
		var it := {"q": x["q"], "r": x["r"], "f": x["f"], "vq": x["vq"], "vr": x["vr"], "col": _col(x), "kind": x["kind"], "label": x["short"], "armor": tot / maxf(1.0, mt), "si": float(x["si"]) / maxf(1.0, float(x["siMax"])),
			"sel": me != null and x["id"] == me["id"] and at()["phase"] == "fire", "tgt": x["id"] == at()["ui"]["tgt"], "vel": x["kind"] == "ftr" or x["kind"] == "cnv", "plan": null}
		if me != null and x["id"] == me["id"] and at()["phase"] == "move" and x["plan"] != null:
			var e := Aero.plan_end(x)
			it["plan"] = {"q": e["q"], "r": e["r"], "f": x["plan"]["f"], "ok": BattleSpace.is_in(e["q"], e["r"])}
			it["sel"] = true
		out.append(it)
	return out

func _tap(q: int, r: int) -> void:
	if at()["over"] != null: return
	for x in at()["ents"]:
		if Aero.alive(x) and x["q"] == q and x["r"] == r:
			if x["side"] == "p" and x["kind"] == "ftr": pick_own(x["id"])
			elif x["side"] == "e": pick_target(x["id"])
			return

func pick_own(id) -> void:
	at()["ui"]["sel"] = id; at()["ui"]["tgt"] = null; at()["ui"]["asg"] = []
	refresh()

func pick_target(id) -> void:
	var me = Aero.sel()
	at()["ui"]["tgt"] = id
	var asg: Array = []
	for d in at()["decl"]:
		if d["a"] == me["id"] and d["t"] == id: asg.append("b%d" % int(d["bomb"]) if d.has("bomb") and d["bomb"] else int(d["w"]))
	at()["ui"]["asg"] = asg
	refresh()

func refresh() -> void:
	if Aero.at == null: return
	var A := at()
	h1.text = EcoUI.T("Turno %d/%d", "Turn %d/%d", "Runde %d/%d") % [int(A["turn"]), int(A["maxT"])]
	h2.text = EcoUI.T("Misión terminada", "Mission over", "Einsatz beendet") if A["over"] != null else (EcoUI.T("Movimiento", "Movement", "Bewegung") if A["phase"] == "move" else EcoUI.T("Fuego", "Fire", "Feuer"))
	board.set_items(_items())
	UIK.clear(sheet)
	var own := Aero.own(); var me = Aero.sel()
	sheet.add_child(EcoUI.note(_goal()))
	var pk := UIK.flow(6)
	for x in own:
		var b := UIK.btn("%s %s" % [x["short"], ("%d/%d" % [int(x["si"]), int(x["siMax"])]) if Aero.alive(x) else (EcoUI.T("retirado", "withdrawn", "zurückgezogen") if x["fled"] else EcoUI.T("perdido", "lost", "verloren"))], func(): pick_own(x["id"]), "on" if (me != null and x["id"] == me["id"]) else "sm")
		b.disabled = not Aero.alive(x); b.name = "Sel_%d" % int(x["id"]); pk.add_child(b)
	sheet.add_child(pk)
	if me == null or not Aero.alive(me): return
	var crit := ""
	if me["eng"] > 0: crit += " · " + EcoUI.T("motor −%d", "engine −%d", "Motor −%d") % int(me["eng"])
	if me["fc"] > 0: crit += " · " + EcoUI.T("tiro +%d", "fire +%d", "Feuer +%d") % int(me["fc"])
	if me["av"] > 0: crit += " · " + EcoUI.T("aviónica +%d", "avionics +%d", "Avionik +%d") % int(me["av"])
	if me["w"] > 0: crit += " · " + EcoUI.T("%d herida(s)", "%d wound(s)", "%d Verletzung(en)") % int(me["w"])
	if me["sd"]: crit += " · " + EcoUI.T("apagado por calor", "heat shutdown", "Hitzeabschaltung")
	var hd := UIK.vbox(2)
	hd.add_child(UIK.label(str(me["name"]), "Brass"))
	hd.add_child(UIK.label(EcoUI.T("Estructura %d/%d · calor %d · combustible %d/%d · bombas %d%s", "Structure %d/%d · heat %d · fuel %d/%d · bombs %d%s", "Struktur %d/%d · Wärme %d · Treibstoff %d/%d · Bomben %d%s") % [int(me["si"]), int(me["siMax"]), int(me["heat"]), int(me["fuel"]), int(me["fuelMax"]), int(me["bombs"]), crit], "Sub", true))
	var vl := UIK.label(EcoUI.T("Vel. %d hex/turno", "Speed %d hex/turn", "Tempo %d Hex/Runde") % Aero.speed(me["vq"], me["vr"]), "Sub"); vl.name = "SpeedLabel"
	hd.add_child(vl)
	sheet.add_child(hd)
	sheet.add_child(CombatFrame.arc_bars(me, CombatFrame.arc_names()))
	if A["over"] != null: return
	if A["phase"] == "move": _move_panel(me)
	else: _fire_panel(me)

func _move_panel(me: Dictionary) -> void:
	var pl: Dictionary = me["plan"]; var e := Aero.plan_end(me); var inside := BattleSpace.is_in(e["q"], e["r"]); var can := Aero.can_spend(me)
	var safe := mini(maxi(0, int(me["tpS"]) - int(me["eng"])), int(me["fuel"]))
	var t := EcoUI.T("Empuje seguro: %d/%d", "Safe thrust: %d/%d", "Sicherer Schub: %d/%d") % [int(pl["left"]), safe]
	if pl["xl"] + pl["xu"] > 0: t += " · " + EcoUI.T("sobreempuje disponible: %d", "overthrust available: %d", "Überschub verfügbar: %d") % int(pl["xl"])
	t += " · " + EcoUI.T("velocidad prevista %d/%d hex/turno", "planned speed %d/%d hex/turn", "geplantes Tempo %d/%d Hex/Runde") % [Aero.speed(pl["vq"], pl["vr"]), int(me["vmax"])]
	var tl := EcoUI.note(t); tl.name = "PlanLabel"; sheet.add_child(tl)
	if inside:
		sheet.add_child(EcoUI.note(EcoUI.T("⚠ Has gastado %d punto(s) de sobreempuje: habrá tirada de control.", "⚠ You spent %d point(s) of overthrust: a control check will be rolled.", "⚠ Du hast %d Punkt(e) Überschub verbraucht: Es folgt ein Kontrollwurf.") % int(pl["xu"]), "Warn") if pl["xu"] > 0 else EcoUI.note(EcoUI.T("Tu caza seguirá su inercia (línea dorada) hasta el hexágono marcado.", "Your fighter will follow its inertia (gold line) to the marked hex.", "Dein Jäger folgt seiner Trägheit (goldene Linie) bis zum markierten Hex.")))
	else: sheet.add_child(EcoUI.note(EcoUI.T("⚠ Con este plan saldrás del mapa y abandonarás el combate.", "⚠ With this plan you will leave the map and abandon the fight.", "⚠ Mit diesem Plan verlässt du die Karte und brichst den Kampf ab."), "Warn"))
	var r1 := UIK.flow(8)
	for bt in [[EcoUI.T("⟲ Girar", "⟲ Turn", "⟲ Drehen"), "TurnL", func(): Aero.turn(-1); refresh()], [EcoUI.T("Girar ⟳", "Turn ⟳", "Drehen ⟳"), "TurnR", func(): Aero.turn(1); refresh()], [EcoUI.T("Acelerar", "Accelerate", "Beschleunigen"), "Accel", func(): Aero.accel(1); refresh()], [EcoUI.T("Frenar", "Brake", "Bremsen"), "Brake", func(): Aero.accel(-1); refresh()]]:
		var b := UIK.btn(bt[0], bt[2], "sm"); b.name = bt[1]; b.disabled = not can; r1.add_child(b)
	var rb := UIK.btn(EcoUI.T("Reiniciar", "Reset", "Zurücksetzen"), func(): Aero.reset_plan(); refresh(), "sm"); rb.name = "Reset"; r1.add_child(rb)
	sheet.add_child(r1)
	sheet.add_child(EcoUI.note(EcoUI.T("Girar, acelerar o frenar cuestan 1 punto de empuje (y 1 de combustible). Un caza no puede detenerse en seco: mantiene su velocidad.", "Turning, accelerating or braking costs 1 thrust point (and 1 fuel). A fighter cannot stop dead: it keeps its speed.", "Drehen, Beschleunigen oder Bremsen kostet 1 Schubpunkt (und 1 Treibstoff). Ein Jäger kann nicht aus dem Stand stoppen: Er behält sein Tempo.")))
	var go := UIK.btn(EcoUI.T("Confirmar movimiento (toda la escuadrilla) ▶", "Confirm movement (whole squadron) ▶", "Bewegung bestätigen (ganze Staffel) ▶"), func(): do_move(), "pri"); go.name = "ConfirmMove"
	sheet.add_child(go)

func _fire_panel(me: Dictionary) -> void:
	var A := at()
	var pk := UIK.flow(6)
	for x in Aero.foes():
		if x["kind"] == "cnv": continue
		var b := UIK.btn("%s %s" % [x["short"], ("%d/%d" % [int(x["si"]), int(x["siMax"])]) if Aero.alive(x) else (EcoUI.T("huyó", "fled", "geflohen") if x["fled"] else EcoUI.T("destruido", "destroyed", "zerstört"))], func(): pick_target(x["id"]), "on" if x["id"] == A["ui"]["tgt"] else "sm")
		b.disabled = not Aero.alive(x); b.name = "Tgt_%d" % int(x["id"]); pk.add_child(b)
	sheet.add_child(pk)
	var t = Aero.ent(A["ui"]["tgt"]) if A["ui"]["tgt"] != null else null
	if t != null and Aero.alive(t):
		var arc := ""
		if t["kind"] == "ftr" or t["kind"] == "ds": arc = " · " + EcoUI.T("ataque por %s", "attack on %s", "Angriff auf %s") % str(CombatFrame.arc_names().get(Aero.arcmap(EcoHex.arc_of(EcoHex.rel_ang(t, t["f"], me))), "?"))
		sheet.add_child(EcoUI.note(EcoUI.T("Objetivo: %s a %d hex.", "Target: %s at %d hex.", "Ziel: %s auf %d Hex.") % [t["name"], EcoHex.hdist(me, t)] + arc))
		sheet.add_child(CombatFrame.arc_bars(t, CombatFrame.arc_names()))
		var asg: Array = A["ui"]["asg"]
		for i in me["wp"].size():
			var w: Dictionary = me["wp"][i]; var a := Aero.bay(me, w, t); var on: bool = asg.has(i)
			var other := false
			for d in A["decl"]: if d["a"] == me["id"] and d.get("w") == i and d["t"] != t["id"] and not d.has("bomb"): other = true
			var r := UIK.hbox(8)
			var cbx := CheckBox.new(); cbx.button_pressed = on; cbx.disabled = not a["ok"]; cbx.name = "Wpn_%d" % i
			cbx.toggled.connect(func(p): _toggle_asg(i, p))
			r.add_child(cbx)
			var wn: String = str(GameData.weapons[w["k"]]["n"])
			var lbl := UIK.label("%s · %s · %s · %s%s%s" % [wn, str(CombatFrame.arc_names().get(w["arc"], "?")), EcoUI.T("%s de daño", "%s damage", "%s Schaden") % Eco.ns(w["dmg"]), "/".join(w["r"].map(func(q): return str(int(q)))), (" · " + EcoUI.T("munición %d", "ammo %d", "Munition %d") % int(w["ammo"])) if w["ammo"] != null else "", (" · " + EcoUI.T("asignada a otro objetivo", "assigned to another target", "anderem Ziel zugewiesen")) if other else ""], "Sub" if a["ok"] else "Bad", true)
			lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL; r.add_child(lbl)
			r.add_child(UIK.label(CombatFrame.pct(U.p2(int(a["need"]))) if a["ok"] else EcoUI.X(str(a["why"])), "Brass" if a["ok"] else "Sub"))
			sheet.add_child(r)
		for b in range(1, int(me["bombs"]) + 1):
			var ba := Aero.bomb_attack(me, t); var on2: bool = asg.has("b%d" % b)
			var r := UIK.hbox(8)
			var cbx := CheckBox.new(); cbx.button_pressed = on2; cbx.disabled = not ba["ok"]; cbx.name = "Bomb_%d" % b
			cbx.toggled.connect(func(p): _toggle_asg("b%d" % b, p))
			r.add_child(cbx)
			var lbl := UIK.label(EcoUI.T("Bomba %d · 10 de daño", "Bomb %d · 10 damage", "Bombe %d · 10 Schaden") % b, "Sub" if ba["ok"] else "Bad"); lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL; r.add_child(lbl)
			r.add_child(UIK.label(CombatFrame.pct(U.p2(int(ba["need"]))) if ba["ok"] else EcoUI.X(str(ba["why"])), "Brass" if ba["ok"] else "Sub"))
			sheet.add_child(r)
		var db := UIK.btn(EcoUI.T("Fijar fuego", "Set fire", "Feuer festlegen"), func(): Aero.declare(me["id"], t["id"], at()["ui"]["asg"].duplicate()); refresh(), "smpri"); db.name = "Declare"
		sheet.add_child(db)
	else:
		sheet.add_child(EcoUI.note(EcoUI.T("Toca un objetivo enemigo o elígelo de la lista.", "Tap an enemy target or pick one from the list.", "Tippe auf ein feindliches Ziel oder wähle eines aus der Liste.")))
	var n := 0
	for d in A["decl"]: if d["a"] == me["id"]: n += 1
	var nw := 0
	for w in me["wp"]: if w["ok"]: nw += 1
	sheet.add_child(EcoUI.note(EcoUI.T("Disparos de este caza con objetivo: %d/%d", "Shots of this fighter with a target: %d/%d", "Schüsse dieses Jägers mit Ziel: %d/%d") % [n, nw] + (" + " + EcoUI.T("bombas", "bombs", "Bomben") if me["bombs"] > 0 else "")))
	var r2 := UIK.flow(8)
	var ab := UIK.btn(EcoUI.T("Fuego automático (todos)", "Auto fire (all)", "Automatisches Feuer (alle)"), func(): do_auto(), "sm"); ab.name = "AutoFire"
	var fb := UIK.btn(EcoUI.T("Resolver fuego ▶", "Resolve fire ▶", "Feuer auflösen ▶"), func(): do_fire(), "pri"); fb.name = "ResolveFire"
	r2.add_child(ab); r2.add_child(fb); sheet.add_child(r2)

func _toggle_asg(k, on: bool) -> void:
	var asg: Array = at()["ui"]["asg"]
	if on and not asg.has(k): asg.append(k)
	elif not on: asg.erase(k)
	refresh()

func do_auto() -> void:
	Aero.auto_all()
	var me = Aero.sel()
	var asg: Array = []
	for d in at()["decl"]:
		if d["a"] == me["id"] and d["t"] == at()["ui"]["tgt"]: asg.append("b%d" % int(d["bomb"]) if d.has("bomb") and d["bomb"] else int(d["w"]))
	at()["ui"]["asg"] = asg
	refresh()

func do_move() -> void:
	Aero.apply_move()
	refresh()
	_report()

func do_fire() -> void:
	Aero.fire()
	refresh()
	if not _report() and at()["over"] == null:
		at()["fired"] = false; at()["ev"] = []
		Aero.new_turn()
		refresh()

## Muestra las tiradas si las hay (o si terminó la misión). Devuelve true si abrió el informe.
func _report() -> bool:
	var A := at()
	var ev: Array = A["ev"]; A["ev"] = []
	var any := false
	for e in ev: if e["k"] != "sec" and e["k"] != "txt": any = true
	if A["over"] == null and not any: return false
	EcoUI.ev_modal(EcoUI.T("Tiradas", "Rolls", "Würfe"), ev, CombatFrame.arc_names(), EcoUI.T("Terminar la misión ▶", "End the mission ▶", "Einsatz beenden ▶") if A["over"] != null else EcoUI.T("Continuar ▶", "Continue ▶", "Weiter ▶"), func(): _continue())
	return true

func _continue() -> void:
	var A := at()
	if A["over"] != null:
		finish(str(A["over"]))
		return
	if A["fired"]:
		A["fired"] = false; A["ev"] = []
		Aero.new_turn()
	refresh()

func finish(res: String) -> void:
	var title: String = EAero.ak_name(at()["job"]["k"])
	var lines := Aero.end(res)
	SaveManager.autosave()
	var box := EcoUI.lines_box(lines)
	AppShell.open_modal(title, box, {"lock": true, "width": 820, "buttons": [{"text": EcoUI.T("Volver a la base ▶", "Back to base ▶", "Zurück zur Basis ▶"), "kind": "pri", "cb": func(): CombatFrame.back_to_hub("contracts")}]})

func _menu() -> void:
	if Aero.at == null: return
	var box := UIK.vbox(10)
	box.add_child(LangSelector.new())
	AppShell.open_modal(EcoUI.T("Menú de la misión", "Mission menu", "Einsatzmenü"), box, {"buttons": [
		{"text": EcoUI.T("Abortar misión (retirada, sin pago)", "Abort mission (retreat, no pay)", "Einsatz abbrechen (Rückzug, keine Bezahlung)"), "kind": "dan", "cb": func(): finish("retreat")},
		{"text": EcoUI.T("Seguir", "Resume", "Weiter"), "cb": Callable()}]})
